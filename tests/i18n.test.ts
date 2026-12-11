import { describe, expect, it } from "vitest";
import { dictionaries } from "@/lib/i18n";

describe("i18n", () => {
  it("es and en define exactly the same keys with non-empty values", () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(dictionaries.es).sort());
    for (const lang of ["es", "en"] as const)
      for (const v of Object.values(dictionaries[lang])) expect(v.trim().length).toBeGreaterThan(0);
  });
});
