import "server-only";
import ExcelJS from "exceljs";
import type { Review } from "@/lib/review/batch";
import { CRITERIA, CRITERION_KEYS, EVALUATION_DATE, MIN_TENURE_MONTHS, RATING_FACTOR, type Rating } from "@/lib/scoring/rules";

const TWO_DECIMALS = "0.00";

function addRankingSheet(workbook: ExcelJS.Workbook, review: Review): void {
  const sheet = workbook.addWorksheet("Ranking");
  sheet.columns = [
    { header: "Rank", key: "rank", width: 7 },
    { header: "Candidate", key: "name", width: 30 },
    { header: "Resume file", key: "file", width: 34 },
    { header: "Meets both gates", key: "group", width: 17 },
    { header: "Customer materials invoicing", key: "miRating", width: 14 },
    { header: "Materials invoicing points", key: "miPoints", width: 12, style: { numFmt: TWO_DECIMALS } },
    { header: "AR follow-through", key: "arRating", width: 14 },
    { header: "AR follow-through points", key: "arPoints", width: 12, style: { numFmt: TWO_DECIMALS } },
    { header: "Combined AR score", key: "arScore", width: 12, style: { numFmt: TWO_DECIMALS } },
    { header: "Payroll", key: "prRating", width: 10 },
    { header: "Payroll points", key: "prPoints", width: 12, style: { numFmt: TWO_DECIMALS } },
    { header: "Vendor AP (0 points)", key: "ap", width: 14 },
    { header: "Accounting degree gate", key: "degree", width: 22 },
    { header: "Advanced Excel gate", key: "excel", width: 22 },
    { header: "Total", key: "total", width: 10, style: { numFmt: TWO_DECIMALS } },
    { header: "Missing facts (Maybe ratings)", key: "missing", width: 70 },
  ];
  for (const row of review.ranking) {
    const c = row.score.criteria;
    const missing = CRITERION_KEYS.filter((key) => c[key].missingFact).map((key) => `${CRITERIA[key].label}: ${c[key].missingFact}`);
    sheet.addRow({
      rank: row.rank, name: row.name, file: row.fileName, group: row.meetsBothGates ? "Yes" : "No",
      miRating: c.materialsInvoicing.rating, miPoints: c.materialsInvoicing.points,
      arRating: c.arFollowThrough.rating, arPoints: c.arFollowThrough.points, arScore: row.score.arScore,
      prRating: c.payroll.rating, prPoints: c.payroll.points, ap: c.vendorAp.rating,
      degree: row.score.gates.accountingDegree.status, excel: row.score.gates.advancedExcel.status,
      total: row.score.total, missing: missing.join(" | "),
    });
  }
  sheet.addRow({});
  sheet.addRow({ name: "Files not assessed (never scored as zero)" }).font = { bold: true };
  for (const item of review.notAssessed) sheet.addRow({ name: item.kind, file: item.fileName, missing: item.reason });
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function addEvidenceSheet(workbook: ExcelJS.Workbook, review: Review): void {
  const sheet = workbook.addWorksheet("Evidence");
  sheet.columns = [
    { header: "Candidate", key: "name", width: 28 },
    { header: "Resume file", key: "file", width: 32 },
    { header: "Item", key: "item", width: 28 },
    { header: "Rating / status", key: "rating", width: 20 },
    { header: "Outcome", key: "outcome", width: 30 },
    { header: "Job (as written)", key: "job", width: 40 },
    { header: "Dates (as written)", key: "dates", width: 26 },
    { header: "Calculated tenure", key: "tenure", width: 40 },
    { header: "Resume section", key: "section", width: 26 },
    { header: "Excerpt from resume", key: "excerpt", width: 90 },
  ];
  for (const row of review.ranking) {
    const base = { name: row.name, file: row.fileName };
    for (const key of CRITERION_KEYS) {
      for (const item of row.score.criteria[key].evidence) {
        sheet.addRow({
          ...base, item: CRITERIA[key].label, rating: item.rating, outcome: item.outcome, job: item.jobLabel,
          dates: item.datesText, tenure: item.tenure, section: item.citation.section, excerpt: item.citation.excerpt,
        });
      }
    }
    const gates = [["Accounting degree gate", row.score.gates.accountingDegree], ["Advanced Excel gate", row.score.gates.advancedExcel]] as const;
    for (const [label, gate] of gates) {
      if (gate.citations.length === 0) sheet.addRow({ ...base, item: label, rating: gate.status, outcome: gate.reason });
      for (const citation of gate.citations) {
        sheet.addRow({ ...base, item: label, rating: gate.status, outcome: gate.reason, section: citation.section, excerpt: citation.excerpt });
      }
    }
  }
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function addRulesSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet("Scoring Rules");
  sheet.columns = [{ width: 34 }, { width: 110 }];
  const ratings = (Object.keys(RATING_FACTOR) as Rating[]).map((rating) => `${rating} = ${RATING_FACTOR[rating] * 100}% of the criterion's points`);
  const rows: [string, string][] = [
    ["Role", "Excel & Cost Accountant (metals distributor)"],
    ["Evaluation date", `${EVALUATION_DATE.year}-${EVALUATION_DATE.month} (used for ongoing jobs)`],
    ...CRITERION_KEYS.map((key): [string, string] => [CRITERIA[key].label, `Maximum ${CRITERIA[key].maxPoints} points`]),
    ["Ratings", ratings.join("; ")],
    ["Maybe", "Half points. The missing fact is stated in the Ranking tab."],
    ["Tenure", `A job must last at least ${MIN_TENURE_MONTHS} months for its duties to qualify. Jobs are never added together.`],
    ["Tenure calculation", "Elapsed calendar months between the start month and the end month, calculated by code."],
    ["Combining jobs", "The strongest eligible rating in any single job is used. Extra jobs do not stack."],
    ["Combined AR score", "Customer materials invoicing + AR follow-through (maximum 75)."],
    ["Total", "Combined AR score + payroll (maximum 100). Vendor AP is shown and never added."],
    ["Gates", "Accounting degree and Advanced Excel: Met, Unverified or Documented mismatch. Gates do not change points."],
    ["Ranking", "Candidates who meet both gates first, then by total. Ties share a rank and are listed by last name; the next rank is skipped."],
    ["Who decides", "The AI only extracts quoted facts. Ratings, points, gates, totals and ranks are calculated by code."],
  ];
  rows.forEach((row) => sheet.addRow(row));
  sheet.getColumn(1).font = { bold: true };
}

/** The three-tab workbook: Ranking, Evidence and Scoring Rules. */
export async function buildWorkbook(review: Review): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  addRankingSheet(workbook, review);
  addEvidenceSheet(workbook, review);
  addRulesSheet(workbook);
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
