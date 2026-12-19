import "server-only";
import { extractText, getDocumentProxy } from "unpdf";

/** Below this many characters a file cannot support a fair assessment. */
export const MIN_READABLE_CHARACTERS = 200;

export type ReadResult =
  | { ok: true; text: string; pageCount: number }
  | { ok: false; reason: string };

const PDF_SIGNATURE = "%PDF-";

function explain(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/password|encrypt/i.test(message)) return "The PDF is password-protected, so its text could not be read.";
  return "The file is damaged or is not a valid PDF.";
}

/**
 * Reads the text of one uploaded resume. A file that cannot be read is
 * returned with the reason; it is listed for the reviewer and never scored.
 */
export async function readResume(fileName: string, bytes: Uint8Array): Promise<ReadResult> {
  if (bytes.length === 0) return { ok: false, reason: "The file is empty." };
  const signature = new TextDecoder("latin1").decode(bytes.slice(0, 1024));
  if (!signature.includes(PDF_SIGNATURE)) {
    const extension = fileName.includes(".") ? fileName.split(".").pop() : "none";
    return { ok: false, reason: `Not a PDF file (extension: ${extension}). Only PDF resumes can be read.` };
  }

  try {
    const pdf = await getDocumentProxy(bytes.slice());
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    const joined = text.map((page) => page.trim()).join("\n\n");
    const characters = joined.replace(/\s+/g, "").length;
    if (characters === 0) {
      return { ok: false, reason: "No selectable text was found (the PDF looks like a scanned image). It needs OCR or a text version." };
    }
    if (characters < MIN_READABLE_CHARACTERS) {
      return { ok: false, reason: `Only ${characters} characters of text were found, too little to assess.` };
    }
    return { ok: true, text: joined, pageCount: totalPages };
  } catch (error) {
    return { ok: false, reason: explain(error) };
  }
}
