# Regressão Web do rastreamento

Ensaio da revisão 7533ab7 com Chromium no Apple M2, ANGLE/Metal, viewport de 986 × 1055 e DPR 1. O script abre a experiência pela landing page e mede a mesma cena em cada modo.

| Modo | FPS médio | P1 | Quadro | Inferência na busca |
|---|---:|---:|---:|---|
| Desligado | 60,0 | 59,5 | 16,7 ms | — |
| Gestos simulados | 60,0 | 59,5 | 16,7 ms | — |
| Vídeo sintético, CPU | 60,0 | 59,5 | 16,7 ms | 20 Hz, 23,2 ms, zero descartes |
| Vídeo sintético, GPU | 60,0 | 59,5 | 16,7 ms | 20 Hz, 14,3 ms, um descarte |

A cena manteve 35 draw calls e 62.283 triângulos. O ensaio confirmou o encerramento das trilhas virtuais ao parar. O vídeo sintético não continha mãos. Os gestos simulados usaram amostras injetadas. Desempenho com mão real detectada, latência percebida, câmera física e renderização por software seguem pendentes.

[Telemetria](web-depois.json) · [Simulação](simulacao.png) · [Resumo do painel](resumo.png)
