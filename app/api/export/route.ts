import { buildWorkbook } from "@/lib/export/workbook";
import { buildReview } from "@/lib/review/batch";
import { listRecords } from "@/lib/resumes/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const workbook = await buildWorkbook(buildReview(await listRecords()));
  return new Response(workbook, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="hiring-review.xlsx"',
    },
  });
}
