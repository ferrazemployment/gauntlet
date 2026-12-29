---
name: manopla-rig-assembly
description: Estrutura hierarquia articulada, estados de montagem/desmontagem tipo armadura, foco nas joias do infinito e animações 360 graus.
---

# Rigging, Articulação e Montagem/Desmontagem

## Quando usar

Ao criar ou refatorar a cena 3D, pivots, eixos de dedos, highlights das joias ou o ciclo automático de armadura.

## Procedimento

1. **Normalização de pivôs:** garanta pivôs em juntas reais (MCP, PIP, DIP, punho, placas dorsais) e remova qualquer mesh de mão/pele.
2. **Camadas de desmontagem:** defina vetores `explodeOffset` e rotações escalonadas por peça para que a manopla desmonte e remonte em sequência (nunca tudo de uma vez).
3. **Animação 360° e joias:** implemente `angleSector` (frente, palma, dorso, laterais, base, topo) e `stoneFocus` (destaque emissivo, câmera/offset sutil, micro-órbita).
4. **Ciclo autônomo:** suporte `autoAssemblyInterval` com transições suaves (easing) e reporte de estado (`assembling`, `disassembling`, `locked`).
