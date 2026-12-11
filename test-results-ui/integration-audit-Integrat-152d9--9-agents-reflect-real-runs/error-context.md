# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: integration-audit.spec.ts >> Integration audit: ES/EN switch, all nav links, and 9 agents reflect real runs
- Location: e2e\integration-audit.spec.ts:16:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('agent-ixbal-core')
Expected substring: "Activo en ejecuciones previas"
Received string:    "IXBALOrquestadora · guardiana jurídicaEjecutado 2 vez/vecesCoordina a los agentes, consolida hallazgos y calcula el índice orientativo de riesgo.Hallazgos emitidos20Evidencias vinculadas0Duración media69 msErrores observados0Actividad reciente11/12/2026, 3:37:09 p.m.Abrir espacio de trabajo →"
Timeout: 5000ms

Call log:
  - Expect "toContainText" getByTestId('agent-ixbal-core') with timeout 5000ms
  - waiting for getByTestId('agent-ixbal-core')
    13 × locator resolved to <a href="/agents/ixbal" data-testid="agent-ixbal-core" aria-label="Abrir espacio de trabajo de IXBAL" class="stone relative block overflow-hidden p-4 text-sm transition hover:border-turquoise/70 hover:shadow-[0_0_30px_-8px_#00d9d0]">…</a>
       - unexpected value "IXBALOrquestadora · guardiana jurídicaEjecutado 2 vez/vecesCoordina a los agentes, consolida hallazgos y calcula el índice orientativo de riesgo.Hallazgos emitidos20Evidencias vinculadas0Duración media69 msErrores observados0Actividad reciente11/12/2026, 3:37:09 p.m.Abrir espacio de trabajo →"

```

```yaml
- link "Abrir espacio de trabajo de IXBAL":
  - /url: /agents/ixbal
  - 'img "IXBAL: Orquestadora · guardiana jurídica"'
  - heading "IXBAL" [level=2]
  - paragraph: Orquestadora · guardiana jurídica
  - paragraph: Ejecutado 2 vez/veces
  - paragraph: Coordina a los agentes, consolida hallazgos y calcula el índice orientativo de riesgo.
  - term: Hallazgos emitidos
  - definition: "20"
  - term: Evidencias vinculadas
  - definition: "0"
  - term: Duración media
  - definition: 69 ms
  - term: Errores observados
  - definition: "0"
  - term: Actividad reciente
  - definition: 11/12/2026, 3:37:09 p.m.
  - paragraph: Abrir espacio de trabajo →
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { DEMO_DOCUMENT } from "../src/lib/demo-document";
  3  | 
  4  | const ALL_AGENTS = [
  5  |   "ixbal-core",
  6  |   "xray",
  7  |   "kin",
  8  |   "balam",
  9  |   "chronos",
  10 |   "ahtzib",
  11 |   "helios",
  12 |   "redteam",
  13 |   "aegis",
  14 | ];
  15 | 
  16 | test("Integration audit: ES/EN switch, all nav links, and 9 agents reflect real runs", async ({ page }) => {
  17 |   // 1. Bilingual ES/EN on /login
  18 |   await page.goto("/login");
  19 |   await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  20 |   await page.getByRole("button", { name: "en", exact: true }).click();
  21 |   await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  22 |   await page.getByRole("button", { name: "es", exact: true }).click();
  23 |   await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  24 | 
  25 |   // 2. Analyze a real document so all 9 agents have real runs
  26 |   await page.goto("/review/new");
  27 |   await page.getByTestId("file-input").setInputFiles({
  28 |     name: `audit-${Date.now()}.txt`,
  29 |     mimeType: "text/plain",
  30 |     buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(audit ${Date.now()})`),
  31 |   });
  32 |   await page.getByTestId("analyze").click();
  33 |   await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  34 | 
  35 |   // 3. Verify all 9 agents reflect real recorded runs on /agents
  36 |   await page.goto("/agents");
  37 |   for (const id of ALL_AGENTS) {
  38 |     const card = page.getByTestId(`agent-${id}`);
  39 |     await expect(card).toBeVisible();
> 40 |     await expect(card).toContainText("Activo en ejecuciones previas");
     |                        ^ Error: expect(locator).toContainText(expected) failed
  41 |   }
  42 | 
  43 |   // 4. Verify all sidebar navigation links resolve cleanly
  44 |   await page.goto("/dashboard");
  45 |   const nav = page.getByRole("navigation", { name: "Principal" });
  46 |   const hrefs = [
  47 |     "/dashboard",
  48 |     "/review/new",
  49 |     "/documents",
  50 |     "/agents",
  51 |     "/studio",
  52 |     "/chronos",
  53 |     "/security",
  54 |     "/settings",
  55 |   ];
  56 |   for (const href of hrefs) {
  57 |     await nav.locator(`a[href="${href}"]`).click();
  58 |     await page.waitForURL(new RegExp(`${href.replace("/", "\\/")}$`));
  59 |     await expect(page.locator("h1").first()).toBeVisible();
  60 |   }
  61 | 
  62 |   // 5. Verify Logout button is present and redirects to /login
  63 |   await page.getByTestId("logout").click();
  64 |   await page.waitForURL(/\/login$/);
  65 | });
  66 | 
```