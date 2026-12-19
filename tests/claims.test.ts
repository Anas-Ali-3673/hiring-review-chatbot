import { describe, expect, it } from "vitest";
import { checkClaims, checkVerdict } from "@/lib/qa/claims";

const RESUME = `Sam Sample
WORK HISTORY
Staff Accountant, Northwind Metals
Jan 2022 – Present
• Issued customer invoices for aluminum plate orders.`;

describe("answers are checked against the resume", () => {
  it("cites the resume and section for a documented claim", () => {
    const [claim] = checkClaims("sam.pdf", RESUME, [{ statement: "Sam issued invoices.", label: "Documented", quote: "Issued customer invoices for aluminum plate orders." }]);
    expect(claim).toMatchObject({ label: "Documented", citation: { fileName: "sam.pdf", section: "WORK HISTORY" } });
  });

  it("downgrades a Documented claim whose quote is not in the resume", () => {
    const [claim] = checkClaims("sam.pdf", RESUME, [{ statement: "Sam ran payroll.", label: "Documented", quote: "Processed payroll for 80 staff." }]);
    expect(claim.label).toBe("Uncertain");
    expect(claim.citation).toBeNull();
    expect(claim.note).toMatch(/not found in the resume/);
  });

  it("keeps Not found claims without a citation", () => {
    const [claim] = checkClaims("sam.pdf", RESUME, [{ statement: "No payroll work is described.", label: "Not found in reviewed documents", quote: "" }]);
    expect(claim).toMatchObject({ label: "Not found in reviewed documents", citation: null });
  });

  it("does not call a resume a match without a documented claim", () => {
    const claims = checkClaims("sam.pdf", RESUME, [{ statement: "Sam ran payroll.", label: "Documented", quote: "Processed payroll for 80 staff." }]);
    expect(checkVerdict("match", claims)).toBe("uncertain");
  });

  it("does not call a resume a match while one supporting claim is uncertain", () => {
    const claims = checkClaims("sam.pdf", RESUME, [
      { statement: "Sam issued customer invoices.", label: "Documented", quote: "Issued customer invoices for aluminum plate orders." },
      { statement: "The resume leaves out how long this lasted.", label: "Uncertain", quote: "Jan 2022 – Present" },
    ]);
    expect(checkVerdict("match", claims)).toBe("uncertain");
    expect(checkVerdict("match", claims.slice(0, 1))).toBe("match");
  });
});
