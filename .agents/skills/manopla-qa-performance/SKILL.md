---
name: manopla-qa-performance
description: Mede FPS, draw calls, VRAM e latência de interação, aplicando degradação graciosa e checklists visuais de regressão.
---

# QA, Performance e Evidência Visual

## Quando usar

Antes de fechar qualquer marco, ao adicionar shaders/partículas ou ao notar quedas de FPS no Tauri/Mobile.

## Procedimento

1. **Métricas obrigatórias:** registre FPS médio/p1, draw calls, triângulos ativos e tempo de frame.
2. **Orçamento adaptativo:** reduza DPR, sombras e partículas automaticamente em `tauri-avatar` ou `mobile` se o frame ultrapassar o orçamento alvo.
3. **Matriz de verificação:** valide `1x..5x` cliques em cada zona, 4 faixas de velocidade, desmontagem/montagem automática e ausência de modal no Tauri.
4. **Relatório de progresso:** entregue resumo curto do que mudou, métricas antes/depois e caminho das capturas de verificação.
5. Ao concluir a tarefa, siga a seção **Mensagem de commit** do `AGENTS.md` da raiz do projeto.
