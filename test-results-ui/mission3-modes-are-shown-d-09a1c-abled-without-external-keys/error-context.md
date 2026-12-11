# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mission3.spec.ts >> modes are shown, deterministic is default, hybrid disabled without external keys
- Location: e2e\mission3.spec.ts:8:1

# Error details

```
Error: page.screenshot: Protocol error (Page.captureScreenshot): Unable to capture screenshot
Call log:
  - taking page screenshot
  - waiting for fonts to load...
  - fonts loaded

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - complementary [ref=e3]:
      - link "IXBAL AEGIS" [ref=e4] [cursor=pointer]:
        - /url: /dashboard
        - img "IXBAL AEGIS" [ref=e5]:
          - generic [ref=e7]: IXBAL
          - generic [ref=e22]: EGIS
      - navigation "Principal" [ref=e25]:
        - link "Inicio" [ref=e26] [cursor=pointer]:
          - /url: /dashboard
        - link "Nueva revisión" [ref=e30] [cursor=pointer]:
          - /url: ""
        - link "Mis documentos" [ref=e34] [cursor=pointer]:
          - /url: /documents
        - link "Agentes IXBAL" [ref=e37] [cursor=pointer]:
          - /url: /agents
        - link "Doc Studio" [ref=e41] [cursor=pointer]:
          - /url: /studio
        - link "Cronograma" [ref=e45] [cursor=pointer]:
          - /url: /chronos
        - link "Seguridad AEGIS" [ref=e50] [cursor=pointer]:
          - /url: /security
        - link "Configuración" [ref=e54] [cursor=pointer]:
          - /url: /settings
      - generic [ref=e58]:
        - generic [ref=e59]:
          - generic [ref=e60]: Idioma
          - group "Idioma" [ref=e61]:
            - button "es" [pressed] [ref=e62]
            - button "en" [ref=e63]
        - generic [ref=e64]:
          - paragraph [ref=e65]: Sesión activa
          - paragraph [ref=e66]: dev@local.invalid
        - button "Cerrar sesión" [ref=e67]
    - generic [ref=e71]:
      - status [ref=e72]: MODO LOCAL DE DESARROLLO · sin Supabase · los datos se guardan en .aegis-local/ de este equipo
      - main [ref=e73]:
        - generic [ref=e74]:
          - heading "Nueva revisión" [level=1] [ref=e75]
          - paragraph [ref=e76]: "Carga un documento para analizarlo antes de firmarlo o presentarlo. Flujo: cargar → procesar → analizar → verificar → resultados."
          - generic [ref=e77]:
            - generic [ref=e78]:
              - paragraph [ref=e84]: Arrastra un documento aquí
              - paragraph [ref=e85]: PDF (digital o escaneado), DOCX, TXT, JPG o PNG · máx. 1 MB
              - generic [ref=e86]:
                - generic [ref=e87] [cursor=pointer]:
                  - text: Seleccionar archivo
                  - button "Seleccionar archivo" [ref=e88]
                - generic [ref=e89] [cursor=pointer]:
                  - text: Capturar con cámara
                  - button "Capturar con cámara" [ref=e93]
            - group "Modo de análisis" [ref=e94]:
              - generic [ref=e96] [cursor=pointer]:
                - radio "Determinista (sin IA) Solo reglas locales. Sin red ni modelos." [checked] [ref=e97]
                - generic [ref=e98]: Determinista (sin IA)Solo reglas locales. Sin red ni modelos.
              - generic [ref=e99] [cursor=pointer]:
                - radio "Local privado Reglas + Ollama (qwen3:4b-instruct-2507-q4_K_M) + verificación en fuentes oficiales (solo se consultan nombres de leyes y artículos)." [ref=e100]
                - generic [ref=e101]: Local privadoReglas + Ollama (qwen3:4b-instruct-2507-q4_K_M) + verificación en fuentes oficiales (solo se consultan nombres de leyes y artículos).
              - generic [ref=e102] [cursor=pointer]:
                - radio "Híbrido (proveedor externo autorizado) Sin claves de Claude/Gemini configuradas." [disabled] [ref=e103]
                - generic [ref=e104]: Híbrido (proveedor externo autorizado)Sin claves de Claude/Gemini configuradas.
            - button "Analizar documento" [disabled] [ref=e106]
            - paragraph [ref=e110]: Se valida el tipo real del archivo, se calcula su SHA-256 y el original se conserva sin cambios.
          - heading "Cámara y escáner (OCR en su navegador)" [level=2] [ref=e111]
          - generic [ref=e114]:
            - generic [ref=e115]:
              - paragraph [ref=e116]: Arrastre aquí PDF, DOCX, TXT, JPG o PNG · o use los botones · hasta 12 fotografías por captura
              - group "Origen del documento" [ref=e117]:
                - button "Tomar fotografía" [ref=e118]
                - generic [ref=e122] [cursor=pointer]:
                  - text: Escanear con el dispositivo
                  - button "Escanear con el dispositivo" [ref=e128]
                - generic [ref=e129] [cursor=pointer]:
                  - text: Cargar archivo (PDF, DOCX, TXT, JPG, PNG)
                  - button "Cargar archivo (PDF, DOCX, TXT, JPG, PNG)" [ref=e134]
              - button "ESCANEAR DOCUMENTO" [disabled] [ref=e136]
              - paragraph [ref=e137]: El OCR se ejecuta en su navegador (Tesseract.js, español e inglés). El texto extraído se analiza y se guarda en su cuenta privada.
            - complementary "Escáner AEGIS" [ref=e138]:
              - 'img "Progreso del escaneo: 0 %" [ref=e140]'
              - paragraph [ref=e146]: Listo para escanear
              - list "Etapas reales" [ref=e147]:
                - listitem [ref=e148]:
                  - generic [ref=e150]: Capturar documento
                - listitem [ref=e151]:
                  - generic [ref=e153]: Validar integridad (SHA-256)
                - listitem [ref=e154]:
                  - generic [ref=e156]: Extraer texto (OCR en el navegador)
                - listitem [ref=e157]:
                  - generic [ref=e159]: "Agentes AEGIS: errores, contradicciones, fraude, fundamentos"
                - listitem [ref=e160]:
                  - generic [ref=e162]: Resultado y propuestas de corrección
              - paragraph [ref=e163]: Corrección, aprobación humana y exportación se realizan en el panel de resultados.
      - contentinfo [ref=e164]: IXBAL AEGIS no sustituye a un profesional del derecho ni garantiza resultados judiciales.
    - button "Abrir asistente IXBAL" [ref=e166]:
      - 'img "IXBAL: Orquestadora · guardiana jurídica" [ref=e169]'
      - generic [ref=e224]: IXBAL
  - generic [ref=e227]:
    - generic [ref=e228]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e230]:
      - button "Open Next.js Dev Tools" [ref=e231]
      - button "Open 1 issue" [ref=e236]:
        - generic [ref=e237]:
          - generic [aria-hidden] [ref=e238]: "0"
          - generic [ref=e239]: "1"
        - text: Issue
      - button "Collapse badge" [ref=e240]
  - alert [ref=e243]
```

# Test source

```ts
  1  | import { mkdirSync } from "node:fs";
  2  | import { expect, test } from "@playwright/test";
  3  | import { DEMO_DOCUMENT } from "../src/lib/demo-document";
  4  | 
  5  | const SHOTS = "docs/screenshots";
  6  | mkdirSync(SHOTS, { recursive: true });
  7  | 
  8  | test("modes are shown, deterministic is default, hybrid disabled without external keys", async ({ page }) => {
  9  |   await page.goto("/review/new");
  10 |   await expect(page.getByTestId("mode-deterministic")).toBeChecked();
  11 |   await expect(page.getByTestId("mode-hybrid")).toBeDisabled();
  12 |   await expect(page.getByText("Modo de análisis")).toBeVisible();
> 13 |   await page.screenshot({ path: `${SHOTS}/03-upload-modes.png`, fullPage: true });
     |              ^ Error: page.screenshot: Protocol error (Page.captureScreenshot): Unable to capture screenshot
  14 | });
  15 | 
  16 | test("deterministic analysis reports its active mode honestly; chatbot answers grounded in the analysis", async ({ page }) => {
  17 |   await page.goto("/review/new");
  18 |   await page.getByTestId("file-input").setInputFiles({ name: `m3-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(DEMO_DOCUMENT.text + `\n\n(m3 ${Date.now()})`) });
  19 |   await page.getByTestId("analyze").click();
  20 |   await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  21 |   await expect(page.getByTestId("mode-badge")).toContainText("DETERMINISTA");
  22 |   await page.getByTestId("finding-item").first().click();
  23 |   await expect(page.getByTestId("category").first()).toBeVisible();
  24 | 
  25 |   // floating assistant (not in the sidebar), minimizable, grounded
  26 |   await page.getByTestId("assistant-open").click();
  27 |   const box = page.getByTestId("assistant");
  28 |   await expect(box).toContainText("IXBAL");
  29 |   await expect(box).toContainText("no es abogada");
  30 |   await box.getByLabel("Usar modelo local").uncheck();
  31 |   await page.getByTestId("chat-input").fill("¿Qué dice el hallazgo sobre rescisión sin previo aviso?");
  32 |   await page.getByTestId("chat-send").click();
  33 |   const msg = page.getByTestId("assistant-msg").last();
  34 |   await expect(msg).toContainText("sin modelo", { timeout: 20_000 });
  35 |   await expect(msg).toContainText("Fuentes");
  36 |   await page.getByTestId("chat-input").fill("zzzqqq xylophone");
  37 |   await page.getByTestId("chat-send").click();
  38 |   await expect(page.getByTestId("assistant-msg").last()).toContainText("me abstengo", { timeout: 20_000 });
  39 |   await page.screenshot({ path: `${SHOTS}/05-results-assistant.png`, fullPage: false });
  40 |   await box.getByLabel("Minimizar").click();
  41 |   await expect(page.getByTestId("assistant-open")).toBeVisible();
  42 |   await page.screenshot({ path: `${SHOTS}/04-results.png`, fullPage: true });
  43 | });
  44 | 
  45 | test("screenshots: login, dashboard, agents center", async ({ page }) => {
  46 |   await page.goto("/login"); await page.screenshot({ path: `${SHOTS}/01-login.png`, fullPage: true });
  47 |   await page.goto("/dashboard"); await page.screenshot({ path: `${SHOTS}/02-dashboard.png`, fullPage: true });
  48 |   await page.goto("/agents"); await page.screenshot({ path: `${SHOTS}/06-agents.png`, fullPage: true });
  49 | });
  50 | 
  51 | // Opt-in real-model run: AEGIS_E2E_OLLAMA=1 (slow: local 4B model on a 4 GB GPU).
  52 | test("LIVE local-private: real Ollama + real official sources", async ({ page }) => {
  53 |   test.skip(process.env.AEGIS_E2E_OLLAMA !== "1", "set AEGIS_E2E_OLLAMA=1");
  54 |   test.setTimeout(1_000_000);
  55 |   const text = `CONTRATO DE ARRENDAMIENTO\n\nPRIMERA. El arrendador podrá rescindir sin previo aviso, conforme al artículo 9999 del Código Civil Federal.\n\nSEGUNDA. Las partes se sujetan al artículo 2398 del Código Civil Federal.\n\nTERCERA. La renta mensual será de $10,000.00 (cinco mil pesos 00/100 M.N.). (live ${Date.now()})`;
  56 |   await page.goto("/review/new");
  57 |   await page.getByTestId("file-input").setInputFiles({ name: `live-${Date.now()}.txt`, mimeType: "text/plain", buffer: Buffer.from(text) });
  58 |   await page.getByTestId("mode-local-private").check();
  59 |   await page.getByTestId("analyze").click();
  60 |   await page.waitForURL(/\/review\/[0-9a-f-]{36}$/, { timeout: 980_000 });
  61 |   await expect(page.getByTestId("mode-badge")).toContainText("LOCAL PRIVADO");
  62 |   await expect(page.getByTestId("references")).toContainText("Inexistente confirmada");
  63 |   await page.screenshot({ path: `${SHOTS}/07-live-local-private.png`, fullPage: true });
  64 | });
  65 | 
```