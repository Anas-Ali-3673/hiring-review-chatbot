import "server-only";
import type { Backend } from "../types";
import { blobBackend } from "./blob";
import { fileBackend } from "./files";

/** Vercel sets BLOB_READ_WRITE_TOKEN when a Blob store is connected to the project. */
export const backend: Backend = process.env.BLOB_READ_WRITE_TOKEN ? blobBackend : fileBackend;
