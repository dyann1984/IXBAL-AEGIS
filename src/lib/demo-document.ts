/**
 * Synthetic demo document, authored for this project. All parties, amounts and dates are fictitious.
 * The ground-truth answer key lives in /eval (outside src/) so the engine can never read it.
 * The "Ley Imaginaria" cited below deliberately does not exist, to test citation verification.
 */
export const DEMO_DOCUMENT = {
  id: "demo-contrato-001",
  title: "Contrato de arrendamiento (sintético)",
  text: `CONTRATO DE ARRENDAMIENTO

Celebrado el 15 de marzo de 2025 entre Juan Pérez Ficticio (ARRENDADOR) y María López Imaginaria (ARRENDATARIA).

PRIMERA. El inmueble se arrienda por un plazo de 12 meses, del 1 de abril de 2025 al 31 de enero de 2026.

SEGUNDA. La renta mensual es de $8,500.00 (ocho mil pesos 00/100 M.N.), pagadera dentro de los primeros cinco días de cada mes.

TERCERA. En caso de retraso, la ARRENDATARIA pagará una pena convencional del 20% diario sobre el monto total de la renta anual, sin posibilidad de reclamación alguna.

CUARTA. La ARRENDATARIA renuncia a cualquier derecho de acudir ante autoridad competente en caso de controversia.

QUINTA. Conforme al artículo 9999 de la Ley Imaginaria de Arrendamientos, el contrato se rescindirá sin previo aviso.

SEXTA. El depósito en garantía será de ______ pesos.

SÉPTIMA. La ARRENDATARIA se obligan a mantener el inmueble en buenas condiciones, y a entregarlo en la fecha pactada.

OCTAVA. Firmado el 3 de marzo de 2025.`,
} as const;
