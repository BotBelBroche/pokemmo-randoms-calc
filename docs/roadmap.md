# Roadmap técnico

## Fase 1 — Base estável

- [x] Remover `.venv` e `.idea` do ZIP final.
- [x] Corrigir `requirements.txt` em UTF-8.
- [x] Criar `run.py` funcional.
- [x] Tornar o backend importável como package Python.
- [x] Corrigir paths dos JSONs no backend com `pathlib`.
- [x] Servir o frontend através do Flask em `/`.
- [x] Adicionar fallback estático para GitHub Pages.
- [x] Corrigir `set_routes.py` para normalizar moves sem sobrescrever a lista normalizada.

## Fase 2 — Damage calculator jogável

- [x] Usar level do defensor no HP/stats do defensor.
- [x] Usar priority real vinda dos dados dos moves.
- [x] Corrigir paralysis para mecânica de Gen 5: Speed ×0.25.
- [x] Corrigir Life Orb recoil para 10% do HP máximo do atacante.
- [x] Separar hazards antes do hit de recovery/residual no fim do turno.
- [x] Adicionar suporte básico a Return, Frustration, Hidden Power e Gyro Ball.
- [x] Adicionar Sandstorm Sp. Def boost para Rock types.
- [x] Adicionar fallback para moves de power variável ainda não suportados.

## Fase 3 — Próximas prioridades

1. Adicionar Natures ao HTML e JS.
2. Adicionar IVs/EVs editáveis por stat.
3. Adicionar Current HP do defensor.
4. Adicionar status real: burn, poison, toxic, sleep, freeze, paralysis.
5. Implementar burn physical attack drop, Guts e Facade corretamente.
6. Implementar moves variáveis: Low Kick, Grass Knot, Heavy Slam, Heat Crash, Eruption, Water Spout, Flail, Reversal.
7. Implementar items importantes: Assault Vest, Expert Belt, Muscle Band, Wise Glasses, Gems se aplicável ao PokeMMO.
8. Implementar abilities importantes: Blaze, Torrent, Overgrow, Swarm, Thick Fat, Multiscale, Marvel Scale, Unaware, Download, Analytic, Reckless.
9. Criar import/export de sets estilo Smogon/PokePaste.
10. Criar presets de Randoms por Pokémon quando tiveres dados reais de sets.

## Nota

O objetivo é aproximar o fluxo e funcionalidades do calculator de referência, mas mantendo implementação própria e progressiva.

## Fase 4 — Beta pública estática (0.9.0-beta.1)

- [x] Site 100% estático no GitHub Pages (sem servidor nem base de dados).
- [x] Jogadores não adicionam nem votam em sets; só o dono gere os sets.
- [x] App de administração privada (adicionar, editar, apagar, publicar).
- [x] Botão de feedback (GitHub Issues / Discord).
- [x] Remover dependência da CDN do Bootstrap; layout responsivo; melhorias gráficas.
- [ ] Atualizar os dados (`python tools/update_data.py`) sempre que o PokéMMO acrescentar conteúdo novo.
- [ ] Multi-hit com número de hits; mais moves de power variável.
