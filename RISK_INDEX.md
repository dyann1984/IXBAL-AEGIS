# Risk index (orientative) — methodology v1
S = Σ weight(severity) over findings not REJECTED by Red Team; weights: critical 20, high 12, medium 6, low 2.
Index = round(100 · (1 − e^(−S/40))), range 0–100, saturating, deterministic (same findings → same index; covered by tests).
It is NOT a probability of fraud, of a document being invalid, or of any judicial outcome.