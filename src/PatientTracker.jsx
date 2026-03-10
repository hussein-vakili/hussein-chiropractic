import { useState, useEffect, useRef, useMemo } from "react";

const APP_NAME = "Life University";
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PAYMENT_OPTIONS = ["", "PAYG", "PAG", "£55", "£384", "£576", "£1080", "VIP CLUB", "VIP - weekly", "On monthly VIP", "On weekly VIP"];
const YES_NO = ["", "Y", "N"];
const FREQUENCY_INTERVAL_OPTIONS = ["week", "month"];
const DURATION_UNIT_OPTIONS = ["week", "month"];
const REFERRAL_SOURCE_OPTIONS = ["", "Google", "Meta Ad", "Existing Patient", "Word of Mouth", "GP", "Walk-in", "Other"];
const COMPLAINT_AREA_OPTIONS = ["", "Neck", "Mid Back", "Low Back", "Shoulder", "Hip", "Sciatica", "Extremity", "Multiple Areas"];
const OUTCOME_STATUS_OPTIONS = ["", "Resolved", "Improved", "Managing", "Plateaued", "Referred Out"];
const COMPLETION_STATUS_OPTIONS = ["", "Completed", "Dropped Off"];
const WORKFLOW_STATUS_OPTIONS = ["Draft", "Booked for IC", "Awaiting ROF", "ROF Completed", "Started Care", "Did Not Start", "In Active Care", "Completed", "Dropped Off"];
const SOFT_DELETE_RETENTION_DAYS = 30;
const MILESTONE_TARGET_TYPE_OPTIONS = [
  { value: "fixed_visit", label: "Fixed Visit" },
  { value: "percentage", label: "Percentage of Care Plan" },
  { value: "plan_end", label: "End of Care Plan" },
];
const DEFAULT_PROGRESS_1_RULE_ID = "milestone-progress-1";
const DEFAULT_REASSESSMENT_RULE_ID = "milestone-reassessment";
const LEGACY_MILESTONE_FIELD_MAP = {
  [DEFAULT_PROGRESS_1_RULE_ID]: "progress1",
  [DEFAULT_REASSESSMENT_RULE_ID]: "reassessment",
};
const WORKFLOW_RESET_DEFAULTS = {
  workflowStatus: "Draft",
  nextAction: "",
  nextActionDate: "",
  icDate: "",
  rofDate: "",
  startedCare: "",
  rofCarePlanTemplateId: "",
  paymentType: "",
  rofNotes: "",
  pointOfCare: "",
  inCare: "",
  progress1: "",
  reassessment: "",
  assignedCarePlanTemplateId: "",
  carePlan: null,
  milestoneCompletions: {},
  statusNotes: "",
  outcomeStatus: "",
  completionStatus: "",
  dischargeReason: "",
  dischargeDate: "",
};
const RESETTABLE_WORKFLOW_FIELDS = Object.keys(WORKFLOW_RESET_DEFAULTS);
const PATIENT_STAGE_DEFINITIONS = [
  {
    id: "intake",
    step: 1,
    label: "Stage 1",
    title: "IC Intake",
    description: "Capture the initial exam details before the ROF step.",
    background: "#e0f2fe",
    border: "#bae6fd",
    color: "#0c4a6e",
  },
  {
    id: "rof",
    step: 2,
    label: "Stage 2",
    title: "ROF",
    description: "Record the report of findings, start decision, and initial care plan.",
    background: "#ede9fe",
    border: "#ddd6fe",
    color: "#5b21b6",
  },
  {
    id: "active-care",
    step: 3,
    label: "Stage 3",
    title: "Active Care",
    description: "Track active care status, progress, and the assigned care plan.",
    background: "#dcfce7",
    border: "#bbf7d0",
    color: "#166534",
  },
  {
    id: "outcome",
    step: 4,
    label: "Stage 4",
    title: "Outcome",
    description: "Capture completion, discharge, and outcome details.",
    background: "#fee2e2",
    border: "#fecaca",
    color: "#991b1b",
  },
];
const WORKFLOW_STATUS_META = {
  "Draft": { stageId: "intake", tone: "#475569", background: "#e2e8f0", border: "#cbd5e1" },
  "Booked for IC": { stageId: "intake", tone: "#0c4a6e", background: "#e0f2fe", border: "#bae6fd" },
  "Awaiting ROF": { stageId: "rof", tone: "#5b21b6", background: "#ede9fe", border: "#ddd6fe" },
  "ROF Completed": { stageId: "rof", tone: "#6d28d9", background: "#f3e8ff", border: "#e9d5ff" },
  "Started Care": { stageId: "active-care", tone: "#166534", background: "#dcfce7", border: "#bbf7d0" },
  "Did Not Start": { stageId: "outcome", tone: "#9a3412", background: "#ffedd5", border: "#fdba74" },
  "In Active Care": { stageId: "active-care", tone: "#166534", background: "#dcfce7", border: "#86efac" },
  "Completed": { stageId: "outcome", tone: "#0f766e", background: "#ccfbf1", border: "#99f6e4" },
  "Dropped Off": { stageId: "outcome", tone: "#991b1b", background: "#fee2e2", border: "#fecaca" },
};
const PATIENT_WORKFLOW_SECTIONS = [
  {
    id: "intake",
    title: "Intake",
    fields: ["name", "icDate", "icRofOffer", "referralSource", "complaintArea"],
    requiredFields: ["name", "icDate", "icRofOffer"],
  },
  {
    id: "rof",
    title: "ROF",
    fields: ["rofDate", "startedCare", "rofCarePlanTemplateId", "paymentType", "rofNotes"],
    requiredFields: ["rofDate", "startedCare"],
  },
  {
    id: "active-care",
    title: "Active Care",
    fields: ["pointOfCare", "inCare", "progress1", "reassessment", "assignedCarePlanTemplateId", "statusNotes"],
    requiredFields: ["pointOfCare", "inCare", "assignedCarePlanTemplateId"],
  },
  {
    id: "outcome",
    title: "Outcome",
    fields: ["outcomeStatus", "completionStatus", "dischargeReason", "dischargeDate"],
    requiredFields: ["outcomeStatus", "completionStatus", "dischargeDate"],
  },
];
const PIPELINE_COLUMNS = WORKFLOW_STATUS_OPTIONS.map(status => ({ id: status, label: status }));
const FIELD_LABELS = {
  name: "Patient Name",
  icDate: "IC Exam Date",
  icRofOffer: "Price of IC Exam Offer",
  referralSource: "Referral Source",
  complaintArea: "Area of Complaint",
  rofDate: "ROF Date",
  startedCare: "Started Care",
  rofCarePlanTemplateId: "ROF Care Plan Template",
  paymentType: "Payment Type",
  rofNotes: "ROF Notes",
  pointOfCare: "Point of Care",
  inCare: "In Care",
  progress1: "Progress 1",
  reassessment: "Reassessment",
  assignedCarePlanTemplateId: "Assigned Care Plan",
  statusNotes: "Status Notes",
  outcomeStatus: "Outcome Status",
  completionStatus: "Completion Status",
  dischargeReason: "Discharge Reason",
  dischargeDate: "Discharge Date",
  workflowStatus: "Workflow Status",
  nextAction: "Next Action",
  nextActionDate: "Follow-up Date",
};

const husseinPatients = [];

const initialCarePlanTemplates = [
  {
    id: "care-plan-corrective-3m",
    name: "Corrective 3 Months",
    frequency: { timesPerInterval: 2, intervalUnit: "week" },
    duration: { value: 3, unit: "month" },
    visitCount: 24,
    notes: "Core corrective plan for patients who need consistent structural care over a full quarter.",
    goals: ["Improve function", "Stabilise adjustments"],
    labels: ["Standard", "Corrective"],
  },
  {
    id: "care-plan-acute-3w",
    name: "Acute 3 Weeks",
    frequency: { timesPerInterval: 2, intervalUnit: "week" },
    duration: { value: 3, unit: "week" },
    visitCount: 6,
    notes: "Short, high-frequency plan designed for acute flare-ups and early symptom control.",
    goals: ["Reduce pain", "Restore mobility"],
    labels: ["Standard", "Acute"],
  },
  {
    id: "care-plan-reset-6w",
    name: "Stability Reset 6 Weeks",
    frequency: { timesPerInterval: 1, intervalUnit: "week" },
    duration: { value: 6, unit: "week" },
    visitCount: 6,
    notes: "Step-down plan to reinforce progress after an initial intensive phase.",
    goals: ["Maintain gains", "Improve compliance"],
    labels: ["Stability"],
  },
  {
    id: "care-plan-progressive-8w",
    name: "Progressive 8 Weeks",
    frequency: { timesPerInterval: 2, intervalUnit: "week" },
    duration: { value: 8, unit: "week" },
    visitCount: 16,
    notes: "Balanced medium-length plan for patients moving from pain relief into progressive correction.",
    goals: ["Build consistency", "Improve resilience"],
    labels: ["Progressive"],
  },
  {
    id: "care-plan-wellness-6m",
    name: "Wellness 6 Months",
    frequency: { timesPerInterval: 1, intervalUnit: "month" },
    duration: { value: 6, unit: "month" },
    visitCount: 6,
    notes: "Maintenance care plan for patients who have completed corrective care and are now preserving results.",
    goals: ["Maintain mobility", "Support long-term wellbeing"],
    labels: ["Wellness", "Maintenance"],
  },
];

const initialMilestoneRules = [
  {
    id: DEFAULT_PROGRESS_1_RULE_ID,
    name: "Progress 1",
    enabled: true,
    targetType: "percentage",
    fixedVisit: null,
    percentage: 50,
    dueSoonVisits: 2,
    applyToAllCarePlans: true,
    carePlanTemplateIds: [],
    fieldKey: "progress1",
  },
  {
    id: DEFAULT_REASSESSMENT_RULE_ID,
    name: "Reassessment",
    enabled: true,
    targetType: "plan_end",
    fixedVisit: null,
    percentage: null,
    dueSoonVisits: 2,
    applyToAllCarePlans: true,
    carePlanTemplateIds: [],
    fieldKey: "reassessment",
  },
];

const SCREENSHOT_IMPORT_PATIENTS = [
  {
    id: "import-farhanah-iqbal-2025-08-05",
    icDate: "2025-08-05",
    name: "Farhanah Iqbal",
    icRofOffer: 197,
    startedCare: "Y",
    rofCarePlanTemplateId: "care-plan-corrective-3m",
    assignedCarePlanTemplateId: "care-plan-corrective-3m",
    paymentType: "£1080",
    pointOfCare: "Stopped at 24/24",
    progress1: "Y",
    reassessment: "Y",
    inCare: "",
  },
  {
    id: "import-mia-storey-2025-08-05",
    icDate: "2025-08-05",
    name: "Mia Storey",
    icRofOffer: 97,
    startedCare: "N",
    paymentType: "",
    pointOfCare: "Stopped at ROF",
    progress1: "N",
    reassessment: "N",
    inCare: "",
  },
  {
    id: "import-mehul-gajjar-2025-08-05",
    icDate: "2025-08-05",
    name: "Mehul Gajjar",
    icRofOffer: 97,
    startedCare: "Y",
    rofCarePlanTemplateId: "care-plan-progressive-8w",
    assignedCarePlanTemplateId: "care-plan-progressive-8w",
    paymentType: "PAG",
    pointOfCare: "Stopped at 2/16",
    progress1: "N",
    reassessment: "N",
    inCare: "",
  },
  {
    id: "import-david-sandiford-2025-08-06",
    icDate: "2025-08-06",
    name: "David Sandiford",
    icRofOffer: 97,
    startedCare: "Y",
    rofCarePlanTemplateId: "care-plan-corrective-3m",
    assignedCarePlanTemplateId: "care-plan-corrective-3m",
    paymentType: "PAYG",
    pointOfCare: "Stopped at 4/24",
    progress1: "N",
    reassessment: "N",
    inCare: "",
  },
  {
    id: "import-richard-hewett-2025-09-01",
    icDate: "2025-09-01",
    name: "Richard Hewett",
    icRofOffer: 97,
    startedCare: "N",
    paymentType: "",
    pointOfCare: "",
    progress1: "N",
    reassessment: "N",
    inCare: "",
  },
  {
    id: "import-rob-willis-2025-09-08",
    icDate: "2025-09-08",
    name: "Rob Willis",
    icRofOffer: 97,
    startedCare: "Y",
    rofCarePlanTemplateId: "care-plan-corrective-3m",
    assignedCarePlanTemplateId: "care-plan-corrective-3m",
    paymentType: "PAYG",
    pointOfCare: "3/24",
    progress1: "N",
    reassessment: "N",
    inCare: "",
  },
];

const initialClinics = [
  { id: "hussein", name: "Hussein", clinic: APP_NAME, color: "#2D8C78", patients: husseinPatients },
];

const STORAGE_KEY = "life-university.patient-tracker.v1";
const SCREENSHOT_IMPORT_KEY = `${STORAGE_KEY}.screenshot-import.2026-03-10`;
const SCREENSHOT_IMPORT_ACTOR = "Legacy tracker import";

function getYear(d) { return new Date(d).getFullYear(); }
function getMonthIdx(d) { return new Date(d).getMonth(); }
function fmtDate(d) { if (!d) return ""; const x = new Date(d); return x.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }); }
function pluralize(value, unit) { return `${value} ${value === 1 ? unit : `${unit}s`}`; }

function createNewPatientForm(defaultDate = "") {
  return {
    icDate: defaultDate,
    name: "",
    icRofOffer: 97,
    referralSource: "",
    complaintArea: "",
    rofDate: "",
    startedCare: "",
    rofCarePlanTemplateId: "",
    paymentType: "",
    rofNotes: "",
    pointOfCare: "",
    inCare: "",
    progress1: "",
    reassessment: "",
    assignedCarePlanTemplateId: "",
    statusNotes: "",
    outcomeStatus: "",
    completionStatus: "",
    dischargeReason: "",
    dischargeDate: "",
    workflowStatus: "Draft",
    nextAction: "",
    nextActionDate: "",
    createdAt: "",
    updatedAt: "",
    history: [],
    milestoneCompletions: {},
    isDeleted: false,
    deletedAt: "",
    deletedBy: "",
  };
}

function cloneCarePlanAssignment(plan) {
  if (!plan) return null;

  return {
    ...plan,
    frequency: plan.frequency ? { ...plan.frequency } : undefined,
    duration: plan.duration ? { ...plan.duration } : undefined,
    goals: [...(plan.goals ?? [])],
    labels: [...(plan.labels ?? [])],
  };
}

function syncLegacyMilestoneFields(patient, actorName = "") {
  const next = {
    ...patient,
    milestoneCompletions: { ...(patient?.milestoneCompletions ?? {}) },
  };

  Object.entries(LEGACY_MILESTONE_FIELD_MAP).forEach(([ruleId, fieldKey]) => {
    if (next[fieldKey] === "Y") {
      next.milestoneCompletions[ruleId] = {
        completed: true,
        completedAt: next.milestoneCompletions[ruleId]?.completedAt ?? next.updatedAt ?? next.createdAt ?? "",
        completedBy: next.milestoneCompletions[ruleId]?.completedBy ?? actorName,
      };
      return;
    }

    if (next[fieldKey] === "N" || next[fieldKey] === "") {
      next.milestoneCompletions[ruleId] = {
        completed: false,
        completedAt: "",
        completedBy: "",
      };
    }
  });

  return next;
}

function normalizeMilestoneRule(rule) {
  return {
    id: rule.id,
    name: rule.name?.trim() ?? "",
    enabled: rule.enabled !== false,
    targetType: rule.targetType ?? "percentage",
    fixedVisit: rule.fixedVisit ? Math.max(1, Number(rule.fixedVisit) || 1) : null,
    percentage: rule.percentage ? Math.max(1, Math.min(100, Number(rule.percentage) || 1)) : null,
    dueSoonVisits: Math.max(0, Number(rule.dueSoonVisits) || 0),
    applyToAllCarePlans: rule.applyToAllCarePlans !== false,
    carePlanTemplateIds: Array.isArray(rule.carePlanTemplateIds) ? rule.carePlanTemplateIds : [],
    fieldKey: rule.fieldKey ?? "",
  };
}

function createMilestoneRuleDraft(rule = null) {
  return {
    name: rule?.name ?? "",
    enabled: rule?.enabled !== false,
    targetType: rule?.targetType ?? "percentage",
    fixedVisit: rule?.fixedVisit ? String(rule.fixedVisit) : "",
    percentage: rule?.percentage ? String(rule.percentage) : "50",
    dueSoonVisits: String(rule?.dueSoonVisits ?? 2),
    applyToAllCarePlans: rule?.applyToAllCarePlans !== false,
    carePlanTemplateIds: Array.isArray(rule?.carePlanTemplateIds) ? rule.carePlanTemplateIds : [],
  };
}

function hasContent(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (value === null || value === undefined) return false;
  return String(value).trim() !== "";
}

function fmtDateTime(d) {
  if (!d) return "";
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "";
  return x.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isPatientDeleted(patient) {
  return patient?.isDeleted === true;
}

function countActivePatients(patientList) {
  return patientList.filter(patient => !isPatientDeleted(patient)).length;
}

function getRetentionDeadline(patient) {
  if (!patient?.deletedAt) return null;
  const deletedAt = new Date(patient.deletedAt);
  if (Number.isNaN(deletedAt.getTime())) return null;
  const deadline = new Date(deletedAt);
  deadline.setDate(deadline.getDate() + SOFT_DELETE_RETENTION_DAYS);
  return deadline;
}

function isPastRetentionDeadline(patient) {
  const deadline = getRetentionDeadline(patient);
  if (!deadline) return false;
  return deadline.getTime() <= Date.now();
}

function parseDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getPatientAnchorDate(patient) {
  return parseDate(patient?.icDate)
    ?? parseDate(patient?.nextActionDate)
    ?? parseDate(patient?.createdAt)
    ?? parseDate(patient?.updatedAt)
    ?? new Date();
}

function getPatientYear(patient) {
  return getPatientAnchorDate(patient).getFullYear();
}

function getPatientMonthIdx(patient) {
  return getPatientAnchorDate(patient).getMonth();
}

function parsePointOfCareVisit(value) {
  if (!value) return null;
  const match = String(value).match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

function getMilestoneCompletionEntry(patient, rule) {
  const completion = patient?.milestoneCompletions?.[rule.id];
  if (completion) return completion;
  if (rule.fieldKey && patient?.[rule.fieldKey] === "Y") {
    return {
      completed: true,
      completedAt: patient?.updatedAt ?? patient?.createdAt ?? "",
      completedBy: "",
    };
  }
  return { completed: false, completedAt: "", completedBy: "" };
}

function isMilestoneRuleLinkedToTemplate(rule, templateId) {
  if (rule.applyToAllCarePlans) return true;
  if (!templateId) return false;
  return rule.carePlanTemplateIds.includes(templateId);
}

function getMilestoneTargetVisit(rule, visitCount) {
  if (rule.targetType === "fixed_visit") return Math.max(1, Number(rule.fixedVisit) || 1);
  if (!visitCount) return null;
  if (rule.targetType === "plan_end") return visitCount;
  if (rule.targetType === "percentage") return Math.max(1, Math.round(visitCount * ((Number(rule.percentage) || 0) / 100)));
  return null;
}

function formatMilestoneRuleSummary(rule, carePlanTemplates = []) {
  const typeLabel = rule.targetType === "plan_end"
    ? "End of care plan"
    : rule.targetType === "percentage"
      ? `${rule.percentage}% of care plan`
      : `Visit ${rule.fixedVisit}`;
  const carePlanLabel = rule.applyToAllCarePlans
    ? "All care plans"
    : rule.carePlanTemplateIds
        .map(id => carePlanTemplates.find(template => template.id === id)?.name)
        .filter(Boolean)
        .join(", ") || "No care plans linked";
  const dueSoonLabel = rule.dueSoonVisits > 0 ? `Due soon within ${rule.dueSoonVisits} visit${rule.dueSoonVisits === 1 ? "" : "s"}` : "No due soon flag";
  return `${typeLabel} · ${carePlanLabel} · ${dueSoonLabel}`;
}

function getMilestoneProgressState({ completed, currentVisit, targetVisit, dueSoonVisits }) {
  if (completed) return "complete";
  if (targetVisit === null) return "needs-care-plan";
  if (currentVisit !== null && currentVisit >= targetVisit) return "due-now";
  if (currentVisit !== null && dueSoonVisits > 0 && targetVisit - currentVisit <= dueSoonVisits) return "due-soon";
  return "tracking";
}

function getMilestoneProgressItems(patient, milestoneRules) {
  const templateId = patient?.assignedCarePlanTemplateId || patient?.carePlan?.templateId || "";
  const visitCount = patient?.carePlan?.visitCount ?? estimateVisitCount(patient?.carePlan);
  const currentVisit = parsePointOfCareVisit(patient?.pointOfCare);

  return milestoneRules
    .filter(rule => rule.enabled && isMilestoneRuleLinkedToTemplate(rule, templateId))
    .map(rule => {
      const completion = getMilestoneCompletionEntry(patient, rule);
      const targetVisit = getMilestoneTargetVisit(rule, visitCount);
      const state = getMilestoneProgressState({
        completed: Boolean(completion?.completed),
        currentVisit,
        targetVisit,
        dueSoonVisits: rule.dueSoonVisits,
      });

      return {
        rule,
        completion,
        currentVisit,
        visitCount,
        targetVisit,
        state,
      };
    });
}

function getWorkflowStatusMeta(status) {
  return WORKFLOW_STATUS_META[status] ?? WORKFLOW_STATUS_META["Draft"];
}

function inferWorkflowStatus(patient) {
  if (patient?.workflowStatus && WORKFLOW_STATUS_META[patient.workflowStatus]) return patient.workflowStatus;
  if (patient?.completionStatus === "Dropped Off" || patient?.workflowStatus === "Dropped Off") return "Dropped Off";
  if (patient?.completionStatus === "Completed" || patient?.workflowStatus === "Completed") return "Completed";
  if (patient?.outcomeStatus && patient?.completionStatus) return patient.completionStatus === "Dropped Off" ? "Dropped Off" : "Completed";
  if (patient?.inCare === "Y") return "In Active Care";
  if (patient?.startedCare === "Y") return patient?.pointOfCare || patient?.assignedCarePlanTemplateId ? "In Active Care" : "Started Care";
  if (patient?.startedCare === "N") return "Did Not Start";
  if (patient?.rofDate) return "ROF Completed";
  if (patient?.icDate) return "Booked for IC";
  if (patient?.name) return "Draft";
  return "Draft";
}

function getPatientSectionSummaries(patient) {
  return PATIENT_WORKFLOW_SECTIONS.map(section => {
    const filledCount = section.fields.filter(field => hasContent(patient?.[field])).length;
    const missingRequired = section.requiredFields.filter(field => !hasContent(patient?.[field])).map(field => FIELD_LABELS[field] ?? field);
    const stage = PATIENT_STAGE_DEFINITIONS.find(entry => entry.id === section.id);
    const status = filledCount === 0 ? "empty" : missingRequired.length === 0 ? "complete" : "in-progress";

    return {
      ...section,
      stage,
      filledCount,
      totalCount: section.fields.length,
      complete: missingRequired.length === 0,
      missingRequired,
      status,
    };
  });
}

function getPatientCompletionSummary(patient) {
  const sections = getPatientSectionSummaries(patient);
  return {
    sections,
    completedCount: sections.filter(section => section.complete).length,
    totalCount: sections.length,
    missingRequired: sections.flatMap(section => section.missingRequired.map(field => `${section.title}: ${field}`)),
  };
}

function buildHistoryEntry(message, by = "Current user", type = "update") {
  const timestamp = new Date().toISOString();
  return {
    id: `history-${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
    at: timestamp,
    by,
    type,
    message,
  };
}

function appendHistory(patient, entry) {
  return {
    ...patient,
    history: [entry, ...(patient.history ?? [])],
    updatedAt: entry.at,
  };
}

function summarizeFieldValue(value) {
  if (value === null || value === undefined || value === "") return "blank";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value.length > 40 ? `${value.slice(0, 37)}...` : value;
  return "updated";
}

function createChangeMessage(field, value) {
  if (field === "workflowStatus") return `Workflow status changed to ${value || "blank"}`;
  if (field === "nextAction") return `Next action updated to ${summarizeFieldValue(value)}`;
  if (field === "nextActionDate") return `Follow-up date set to ${fmtDate(value) || "blank"}`;
  return `${FIELD_LABELS[field] ?? field} updated`;
}

function buildWorkflowResetPayload() {
  return { ...WORKFLOW_RESET_DEFAULTS };
}

function getPatientStage(patient) {
  const workflowStatus = patient?.workflowStatus ?? inferWorkflowStatus(patient);
  const workflowMeta = getWorkflowStatusMeta(workflowStatus);
  const statusStage = PATIENT_STAGE_DEFINITIONS.find(stage => stage.id === workflowMeta.stageId);
  if (statusStage) return statusStage;

  const stage4Fields = [patient?.outcomeStatus, patient?.completionStatus, patient?.dischargeReason, patient?.dischargeDate];
  if (stage4Fields.some(hasContent)) return PATIENT_STAGE_DEFINITIONS[3];

  const stage3Fields = [patient?.pointOfCare, patient?.inCare, patient?.progress1, patient?.reassessment, patient?.statusNotes, patient?.assignedCarePlanTemplateId];
  if (stage3Fields.some(hasContent) || patient?.carePlan) return PATIENT_STAGE_DEFINITIONS[2];

  const stage2Fields = [patient?.rofDate, patient?.startedCare, patient?.rofCarePlanTemplateId, patient?.paymentType, patient?.rofNotes];
  if (stage2Fields.some(hasContent)) return PATIENT_STAGE_DEFINITIONS[1];

  return PATIENT_STAGE_DEFINITIONS[0];
}

function normalizePatient(patient) {
  const milestoneCompletions = { ...(patient?.milestoneCompletions ?? {}) };
  Object.entries(LEGACY_MILESTONE_FIELD_MAP).forEach(([ruleId, fieldKey]) => {
    const existing = milestoneCompletions[ruleId];
    if (patient?.[fieldKey] === "Y") {
      milestoneCompletions[ruleId] = {
        completed: true,
        completedAt: existing?.completedAt ?? patient?.updatedAt ?? patient?.createdAt ?? "",
        completedBy: existing?.completedBy ?? "",
      };
      return;
    }

    if (existing) {
      milestoneCompletions[ruleId] = {
        completed: Boolean(existing?.completed),
        completedAt: existing?.completedAt ?? "",
        completedBy: existing?.completedBy ?? "",
      };
    }
  });

  const normalized = {
    ...createNewPatientForm(patient?.icDate ?? ""),
    ...patient,
    icRofOffer: patient?.icRofOffer ?? 97,
    paymentType: patient?.paymentType ?? patient?.payment ?? "",
    rofCarePlanTemplateId: patient?.rofCarePlanTemplateId ?? patient?.carePlanTemplateId ?? patient?.carePlan?.templateId ?? "",
    assignedCarePlanTemplateId: patient?.assignedCarePlanTemplateId ?? patient?.carePlan?.templateId ?? patient?.carePlanTemplateId ?? "",
    carePlan: cloneCarePlanAssignment(patient?.carePlan),
    workflowStatus: inferWorkflowStatus(patient),
    nextAction: patient?.nextAction ?? "",
    nextActionDate: patient?.nextActionDate ?? "",
    createdAt: patient?.createdAt ?? patient?.icDate ?? "",
    updatedAt: patient?.updatedAt ?? patient?.deletedAt ?? patient?.createdAt ?? patient?.icDate ?? "",
    history: Array.isArray(patient?.history) ? patient.history : [],
    milestoneCompletions,
    isDeleted: patient?.isDeleted ?? false,
    deletedAt: patient?.deletedAt ?? "",
    deletedBy: patient?.deletedBy ?? "",
  };

  normalized.progress1 = normalized.milestoneCompletions[DEFAULT_PROGRESS_1_RULE_ID]?.completed
    ? "Y"
    : (patient?.progress1 === "N" ? "N" : patient?.progress1 ?? "");
  normalized.reassessment = normalized.milestoneCompletions[DEFAULT_REASSESSMENT_RULE_ID]?.completed
    ? "Y"
    : (patient?.reassessment === "N" ? "N" : patient?.reassessment ?? "");

  return normalized;
}

function createDefaultState() {
  const clinics = initialClinics.map((clinic, index) => (
    index === 0
      ? { ...clinic, patients: createScreenshotImportPatients(initialCarePlanTemplates) }
      : clinic
  ));

  return {
    clinics,
    activeClinicId: clinics[0]?.id ?? "",
    carePlanTemplates: initialCarePlanTemplates,
    milestoneRules: initialMilestoneRules,
  };
}

function loadState() {
  const fallback = createDefaultState();
  if (typeof window === "undefined") return fallback;

  let clinics = fallback.clinics;
  let activeClinicId = fallback.activeClinicId;
  let carePlanTemplates = fallback.carePlanTemplates;
  let milestoneRules = fallback.milestoneRules;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      clinics = Array.isArray(parsed.clinics) && parsed.clinics.length > 0
        ? parsed.clinics.map(clinic => ({
          ...clinic,
          patients: Array.isArray(clinic.patients) ? clinic.patients.map(normalizePatient) : [],
        }))
        : fallback.clinics;
      activeClinicId = clinics.some(clinic => clinic.id === parsed.activeClinicId)
        ? parsed.activeClinicId
        : clinics[0]?.id ?? "";
      carePlanTemplates = Array.isArray(parsed.carePlanTemplates) ? parsed.carePlanTemplates : fallback.carePlanTemplates;
      milestoneRules = Array.isArray(parsed.milestoneRules) && parsed.milestoneRules.length > 0
        ? parsed.milestoneRules.map(normalizeMilestoneRule)
        : fallback.milestoneRules;
    }
  } catch {
    clinics = fallback.clinics;
    activeClinicId = fallback.activeClinicId;
    carePlanTemplates = fallback.carePlanTemplates;
    milestoneRules = fallback.milestoneRules;
  }

  if (!window.localStorage.getItem(SCREENSHOT_IMPORT_KEY)) {
    clinics = mergeScreenshotImportPatients(clinics, carePlanTemplates);
    window.localStorage.setItem(SCREENSHOT_IMPORT_KEY, "1");
  }

  activeClinicId = clinics.some(clinic => clinic.id === activeClinicId)
    ? activeClinicId
    : clinics[0]?.id ?? "";

  return { clinics, activeClinicId, carePlanTemplates, milestoneRules };
}

function getLatestYearForClinic(clinics, clinicId) {
  const clinic = clinics.find(entry => entry.id === clinicId) || clinics[0];
  const visiblePatients = clinic?.patients?.filter(patient => !isPatientDeleted(patient)) ?? [];
  if (!clinic || visiblePatients.length === 0) return new Date().getFullYear();

  return [...new Set(visiblePatients.map(patient => getPatientYear(patient)))]
    .sort((a, b) => a - b)
    .at(-1) ?? new Date().getFullYear();
}

function calculateStats(patientList) {
  const total = patientList.length;
  const started = patientList.filter(patient => patient.startedCare === "Y").length;
  const p1 = patientList.filter(patient => patient.progress1 === "Y").length;
  const reassessed = patientList.filter(patient => patient.reassessment === "Y").length;
  const inCare = patientList.filter(patient => patient.inCare === "Y").length;

  return {
    total,
    started,
    p1,
    reassessed,
    inCare,
    conv: total ? Math.round(started / total * 100) : 0,
    ret: started ? Math.round(inCare / started * 100) : 0,
  };
}

function estimateVisitCount(plan) {
  const timesPerInterval = Number(plan?.frequency?.timesPerInterval ?? 0);
  const intervalUnit = plan?.frequency?.intervalUnit;
  const durationValue = Number(plan?.duration?.value ?? 0);
  const durationUnit = plan?.duration?.unit;

  if (!timesPerInterval || !intervalUnit || !durationValue || !durationUnit) return null;

  const durationInWeeks = durationUnit === "month" ? durationValue * 4 : durationValue;
  const intervalInWeeks = intervalUnit === "month" ? 4 : 1;

  return Math.max(1, Math.round((durationInWeeks / intervalInWeeks) * timesPerInterval));
}

function formatCarePlanSummary(plan, options = {}) {
  if (!plan?.frequency || !plan?.duration) return "No care plan assigned";

  const summary = `${plan.frequency.timesPerInterval}x per ${plan.frequency.intervalUnit} for ${pluralize(plan.duration.value, plan.duration.unit)}`;
  const visitCount = plan.visitCount ?? estimateVisitCount(plan);

  if (options.includeVisits === false || !visitCount) return summary;
  return `${summary} · ${visitCount} visits`;
}

function createCarePlanAssignment(template) {
  if (!template) return null;

  return {
    templateId: template.id,
    templateName: template.name,
    frequency: { ...template.frequency },
    duration: { ...template.duration },
    visitCount: template.visitCount ?? estimateVisitCount(template),
    notes: template.notes ?? "",
    goals: [...(template.goals ?? [])],
    labels: [...(template.labels ?? [])],
  };
}

function createScreenshotImportPatients(carePlanTemplates = initialCarePlanTemplates) {
  return SCREENSHOT_IMPORT_PATIENTS.map(patient => {
    const selectedTemplateId = patient.assignedCarePlanTemplateId || patient.rofCarePlanTemplateId;
    const selectedTemplate = carePlanTemplates.find(template => template.id === selectedTemplateId);
    const createdAt = patient.icDate || "";

    return normalizePatient(syncLegacyMilestoneFields({
      ...createNewPatientForm(patient.icDate),
      ...patient,
      carePlan: createCarePlanAssignment(selectedTemplate),
      createdAt,
      updatedAt: createdAt,
      history: [buildHistoryEntry("Imported patient record from screenshot", SCREENSHOT_IMPORT_ACTOR, "import")],
    }, SCREENSHOT_IMPORT_ACTOR));
  });
}

function mergeScreenshotImportPatients(clinics, carePlanTemplates) {
  if (!Array.isArray(clinics) || clinics.length === 0) return clinics;

  const importedPatients = createScreenshotImportPatients(carePlanTemplates);
  const targetClinicId = clinics[0]?.id;

  return clinics.map(clinic => {
    if (clinic.id !== targetClinicId) return clinic;

    const existingKeys = new Set(
      (clinic.patients ?? []).map(patient => `${String(patient.name ?? "").trim().toLowerCase()}::${patient.icDate ?? ""}`)
    );
    const nextPatients = importedPatients.filter(patient => {
      const dedupeKey = `${String(patient.name ?? "").trim().toLowerCase()}::${patient.icDate ?? ""}`;
      return !existingKeys.has(dedupeKey);
    });

    if (nextPatients.length === 0) return clinic;
    return { ...clinic, patients: [...(clinic.patients ?? []), ...nextPatients] };
  });
}

function parseCommaList(value) {
  return value
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);
}

function createTemplateDraft(template) {
  return {
    name: template?.name ?? "",
    timesPerInterval: String(template?.frequency?.timesPerInterval ?? 2),
    intervalUnit: template?.frequency?.intervalUnit ?? "week",
    durationValue: String(template?.duration?.value ?? 3),
    durationUnit: template?.duration?.unit ?? "month",
    visitCount: template?.visitCount ? String(template.visitCount) : "",
    notes: template?.notes ?? "",
    goals: (template?.goals ?? []).join(", "),
    labels: (template?.labels ?? []).join(", "),
  };
}

/* ── Reusable Components ── */
function StatCard({ icon, label, value, sub, accent }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e8eeec", padding: "16px 18px", position: "relative", overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: accent }} />
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <span style={{ fontSize: 15 }}>{icon}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
      </div>
      <div style={{ fontSize: 30, fontWeight: 700, color: accent, fontFamily: "'Fraunces', serif", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4, fontWeight: 500 }}>{sub}</div>}
    </div>
  );
}

function DropCell({ value, options, onChange }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={{
      background: "transparent", border: "1px solid transparent", borderRadius: 6,
      padding: "4px 4px", fontSize: 12, fontFamily: "'DM Mono', monospace",
      color: "#334155", cursor: "pointer", width: "100%", outline: "none",
    }}
    onFocus={e => e.target.style.borderColor = "#2D8C78"}
    onBlur={e => e.target.style.borderColor = "transparent"}
    >{options.map(o => <option key={o} value={o}>{o || "—"}</option>)}</select>
  );
}

function InlineEdit({ value, onChange, type = "text" }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);
  useEffect(() => { setDraft(value); }, [value]);
  useEffect(() => { if (editing && ref.current) ref.current.focus(); }, [editing]);
  if (!editing) {
    return (
      <span onClick={() => setEditing(true)} style={{ cursor: "text", display: "block", minHeight: 20 }}>
        {type === "date" ? fmtDate(value) : (value || <span style={{ color: "#cbd5e1" }}>—</span>)}
      </span>
    );
  }
  return (
    <input ref={ref} type={type} value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => { onChange(draft); setEditing(false); }}
      onKeyDown={e => { if (e.key === "Enter") { onChange(draft); setEditing(false); } if (e.key === "Escape") setEditing(false); }}
      style={{ border: "1px solid #2D8C78", borderRadius: 6, padding: "3px 6px", fontSize: 12, fontFamily: "inherit", width: "100%", outline: "none", boxShadow: "0 0 0 2px rgba(45,140,120,0.12)" }}
    />
  );
}

function FunnelBar({ patients }) {
  const t = patients.length;
  if (!t) return null;
  const s = patients.filter(p => p.startedCare === "Y").length;
  const p1 = patients.filter(p => p.progress1 === "Y").length;
  const r = patients.filter(p => p.reassessment === "Y").length;
  const ic = patients.filter(p => p.inCare === "Y").length;
  const stages = [{ l: "IC", c: t }, { l: "Started", c: s }, { l: "Progress 1", c: p1 }, { l: "Reassessed", c: r }, { l: "In Care", c: ic }];
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 70, marginBottom: 8 }}>
      {stages.map((st, i) => {
        const pct = t > 0 ? st.c / t : 0;
        const h = Math.max(10, pct * 58);
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#2D8C78", marginBottom: 2, fontFamily: "'DM Mono', monospace" }}>{st.c}</div>
            <div style={{ width: "100%", height: h, borderRadius: "5px 5px 0 0", background: `rgba(45,140,120,${0.2 + pct * 0.8})`, transition: "height 0.4s ease" }} />
            <div style={{ fontSize: 9, color: "#94a3b8", marginTop: 3, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>{st.l}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Add Patient Drawer ── */
function CarePlanTemplatePreview({ template }) {
  if (!template) return null;

  return (
    <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #d9e5df", padding: 14, display: "grid", gap: 8 }}>
      <div>
        <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{template.name}</div>
        <div style={{ fontSize: 12, color: "#475569" }}>{formatCarePlanSummary(template)}</div>
      </div>
      {template.notes && <div style={{ fontSize: 12, color: "#64748b" }}>{template.notes}</div>}
      {(template.labels?.length > 0 || template.goals?.length > 0) && (
        <div style={{ display: "grid", gap: 6 }}>
          {template.labels?.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {template.labels.map(label => (
                <span key={label} style={{ background: "#ecfdf5", color: "#166534", borderRadius: 999, padding: "4px 9px", fontSize: 11, fontWeight: 700 }}>
                  {label}
                </span>
              ))}
            </div>
          )}
          {template.goals?.length > 0 && <div style={{ fontSize: 11, color: "#64748b" }}>Goals: {template.goals.join(", ")}</div>}
        </div>
      )}
    </div>
  );
}

function WorkflowStatusBadge({ status }) {
  const meta = getWorkflowStatusMeta(status);

  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      padding: "6px 10px",
      borderRadius: 999,
      background: meta.background,
      color: meta.tone,
      border: `1px solid ${meta.border}`,
      fontSize: 11,
      fontWeight: 700,
      whiteSpace: "nowrap",
    }}>
      {status}
    </span>
  );
}

function SectionProgressPills({ patient, compact = false }) {
  const sections = getPatientSectionSummaries(patient);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {sections.map(section => {
        const color = section.complete ? "#166534" : section.status === "in-progress" ? "#854d0e" : "#64748b";
        const background = section.complete ? "#dcfce7" : section.status === "in-progress" ? "#fef3c7" : "#f1f5f9";
        const border = section.complete ? "#bbf7d0" : section.status === "in-progress" ? "#fde68a" : "#e2e8f0";

        return (
          <span key={section.id} style={{
            padding: compact ? "4px 7px" : "5px 8px",
            borderRadius: 999,
            border: `1px solid ${border}`,
            background,
            color,
            fontSize: compact ? 10 : 11,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}>
            {section.title} {section.filledCount}/{section.totalCount}
          </span>
        );
      })}
    </div>
  );
}

function PatientHistoryList({ history }) {
  if (!history?.length) {
    return (
      <div style={{ background: "#f8faf9", borderRadius: 14, border: "1px dashed #d4ddd9", padding: 16, color: "#64748b", fontSize: 13 }}>
        No updates yet. Save the record to start the timeline.
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {history.slice(0, 10).map(entry => (
        <div key={entry.id} style={{ display: "grid", gridTemplateColumns: "132px minmax(0, 1fr)", gap: 12, alignItems: "start", padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", fontFamily: "'DM Mono', monospace" }}>{fmtDateTime(entry.at)}</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", marginBottom: 3 }}>{entry.message}</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>{entry.by}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AddPatientDrawer({ open, onClose, onSave, onResetWorkflow, patient, defaultMonth, defaultYear, clinicName, carePlanTemplates }) {
  const defaultDate = open ? `${defaultYear}-${String(defaultMonth + 1).padStart(2, "0")}-01` : "";
  const [form, setForm] = useState(() => normalizePatient(createNewPatientForm("")));
  const [currentStage, setCurrentStage] = useState(0);

  useEffect(() => {
    if (!open) return;

    if (patient) {
      const normalizedPatient = normalizePatient(patient);
      setForm(normalizedPatient);
      setCurrentStage(Math.max(0, getPatientStage(normalizedPatient).step - 1));
      return;
    }

    const now = new Date().toISOString();
    const draft = normalizePatient({
      ...createNewPatientForm(""),
      createdAt: now,
      updatedAt: now,
      workflowStatus: "Draft",
    });
    setForm(draft);
    setCurrentStage(0);
  }, [open, patient, defaultDate]);

  if (!open) return null;

  const set = (field, value) => setForm(prev => normalizePatient({ ...prev, [field]: value }));
  const setRofCarePlanTemplate = (templateId) => {
    setForm(prev => normalizePatient({
      ...prev,
      rofCarePlanTemplateId: templateId,
      assignedCarePlanTemplateId: prev.assignedCarePlanTemplateId || templateId,
    }));
  };
  const activeStage = PATIENT_STAGE_DEFINITIONS[currentStage];
  const sectionSummaries = getPatientSectionSummaries(form);
  const activeSection = sectionSummaries[currentStage];
  const completionSummary = getPatientCompletionSummary(form);
  const selectedRofTemplate = carePlanTemplates.find(template => template.id === form.rofCarePlanTemplateId);
  const selectedAssignedTemplate = carePlanTemplates.find(template => template.id === form.assignedCarePlanTemplateId);
  const canSave = Boolean(form.name.trim());
  const isEditing = Boolean(patient);
  const fs = { display: "flex", flexDirection: "column", gap: 4 };
  const ls = { fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" };
  const is = { padding: "10px 12px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 13, fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box", width: "100%" };
  const stagePanelStyle = { background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 14 };
  const handleClose = () => {
    setCurrentStage(0);
    onClose();
  };
  const saveRecord = (overrides = {}) => {
    if (!form.name.trim()) return;
    onSave(normalizePatient({
      ...form,
      ...overrides,
      name: form.name.trim(),
    }));
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", justifyContent: "flex-end", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)" }} onClick={handleClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 560, maxWidth: "96vw", background: "#f8faf9", height: "100%", overflowY: "auto", boxShadow: "-8px 0 40px rgba(0,0,0,0.15)", animation: "slideIn 0.25s ease" }}>
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div style={{ background: "linear-gradient(135deg, #1a3a32, #2D8C78)", padding: "24px 24px 20px", color: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>
                {clinicName} · {isEditing ? "Patient Workflow" : "New Patient Workflow"}
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "'Fraunces', serif", marginBottom: 8 }}>
                {isEditing ? form.name || "Patient Record" : "Create Patient Record"}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <WorkflowStatusBadge status={form.workflowStatus} />
                <span style={{ padding: "6px 10px", borderRadius: 999, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.16)", fontSize: 11, fontWeight: 700 }}>
                  {completionSummary.completedCount}/{completionSummary.totalCount} sections complete
                </span>
              </div>
            </div>
            <button onClick={handleClose} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", width: 36, height: 36, borderRadius: 10, fontSize: 18, cursor: "pointer" }}>✕</button>
          </div>
        </div>

        <div style={{ padding: 24, display: "grid", gap: 18 }}>
          <div style={{ background: "#fff", borderRadius: 18, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 12 }}>
              <div style={fs}>
                <label style={ls}>Patient Name</label>
                <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="Full name" style={is} />
              </div>
              <div style={fs}>
                <label style={ls}>Workflow Status</label>
                <select value={form.workflowStatus} onChange={e => set("workflowStatus", e.target.value)} style={is}>
                  {WORKFLOW_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
              </div>
              <div style={fs}>
                <label style={ls}>Follow-up Date</label>
                <input type="date" value={form.nextActionDate} onChange={e => set("nextActionDate", e.target.value)} style={is} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1.35fr 0.65fr", gap: 12 }}>
              <div style={fs}>
                <label style={ls}>Next Action / Follow-up</label>
                <input value={form.nextAction} onChange={e => set("nextAction", e.target.value)} placeholder="e.g. Confirm IC booking, chase ROF, review progress" style={is} />
              </div>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={ls}>Record</div>
                <div style={{ background: "#f8faf9", borderRadius: 12, border: "1px solid #edf2ef", padding: "10px 12px", fontSize: 12, color: "#475569", lineHeight: 1.5 }}>
                  Created {fmtDateTime(form.createdAt) || "just now"}<br />
                  Updated {fmtDateTime(form.updatedAt) || "not saved yet"}
                </div>
              </div>
            </div>
            {completionSummary.missingRequired.length > 0 && (
              <div style={{ background: "#fff7ed", borderRadius: 14, border: "1px solid #fdba74", padding: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9a3412", marginBottom: 6 }}>
                  Missing Required Workflow Fields
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {completionSummary.missingRequired.slice(0, 8).map(field => (
                    <span key={field} style={{ background: "#fff", border: "1px solid #fed7aa", borderRadius: 999, padding: "4px 8px", fontSize: 11, fontWeight: 700, color: "#9a3412" }}>
                      {field}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
            {sectionSummaries.map((section, index) => {
              const sectionColor = section.complete ? "#166534" : section.status === "in-progress" ? section.stage?.color ?? "#854d0e" : "#94a3b8";
              const sectionBackground = section.complete ? "#dcfce7" : index === currentStage ? section.stage?.background ?? "#fff" : "#fff";
              const sectionBorder = section.complete ? "#bbf7d0" : index === currentStage ? section.stage?.border ?? "#e2e8f0" : "#e2e8f0";

              return (
                <button
                  key={section.id}
                  onClick={() => setCurrentStage(index)}
                  style={{
                    background: sectionBackground,
                    border: `1px solid ${sectionBorder}`,
                    borderRadius: 14,
                    padding: "12px 10px",
                    display: "grid",
                    gap: 5,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: sectionColor }}>
                    {section.stage?.label || `Step ${index + 1}`}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{section.title}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>
                    {section.filledCount}/{section.totalCount} fields
                  </div>
                </button>
              );
            })}
          </div>

          <div style={stagePanelStyle}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: activeStage.color, marginBottom: 5 }}>
                {activeStage.label}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif", marginBottom: 6 }}>
                {activeStage.title}
              </div>
              <div style={{ color: "#475569", fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
                {activeStage.description}
              </div>
              {activeSection.missingRequired.length > 0 && (
                <div style={{ color: "#9a3412", fontSize: 12, fontWeight: 600 }}>
                  Missing required: {activeSection.missingRequired.join(", ")}
                </div>
              )}
            </div>

            {currentStage === 0 && (
              <>
                <div style={fs}><label style={ls}>IC Exam Date</label><input type="date" value={form.icDate} onChange={e => set("icDate", e.target.value)} style={is} /></div>
                <div style={fs}><label style={ls}>Price of IC Exam Offer</label><input type="number" min="0" value={form.icRofOffer} onChange={e => set("icRofOffer", e.target.value === "" ? "" : Number(e.target.value))} style={is} /></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={fs}>
                    <label style={ls}>Referral Source</label>
                    <select value={form.referralSource} onChange={e => set("referralSource", e.target.value)} style={is}>
                      {REFERRAL_SOURCE_OPTIONS.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                  <div style={fs}>
                    <label style={ls}>Area of Complaint</label>
                    <select value={form.complaintArea} onChange={e => set("complaintArea", e.target.value)} style={is}>
                      {COMPLAINT_AREA_OPTIONS.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                </div>
              </>
            )}

            {currentStage === 1 && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={fs}><label style={ls}>ROF Date</label><input type="date" value={form.rofDate} onChange={e => set("rofDate", e.target.value)} style={is} /></div>
                  <div style={fs}>
                    <label style={ls}>Started Care</label>
                    <select value={form.startedCare} onChange={e => set("startedCare", e.target.value)} style={is}>
                      {YES_NO.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                </div>
                <div style={fs}>
                  <label style={ls}>Care Plan Template</label>
                  <select value={form.rofCarePlanTemplateId} onChange={e => setRofCarePlanTemplate(e.target.value)} style={is}>
                    <option value="">No template assigned</option>
                    {carePlanTemplates.map(template => (
                      <option key={template.id} value={template.id}>{template.name}</option>
                    ))}
                  </select>
                </div>
                <CarePlanTemplatePreview template={selectedRofTemplate} />
                <div style={fs}>
                  <label style={ls}>Payment Type</label>
                  <select value={form.paymentType} onChange={e => set("paymentType", e.target.value)} style={is}>
                    {PAYMENT_OPTIONS.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                  </select>
                </div>
                <div style={fs}>
                  <label style={ls}>ROF Notes</label>
                  <textarea value={form.rofNotes} onChange={e => set("rofNotes", e.target.value)} rows={4} placeholder="Key notes from the report of findings." style={{ ...is, resize: "vertical" }} />
                </div>
              </>
            )}

            {currentStage === 2 && (
              <>
                <div style={fs}><label style={ls}>Point of Care</label><input value={form.pointOfCare} onChange={e => set("pointOfCare", e.target.value)} placeholder="e.g. 3/24, In care, Stopped at ROF" style={is} /></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div style={fs}>
                    <label style={ls}>In Care</label>
                    <select value={form.inCare} onChange={e => set("inCare", e.target.value)} style={is}>
                      {YES_NO.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                  <div style={fs}>
                    <label style={ls}>Progress 1</label>
                    <select value={form.progress1} onChange={e => set("progress1", e.target.value)} style={is}>
                      {YES_NO.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                  <div style={fs}>
                    <label style={ls}>Reassessment</label>
                    <select value={form.reassessment} onChange={e => set("reassessment", e.target.value)} style={is}>
                      {YES_NO.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                </div>
                <div style={fs}>
                  <label style={ls}>Assigned Care Plan</label>
                  <select value={form.assignedCarePlanTemplateId} onChange={e => set("assignedCarePlanTemplateId", e.target.value)} style={is}>
                    <option value="">No template assigned</option>
                    {carePlanTemplates.map(template => (
                      <option key={template.id} value={template.id}>{template.name}</option>
                    ))}
                  </select>
                </div>
                <CarePlanTemplatePreview template={selectedAssignedTemplate} />
                <div style={fs}>
                  <label style={ls}>Status Notes</label>
                  <textarea value={form.statusNotes} onChange={e => set("statusNotes", e.target.value)} rows={4} placeholder="Notes about the patient's active care status." style={{ ...is, resize: "vertical" }} />
                </div>
              </>
            )}

            {currentStage === 3 && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div style={fs}>
                    <label style={ls}>Outcome Status</label>
                    <select value={form.outcomeStatus} onChange={e => set("outcomeStatus", e.target.value)} style={is}>
                      {OUTCOME_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                  <div style={fs}>
                    <label style={ls}>Completed or Dropped Off</label>
                    <select value={form.completionStatus} onChange={e => set("completionStatus", e.target.value)} style={is}>
                      {COMPLETION_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option || "—"}</option>)}
                    </select>
                  </div>
                </div>
                <div style={fs}>
                  <label style={ls}>Reason for Discharge or Drop-off</label>
                  <textarea value={form.dischargeReason} onChange={e => set("dischargeReason", e.target.value)} rows={4} placeholder="Reason for completion, discharge, or drop-off." style={{ ...is, resize: "vertical" }} />
                </div>
                <div style={fs}><label style={ls}>Discharge Date</label><input type="date" value={form.dischargeDate} onChange={e => set("dischargeDate", e.target.value)} style={is} /></div>
              </>
            )}
          </div>

          <div style={{ background: "#fff", borderRadius: 18, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#64748b", marginBottom: 5 }}>Timeline</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif" }}>Record History</div>
            </div>
            <PatientHistoryList history={form.history} />
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            {isEditing && (
              <button onClick={() => onResetWorkflow(form.id)} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #fdba74", background: "#fff7ed", color: "#9a3412", fontWeight: 700, cursor: "pointer" }}>
                Reset Workflow
              </button>
            )}
            {currentStage > 0 && (
              <button onClick={() => setCurrentStage(stage => Math.max(0, stage - 1))} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #d4ddd9", background: "#fff", color: "#475569", fontWeight: 700, cursor: "pointer" }}>
                Back
              </button>
            )}
            <button onClick={() => saveRecord({ workflowStatus: "Draft" })} disabled={!canSave} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #d4ddd9", background: "#fff", color: canSave ? "#0f172a" : "#94a3b8", fontWeight: 700, cursor: canSave ? "pointer" : "default" }}>
              Save Draft
            </button>
            {currentStage < PATIENT_STAGE_DEFINITIONS.length - 1 && (
              <button onClick={() => setCurrentStage(stage => Math.min(PATIENT_STAGE_DEFINITIONS.length - 1, stage + 1))} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid #d4ddd9", background: "#fff", color: "#0f172a", fontWeight: 700, cursor: "pointer" }}>
                Next Section
              </button>
            )}
            <button onClick={() => saveRecord()} disabled={!canSave} style={{
              flex: 1,
              padding: "14px 24px",
              borderRadius: 12,
              border: "none",
              background: canSave ? "linear-gradient(135deg, #2D8C78, #34a891)" : "#cbd5e1",
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              cursor: canSave ? "pointer" : "default",
              fontFamily: "'Outfit', sans-serif",
              boxShadow: canSave ? "0 4px 16px rgba(45,140,120,0.25)" : "none",
            }}>
              {isEditing ? "Save & Close" : "Create Record"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CarePlanTemplatesSection({ carePlanTemplates, onAddCarePlanTemplate, onEditCarePlanTemplate, onDeleteCarePlanTemplate }) {
  const [editingTemplateId, setEditingTemplateId] = useState(null);
  const [draft, setDraft] = useState(() => createTemplateDraft(null));
  const inputStyle = { padding: "10px 12px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 13, fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box", width: "100%" };
  const labelStyle = { fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 };
  const templatePreview = {
    frequency: { timesPerInterval: Math.max(1, Number(draft.timesPerInterval) || 1), intervalUnit: draft.intervalUnit },
    duration: { value: Math.max(1, Number(draft.durationValue) || 1), unit: draft.durationUnit },
    visitCount: draft.visitCount ? Math.max(1, Number(draft.visitCount) || 1) : null,
  };
  const previewVisitCount = templatePreview.visitCount ?? estimateVisitCount(templatePreview);

  const resetDraft = () => {
    setEditingTemplateId(null);
    setDraft(createTemplateDraft(null));
  };

  const saveTemplate = () => {
    if (!draft.name.trim()) return;

    const template = {
      id: editingTemplateId ?? `care-plan-${Date.now()}`,
      name: draft.name.trim(),
      frequency: {
        timesPerInterval: Math.max(1, Number(draft.timesPerInterval) || 1),
        intervalUnit: draft.intervalUnit,
      },
      duration: {
        value: Math.max(1, Number(draft.durationValue) || 1),
        unit: draft.durationUnit,
      },
      visitCount: draft.visitCount ? Math.max(1, Number(draft.visitCount) || 1) : estimateVisitCount(templatePreview),
      notes: draft.notes.trim(),
      goals: parseCommaList(draft.goals),
      labels: parseCommaList(draft.labels),
    };

    if (editingTemplateId) {
      onEditCarePlanTemplate(editingTemplateId, template);
    } else {
      onAddCarePlanTemplate(template);
    }

    resetDraft();
  };

  const startEdit = (template) => {
    setEditingTemplateId(template.id);
    setDraft(createTemplateDraft(template));
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 6 }}>
          Care Plan Library
        </div>
        <div style={{ color: "#475569", fontSize: 14 }}>
          Templates are managed here once and can then be assigned to any patient in the app.
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Saved Templates</div>
        {carePlanTemplates.length > 0 ? carePlanTemplates.map(template => (
          <div key={template.id} style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 16, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a", marginBottom: 4 }}>{template.name}</div>
                <div style={{ fontSize: 12, color: "#475569" }}>{formatCarePlanSummary(template)}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => startEdit(template)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: "#64748b", cursor: "pointer", fontWeight: 700 }}>Edit</button>
                <button onClick={() => { onDeleteCarePlanTemplate(template.id); if (editingTemplateId === template.id) resetDraft(); }} style={{ background: "none", border: "1px solid #fecaca", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: "#dc2626", cursor: "pointer", fontWeight: 700 }}>Delete</button>
              </div>
            </div>
            {template.notes && <div style={{ fontSize: 13, color: "#64748b" }}>{template.notes}</div>}
            {(template.labels?.length > 0 || template.goals?.length > 0) && (
              <div style={{ display: "grid", gap: 8 }}>
                {template.labels?.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {template.labels.map(label => (
                      <span key={label} style={{ padding: "4px 9px", borderRadius: 999, background: "#ecfdf5", color: "#166534", fontSize: 11, fontWeight: 700 }}>{label}</span>
                    ))}
                  </div>
                )}
                {template.goals?.length > 0 && <div style={{ fontSize: 12, color: "#64748b" }}>Goals: {template.goals.join(", ")}</div>}
              </div>
            )}
          </div>
        )) : (
          <div style={{ background: "#fff", borderRadius: 14, border: "1px dashed #d4ddd9", padding: 18, color: "#64748b", fontSize: 14 }}>
            No care plan templates saved yet.
          </div>
        )}
      </div>

      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 14 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>
            {editingTemplateId ? "Edit Template" : "Create Template"}
          </div>
          <div style={{ fontSize: 14, color: "#475569" }}>
            Build flexible templates with frequency, duration, notes, visit counts, goals, and labels.
          </div>
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={labelStyle}>Template Name</label>
            <input value={draft.name} onChange={e => setDraft(prev => ({ ...prev, name: e.target.value }))} placeholder="e.g. Corrective 3 Months" style={inputStyle} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Times</label>
              <input type="number" min="1" value={draft.timesPerInterval} onChange={e => setDraft(prev => ({ ...prev, timesPerInterval: e.target.value }))} style={inputStyle} />
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Per</label>
              <select value={draft.intervalUnit} onChange={e => setDraft(prev => ({ ...prev, intervalUnit: e.target.value }))} style={inputStyle}>
                {FREQUENCY_INTERVAL_OPTIONS.map(unit => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Duration</label>
              <input type="number" min="1" value={draft.durationValue} onChange={e => setDraft(prev => ({ ...prev, durationValue: e.target.value }))} style={inputStyle} />
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Unit</label>
              <select value={draft.durationUnit} onChange={e => setDraft(prev => ({ ...prev, durationUnit: e.target.value }))} style={inputStyle}>
                {DURATION_UNIT_OPTIONS.map(unit => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Visit Count</label>
              <input type="number" min="1" value={draft.visitCount} onChange={e => setDraft(prev => ({ ...prev, visitCount: e.target.value }))} placeholder={previewVisitCount ? String(previewVisitCount) : "Optional"} style={inputStyle} />
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Summary</label>
              <div style={{ ...inputStyle, background: "#f8faf9", color: "#475569" }}>{formatCarePlanSummary(templatePreview)}</div>
            </div>
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={labelStyle}>Notes</label>
            <textarea value={draft.notes} onChange={e => setDraft(prev => ({ ...prev, notes: e.target.value }))} rows={3} placeholder="Optional notes about when or why this plan is used." style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Goals</label>
              <input value={draft.goals} onChange={e => setDraft(prev => ({ ...prev, goals: e.target.value }))} placeholder="Pain relief, mobility, posture" style={inputStyle} />
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Labels</label>
              <input value={draft.labels} onChange={e => setDraft(prev => ({ ...prev, labels: e.target.value }))} placeholder="Acute, Standard, Wellness" style={inputStyle} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={saveTemplate} disabled={!draft.name.trim()} style={{ flex: 1, padding: "11px 14px", borderRadius: 10, border: "none", background: !draft.name.trim() ? "#cbd5e1" : "#2D8C78", color: "#fff", fontWeight: 700, cursor: !draft.name.trim() ? "default" : "pointer" }}>
              {editingTemplateId ? "Save Template" : "Create Template"}
            </button>
            <button onClick={resetDraft} style={{ padding: "11px 14px", borderRadius: 10, border: "1px solid #d4ddd9", background: "#fff", color: "#475569", fontWeight: 700, cursor: "pointer" }}>
              {editingTemplateId ? "Cancel" : "Reset"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function milestoneStateMeta(state) {
  switch (state) {
    case "complete":
      return { label: "Complete", color: "#166534", background: "#dcfce7", border: "#bbf7d0" };
    case "due-now":
      return { label: "Due Now", color: "#991b1b", background: "#fee2e2", border: "#fecaca" };
    case "due-soon":
      return { label: "Due Soon", color: "#9a3412", background: "#ffedd5", border: "#fdba74" };
    case "needs-care-plan":
      return { label: "Needs Plan", color: "#475569", background: "#e2e8f0", border: "#cbd5e1" };
    default:
      return { label: "Tracking", color: "#0f766e", background: "#ccfbf1", border: "#99f6e4" };
  }
}

function MilestoneProgressCell({ patient, milestoneRules, onToggleMilestoneCompletion }) {
  const milestones = getMilestoneProgressItems(patient, milestoneRules);

  if (milestones.length === 0) {
    return (
      <div style={{ fontSize: 11, color: "#94a3b8" }}>
        No milestones linked
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {milestones.map(item => {
        const state = milestoneStateMeta(item.state);
        const progressLabel = item.targetVisit
          ? `Target visit ${item.targetVisit}${item.visitCount ? ` of ${item.visitCount}` : ""}`
          : "Assign a care plan to calculate";
        const visitLabel = item.currentVisit !== null
          ? `Current visit ${item.currentVisit}`
          : "Current visit not logged";

        return (
          <div key={item.rule.id} style={{ background: "#f8faf9", borderRadius: 12, border: "1px solid #edf2ef", padding: "9px 10px", display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>{item.rule.name}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>{progressLabel}</div>
              </div>
              <span style={{ padding: "4px 8px", borderRadius: 999, background: state.background, color: state.color, border: `1px solid ${state.border}`, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>
                {state.label}
              </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  {visitLabel}
                  {item.targetVisit !== null && item.rule.dueSoonVisits > 0 && item.state !== "complete" ? ` · ${item.rule.dueSoonVisits} visit warning` : ""}
                </div>
                <button
                  onClick={() => onToggleMilestoneCompletion(patient.id, item.rule, !item.completion?.completed)}
                  style={{
                    padding: "5px 9px",
                  borderRadius: 8,
                  border: item.completion?.completed ? "1px solid #bbf7d0" : "1px solid #d4ddd9",
                  background: item.completion?.completed ? "#ecfdf5" : "#fff",
                  color: item.completion?.completed ? "#166534" : "#475569",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {item.completion?.completed ? "Undo" : "Mark Complete"}
                </button>
              </div>
            </div>
          );
      })}
    </div>
  );
}

function TrackerMilestonesSection({
  milestoneRules,
  carePlanTemplates,
  onAddMilestoneRule,
  onEditMilestoneRule,
  onDeleteMilestoneRule,
  onToggleMilestoneRule,
  onMoveMilestoneRule,
}) {
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [draft, setDraft] = useState(() => createMilestoneRuleDraft(null));
  const inputStyle = { padding: "10px 12px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 13, fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box", width: "100%" };
  const labelStyle = { fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 };

  const resetDraft = () => {
    setEditingRuleId(null);
    setDraft(createMilestoneRuleDraft(null));
  };

  const toggleCarePlanLink = (templateId) => {
    setDraft(prev => ({
      ...prev,
      carePlanTemplateIds: prev.carePlanTemplateIds.includes(templateId)
        ? prev.carePlanTemplateIds.filter(id => id !== templateId)
        : [...prev.carePlanTemplateIds, templateId],
    }));
  };

  const saveRule = () => {
    if (!draft.name.trim()) return;
    if (!draft.applyToAllCarePlans && draft.carePlanTemplateIds.length === 0) return;

    const rule = normalizeMilestoneRule({
      id: editingRuleId ?? `milestone-${Date.now()}`,
      name: draft.name,
      enabled: draft.enabled,
      targetType: draft.targetType,
      fixedVisit: draft.targetType === "fixed_visit" ? draft.fixedVisit : null,
      percentage: draft.targetType === "percentage" ? draft.percentage : null,
      dueSoonVisits: draft.dueSoonVisits,
      applyToAllCarePlans: draft.applyToAllCarePlans,
      carePlanTemplateIds: draft.applyToAllCarePlans ? [] : draft.carePlanTemplateIds,
    });

    if (editingRuleId) {
      onEditMilestoneRule(editingRuleId, rule);
    } else {
      onAddMilestoneRule(rule);
    }

    resetDraft();
  };

  const startEdit = (rule) => {
    setEditingRuleId(rule.id);
    setDraft(createMilestoneRuleDraft(rule));
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 6 }}>
          Tracker Settings
        </div>
        <div style={{ color: "#475569", fontSize: 14 }}>
          Configure reusable tracker milestones that automatically calculate from care plan length. By default, Progress 1 is set to the plan midpoint and Reassessment is set to the plan end.
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em" }}>Milestone Rules</div>
        {milestoneRules.length > 0 ? milestoneRules.map((rule, index) => (
          <div key={rule.id} style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 16, display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
              <div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>{rule.name}</div>
                  <span style={{ padding: "4px 8px", borderRadius: 999, background: rule.enabled ? "#dcfce7" : "#e2e8f0", color: rule.enabled ? "#166534" : "#475569", fontSize: 10, fontWeight: 700 }}>
                    {rule.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#475569" }}>{formatMilestoneRuleSummary(rule, carePlanTemplates)}</div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                <button onClick={() => onMoveMilestoneRule(rule.id, -1)} disabled={index === 0} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: index === 0 ? "#cbd5e1" : "#64748b", cursor: index === 0 ? "default" : "pointer", fontWeight: 700 }}>Up</button>
                <button onClick={() => onMoveMilestoneRule(rule.id, 1)} disabled={index === milestoneRules.length - 1} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: index === milestoneRules.length - 1 ? "#cbd5e1" : "#64748b", cursor: index === milestoneRules.length - 1 ? "default" : "pointer", fontWeight: 700 }}>Down</button>
                <button onClick={() => onToggleMilestoneRule(rule.id)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: "#64748b", cursor: "pointer", fontWeight: 700 }}>{rule.enabled ? "Disable" : "Enable"}</button>
                <button onClick={() => startEdit(rule)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: "#64748b", cursor: "pointer", fontWeight: 700 }}>Edit</button>
                {!rule.fieldKey && (
                  <button onClick={() => { onDeleteMilestoneRule(rule.id); if (editingRuleId === rule.id) resetDraft(); }} style={{ background: "none", border: "1px solid #fecaca", borderRadius: 8, padding: "6px 10px", fontSize: 11, color: "#dc2626", cursor: "pointer", fontWeight: 700 }}>Delete</button>
                )}
              </div>
            </div>
          </div>
        )) : (
          <div style={{ background: "#fff", borderRadius: 14, border: "1px dashed #d4ddd9", padding: 18, color: "#64748b", fontSize: 14 }}>
            No milestone rules saved yet.
          </div>
        )}
      </div>

      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 14 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>
            {editingRuleId ? "Edit Rule" : "Create Rule"}
          </div>
          <div style={{ fontSize: 14, color: "#475569" }}>
            Choose a milestone basis, link it to care plans, and decide how early it should be flagged.
          </div>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={labelStyle}>Milestone Name</label>
            <input value={draft.name} onChange={e => setDraft(prev => ({ ...prev, name: e.target.value }))} placeholder="e.g. Progress 2" style={inputStyle} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Basis</label>
              <select value={draft.targetType} onChange={e => setDraft(prev => ({ ...prev, targetType: e.target.value }))} style={inputStyle}>
                {MILESTONE_TARGET_TYPE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            {draft.targetType === "fixed_visit" && (
              <div style={{ display: "grid", gap: 4 }}>
                <label style={labelStyle}>Visit Number</label>
                <input type="number" min="1" value={draft.fixedVisit} onChange={e => setDraft(prev => ({ ...prev, fixedVisit: e.target.value }))} style={inputStyle} />
              </div>
            )}
            {draft.targetType === "percentage" && (
              <div style={{ display: "grid", gap: 4 }}>
                <label style={labelStyle}>Percentage</label>
                <input type="number" min="1" max="100" value={draft.percentage} onChange={e => setDraft(prev => ({ ...prev, percentage: e.target.value }))} style={inputStyle} />
              </div>
            )}
            <div style={{ display: "grid", gap: 4 }}>
              <label style={labelStyle}>Due Soon Threshold</label>
              <input type="number" min="0" value={draft.dueSoonVisits} onChange={e => setDraft(prev => ({ ...prev, dueSoonVisits: e.target.value }))} placeholder="Visits before target" style={inputStyle} />
            </div>
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <label style={labelStyle}>Care Plan Links</label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569" }}>
              <input type="checkbox" checked={draft.applyToAllCarePlans} onChange={e => setDraft(prev => ({ ...prev, applyToAllCarePlans: e.target.checked }))} />
              Apply to all care plans
            </label>
            {!draft.applyToAllCarePlans && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {carePlanTemplates.length > 0 ? carePlanTemplates.map(template => {
                  const selected = draft.carePlanTemplateIds.includes(template.id);
                  return (
                    <button
                      key={template.id}
                      onClick={() => toggleCarePlanLink(template.id)}
                      style={{
                        padding: "7px 10px",
                        borderRadius: 999,
                        border: selected ? "1px solid #2D8C78" : "1px solid #d4ddd9",
                        background: selected ? "#ecfdf5" : "#fff",
                        color: selected ? "#166534" : "#475569",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {template.name}
                    </button>
                  );
                }) : (
                  <div style={{ color: "#94a3b8", fontSize: 13 }}>Create a care plan template first.</div>
                )}
              </div>
            )}
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569" }}>
            <input type="checkbox" checked={draft.enabled} onChange={e => setDraft(prev => ({ ...prev, enabled: e.target.checked }))} />
            Enable this milestone
          </label>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={saveRule}
              disabled={!draft.name.trim() || (!draft.applyToAllCarePlans && draft.carePlanTemplateIds.length === 0)}
              style={{ flex: 1, padding: "11px 14px", borderRadius: 10, border: "none", background: !draft.name.trim() || (!draft.applyToAllCarePlans && draft.carePlanTemplateIds.length === 0) ? "#cbd5e1" : "#2D8C78", color: "#fff", fontWeight: 700, cursor: !draft.name.trim() || (!draft.applyToAllCarePlans && draft.carePlanTemplateIds.length === 0) ? "default" : "pointer" }}
            >
              {editingRuleId ? "Save Rule" : "Create Rule"}
            </button>
            <button onClick={resetDraft} style={{ padding: "11px 14px", borderRadius: 10, border: "1px solid #d4ddd9", background: "#fff", color: "#475569", fontWeight: 700, cursor: "pointer" }}>
              {editingRuleId ? "Cancel" : "Reset"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Settings Panel ── */
function SettingsPanel({
  open,
  onClose,
  clinics,
  onAddClinic,
  onEditClinic,
  onDeleteClinic,
  activeClinicId,
  carePlanTemplates,
  milestoneRules,
  onAddCarePlanTemplate,
  onEditCarePlanTemplate,
  onDeleteCarePlanTemplate,
  onAddMilestoneRule,
  onEditMilestoneRule,
  onDeleteMilestoneRule,
  onToggleMilestoneRule,
  onMoveMilestoneRule,
}) {
  const [activeSection, setActiveSection] = useState("practitioners");
  const [newName, setNewName] = useState("");
  const [newClinic, setNewClinic] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editClinic, setEditClinic] = useState("");

  const COLORS = ["#2D8C78", "#6366f1", "#dc2626", "#ca8a04", "#0891b2", "#db2777", "#ea580c", "#4f46e5"];
  const is = { padding: "10px 12px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 13, fontFamily: "'Outfit', sans-serif", outline: "none", boxSizing: "border-box", width: "100%" };

  const handleAdd = () => {
    if (!newName.trim()) return;
    onAddClinic({ name: newName.trim(), clinic: newClinic.trim() || APP_NAME, color: COLORS[clinics.length % COLORS.length] });
    setNewName("");
    setNewClinic("");
  };

  const startEdit = (clinic) => {
    setEditingId(clinic.id);
    setEditName(clinic.name);
    setEditClinic(clinic.clinic);
  };

  const saveEdit = (id) => {
    onEditClinic(id, { name: editName.trim(), clinic: editClinic.trim() });
    setEditingId(null);
  };

  if (!open) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", justifyContent: "flex-end", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 520, maxWidth: "94vw", background: "#f8faf9", height: "100%", overflowY: "auto", boxShadow: "-8px 0 40px rgba(0,0,0,0.15)", animation: "slideIn 0.25s ease" }}>
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div style={{ background: "linear-gradient(135deg, #1a3a32, #2D8C78)", padding: "24px 24px 20px", color: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Settings</div>
              <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Fraunces', serif" }}>Manage Practice Library</div>
            </div>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", width: 36, height: 36, borderRadius: 10, fontSize: 18, cursor: "pointer" }}>✕</button>
          </div>
        </div>

        <div style={{ padding: 24, display: "grid", gap: 18 }}>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              { id: "practitioners", label: "Practitioners" },
              { id: "care-plans", label: "Care Plan Templates" },
              { id: "tracker-settings", label: "Tracker Settings" },
            ].map(section => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                style={{
                  padding: "10px 14px",
                  borderRadius: 999,
                  border: activeSection === section.id ? "none" : "1px solid #d4ddd9",
                  background: activeSection === section.id ? "#2D8C78" : "#fff",
                  color: activeSection === section.id ? "#fff" : "#475569",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {section.label}
              </button>
            ))}
          </div>

          {activeSection === "practitioners" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Your Practitioners</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {clinics.map(c => (
                    <div key={c.id} style={{ background: "#fff", borderRadius: 12, border: activeClinicId === c.id ? `2px solid ${c.color}` : "1px solid #e2e8f0", padding: 16, transition: "all 0.2s" }}>
                      {editingId === c.id ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                          <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Practitioner name" style={is} />
                          <input value={editClinic} onChange={e => setEditClinic(e.target.value)} placeholder="Clinic name" style={is} />
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => saveEdit(c.id)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "none", background: "#2D8C78", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Save</button>
                            <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: "8px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, background: c.color, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 14, fontFamily: "'Fraunces', serif" }}>
                              {c.name.charAt(0)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{c.name}</div>
                              <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>{c.clinic}</div>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => startEdit(c)} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 8, padding: "5px 10px", fontSize: 11, color: "#64748b", cursor: "pointer", fontWeight: 600 }}>Edit</button>
                            {clinics.length > 1 && (
                              <button onClick={() => onDeleteClinic(c.id)} style={{ background: "none", border: "1px solid #fecaca", borderRadius: 8, padding: "5px 10px", fontSize: 11, color: "#dc2626", cursor: "pointer", fontWeight: 600 }}>Remove</button>
                            )}
                          </div>
                        </div>
                      )}
                      <div style={{ marginTop: 8, fontSize: 11, color: "#94a3b8" }}>
                        {countActivePatients(c.patients)} active patient{countActivePatients(c.patients) !== 1 ? "s" : ""}
                        {countActivePatients(c.patients) !== c.patients.length ? ` · ${c.patients.length - countActivePatients(c.patients)} archived` : ""}
                        {activeClinicId === c.id ? " · Active workspace" : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Add New Practitioner</div>
                <div style={{ background: "#fff", borderRadius: 12, border: "1px dashed #d4ddd9", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                  <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Practitioner name (e.g. Briar)" style={is} />
                  <input value={newClinic} onChange={e => setNewClinic(e.target.value)} placeholder={`Clinic name (e.g. ${APP_NAME})`} style={is} />
                  <button onClick={handleAdd} disabled={!newName.trim()} style={{ padding: "10px", borderRadius: 10, border: "none", background: !newName.trim() ? "#cbd5e1" : "#2D8C78", color: "#fff", fontSize: 13, fontWeight: 600, cursor: !newName.trim() ? "default" : "pointer" }}>+ Add Practitioner</button>
                </div>
              </div>
            </div>
          )}

          {activeSection === "care-plans" && (
            <CarePlanTemplatesSection
              carePlanTemplates={carePlanTemplates}
              onAddCarePlanTemplate={onAddCarePlanTemplate}
              onEditCarePlanTemplate={onEditCarePlanTemplate}
              onDeleteCarePlanTemplate={onDeleteCarePlanTemplate}
            />
          )}

          {activeSection === "tracker-settings" && (
            <TrackerMilestonesSection
              milestoneRules={milestoneRules}
              carePlanTemplates={carePlanTemplates}
              onAddMilestoneRule={onAddMilestoneRule}
              onEditMilestoneRule={onEditMilestoneRule}
              onDeleteMilestoneRule={onDeleteMilestoneRule}
              onToggleMilestoneRule={onToggleMilestoneRule}
              onMoveMilestoneRule={onMoveMilestoneRule}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function DashboardPage({
  activeClinic,
  clinics,
  patients,
  monthlySummary,
  selectedYear,
  stats,
  carePlanTemplateCount,
  deletedPatientCount,
  onOpenTracker,
  onOpenPipeline,
  onOpenArchive,
  onAddPatient,
  onOpenSettings,
}) {
  const recentPatients = [...patients]
    .sort((a, b) => getPatientAnchorDate(b) - getPatientAnchorDate(a))
    .slice(0, 5);
  const maxMonthCount = monthlySummary.reduce((max, month) => Math.max(max, month.count), 0);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.8fr) minmax(280px, 1fr)", gap: 16 }}>
        <div style={{
          background: `linear-gradient(145deg, ${activeClinic?.color ?? "#2D8C78"} 0%, #153a33 100%)`,
          borderRadius: 24,
          padding: 28,
          color: "#fff",
          boxShadow: "0 20px 50px rgba(17, 24, 39, 0.15)",
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(255,255,255,0.66)", marginBottom: 10 }}>
            Dashboard
          </div>
          <div style={{ fontSize: 42, lineHeight: 0.95, fontWeight: 700, fontFamily: "'Fraunces', serif", marginBottom: 12 }}>
            {APP_NAME}
          </div>
          <div style={{ maxWidth: 540, fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,0.84)", marginBottom: 22 }}>
            Monitor practitioner performance, track patient starts, and jump into the live tracker when you need to update records.
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button onClick={onOpenPipeline} style={{
              padding: "12px 18px",
              borderRadius: 12,
              border: "none",
              background: "#fff",
              color: activeClinic?.color ?? "#2D8C78",
              fontWeight: 700,
              cursor: "pointer",
            }}>
              Open Pipeline
            </button>
            <button onClick={onOpenTracker} style={{
              padding: "12px 18px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.28)",
              background: "rgba(255,255,255,0.08)",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}>
              Open Tracker
            </button>
            <button onClick={onAddPatient} style={{
              padding: "12px 18px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.28)",
              background: "rgba(255,255,255,0.08)",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}>
              Add Patient
            </button>
          </div>
        </div>

        <div style={{ background: "#fff", borderRadius: 24, padding: 24, border: "1px solid #e5ece8", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)" }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#64748b", marginBottom: 12 }}>
            Active Workspace
          </div>
          <div style={{ fontSize: 28, lineHeight: 1, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif", marginBottom: 8 }}>
            {activeClinic?.name ?? APP_NAME}
          </div>
          <div style={{ color: "#475569", marginBottom: 18 }}>
            {activeClinic?.clinic || APP_NAME}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { label: "Practitioners", value: clinics.length },
              { label: "Care Plans", value: carePlanTemplateCount },
              { label: "Patients", value: stats.total },
              { label: "Tracked Year", value: selectedYear },
            ].map(item => (
              <div key={item.label} style={{ background: "#f8faf9", borderRadius: 14, padding: "14px 14px 12px", border: "1px solid #edf2ef" }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 6 }}>
                  {item.label}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: activeClinic?.color ?? "#2D8C78", fontFamily: "'Fraunces', serif" }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
        <StatCard icon="👥" label="Patients" value={stats.total} accent={activeClinic?.color ?? "#2D8C78"} />
        <StatCard icon="🚀" label="Started Care" value={stats.started} sub={`${stats.conv}% conversion`} accent="#16a34a" />
        <StatCard icon="🔄" label="Reassessed" value={stats.reassessed} sub={`${stats.p1} reached Progress 1`} accent="#7c3aed" />
        <StatCard icon="✅" label="In Care" value={stats.inCare} sub={`${stats.ret}% retention`} accent="#0891b2" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)", gap: 16 }}>
        <div style={{ background: "#fff", borderRadius: 22, padding: 22, border: "1px solid #e5ece8", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#64748b", marginBottom: 5 }}>
                Recent Patients
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif" }}>
                Latest activity
              </div>
            </div>
            <button onClick={onOpenTracker} style={{ background: "none", border: "none", color: activeClinic?.color ?? "#2D8C78", fontWeight: 700, cursor: "pointer" }}>
              Open tracker
            </button>
          </div>

          {recentPatients.length > 0 ? (
            <div style={{ display: "grid", gap: 10 }}>
              {recentPatients.map(patient => {
                const stage = getPatientStage(patient);

                return (
                  <div key={patient.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderRadius: 16, background: "#f8faf9", border: "1px solid #edf2ef" }}>
                    <div>
                      <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{patient.name}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        {(fmtDate(patient.icDate) || fmtDate(patient.createdAt) || "No date")} · {patient.workflowStatus} · {patient.nextAction || patient.carePlan?.templateName || "No next action"}
                      </div>
                    </div>
                    <span style={{
                      padding: "6px 10px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      color: stage.color,
                      background: stage.background,
                      border: `1px solid ${stage.border}`,
                    }}>
                      {stage.title}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: "28px 18px", borderRadius: 18, background: "#f8faf9", border: "1px dashed #d4ddd9", textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>🗂</div>
              <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>No patients yet</div>
              <div style={{ color: "#64748b", fontSize: 14, marginBottom: 14 }}>
                Start fresh by adding the first patient record for {activeClinic?.name ?? APP_NAME}.
              </div>
              <button onClick={onAddPatient} style={{
                padding: "10px 16px",
                borderRadius: 12,
                border: "none",
                background: activeClinic?.color ?? "#2D8C78",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}>
                Add first patient
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ background: "#fff", borderRadius: 22, padding: 22, border: "1px solid #e5ece8", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#64748b", marginBottom: 5 }}>
              Year Snapshot
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif", marginBottom: 14 }}>
              {selectedYear}
            </div>
            {monthlySummary.some(month => month.count > 0) ? (
              <div style={{ display: "grid", gap: 10 }}>
                {monthlySummary.filter(month => month.count > 0).map(month => (
                  <div key={month.label} style={{ display: "grid", gridTemplateColumns: "34px minmax(0, 1fr) 28px", gap: 10, alignItems: "center" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>{month.label}</div>
                    <div style={{ height: 10, borderRadius: 999, background: "#e7eeea", overflow: "hidden" }}>
                      <div style={{
                        width: `${maxMonthCount ? Math.max(10, (month.count / maxMonthCount) * 100) : 0}%`,
                        height: "100%",
                        borderRadius: 999,
                        background: `linear-gradient(90deg, ${activeClinic?.color ?? "#2D8C78"}, #77c8b9)`,
                      }} />
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", textAlign: "right" }}>{month.count}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ borderRadius: 16, background: "#f8faf9", border: "1px dashed #d4ddd9", padding: 18, color: "#64748b", fontSize: 14 }}>
                No monthly data yet for {selectedYear}.
              </div>
            )}
          </div>

          <div style={{ background: "#fff", borderRadius: 22, padding: 22, border: "1px solid #e5ece8", boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#64748b", marginBottom: 10 }}>
              Quick Actions
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <button onClick={onOpenPipeline} style={dashboardButtonStyle("#0f172a", "#fff", "none")}>Open workflow pipeline</button>
              <button onClick={onOpenTracker} style={dashboardButtonStyle("#0f172a", "#fff", "none")}>Go to patient tracker</button>
              <button onClick={onAddPatient} style={dashboardButtonStyle("#f8faf9", "#0f172a", "1px solid #d4ddd9")}>Create patient entry</button>
              <button onClick={onOpenArchive} style={dashboardButtonStyle("#fff7ed", "#9a3412", "1px solid #fdba74")}>Open archive ({deletedPatientCount})</button>
              <button onClick={onOpenSettings} style={dashboardButtonStyle("#f8faf9", "#0f172a", "1px solid #d4ddd9")}>Manage settings</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PipelinePage({ activeClinic, patients, onOpenPatient, onStatusChange, onResetPatient, onAddPatient, onArchivePatient }) {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{
        background: `linear-gradient(145deg, ${activeClinic?.color ?? "#2D8C78"} 0%, #14312c 100%)`,
        borderRadius: 24,
        padding: 28,
        color: "#fff",
        boxShadow: "0 20px 50px rgba(17, 24, 39, 0.15)",
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(255,255,255,0.66)", marginBottom: 10 }}>
          Workflow
        </div>
        <div style={{ fontSize: 40, lineHeight: 0.95, fontWeight: 700, fontFamily: "'Fraunces', serif", marginBottom: 12 }}>
          Patient Pipeline
        </div>
        <div style={{ maxWidth: 700, fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,0.84)", marginBottom: 22 }}>
          Create records with minimal details, keep drafts moving, and see which patients still need intake, ROF, active care, or outcome work.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button onClick={onAddPatient} style={{ padding: "12px 18px", borderRadius: 12, border: "none", background: "#fff", color: activeClinic?.color ?? "#2D8C78", fontWeight: 700, cursor: "pointer" }}>
            Add Patient
          </button>
          <span style={{ padding: "12px 18px", borderRadius: 12, background: "rgba(255,255,255,0.1)", fontWeight: 700 }}>
            {patients.length} active patient{patients.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      <div style={{ overflowX: "auto", paddingBottom: 4 }}>
        <div style={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "minmax(280px, 1fr)", gap: 14, alignItems: "start" }}>
          {PIPELINE_COLUMNS.map(column => {
            const columnPatients = patients
              .filter(patient => patient.workflowStatus === column.id)
              .sort((a, b) => {
                const aDue = parseDate(a.nextActionDate);
                const bDue = parseDate(b.nextActionDate);
                if (aDue && bDue) return aDue - bDue;
                if (aDue) return -1;
                if (bDue) return 1;
                return getPatientAnchorDate(b) - getPatientAnchorDate(a);
              });
            const meta = getWorkflowStatusMeta(column.id);

            return (
              <div key={column.id} style={{ background: "#fff", borderRadius: 20, border: "1px solid #e2e8f0", padding: 16, display: "grid", gap: 12, boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: meta.tone, marginBottom: 3 }}>{column.label}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{columnPatients.length} patient{columnPatients.length !== 1 ? "s" : ""}</div>
                  </div>
                  <span style={{ minWidth: 28, height: 28, borderRadius: 999, background: meta.background, border: `1px solid ${meta.border}`, color: meta.tone, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12 }}>
                    {columnPatients.length}
                  </span>
                </div>

                {columnPatients.length > 0 ? (
                  columnPatients.map(patient => {
                    const stage = getPatientStage(patient);
                    const followUp = parseDate(patient.nextActionDate);
                    const overdue = followUp && followUp < new Date();

                    return (
                      <div key={patient.id} style={{ background: "#f8faf9", borderRadius: 18, border: overdue ? "1px solid #fca5a5" : "1px solid #edf2ef", padding: 14, display: "grid", gap: 10 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                          <div>
                            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>{patient.name}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              {stage.title} · {(fmtDate(patient.icDate) || fmtDate(patient.createdAt) || "No date")}
                            </div>
                          </div>
                          <WorkflowStatusBadge status={patient.workflowStatus} />
                        </div>

                        <SectionProgressPills patient={patient} compact />

                        <div style={{ display: "grid", gap: 4 }}>
                          <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b" }}>Next Action</div>
                          <div style={{ fontSize: 13, color: "#0f172a", fontWeight: 600 }}>{patient.nextAction || "No follow-up set"}</div>
                          <div style={{ fontSize: 12, color: overdue ? "#b91c1c" : "#64748b" }}>
                            {patient.nextActionDate ? `Follow-up ${fmtDate(patient.nextActionDate)}` : "No follow-up date"}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <select value={patient.workflowStatus} onChange={e => onStatusChange(patient.id, e.target.value)} style={{ flex: 1, minWidth: 0, padding: "9px 10px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 12, fontFamily: "'Outfit', sans-serif", background: "#fff", color: "#334155" }}>
                            {WORKFLOW_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                          </select>
                          <button onClick={() => onOpenPatient(patient.id)} style={{ padding: "9px 12px", borderRadius: 10, border: "none", background: activeClinic?.color ?? "#2D8C78", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                            Open
                          </button>
                          <button onClick={() => onResetPatient(patient.id)} style={{ padding: "9px 10px", borderRadius: 10, border: "1px solid #fdba74", background: "#fff7ed", color: "#9a3412", fontWeight: 700, cursor: "pointer" }}>
                            Reset
                          </button>
                          <button onClick={() => onArchivePatient(patient.id)} style={{ padding: "9px 10px", borderRadius: 10, border: "1px solid #fecaca", background: "#fff", color: "#dc2626", fontWeight: 700, cursor: "pointer" }}>
                            Archive
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ background: "#f8faf9", borderRadius: 16, border: "1px dashed #d4ddd9", padding: "22px 14px", textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
                    No patients in this status.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TrashPage({ activeClinic, deletedPatients, onRestorePatient, onHardDeletePatient, onOpenTracker }) {
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{
        background: `linear-gradient(145deg, ${activeClinic?.color ?? "#2D8C78"} 0%, #2f150f 100%)`,
        borderRadius: 24,
        padding: 28,
        color: "#fff",
        boxShadow: "0 20px 50px rgba(17, 24, 39, 0.15)",
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(255,255,255,0.66)", marginBottom: 10 }}>
          Archived Records
        </div>
        <div style={{ fontSize: 38, lineHeight: 0.95, fontWeight: 700, fontFamily: "'Fraunces', serif", marginBottom: 12 }}>
          Patient Archive
        </div>
        <div style={{ maxWidth: 620, fontSize: 15, lineHeight: 1.6, color: "rgba(255,255,255,0.84)", marginBottom: 22 }}>
          Archived patients are hidden from active views by default, but every record stays recoverable here with all intake, ROF, care plan, progress, and outcome data intact.
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <div style={{ padding: "12px 18px", borderRadius: 12, background: "rgba(255,255,255,0.12)", fontWeight: 700 }}>
            {deletedPatients.length} archived patient{deletedPatients.length !== 1 ? "s" : ""}
          </div>
          <div style={{ padding: "12px 18px", borderRadius: 12, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", fontWeight: 700 }}>
            {SOFT_DELETE_RETENTION_DAYS}-day retention window
          </div>
          <button onClick={onOpenTracker} style={{ padding: "12px 18px", borderRadius: 12, border: "none", background: "#fff", color: activeClinic?.color ?? "#2D8C78", fontWeight: 700, cursor: "pointer" }}>
            Back to Tracker
          </button>
        </div>
      </div>

      {deletedPatients.length > 0 ? (
        <div style={{ display: "grid", gap: 14 }}>
          {deletedPatients.map(patient => {
            const stage = getPatientStage(patient);
            const deadline = getRetentionDeadline(patient);
            const retentionExpired = isPastRetentionDeadline(patient);

            return (
              <div key={patient.id} style={{ background: "#fff", borderRadius: 18, border: "1px solid #e2e8f0", padding: 18, display: "grid", gap: 14, boxShadow: "0 6px 20px rgba(15, 23, 42, 0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div style={{ display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                      <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", fontFamily: "'Fraunces', serif" }}>{patient.name}</div>
                      <span style={{ padding: "6px 10px", borderRadius: 999, background: stage.background, color: stage.color, border: `1px solid ${stage.border}`, fontSize: 11, fontWeight: 700 }}>
                        {stage.label} · {stage.title}
                      </span>
                    </div>
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      Deleted {fmtDateTime(patient.deletedAt)} by {patient.deletedBy || "Current user"}
                    </div>
                    <div style={{ color: retentionExpired ? "#b91c1c" : "#475569", fontSize: 13, fontWeight: 600 }}>
                      {deadline ? `${retentionExpired ? "Retention window ended" : "Retention window ends"} ${fmtDateTime(deadline)}` : "Retention window pending"}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button onClick={() => onRestorePatient(patient.id)} style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: "#2D8C78", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                      Restore
                    </button>
                    <button onClick={() => onHardDeletePatient(patient.id)} style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #fecaca", background: "#fff", color: "#dc2626", fontWeight: 700, cursor: "pointer" }}>
                      Delete Permanently
                    </button>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>IC Exam</div>
                    <div style={trashInfoValueStyle}>{fmtDate(patient.icDate) || "Not set"}</div>
                  </div>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>Referral</div>
                    <div style={trashInfoValueStyle}>{patient.referralSource || "Not set"}</div>
                  </div>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>Complaint Area</div>
                    <div style={trashInfoValueStyle}>{patient.complaintArea || "Not set"}</div>
                  </div>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>Care Plan</div>
                    <div style={trashInfoValueStyle}>{patient.carePlan?.templateName || "No care plan"}</div>
                  </div>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>ROF Status</div>
                    <div style={trashInfoValueStyle}>{patient.startedCare === "Y" ? "Started Care" : patient.startedCare === "N" ? "Did Not Start" : "Pending"}</div>
                  </div>
                  <div style={trashInfoCardStyle}>
                    <div style={trashInfoLabelStyle}>Outcome Status</div>
                    <div style={trashInfoValueStyle}>{patient.outcomeStatus || "Not set"}</div>
                  </div>
                </div>

                {(patient.rofNotes || patient.statusNotes || patient.dischargeReason) && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {patient.rofNotes && <div style={{ color: "#475569", fontSize: 13 }}><strong>ROF notes:</strong> {patient.rofNotes}</div>}
                    {patient.statusNotes && <div style={{ color: "#475569", fontSize: 13 }}><strong>Status notes:</strong> {patient.statusNotes}</div>}
                    {patient.dischargeReason && <div style={{ color: "#475569", fontSize: 13 }}><strong>Discharge reason:</strong> {patient.dischargeReason}</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ background: "#fff", borderRadius: 22, padding: "48px 28px", border: "1px dashed #d4ddd9", textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🗑</div>
          <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>Archive is empty</div>
          <div style={{ color: "#64748b", fontSize: 14 }}>
            Archived patients will appear here for recovery instead of disappearing permanently.
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════ MAIN APP ════════════ */
export default function PatientTracker() {
  const [persistedState] = useState(loadState);
  const [clinics, setClinics] = useState(() => persistedState.clinics);
  const [activeClinicId, setActiveClinicId] = useState(() => persistedState.activeClinicId);
  const [carePlanTemplates, setCarePlanTemplates] = useState(() => persistedState.carePlanTemplates);
  const [milestoneRules, setMilestoneRules] = useState(() => persistedState.milestoneRules);
  const [selectedYear, setSelectedYear] = useState(() => getLatestYearForClinic(persistedState.clinics, persistedState.activeClinicId));
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [lastResetAction, setLastResetAction] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const activeClinic = clinics.find(c => c.id === activeClinicId) || clinics[0];
  const allPatients = activeClinic?.patients ?? [];
  const patients = useMemo(() => allPatients.filter(patient => !isPatientDeleted(patient)), [allPatients]);
  const deletedPatients = useMemo(() => [...allPatients]
    .filter(patient => isPatientDeleted(patient))
    .sort((a, b) => new Date(b.deletedAt || 0) - new Date(a.deletedAt || 0)), [allPatients]);
  const brandColor = activeClinic?.color ?? "#2D8C78";
  const actorName = activeClinic?.name ?? "Current user";
  const selectedPatient = useMemo(
    () => allPatients.find(patient => patient.id === selectedPatientId) ?? null,
    [allPatients, selectedPatientId]
  );
  const clearResetUndoIfMatches = (id) => {
    if (lastResetAction?.patientId === id) setLastResetAction(null);
  };

  const setPatients = (updater) => {
    setClinics(prev => prev.map(c => c.id === activeClinicId ? { ...c, patients: typeof updater === "function" ? updater(c.patients) : updater } : c));
  };

  const years = useMemo(() => [...new Set(patients.map(getPatientYear))].sort((a, b) => a - b), [patients]);
  const activeMonths = useMemo(
    () => [...new Set(patients.filter(patient => getPatientYear(patient) === selectedYear).map(getPatientMonthIdx))].sort((a, b) => a - b),
    [patients, selectedYear]
  );
  const yearPatients = useMemo(() => patients.filter(patient => getPatientYear(patient) === selectedYear), [patients, selectedYear]);
  const viewPatients = useMemo(() => {
    let f = yearPatients;
    if (selectedMonth !== null) f = f.filter(patient => getPatientMonthIdx(patient) === selectedMonth);
    if (search) f = f.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    return [...f].sort((a, b) => getPatientAnchorDate(a) - getPatientAnchorDate(b));
  }, [yearPatients, selectedMonth, search]);

  const openNewPatientDrawer = () => {
    setSelectedPatientId(null);
    setDrawerOpen(true);
  };

  const openPatientDrawer = (id) => {
    setSelectedPatientId(id);
    setDrawerOpen(true);
  };

  const closePatientDrawer = () => {
    setDrawerOpen(false);
    setSelectedPatientId(null);
  };

  const applyPatientChanges = (id, updates, message) => {
    setPatients(prev => prev.map(patient => {
      if (patient.id !== id) return patient;

      const current = normalizePatient(patient);
      const next = normalizePatient({ ...current, ...updates });
      const hasChanges = Object.keys(updates).some(field => JSON.stringify(current[field]) !== JSON.stringify(next[field]));
      if (!hasChanges) return current;

      if (!message) return next;
      const entry = buildHistoryEntry(typeof message === "function" ? message(current, next) : message, actorName);
      return appendHistory(next, entry);
    }));
  };

  const updatePatient = (id, field, value) => {
    clearResetUndoIfMatches(id);
    const updates = [field === "progress1" || field === "reassessment"]
      ? syncLegacyMilestoneFields({ [field]: value }, actorName)
      : { [field]: value };
    applyPatientChanges(id, updates, () => createChangeMessage(field, value));
  };

  const updatePatientStatus = (id, workflowStatus) => {
    clearResetUndoIfMatches(id);
    applyPatientChanges(id, { workflowStatus }, () => `Workflow status changed to ${workflowStatus}`);
  };

  const toggleMilestoneCompletion = (id, rule, completed) => {
    const patient = allPatients.find(entry => entry.id === id);
    if (!patient) return;
    clearResetUndoIfMatches(id);

    const nextCompletions = {
      ...(patient.milestoneCompletions ?? {}),
      [rule.id]: {
        completed,
        completedAt: completed ? new Date().toISOString() : "",
        completedBy: completed ? actorName : "",
      },
    };

    const updates = { milestoneCompletions: nextCompletions };
    if (rule.fieldKey === "progress1" || rule.fieldKey === "reassessment") {
      updates[rule.fieldKey] = completed ? "Y" : "";
    }

    applyPatientChanges(id, updates, () => `${rule.name} marked ${completed ? "complete" : "incomplete"}`);
  };

  const resetWorkflowForPatient = (id) => {
    const patient = allPatients.find(entry => entry.id === id);
    if (!patient) return;

    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        `Reset workflow for ${patient.name}?\n\nThis clears ${RESETTABLE_WORKFLOW_FIELDS.length} workflow/progression fields such as next action, follow-up, IC/ROF dates, care plan, point of care, and outcome data while keeping core patient details intact.`
      );
      if (!confirmed) return;
    }

    const current = normalizePatient(patient);
    const resetPayload = buildWorkflowResetPayload();
    const snapshot = { ...current };

    setLastResetAction({
      patientId: id,
      patientName: current.name,
      snapshot,
      at: new Date().toISOString(),
    });

    applyPatientChanges(id, resetPayload, () => "Reset workflow data");
  };

  const undoLastReset = () => {
    if (!lastResetAction) return;
    const existingPatient = allPatients.find(patient => patient.id === lastResetAction.patientId);
    if (!existingPatient) {
      setLastResetAction(null);
      return;
    }

    applyPatientChanges(lastResetAction.patientId, lastResetAction.snapshot, () => "Undid workflow reset");
    setLastResetAction(null);
  };

  const assignRofCarePlanTemplate = (id, templateId) => {
    const selectedTemplate = carePlanTemplates.find(template => template.id === templateId);
    const patient = allPatients.find(entry => entry.id === id);
    const shouldSeedAssignedPlan = patient && !patient.assignedCarePlanTemplateId && !patient.carePlan;
    clearResetUndoIfMatches(id);
    applyPatientChanges(id, {
      rofCarePlanTemplateId: templateId,
      assignedCarePlanTemplateId: shouldSeedAssignedPlan ? templateId : patient?.assignedCarePlanTemplateId,
      carePlan: shouldSeedAssignedPlan ? createCarePlanAssignment(selectedTemplate) : patient?.carePlan,
    }, () => `ROF care plan template updated${selectedTemplate ? ` to ${selectedTemplate.name}` : ""}`);
  };
  const assignCarePlanToPatient = (id, templateId) => {
    const selectedTemplate = carePlanTemplates.find(template => template.id === templateId);
    clearResetUndoIfMatches(id);
    applyPatientChanges(id, {
      assignedCarePlanTemplateId: templateId,
      carePlan: createCarePlanAssignment(selectedTemplate),
    }, () => `${templateId ? "Assigned" : "Cleared"} care plan${selectedTemplate ? ` ${selectedTemplate.name}` : ""}`);
  };
  const deletePatient = (id) => {
    const patient = allPatients.find(entry => entry.id === id);
    if (!patient) return;
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(`Archive ${patient.name}?\n\nThis will hide the record from active views and keep it recoverable for ${SOFT_DELETE_RETENTION_DAYS} days.`);
      if (!confirmed) return;
    }

    applyPatientChanges(id, {
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      deletedBy: actorName,
    }, () => "Archived patient record");
  };
  const restorePatient = (id) => {
    clearResetUndoIfMatches(id);
    applyPatientChanges(id, {
      isDeleted: false,
      deletedAt: "",
      deletedBy: "",
    }, () => "Restored patient from archive");
  };
  const hardDeletePatient = (id) => {
    const patient = allPatients.find(entry => entry.id === id);
    if (!patient) return;
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(`Permanently delete ${patient.name}?\n\nThis cannot be undone and will remove the entire patient record from storage.`);
      if (!confirmed) return;
    }

    clearResetUndoIfMatches(id);
    setPatients(prev => prev.filter(patient => patient.id !== id));
  };
  const savePatientRecord = (form) => {
    const now = new Date().toISOString();
    const { rofCarePlanTemplateId, assignedCarePlanTemplateId, ...patientFields } = form;
    const selectedTemplateId = assignedCarePlanTemplateId || rofCarePlanTemplateId;
    const selectedTemplate = carePlanTemplates.find(template => template.id === selectedTemplateId);
    const payload = normalizePatient({
      ...patientFields,
      rofCarePlanTemplateId,
      assignedCarePlanTemplateId: assignedCarePlanTemplateId || rofCarePlanTemplateId,
      carePlan: createCarePlanAssignment(selectedTemplate),
      workflowStatus: form.workflowStatus || inferWorkflowStatus(form),
    });
    const syncedPayload = normalizePatient(syncLegacyMilestoneFields(payload, actorName));

    if (syncedPayload.id) {
      clearResetUndoIfMatches(syncedPayload.id);
      const current = allPatients.find(patient => patient.id === syncedPayload.id);
      if (current) {
        const currentNormalized = normalizePatient(current);
        const changedFields = Object.keys(FIELD_LABELS).filter(field => JSON.stringify(currentNormalized[field]) !== JSON.stringify(syncedPayload[field]));
        const touchedSections = [...new Set(
          PATIENT_WORKFLOW_SECTIONS
            .filter(section => changedFields.some(field => section.fields.includes(field)))
            .map(section => section.title)
        )];
        const statusChanged = currentNormalized.workflowStatus !== syncedPayload.workflowStatus;

        applyPatientChanges(syncedPayload.id, syncedPayload, () => {
          const parts = [];
          if (statusChanged) parts.push(`Workflow status changed to ${syncedPayload.workflowStatus}`);
          if (touchedSections.length > 0) parts.push(`Updated ${touchedSections.join(", ")}`);
          if (changedFields.some(field => ["nextAction", "nextActionDate"].includes(field))) parts.push("Updated follow-up");
          return parts.join(" · ") || "Updated patient record";
        });
      }
    } else {
      const createdRecord = normalizePatient({
        ...syncedPayload,
        id: Date.now(),
        createdAt: syncedPayload.createdAt || now,
        updatedAt: now,
      });
      const historyEntry = buildHistoryEntry(`Created patient record as ${createdRecord.workflowStatus}`, actorName, "create");
      setPatients(prev => [...prev, appendHistory(createdRecord, historyEntry)]);
    }

    closePatientDrawer();
  };

  const addClinic = ({ name, clinic, color }) => {
    const id = name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
    setClinics(prev => [...prev, { id, name, clinic, color, patients: [] }]);
  };
  const editClinic = (id, updates) => {
    setClinics(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };
  const addCarePlanTemplate = (template) => {
    setCarePlanTemplates(prev => [...prev, template]);
  };
  const editCarePlanTemplate = (id, template) => {
    setCarePlanTemplates(prev => prev.map(existing => existing.id === id ? template : existing));
  };
  const deleteCarePlanTemplate = (id) => {
    setCarePlanTemplates(prev => prev.filter(template => template.id !== id));
  };
  const addMilestoneRule = (rule) => {
    setMilestoneRules(prev => [...prev, normalizeMilestoneRule(rule)]);
  };
  const editMilestoneRule = (id, rule) => {
    setMilestoneRules(prev => prev.map(existing => existing.id === id ? normalizeMilestoneRule({ ...existing, ...rule, id }) : existing));
  };
  const deleteMilestoneRule = (id) => {
    setMilestoneRules(prev => prev.filter(rule => rule.id !== id));
  };
  const toggleMilestoneRule = (id) => {
    setMilestoneRules(prev => prev.map(rule => rule.id === id ? { ...rule, enabled: !rule.enabled } : rule));
  };
  const moveMilestoneRule = (id, direction) => {
    setMilestoneRules(prev => {
      const currentIndex = prev.findIndex(rule => rule.id === id);
      const nextIndex = currentIndex + direction;
      if (currentIndex === -1 || nextIndex < 0 || nextIndex >= prev.length) return prev;
      const nextRules = [...prev];
      [nextRules[currentIndex], nextRules[nextIndex]] = [nextRules[nextIndex], nextRules[currentIndex]];
      return nextRules;
    });
  };
  const deleteClinic = (id) => {
    const nextClinics = clinics.filter(c => c.id !== id);
    setClinics(nextClinics);
    if (activeClinicId === id && nextClinics.length > 0) {
      setActiveClinicId(nextClinics[0].id);
      setSelectedYear(getLatestYearForClinic(nextClinics, nextClinics[0].id));
      setSelectedMonth(null);
      setSearch("");
    }
  };

  const switchClinic = (id) => {
    setActiveClinicId(id);
    setSelectedMonth(null);
    setSearch("");
    const c = clinics.find(cl => cl.id === id);
    if (c) {
      const yrs = [...new Set(c.patients.filter(patient => !isPatientDeleted(patient)).map(getPatientYear))].sort((a, b) => a - b);
      setSelectedYear(yrs.length > 0 ? yrs[yrs.length - 1] : new Date().getFullYear());
    }
  };

  // Reset year when patients change
  useEffect(() => {
    if (years.length > 0 && !years.includes(selectedYear)) setSelectedYear(years[years.length - 1]);
  }, [years, selectedYear]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ clinics, activeClinicId, carePlanTemplates, milestoneRules }));
  }, [clinics, activeClinicId, carePlanTemplates, milestoneRules]);

  const trackerStats = useMemo(() => calculateStats(selectedMonth !== null ? viewPatients : yearPatients), [viewPatients, yearPatients, selectedMonth]);
  const dashboardStats = useMemo(() => calculateStats(patients), [patients]);
  const monthlySummary = useMemo(() => MONTH_SHORT.map((label, monthIndex) => ({
    label,
    count: yearPatients.filter(patient => getPatientMonthIdx(patient) === monthIndex).length,
  })), [yearPatients]);

  const pocStyle = (val) => {
    if (!val) return {};
    const l = val.toLowerCase();
    const base = { padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600, display: "inline-block", whiteSpace: "nowrap" };
    if (l.includes("in care") || l.includes("on monthly") || l.includes("on weekly") || l.includes("vip"))
      return { ...base, background: "#dcfce7", color: "#166534", border: "1px solid #bbf7d0" };
    if (l.includes("stop"))
      return { ...base, background: "#fff1f2", color: "#9f1239", border: "1px solid #fecdd3" };
    return { ...base, background: "#fefce8", color: "#854d0e", border: "1px solid #fef08a" };
  };

  const drawerMonth = selectedMonth !== null ? selectedMonth : (activeMonths.length > 0 ? activeMonths[activeMonths.length - 1] : new Date().getMonth());

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f2", fontFamily: "'Outfit', -apple-system, sans-serif", color: "#1e293b" }}>
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,500;9..144,700;9..144,900&family=Outfit:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* ─── HEADER ─── */}
      <div style={{ background: `linear-gradient(135deg, #0f2922 0%, #1a3a32 30%, ${brandColor} 100%)`, padding: "18px 24px 0" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.12em", color: "rgba(255,255,255,0.45)", marginBottom: 2 }}>{APP_NAME}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#fff", fontFamily: "'Fraunces', serif", letterSpacing: "-0.02em" }}>
                {currentPage === "dashboard" ? "Dashboard" : currentPage === "pipeline" ? "Patient Pipeline" : currentPage === "tracker" ? "Patient Tracker" : "Patient Archive"}
              </div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", marginTop: 4 }}>
                {activeClinic?.name ?? APP_NAME}{activeClinic?.clinic ? ` · ${activeClinic.clinic}` : ""}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setSettingsOpen(true)} style={{
                padding: "10px 16px", borderRadius: 10, border: "none",
                background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 5, transition: "background 0.2s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.2)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
              >⚙ Settings</button>
              <button onClick={openNewPatientDrawer} style={{
                padding: "10px 18px", borderRadius: 10, border: "none",
                background: "rgba(255,255,255,0.18)", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 5, transition: "background 0.2s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.28)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.18)"}
              ><span style={{ fontSize: 15 }}>+</span> Add Patient</button>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {[
              { id: "dashboard", label: "Dashboard" },
              { id: "pipeline", label: "Pipeline" },
              { id: "tracker", label: "Tracker" },
              { id: "trash", label: "Archive", count: deletedPatients.length },
            ].map(page => (
              <button
                key={page.id}
                onClick={() => setCurrentPage(page.id)}
                style={{
                  padding: "9px 16px",
                  borderRadius: 999,
                  border: currentPage === page.id ? "1px solid rgba(255,255,255,0.35)" : "1px solid rgba(255,255,255,0.14)",
                  background: currentPage === page.id ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {page.label}
                {typeof page.count === "number" && (
                  <span style={{ background: currentPage === page.id ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.14)", padding: "1px 7px", borderRadius: 999, fontSize: 11, fontWeight: 700 }}>
                    {page.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {clinics.length > 1 && (
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              {clinics.map(c => (
                <button key={c.id} onClick={() => switchClinic(c.id)} style={{
                  padding: "6px 14px", borderRadius: 20, border: activeClinicId === c.id ? "2px solid rgba(255,255,255,0.5)" : "1px solid rgba(255,255,255,0.15)",
                  background: activeClinicId === c.id ? c.color : "rgba(255,255,255,0.06)",
                  color: activeClinicId === c.id ? "#fff" : "rgba(255,255,255,0.5)",
                  fontSize: 12, fontWeight: activeClinicId === c.id ? 700 : 500, cursor: "pointer",
                  fontFamily: "'Outfit', sans-serif", transition: "all 0.2s",
                  display: "flex", alignItems: "center", gap: 5,
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: 6, background: activeClinicId === c.id ? "rgba(255,255,255,0.25)" : c.color,
                    display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#fff",
                  }}>{c.name.charAt(0)}</span>
                  {c.name}
                  <span style={{ background: "rgba(255,255,255,0.15)", padding: "0 6px", borderRadius: 8, fontSize: 10, fontWeight: 600 }}>{countActivePatients(c.patients)}</span>
                </button>
              ))}
            </div>
          )}

          {currentPage === "tracker" && (
            <>
              <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                {years.map(y => (
                  <button key={y} onClick={() => { setSelectedYear(y); setSelectedMonth(null); setSearch(""); }} style={{
                    padding: "7px 16px", borderRadius: 20, border: "none",
                    background: selectedYear === y ? brandColor : "rgba(255,255,255,0.08)",
                    color: selectedYear === y ? "#fff" : "rgba(255,255,255,0.55)",
                    fontSize: 13, fontWeight: selectedYear === y ? 700 : 500, cursor: "pointer",
                    fontFamily: "'Outfit', sans-serif", transition: "all 0.2s",
                  }}>{y}</button>
                ))}
                {years.length === 0 && <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, padding: "7px 0" }}>No data yet — add your first patient</div>}
              </div>

              <div style={{ display: "flex", gap: 2, overflowX: "auto", paddingBottom: 0 }}>
                <button onClick={() => { setSelectedMonth(null); setSearch(""); }} style={{
                  padding: "9px 16px", borderRadius: "10px 10px 0 0", border: "none",
                  background: selectedMonth === null ? "#f0f4f2" : "transparent",
                  color: selectedMonth === null ? brandColor : "rgba(255,255,255,0.5)",
                  fontSize: 12, fontWeight: selectedMonth === null ? 700 : 500, cursor: "pointer",
                  fontFamily: "'Outfit', sans-serif",
                }}>All</button>
                {activeMonths.map(m => {
                  const cnt = yearPatients.filter(patient => getPatientMonthIdx(patient) === m).length;
                  return (
                    <button key={m} onClick={() => { setSelectedMonth(m); setSearch(""); }} style={{
                      padding: "9px 14px", borderRadius: "10px 10px 0 0", border: "none",
                      background: selectedMonth === m ? "#f0f4f2" : "transparent",
                      color: selectedMonth === m ? brandColor : "rgba(255,255,255,0.5)",
                      fontSize: 12, fontWeight: selectedMonth === m ? 700 : 500, cursor: "pointer",
                      fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", gap: 5,
                    }}>
                      {MONTH_SHORT[m]}
                      <span style={{
                        background: selectedMonth === m ? brandColor : "rgba(255,255,255,0.12)",
                        color: selectedMonth === m ? "#fff" : "rgba(255,255,255,0.5)",
                        padding: "1px 7px", borderRadius: 8, fontSize: 10, fontWeight: 600,
                      }}>{cnt}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px" }}>
        {lastResetAction && (
          <div style={{ marginBottom: 16, background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 16, padding: "14px 16px", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#9a3412", marginBottom: 4 }}>
                Workflow Reset
              </div>
              <div style={{ color: "#7c2d12", fontSize: 14 }}>
                Reset workflow data for <strong>{lastResetAction.patientName}</strong>. Undo is available while this banner remains open.
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={undoLastReset} style={{ padding: "10px 14px", borderRadius: 10, border: "none", background: "#9a3412", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                Undo Reset
              </button>
              <button onClick={() => setLastResetAction(null)} style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #fdba74", background: "#fff", color: "#9a3412", fontWeight: 700, cursor: "pointer" }}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {currentPage === "dashboard" && (
          <DashboardPage
            activeClinic={activeClinic}
            clinics={clinics}
            patients={patients}
            monthlySummary={monthlySummary}
            selectedYear={selectedYear}
            stats={dashboardStats}
            carePlanTemplateCount={carePlanTemplates.length}
            deletedPatientCount={deletedPatients.length}
            onOpenTracker={() => setCurrentPage("tracker")}
            onOpenPipeline={() => setCurrentPage("pipeline")}
            onOpenArchive={() => setCurrentPage("trash")}
            onAddPatient={openNewPatientDrawer}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {currentPage === "pipeline" && (
          <PipelinePage
            activeClinic={activeClinic}
            patients={patients}
            onOpenPatient={openPatientDrawer}
            onStatusChange={updatePatientStatus}
            onResetPatient={resetWorkflowForPatient}
            onAddPatient={openNewPatientDrawer}
            onArchivePatient={deletePatient}
          />
        )}

        {currentPage === "tracker" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 12, marginBottom: 20 }}>
              <StatCard icon="👥" label="Records" value={trackerStats.total} accent={brandColor} />
              <StatCard icon="📈" label="Conversion" value={`${trackerStats.conv}%`} sub={`${trackerStats.started} of ${trackerStats.total} started`} accent="#16a34a" />
              <StatCard icon="🏁" label="Progress 1" value={trackerStats.p1} sub={`of ${trackerStats.started} started`} accent="#ca8a04" />
              <StatCard icon="🔄" label="Reassessed" value={trackerStats.reassessed} accent="#7c3aed" />
              <StatCard icon="✅" label="In Care" value={trackerStats.inCare} accent="#0891b2" />
              <StatCard icon="💎" label="Retention" value={`${trackerStats.ret}%`} sub={`${trackerStats.inCare} of ${trackerStats.started}`} accent="#dc2626" />
            </div>

            {selectedMonth === null && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
                {activeMonths.map(m => {
                  const mp = yearPatients.filter(patient => getPatientMonthIdx(patient) === m).sort((a, b) => getPatientAnchorDate(a) - getPatientAnchorDate(b));
                  const started = mp.filter(p => p.startedCare === "Y").length;
                  return (
                    <div key={m} style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                      <div style={{ background: `linear-gradient(135deg, #1a3a32, ${brandColor})`, padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ color: "#fff", fontWeight: 700, fontFamily: "'Fraunces', serif", fontSize: 17 }}>{MONTH_NAMES[m]}</div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <span style={{ background: "rgba(255,255,255,0.18)", padding: "3px 10px", borderRadius: 8, color: "#fff", fontSize: 11, fontWeight: 600 }}>{mp.length} records</span>
                          <span style={{ background: "rgba(255,255,255,0.18)", padding: "3px 10px", borderRadius: 8, color: "#fff", fontSize: 11, fontWeight: 600 }}>{mp.length > 0 ? Math.round(started / mp.length * 100) : 0}% conv</span>
                        </div>
                      </div>
                      <div style={{ padding: "16px 18px" }}>
                        <FunnelBar patients={mp} />
                        <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 10, marginTop: 6 }}>
                          {mp.map(p => (
                            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f8fafc", fontSize: 12 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ color: "#94a3b8", fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{fmtDate(p.icDate) || fmtDate(p.createdAt)}</span>
                                <span style={{ fontWeight: 600, color: "#334155" }}>{p.name}</span>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <WorkflowStatusBadge status={p.workflowStatus} />
                                <span style={pocStyle(p.pointOfCare)}>{p.pointOfCare || <span style={{ color: "#cbd5e1" }}>—</span>}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <button onClick={() => setSelectedMonth(m)} style={{
                          marginTop: 12, width: "100%", padding: "9px", borderRadius: 8,
                          border: "1px solid #d4ddd9", background: "#f8faf9", color: brandColor,
                          fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = brandColor; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = brandColor; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "#f8faf9"; e.currentTarget.style.color = brandColor; e.currentTarget.style.borderColor = "#d4ddd9"; }}
                        >View & Edit Table →</button>
                      </div>
                    </div>
                  );
                })}
                {activeMonths.length === 0 && (
                  <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
                    <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No patients for {selectedYear}</div>
                    <div style={{ fontSize: 13 }}>Click <strong>+ Add Patient</strong> to get started</div>
                  </div>
                )}
              </div>
            )}

            {selectedMonth !== null && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 14, alignItems: "center" }}>
                  <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
                    <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: "#94a3b8" }}>🔍</span>
                    <input placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)} style={{
                      width: "100%", padding: "10px 12px 10px 34px", borderRadius: 10, border: "1px solid #e2e8f0",
                      fontSize: 13, outline: "none", fontFamily: "inherit", background: "#fff", boxSizing: "border-box",
                    }} />
                  </div>
                  <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>{viewPatients.length} patient{viewPatients.length !== 1 ? "s" : ""}</div>
                </div>
                <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: 20, marginBottom: 16 }}>
                  <FunnelBar patients={viewPatients} />
                </div>
                <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr style={{ background: "#f8faf9" }}>
                          {["Stage", "Status", "Patient", "Sections", "Next Action", "Follow-up", "IC Exam", "ROF Date", "Care Plan", "Milestones", "Point of Care", "Outcome", "Updated", ""].map((h, i) => (
                            <th key={i} style={{ padding: "11px 12px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "2px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {viewPatients.map((p, idx) => {
                          const stage = getPatientStage(p);
                          const assignedTemplateId = carePlanTemplates.some(template => template.id === p.assignedCarePlanTemplateId) ? p.assignedCarePlanTemplateId : "";

                          return (
                            <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9", background: idx % 2 === 0 ? "#fff" : "#fafcfb", transition: "background 0.15s" }}
                              onMouseEnter={e => e.currentTarget.style.background = "#f0fdf4"}
                              onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? "#fff" : "#fafcfb"}>
                              <td style={{ ...cs, minWidth: 110 }}>
                                <span style={{
                                  display: "inline-flex",
                                  flexDirection: "column",
                                  gap: 2,
                                  padding: "6px 10px",
                                  borderRadius: 12,
                                  background: stage.background,
                                  color: stage.color,
                                  border: `1px solid ${stage.border}`,
                                  lineHeight: 1.2,
                                }}>
                                  <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{stage.label}</span>
                                  <span style={{ fontSize: 11, fontWeight: 700 }}>{stage.title}</span>
                                </span>
                              </td>
                              <td style={{ ...cs, minWidth: 170 }}>
                                <select value={p.workflowStatus} onChange={e => updatePatientStatus(p.id, e.target.value)} style={{ width: "100%", padding: "8px 10px", borderRadius: 10, border: "1px solid #d4ddd9", fontSize: 12, fontFamily: "'Outfit', sans-serif", background: "#fff", color: "#334155" }}>
                                  {WORKFLOW_STATUS_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                                </select>
                              </td>
                              <td style={{ ...cs, minWidth: 190 }}>
                                <div style={{ display: "grid", gap: 8 }}>
                                  <div style={{ fontWeight: 700, color: "#0f172a" }}>{p.name}</div>
                                  <div style={{ fontSize: 12, color: "#64748b" }}>
                                    {p.referralSource || "No referral"} · {p.complaintArea || "No complaint area"}
                                  </div>
                                  <button onClick={() => openPatientDrawer(p.id)} style={{ justifySelf: "start", padding: "7px 10px", borderRadius: 8, border: "1px solid #d4ddd9", background: "#fff", color: brandColor, fontWeight: 700, cursor: "pointer", fontSize: 12 }}>
                                    Open Record
                                  </button>
                                </div>
                              </td>
                              <td style={{ ...cs, minWidth: 220 }}>
                                <SectionProgressPills patient={p} compact />
                              </td>
                              <td style={{ ...cs, minWidth: 210 }}><InlineEdit value={p.nextAction} onChange={v => updatePatient(p.id, "nextAction", v)} /></td>
                              <td style={{ ...cs, minWidth: 120 }}><InlineEdit value={p.nextActionDate} type="date" onChange={v => updatePatient(p.id, "nextActionDate", v)} /></td>
                              <td style={{ ...cs, minWidth: 120 }}><InlineEdit value={p.icDate} type="date" onChange={v => updatePatient(p.id, "icDate", v)} /></td>
                              <td style={{ ...cs, minWidth: 120 }}><InlineEdit value={p.rofDate} type="date" onChange={v => updatePatient(p.id, "rofDate", v)} /></td>
                              <td style={{ ...cs, minWidth: 240 }}>
                                <div style={{ display: "grid", gap: 6 }}>
                                  <select
                                    value={assignedTemplateId}
                                    onChange={e => assignCarePlanToPatient(p.id, e.target.value)}
                                    style={{ padding: "7px 8px", borderRadius: 8, border: "1px solid #d4ddd9", fontSize: 12, fontFamily: "'Outfit', sans-serif", color: "#334155", outline: "none", background: "#fff", width: "100%" }}
                                  >
                                    <option value="">No template assigned</option>
                                    {carePlanTemplates.map(template => (
                                      <option key={template.id} value={template.id}>{template.name}</option>
                                    ))}
                                  </select>
                                  <div style={{ fontSize: 11, color: "#64748b" }}>
                                    {p.carePlan ? `${p.carePlan.templateName} · ${formatCarePlanSummary(p.carePlan, { includeVisits: false })}` : "No care plan assigned"}
                                  </div>
                                </div>
                              </td>
                              <td style={{ ...cs, minWidth: 300 }}>
                                <MilestoneProgressCell
                                  patient={p}
                                  milestoneRules={milestoneRules}
                                  onToggleMilestoneCompletion={toggleMilestoneCompletion}
                                />
                              </td>
                              <td style={{ ...cs, minWidth: 140 }}><InlineEdit value={p.pointOfCare} onChange={v => updatePatient(p.id, "pointOfCare", v)} /></td>
                              <td style={{ ...cs, minWidth: 150 }}><DropCell value={p.outcomeStatus} options={OUTCOME_STATUS_OPTIONS} onChange={v => updatePatient(p.id, "outcomeStatus", v)} /></td>
                              <td style={{ ...cs, minWidth: 120 }}><span style={{ fontSize: 12, color: "#64748b" }}>{fmtDateTime(p.updatedAt) || "Not saved"}</span></td>
                              <td style={cs}>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button onClick={() => openPatientDrawer(p.id)} style={{ background: "none", border: "1px solid #d4ddd9", cursor: "pointer", fontSize: 12, color: "#475569", padding: "6px 9px", borderRadius: 8 }}>
                                    Open
                                  </button>
                                  <button onClick={() => resetWorkflowForPatient(p.id)} style={{ background: "#fff7ed", border: "1px solid #fdba74", cursor: "pointer", fontSize: 12, color: "#9a3412", padding: "6px 9px", borderRadius: 8 }}>
                                    Reset
                                  </button>
                                  <button onClick={() => deletePatient(p.id)} style={{ background: "none", border: "1px solid #fecaca", cursor: "pointer", fontSize: 12, color: "#dc2626", padding: "6px 9px", borderRadius: 8 }}>
                                    Archive
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {viewPatients.length === 0 && (
                      <div style={{ textAlign: "center", padding: "40px 20px", color: "#94a3b8" }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>No patients yet</div>
                        <div style={{ fontSize: 13 }}>Click <strong>+ Add Patient</strong> to add one</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {currentPage === "trash" && (
          <TrashPage
            activeClinic={activeClinic}
            deletedPatients={deletedPatients}
            onRestorePatient={restorePatient}
            onHardDeletePatient={hardDeletePatient}
            onOpenTracker={() => setCurrentPage("tracker")}
          />
        )}
      </div>

      <AddPatientDrawer
        open={drawerOpen}
        onClose={closePatientDrawer}
        onSave={savePatientRecord}
        onResetWorkflow={resetWorkflowForPatient}
        patient={selectedPatient}
        defaultMonth={drawerMonth}
        defaultYear={selectedYear}
        clinicName={activeClinic?.name ?? "Clinic"}
        carePlanTemplates={carePlanTemplates}
      />
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        clinics={clinics}
        onAddClinic={addClinic}
        onEditClinic={editClinic}
        onDeleteClinic={deleteClinic}
        activeClinicId={activeClinicId}
        carePlanTemplates={carePlanTemplates}
        milestoneRules={milestoneRules}
        onAddCarePlanTemplate={addCarePlanTemplate}
        onEditCarePlanTemplate={editCarePlanTemplate}
        onDeleteCarePlanTemplate={deleteCarePlanTemplate}
        onAddMilestoneRule={addMilestoneRule}
        onEditMilestoneRule={editMilestoneRule}
        onDeleteMilestoneRule={deleteMilestoneRule}
        onToggleMilestoneRule={toggleMilestoneRule}
        onMoveMilestoneRule={moveMilestoneRule}
      />
    </div>
  );
}

const dashboardButtonStyle = (background, color, border) => ({
  padding: "12px 14px",
  borderRadius: 12,
  border,
  background,
  color,
  fontWeight: 700,
  cursor: "pointer",
  textAlign: "left",
});

const cs = { padding: "8px 12px", verticalAlign: "middle" };
const trashInfoCardStyle = { background: "#f8faf9", borderRadius: 14, padding: "12px 14px", border: "1px solid #edf2ef" };
const trashInfoLabelStyle = { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 6 };
const trashInfoValueStyle = { fontSize: 14, fontWeight: 600, color: "#0f172a" };
