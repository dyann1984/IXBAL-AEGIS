import { describe, expect, it } from "vitest";
import { IngestError, sha256, validateUpload } from "@/core/ingest";
import { PDFDocument } from "pdf-lib";

const txt = (s: string) => Buffer.from(s, "utf8");
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

describe("ingest validation", () => {
  it("accepts a valid TXT and computes SHA-256", () => {
    const r = validateUpload(txt("hola"), "a.txt", "text/plain");
    expect(r.mime).toBe("text/plain");
    expect(r.sha256).toBe(sha256(txt("hola")));
    expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it("accepts a real PDF by signature", async () => {
    const d = await PDFDocument.create(); d.addPage();
    const buf = Buffer.from(await d.save());
    expect(validateUpload(buf, "x.pdf", "application/pdf").mime).toBe("application/pdf");
  });
  it("rejects an executable renamed to .pdf (bad signature)", () => {
    const exe = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(64, 1)]);
    expect(() => validateUpload(exe, "x.pdf", "application/pdf")).toThrowError(IngestError);
  });
  it("rejects extension/content mismatch and declared-MIME mismatch", () => {
    expect(() => validateUpload(png, "x.pdf", "application/pdf")).toThrow(/extensión/);
    expect(() => validateUpload(png, "x.png", "application/pdf")).toThrow(/MIME/);
  });
  it("rejects empty and oversized files", () => {
    expect(() => validateUpload(Buffer.alloc(0), "a.txt", "text/plain")).toThrow(/vacío/);
    expect(() => validateUpload(txt("x".repeat(2000)), "a.txt", "text/plain", 1000)).toThrow(/límite/);
  });
  it("rejects binary garbage and a bare ZIP that is not a DOCX", () => {
    expect(() => validateUpload(Buffer.from([0, 1, 2, 3, 0, 255]), "a.txt", "text/plain")).toThrowError(IngestError);
    const zip = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("junk.txt")]);
    expect(() => validateUpload(zip, "a.docx", "")).toThrowError(IngestError);
  });
  it("sanitizes hostile file names", () => {
    expect(validateUpload(txt("hola"), "..\\..\\<script>.txt", "text/plain").safeName).not.toMatch(/[<>\\/]/);
  });
});
