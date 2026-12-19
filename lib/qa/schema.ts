import { z } from "zod";
import { CLAIM_LABELS, VERDICTS } from "./prompt";

const claim = z.object({ statement: z.string(), label: z.enum(CLAIM_LABELS), quote: z.string() });
export type RawClaim = z.infer<typeof claim>;

export const singleReplySchema = z.object({ claims: z.array(claim) });
export const batchReplySchema = z.object({
  results: z.array(z.object({ file_name: z.string(), verdict: z.enum(VERDICTS), claims: z.array(claim) })),
});

const text = { type: "STRING" };
const claimShape = {
  type: "OBJECT",
  properties: { statement: text, label: { type: "STRING", enum: [...CLAIM_LABELS] }, quote: text },
  required: ["statement", "label", "quote"],
};
const claimList = { type: "ARRAY", items: claimShape };

export const singleResponseSchema = { type: "OBJECT", properties: { claims: claimList }, required: ["claims"] };
export const batchResponseSchema = {
  type: "OBJECT",
  properties: {
    results: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { file_name: text, verdict: { type: "STRING", enum: [...VERDICTS] }, claims: claimList },
        required: ["file_name", "verdict", "claims"],
      },
    },
  },
  required: ["results"],
};
