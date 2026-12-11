import { describe, expect, it } from "vitest";
import { DEMO_DOCUMENT } from "@/lib/demo-document";

describe("synthetic demo document", () => {
  it("contains each seeded-error marker", () => {
    const t = DEMO_DOCUMENT.text;
    expect(t).toContain("12 meses");
    expect(t).toContain("31 de enero de 2026");
    expect(t).toContain("Firmado el 3 de marzo de 2025");
    expect(t).toContain("Ley Imaginaria");
    expect(t).toContain("______ pesos");
    expect(t).toContain("ARRENDATARIA se obligan");
  });
  it("seeded-error key has unique ids", () => {
    const ids = DEMO_DOCUMENT.seededErrors.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
