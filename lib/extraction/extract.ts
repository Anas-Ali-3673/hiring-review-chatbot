import "server-only";
import { generateJson } from "@/lib/ai/gemini";
import { EXTRACTION_SYSTEM, extractionUser } from "./prompt";
import { extractionResponseSchema, extractionSchema, type RawExtraction } from "./schema";

/** One AI call per resume, so text in one resume cannot reach another. */
export async function extractFacts(fileName: string, resumeText: string): Promise<RawExtraction> {
  const reply = await generateJson({
    system: EXTRACTION_SYSTEM,
    user: extractionUser(fileName, resumeText),
    schema: extractionResponseSchema,
  });
  return extractionSchema.parse(reply);
}
