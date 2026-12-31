# Onda, punho e estalo

A câmera orienta a manopla e aciona as animações prontas. O rig voltou ao comportamento de `8d1cfc5`. O rastreador deixou de enviar ângulos às falanges. As medições da mão ficam no dispositivo.

| Animação | Entrada da câmera | Tecla |
|---|---|---|
| [Onda](onda.png) | Três deslocamentos horizontais alternados com a mão aberta. O detector exige duas mudanças de direção, com no máximo 520 ms por trecho. | V |
| [Punho](punho.png) | Três leituras seguidas de mão aberta ou fechada acionam a abertura ou o fechamento. Posições parciais mantêm a última pose. | F |
| [Estalo](estalo.png) | Pelo menos duas leituras próximas de contato do médio com o polegar, seguidas de separação com movimento do médio para a palma em até 200 ms. | E |

O estalo depende da posição dos dedos e dispensa áudio. O deslocamento mínimo da onda varia com o tamanho aparente da mão. Onda e estalo compartilham uma pausa de 1,5 segundo. A perda da mão, a calibração e os controles manuais cancelam sequências incompletas.

## Verificações

- `pnpm test` verifica a sequência em intervalos de 33, 49, 50, 70 e 100 ms. Inclui tremor, movimento lateral isolado, mão fechada, soltura lenta, interrupção por teclado e perda de rastreamento.
- `pnpm qa:tracking --gestures` verifica as ações da cena Web e captura as três animações. [Ciclo após o controle manual](simulacao.png) · [Resumo ao parar](resumo.png)
- `pnpm qa:webkit -- --tracking` verifica a sequência no avatar de teste do macOS. Em ambos os testes a câmera física fica desligada.

Em um ensaio adicional a cada 150 ms, o simulador registrou a onda com atraso e perdeu o estalo durante a pausa de 1,5 segundo. Em cadências baixas, dê um intervalo maior entre os gestos e sustente o contato antes de soltar. A velocidade da câmera, a iluminação e a visibilidade das pontas ainda precisam ser avaliadas com a mão real.

## Desempenho no MacBook

Ambas as cenas registraram `wave → snap → close` com o simulador. Janela de 986 × 1.055, DPR 1, Apple M2 com vídeo integrado e perfil de qualidade no avatar. Todas as medições mantiveram 35 chamadas de desenho e 62.283 triângulos. Na [referência anterior à articulação individual](../poc-01/movimento/README.md), a simulação atingiu 60 FPS nas duas plataformas, com P1 de 59,52 na Web e 55,56 no avatar.

| Cena | FPS | P1 | Quadro (ms) | Leituras/s | Resposta (ms) | Descartes |
|---|---:|---:|---:|---:|---:|---:|
| Web desligado | 60,00 | 59,52 | 16,67 | — | — | — |
| Web simulação | 60,00 | 59,52 | 16,67 | 20,40 | — | 0 |
| Web CPU | 60,00 | 59,52 | 16,67 | 19,97 | 24,66 | 0 |
| Web GPU integrada | 60,00 | 59,52 | 16,67 | 19,89 | 25,91 | 1 |
| Avatar desligado | 60,00 | 50,00 | 16,67 | — | — | — |
| Avatar simulação | 59,92 | 55,56 | 16,69 | 20,15 | — | 0 |
| Avatar CPU | 60,00 | 55,56 | 16,67 | 20,29 | 28,22 | 0 |
| Avatar GPU integrada | 59,99 | 55,56 | 16,67 | 20,17 | 23,15 | 1 |

A simulação fornece os pontos da mão ao filtro. As linhas CPU e GPU medem a busca do MediaPipe em vídeo sintético sem mão, com tempo de resposta após a primeira leitura. P1 é a taxa correspondente ao percentil 99 do tempo de quadro.

[Dados Web](web-depois.json) · [Dados do avatar](nativo.json)
