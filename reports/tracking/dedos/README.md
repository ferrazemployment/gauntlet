# Articulação dos cinco dedos

![Mão aberta, indicador dobrado, gesto de apontar e punho fechado na simulação Web](comparacao.webp)

Cada dedo recebe três valores de flexão calculados a partir dos 21 pontos da mão. A base do polegar acompanha a oposição em direção à palma. Nos demais dedos, o cálculo da base separa a flexão do afastamento lateral. O filtro considera o intervalo entre leituras e a zona morta. O rig mantém os limites de rotação e a deformação do metal já usados nas animações manuais.

## Poses verificadas na Web

Os números são as médias das três articulações mostradas pelo painel, em porcentagem de flexão. Clique no nome da pose para abrir a captura completa. A simulação usa coordenadas conhecidas e dispensa a câmera.

| Pose | Polegar | Indicador | Médio | Anelar | Mínimo |
|---|---:|---:|---:|---:|---:|
| [Aberta](aberta.png) | 1 | 2 | 2 | 2 | 2 |
| [Só o indicador dobrado](indicador.png) | 0 | 78 | 0 | 0 | 0 |
| [Apontar](apontar.png) | 87 | 1 | 99 | 99 | 99 |
| [Punho](punho.png) | 88 | 99 | 99 | 99 | 99 |

A classificação de mão aberta ou fechada exige que os quatro dedos longos concordem por três leituras. Assim, apontar continua sendo uma pose parcial. O painel aceita uma referência de abertura e outra de fechamento por sessão. A distância relativa usa o comprimento e a largura aparentes da palma, ignora os primeiros 4% de variação e limita a mudança de escala a ±12%.

## Desempenho no MacBook com vídeo integrado

Janela de 986 × 1.055, DPR 1. A Web usou Chromium com Metal no Apple M2 e o avatar usou WebKit no perfil de qualidade. Cada cena registrou 35 chamadas de desenho e 62.283 triângulos, como na [medição anterior](../poc-01/movimento/README.md). A renderização e o rastreamento têm frequências independentes.

| Ensaio | Web FPS | Avatar FPS | Leituras/s Web | Leituras/s avatar |
|---|---:|---:|---:|---:|
| Desligado | 60,00 | 60,01 | — | — |
| Mão simulada | 60,00 | 60,00 | 20,40 | 19,97 |
| Vídeo sintético em CPU | 60,00 | 60,00 | 19,80 | 20,28 |
| Vídeo sintético em GPU integrada | 60,00 | 59,99 | 19,88 | 20,18 |

Com a mão simulada, a média e o percentil baixo de FPS ficaram iguais aos da versão anterior nas duas plataformas. A taxa calculada a partir do percentil 99 do tempo de quadro ficou em 59,52 FPS na Web e 55,56 FPS no avatar. A janela de medição da simulação foi de 5 segundos na Web e 12 segundos no avatar.

Os testes com vídeo sintético executaram o MediaPipe por 10 segundos por processador, sem mão visível. Medem o custo da busca. A simulação mede o filtro e a articulação sem executar o reconhecimento. A precisão dos dedos sobrepostos, a resposta com a palma de perfil e o desempenho sustentado com uma mão real ainda precisam de validação nesta versão.

## Reprodução

- `pnpm test` cobre movimentos isolados, espelhamento, calibração, perda da mão e prioridade dos controles manuais.
- `pnpm qa:tracking --fingers` verifica as poses, a calibração e a liberação do vídeo na Web. [Dados Web](web-depois.json) · [Painel](simulacao.png) · [Resumo](resumo.png)
- `pnpm qa:webkit -- --tracking` executa o ciclo no avatar de teste do macOS. [Dados nativos](nativo.json)
- Para testar com a câmera, siga as [instruções de calibração](../../../README.md#rastreamento-experimental-de-uma-mão). Compare primeiro a pose de apontar e a flexão isolada do indicador. Ajuste a suavização para reduzir tremor ou diminua o valor para encurtar a resposta.
