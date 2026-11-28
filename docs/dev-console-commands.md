# Comandos úteis na consola do browser (F12)

Se o browser bloquear colar na consola, escreve primeiro `allow pasting`.

| Comando | Para quê |
| --- | --- |
| `runDamageTestCases()` | Testa se os cálculos principais estão a funcionar |
| `runModifierCoverageReport()` | Lista o que está ou não suportado |
| `runModifierCoverageReport({ status: "partial" })` | Só os parciais |
| `runModifierCoverageReport({ status: "not implemented" })` | Só os não implementados |
| `runModifierCoverageReport({ category: "Move" })` | Filtrar por Move / Ability / Item |
| `openFeedbackModal()` | Abre o formulário de feedback |
