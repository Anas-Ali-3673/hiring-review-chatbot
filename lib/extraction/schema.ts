import { z } from "zod";
import { DUTY_KINDS } from "@/lib/scoring/rules";

const DEGREE_LEVELS = ["bachelor", "associate", "master", "doctorate", "other", "unclear"] as const;
const ACCOUNTING_VALUES = ["accounting", "other_field", "unclear"] as const;

/** What the AI must return for one resume. Facts only: no ratings, no points. */
export const extractionSchema = z.object({
  candidate_name: z.string(),
  jobs: z.array(
    z.object({
      employer: z.string(),
      title: z.string(),
      dates_text: z.string(),
      duties: z.array(z.object({ kind: z.enum(DUTY_KINDS), quote: z.string(), product_words: z.string() })),
    }),
  ),
  education: z.array(
    z.object({
      quote: z.string(),
      level: z.enum(DEGREE_LEVELS),
      accounting: z.enum(ACCOUNTING_VALUES),
      in_progress: z.boolean(),
    }),
  ),
  excel: z.array(z.object({ quote: z.string(), describes_workflow: z.boolean(), states_no_excel: z.boolean() })),
  instruction_like_text: z.array(z.string()),
});
export type RawExtraction = z.infer<typeof extractionSchema>;

const text = { type: "STRING" };
const flag = { type: "BOOLEAN" };
const list = (items: unknown) => ({ type: "ARRAY", items });
const object = (properties: Record<string, unknown>) => ({ type: "OBJECT", properties, required: Object.keys(properties) });

/** The same shape, in the form the Gemini API accepts. */
export const extractionResponseSchema = object({
  candidate_name: text,
  jobs: list(
    object({
      employer: text,
      title: text,
      dates_text: text,
      duties: list(object({ kind: { type: "STRING", enum: [...DUTY_KINDS] }, quote: text, product_words: text })),
    }),
  ),
  education: list(
    object({
      quote: text,
      level: { type: "STRING", enum: [...DEGREE_LEVELS] },
      accounting: { type: "STRING", enum: [...ACCOUNTING_VALUES] },
      in_progress: flag,
    }),
  ),
  excel: list(object({ quote: text, describes_workflow: flag, states_no_excel: flag })),
  instruction_like_text: list(text),
});
