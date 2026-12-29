---
name: manopla-interaction-engine
description: Implementa o motor de interação por raycast, velocidade angular, multi-cliques (1x a 5x+) e modos de repouso (rotação lenta ou imóvel).
---

# Motor de Interação (Velocidade, Ângulo e Multi-Clique)

## Quando usar

Ao desenvolver raycasting, detecção de zona, gestos de arrasto/velocidade ou máquina de estados de cliques.

## Procedimento

1. **Telemetria de movimento:** calcule `angularVelocity` (rad/s) em janela deslizante e mapeie para tiers (`slow`, `medium`, `fast`, `hyper`).
2. **Matriz de cliques:** capture `clickCount` (1, 2, 3, 4, 5+) + `hitZone` (`stone:*`, `finger:*`, `palm`, `back`, `cuff`, `void`) para disparar animações distintas (abrir/fechar punho, estalo, pulso de joia, varredura).
3. **Modos de estabilidade:** suporte `restMode: "slow-spin" | "still"` e permita alternar via clique/atalho sem quebrar o ciclo automático de montagem quando ativo.
4. **Determinismo:** centralize transições em uma state machine única para evitar conflito entre arrasto, multi-clique e desmontagem.
