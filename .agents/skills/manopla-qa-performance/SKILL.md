---
name: manopla-qa-performance
description: Mede FPS, draw calls, VRAM e latência de interação, aplicando degradação graciosa e checklists visuais de regressão.
---

# QA, Performance e Evidência Visual

## Quando usar

Antes de fechar qualquer marco, ao adicionar shaders/partículas ou ao notar quedas de FPS no Tauri/Mobile.

## Procedimento

1. **Métricas obrigatórias:** registre FPS médio/p1, draw calls, triângulos ativos e tempo de frame.
2. Siga **Compatibilidade com vídeo integrado** no `AGENTS.md`. Compare o mesmo cenário, resolução e perfil no MacBook, com o recurso ligado e desligado. Preserve a qualidade escolhida pelo usuário. Investigue o custo do recurso antes de mexer no DPR, nas sombras ou nas partículas.
   - Para rastreamento, use CPU como referência e meça a frequência de resultados, descartes e latência junto com o FPS da cena. Registre separadamente busca sem mão, mão detectada e simulação. Informe quando o teste físico estiver pendente.
3. **Matriz de verificação:** valide `1x..5x` cliques em cada zona, 4 faixas de velocidade, desmontagem/montagem automática e ausência de modal no Tauri.
4. **Relatório de progresso:** entregue resumo curto do que mudou, métricas antes/depois e caminho das capturas de verificação.
5. Ao concluir a tarefa, siga a seção **Mensagem de commit** do `AGENTS.md` da raiz do projeto.
