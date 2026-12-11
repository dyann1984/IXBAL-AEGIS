/**
 * Synthetic demo document, authored for this project. All parties, amounts and dates are fictitious.
 * `seededErrors` is the ground-truth key later used by the evaluation corpus (MISSION 002+).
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
  seededErrors: [
    { id: "E1", type: "DATE", es: "El plazo de 12 meses no coincide con las fechas (1 abr 2025 – 31 ene 2026 son 10 meses).", en: "The 12-month term does not match the dates (1 Apr 2025 – 31 Jan 2026 is 10 months)." },
    { id: "E2", type: "DATE", es: "Firma del 3 de marzo, anterior a la celebración del 15 de marzo.", en: "Signed 3 March, before the 15 March execution date." },
    { id: "E3", type: "AMOUNT", es: "Monto en número ($8,500) y en letra (ocho mil) no coinciden.", en: "Numeric ($8,500) and written (eight thousand) amounts do not match." },
    { id: "E4", type: "CLAUSE", es: "Pena convencional del 20% diario sobre renta anual: potencialmente desproporcionada.", en: "20% daily penalty on annual rent: potentially disproportionate." },
    { id: "E5", type: "CLAUSE", es: "Renuncia total a acudir ante autoridad: renuncia de derechos potencialmente problemática.", en: "Blanket waiver of access to authorities: potentially problematic rights waiver." },
    { id: "E6", type: "CITATION", es: "Cita a una ley inexistente (artículo 9999 de la «Ley Imaginaria»).", en: "Cites a non-existent statute (article 9999 of the “Ley Imaginaria”)." },
    { id: "E7", type: "OMISSION", es: "Depósito en garantía en blanco.", en: "Security deposit left blank." },
    { id: "E8", type: "WRITING", es: "Concordancia: «La ARRENDATARIA se obligan».", en: "Agreement error: “La ARRENDATARIA se obligan”." },
  ],
} as const;
