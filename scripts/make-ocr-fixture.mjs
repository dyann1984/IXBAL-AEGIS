import { chromium } from "@playwright/test";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 900, height: 260 } });
await p.setContent(`<body style="margin:0;background:#fff"><div style="font:34px Arial;color:#000;padding:30px;line-height:1.5">CONTRATO DE ARRENDAMIENTO<br>La renta mensual es de $8,500.00 pesos.</div></body>`);
await p.screenshot({ path: "tests/fixtures/ocr-sample.png" });
await b.close();
