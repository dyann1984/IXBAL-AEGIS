import { createHash } from "node:crypto";

export const ALLOWED = {
  "application/pdf": ["pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "text/plain": ["txt"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
} as const;
export type AllowedMime = keyof typeof ALLOWED;

export class IngestError extends Error {
  constructor(public code: "EMPTY" | "TOO_LARGE" | "TYPE" | "SIGNATURE" | "CORRUPT" | "EXT" | "NO_TEXT", message: string) {
    super(message);
  }
}

export function maxUploadBytes(env: Record<string, string | undefined> = process.env): number {
  // Vercel serverless request bodies are capped at ~4.5 MB: default to 4 MB there (direct-to-Storage upload is not implemented).
  const mb = Number(env.AEGIS_MAX_UPLOAD_MB ?? (env.VERCEL ? "4" : "10"));
  return Math.min(Math.max(Number.isFinite(mb) ? mb : (env.VERCEL ? 4 : 10), 0.001), env.VERCEL ? 4 : 50) * 1024 * 1024;
}

export const sha256 = (b: Buffer | Uint8Array) => createHash("sha256").update(b).digest("hex");

function startsWith(b: Buffer, sig: number[]) {
  return b.length >= sig.length && sig.every((v, i) => b[i] === v);
}

/** Detect type from binary signature (never trust the client MIME or extension). */
export function sniffMime(b: Buffer): AllowedMime | null {
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(b, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(b, [0x50, 0x4b, 0x03, 0x04])) {
    // ZIP container: must be a real DOCX (word/document.xml entry present in the central directory text)
    const head = b.toString("latin1");
    if (head.includes("word/document.xml") && head.includes("[Content_Types].xml")) {
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
    return null;
  }
  // Plain text: valid UTF-8, no NUL bytes, no control chars beyond whitespace.
  if (b.includes(0)) return null;
  try {
    const s = new TextDecoder("utf-8", { fatal: true }).decode(b);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)) return null;
    return "text/plain";
  } catch {
    return null;
  }
}

/** Zip-bomb guard: reads ONLY the central directory (nothing is decompressed) and bounds entry count, declared total size and per-entry ratio. */
export const ZIP_LIMITS = { entries: 500, totalBytes: 50 * 1024 * 1024, ratio: 100, ratioFloor: 1024 * 1024 };
export function inspectZip(b: Buffer, lim = ZIP_LIMITS): void {
  const bad = (m: string) => new IngestError("CORRUPT", m);
  const min = Math.max(0, b.length - 22 - 65535);
  let eocd = -1;
  for (let i = b.length - 22; i >= min; i--) if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw bad("El archivo DOCX está dañado (estructura ZIP incompleta).");
  const count = b.readUInt16LE(eocd + 10);
  let off = b.readUInt32LE(eocd + 16);
  if (count > lim.entries) throw bad("El DOCX contiene demasiados elementos internos.");
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (off + 46 > b.length || b.readUInt32LE(off) !== 0x02014b50) throw bad("El archivo DOCX está dañado (directorio ZIP inválido).");
    const comp = b.readUInt32LE(off + 20), raw = b.readUInt32LE(off + 24);
    const nameLen = b.readUInt16LE(off + 28), extraLen = b.readUInt16LE(off + 30), cmtLen = b.readUInt16LE(off + 32);
    if (raw === 0xffffffff || comp === 0xffffffff) throw bad("DOCX con tamaños ZIP64 no admitido.");
    total += raw;
    if (total > lim.totalBytes) throw bad("El contenido descomprimido del DOCX excede el límite seguro.");
    if (raw > lim.ratioFloor && raw / Math.max(comp, 1) > lim.ratio) throw bad("El DOCX tiene una razón de compresión sospechosa (posible bomba de compresión).");
    off += 46 + nameLen + extraLen + cmtLen;
  }
}

export function validateUpload(
  buf: Buffer,
  fileName: string,
  declaredMime: string,
  maxBytes = maxUploadBytes(),
): { mime: AllowedMime; sha256: string; safeName: string } {
  if (buf.length === 0) throw new IngestError("EMPTY", "El archivo está vacío.");
  if (buf.length > maxBytes) throw new IngestError("TOO_LARGE", `El archivo excede el límite de ${(maxBytes / 1048576).toFixed(0)} MB.`);
  const mime = sniffMime(buf);
  if (!mime) throw new IngestError("SIGNATURE", "El contenido no corresponde a un formato permitido (PDF, DOCX, TXT, JPG, PNG).");
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") inspectZip(buf);
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!(ALLOWED[mime] as readonly string[]).includes(ext))
    throw new IngestError("EXT", "La extensión del archivo no coincide con su contenido.");
  if (declaredMime && declaredMime !== mime && declaredMime !== "application/octet-stream")
    throw new IngestError("TYPE", "El tipo MIME declarado no coincide con el contenido real.");
  const safeName = fileName.replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, "_").slice(0, 120) || `documento.${ext}`;
  return { mime, sha256: sha256(buf), safeName };
}
