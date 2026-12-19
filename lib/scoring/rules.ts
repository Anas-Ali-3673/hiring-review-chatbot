/**
 * Every number and wording from "Scoring Rules – Excel & Cost Accountant"
 * lives here, so the rules can be read and changed in one place.
 */
export const EVALUATION_DATE = { year: 2026, month: 12 } as const;
export const MIN_TENURE_MONTHS = 12;

export const RATING_FACTOR = { Yes: 1, Maybe: 0.5, No: 0 } as const;
export type Rating = keyof typeof RATING_FACTOR;

export const CRITERIA = {
  materialsInvoicing: { label: "Customer materials invoicing", maxPoints: 65 },
  arFollowThrough: { label: "AR follow-through", maxPoints: 10 },
  payroll: { label: "Payroll", maxPoints: 25 },
  vendorAp: { label: "Vendor AP (not scored)", maxPoints: 0 },
} as const;
export type CriterionKey = keyof typeof CRITERIA;
export const CRITERION_KEYS = Object.keys(CRITERIA) as CriterionKey[];

/** The kinds of duty the AI may report. Code, not the AI, turns a kind into a rating. */
export const DUTY_KINDS = [
  "materials_invoicing",
  "customer_invoicing_unclear",
  "service_only_invoicing",
  "ar_follow_through",
  "ar_unclear",
  "payroll_processing",
  "payroll_adjacent",
  "vendor_ap",
  "vendor_ap_unclear",
] as const;
export type DutyKind = (typeof DUTY_KINDS)[number];

interface KindRule {
  criterion: CriterionKey;
  rating: Rating;
  /** Stated whenever the rating is Maybe, as the rules require. */
  missingFact?: string;
  /** The quoted text must match this, or the fact is rejected. */
  mustMention: RegExp;
}

const INVOICING = /invoic|bill/i;
const AR = /reconcil|cash application|appl\w*\s.*(payment|cash|receipt)|post\w*\s.*(payment|cash|check|receipt|deposit)|customer payment|collect|receivable|\ba\/?r\b|past[\s-]due|overdue|outstanding|aging|delinquen/i;
const PAYROLL = /payroll|paycheck|pay\s?check|timesheet|time sheet|timecard|wages|garnish/i;
const AP = /payable|\ba\/?p\b|vendor|supplier|purchase order|\bpos?\b|3[\s-]way|three[\s-]way|bills?\b|invoice|expense report|disburse|check run|payment/i;

export const KIND_RULES: Record<DutyKind, KindRule> = {
  materials_invoicing: { criterion: "materialsInvoicing", rating: "Yes", mustMention: INVOICING },
  customer_invoicing_unclear: {
    criterion: "materialsInvoicing",
    rating: "Maybe",
    missingFact: "unclear whether invoices included materials or covered labor or services only",
    mustMention: INVOICING,
  },
  service_only_invoicing: { criterion: "materialsInvoicing", rating: "No", mustMention: INVOICING },
  ar_follow_through: { criterion: "arFollowThrough", rating: "Yes", mustMention: AR },
  ar_unclear: {
    criterion: "arFollowThrough",
    rating: "Maybe",
    missingFact:
      "accounts receivable is mentioned, but customer-account reconciliation, cash application or collections is not described",
    mustMention: AR,
  },
  payroll_processing: { criterion: "payroll", rating: "Yes", mustMention: PAYROLL },
  payroll_adjacent: {
    criterion: "payroll",
    rating: "Maybe",
    missingFact: "payroll-adjacent or oversight work only; direct payroll processing is not described",
    mustMention: PAYROLL,
  },
  vendor_ap: { criterion: "vendorAp", rating: "Yes", mustMention: AP },
  vendor_ap_unclear: {
    criterion: "vendorAp",
    rating: "Maybe",
    missingFact: "accounts payable is mentioned, but the vendor invoice work is not described",
    mustMention: AP,
  },
};

/**
 * The AI tends to be generous, so the stronger kinds are checked in code.
 * If the quoted text does not show hands-on work, the duty is moved to the
 * weaker kind (a Maybe) and the reason is shown to the reviewer.
 */
export const HANDS_ON_CHECKS: Partial<Record<DutyKind, { weakerKind: DutyKind; handsOn: RegExp; ignore?: RegExp; reason: string }>> = {
  materials_invoicing: {
    weakerKind: "customer_invoicing_unclear",
    handsOn: /issu|creat|prepar|generat|produc|\bsen[dt]|submit|process|\bbill(?:ed|s)?\b|billing|invoic(?:ed|ing)/i,
    // "Billing reconciliation" or "billing disputes" is checking invoices, not issuing them.
    ignore: /billing\s+(?:reconciliations?|disputes?|data|issues?|systems?|inquir\w+|questions?|errors?|discrepanc\w+|adjustments?)/gi,
    reason: "The quoted text mentions invoices for goods but not issuing them, so it counts as unclear.",
  },
  payroll_processing: {
    weakerKind: "payroll_adjacent",
    handsOn: /process|prepar|\bran\b|\brun|administ|calculat|complet|execut|input|enter|submit|issu|distribut|cut\b|cutting|full[\s-]cycle/i,
    reason: "The quoted text mentions payroll but not processing it, so it counts as payroll-adjacent.",
  },
  ar_follow_through: {
    weakerKind: "ar_unclear",
    handsOn: /reconcil|cash application|cash receipts?|appl\w*\s.*(payment|cash|receipt|check)|post\w*\s.*(payment|cash|check|receipt|deposit)|collect|past[\s-]due|overdue|delinquen|follow\w*[\s-]up|outstanding/i,
    reason: "The quoted text mentions receivables but not reconciliation, cash application or collections.",
  },
  vendor_ap: {
    weakerKind: "vendor_ap_unclear",
    handsOn: /cod(?:e|ed|ing)\b|match|enter|entr(?:y|ies)|input|key(?:ed|ing)|process|review|approv|pa(?:y|id|ying)\b|payment|verif|reconcil|audit|issu/i,
    reason: "The quoted text mentions payables but not the vendor invoice work itself.",
  },
};

/** Words that do not name a physical product. "Sales invoices" does not say what was sold. */
export const NOT_A_PRODUCT = new Set(
  ("sale sales invoice invoices invoicing bill bills billing billings order orders customer customers client clients account accounts " +
    "service services labor labour project projects job jobs contract contracts transaction transactions payment payments rent rental " +
    "freight shipping fee fees time hours and for of the to all various a an in on with third party monthly weekly daily").split(" "),
);
/** "Billing materials" are documents, not goods, so "materials" in these phrases does not name a product. */
export const DOCUMENT_MATERIALS = /\b(?:billing|invoic\w*|marketing|training|supporting|presentation)\s+materials?\b/gi;
export const NO_PRODUCT_NAMED = "The quoted text does not name the physical products that were invoiced, so it counts as unclear.";

export const EXCEL_WORKFLOW = {
  built: /buil[dt]|creat|develop|design|automat|maintain|prepar|generat|analy[sz]|perform|produc|compil|streamlin|consolidat/i,
  deliverable: /report|model|template|dashboard|reconcil|schedule|workbook|analys|forecast|budget|tracker|formula|automat|summar|aging|variance|database|macro/i,
};

export const GATE_STATUSES = ["Met", "Unverified", "Documented mismatch"] as const;
export type GateStatus = (typeof GATE_STATUSES)[number];

export const EXCEL_TECHNIQUES = {
  pivot_tables: /pivot/i,
  advanced_lookup: /\b[vxh][\s-]?look[\s-]?ups?|index[\s\-/&]*(and\s*)?match/i,
  power_query: /power\s?query/i,
  macros_vba: /\bmacros?\b|\bvba\b/i,
  power_pivot: /power\s?pivot/i,
  advanced_formulas: /sumifs?|countifs?|nested if|array formula|\bif statements?\b|conditional format|data validation/i,
} as const;
export type ExcelTechnique = keyof typeof EXCEL_TECHNIQUES;

/**
 * The rules give "PivotTables together with advanced lookups" as the example
 * of concrete techniques, so one technique named alone stays Unverified.
 * Power Query is listed on its own and is enough.
 */
export const EXCEL_TECHNIQUES_NEEDED = 2;
export const EXCEL_SUFFICIENT_ALONE: ExcelTechnique[] = ["power_query"];
