# Rastreamento no WebKit nativo

Ensaio no Apple M2 com a revisão 1bd05b3, usando o executável de QA do Tauri, em 986 × 1055, DPR 1, perfil Qualidade máxima. A cena registrou 35 draw calls e 62.283 triângulos em todos os modos.

| Modo | FPS médio | P1 | Tempo de quadro | Busca sem mão |
|---|---:|---:|---:|---|
| Desligado | 60,0 | 52,6 | 16,7 ms | — |
| Gestos simulados | 60,0 | 55,6 | 16,7 ms | — |
| Vídeo sintético, CPU | 60,0 | 55,6 | 16,7 ms | 20,1 Hz, 22,8 ms, zero descartes |
| Vídeo sintético, GPU | 60,0 | 55,6 | 16,7 ms | 20,2 Hz, 18,9 ms, um descarte |

O ensaio confirmou transparência, ausência do modal, onda, estalo, punho e giro entre palma, lateral e dorso. Usou vídeo sintético sem mãos e gestos injetados. Permissões e precisão com câmera física, clique entre aplicativos, trackpad e troca de monitor dependem de teste manual no aplicativo.

[Telemetria](telemetria.json)
