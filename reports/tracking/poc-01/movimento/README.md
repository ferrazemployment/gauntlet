# Movimento da palma com vídeo integrado

O usuário testou a câmera real na Web e no avatar do MacBook e relatou que a manopla roda sem travamentos. A movimentação ainda precisa de refinamento. Esse relato é anterior ao ajuste do filtro. As medições abaixo usam simulação e vídeo sintético, sem imagens pessoais.

## Resposta da palma

A suavização anterior dependia da quantidade de resultados recebidos. Agora o filtro considera os milissegundos entre as leituras de posição, inclinação e rotação. A referência continua sendo 50 ms entre resultados, equivalentes a 20 Hz. Uma pausa de 250 ms reinicia a pose e a abertura ou fechamento exige três leituras estáveis.

O ensaio aplica o mesmo deslocamento horizontal em todas as sequências. Os percentuais representam a fração do deslocamento alcançada pelo filtro. A animação, a captura e o reconhecimento têm tempos próprios.

| Leituras após o movimento | Antes, revisão `bd0f25e` | Com ajuste |
|---|---:|---:|
| 50 ms | 62,00% | 62,00% |
| 50 e 100 ms | 85,56% | 85,56% |
| Somente em 100 ms | 62,00% | 85,56% |
| 25, 50, 75 e 100 ms | 97,92% | 85,56% |

[Comparação do filtro](filtro.json) · [Simulação](simulacao.png) · [Resumo após parar](resumo.png)

## Variação do reconhecimento

Recalculei o tempo por minuto do [ensaio original de 15 minutos](../continuidade.json) pela diferença entre os totais acumulados de tempo e de respostas. No segundo minuto, a inferência levou em média 113,9 ms e as demais etapas até a resposta levaram 6,1 ms. No último minuto, esses tempos caíram para 28,0 e 1,6 ms. O vídeo sintético não tinha mão. A medição localiza o maior custo na inferência, mas não identifica a causa da oscilação.

O painel passou a mostrar a média do intervalo mais recente de aproximadamente 500 ms. Ao parar a câmera, mostra as médias da sessão com e sem mão reconhecida até a última atualização, sem guardar imagens ou coordenadas. O resumo exclui o primeiro resultado e os descartes por atraso. Essa distinção ajuda a avaliar o custo da busca por uma mão ausente.

O filtro age após o reconhecimento. Ele mantém a resposta mais uniforme quando o intervalo varia, mas não aumenta a frequência de inferência do MediaPipe. A CPU continua sendo o padrão e a cena mantém os perfis gráficos existentes.

## Busca quando a mão sai de cena

Após dois segundos seguidos sem mão, cada inferência de 40 ms ou mais deixa um intervalo de 50 ms até a próxima tentativa. A câmera continua entregando quadros, sem fila de imagens. A primeira detecção encerra a pausa. A espera pode retardar a redetecção até que chegue o próximo quadro elegível. Medi a cadência com um relógio simulado e validei que a espera não ocorre com uma mão detectada, em perdas breves ou quando a busca é rápida.

As primeiras medições desta rodada, anteriores à pausa, ilustram a variação sob carga. Na [Web](web-inicial.json) com vídeo virtual em CPU a cena marcou 56,25 FPS e o detector 10,68 Hz. No [WebKit com DPR 2](nativo.json), 863 × 919 pontos, a cena marcou 31,66 FPS com busca em CPU e 55,22 FPS na simulação. Uma compilação Web coincidiu com o início desse teste. A [repetição sem compilação](nativo-isolado.json) usou outra tela, 986 × 1.055 pontos com DPR 1. A cena marcou 59,89 FPS durante a busca em CPU e 60,00 FPS na simulação. A mudança de resolução impede isolar o efeito da compilação.

## Validação após os ajustes

O [Chromium com Metal no Apple M2](web-depois.json) usou vídeo integrado, janela de 986 × 1.055 e DPR 1. A cena manteve 35 chamadas de desenho e 62.283 triângulos. O simulador fornece posições de mão, enquanto o vídeo virtual exercita o reconhecimento sem uma mão visível.

| Web | FPS médio | FPS p1 | ms por quadro | Hz de resultados | CPU em % de um núcleo | Memória privada em MiB |
|---|---:|---:|---:|---:|---:|---:|
| Desligado | 60,00 | 59,52 | 16,67 | — | 24,7 | 203,6 |
| Simulação | 60,00 | 59,52 | 16,67 | 20,36 | 34,7 | 241,5 |
| Busca em CPU | 60,00 | 59,52 | 16,67 | 11,04 | 56,4 | 400,1 |
| Busca em GPU integrada | 60,00 | 59,52 | 16,67 | 9,97 | 44,2 | 489,0 |

As frequências do detector na Web usam a média desde a primeira resposta. A carga de CPU do Chromium na busca com CPU passou de 75,6% para 56,4% de um núcleo entre as duas execuções. A inferência também ficou mais rápida entre as medições. Os testes curtos de dez segundos não isolam o efeito da pausa nem medem a bateria.

No [WebKit nativo](nativo-final.json), a janela de 986 × 1.055 pontos com DPR 1 e qualidade máxima manteve as mesmas 35 chamadas de desenho e 62.283 triângulos. O roteiro mede a frequência das respostas durante a janela de cada teste.

| Avatar | FPS médio | FPS p1 | ms por quadro | Hz de resultados |
|---|---:|---:|---:|---:|
| Desligado | 60,00 | 52,63 | 16,67 | — |
| Simulação | 60,00 | 55,56 | 16,67 | 19,97 |
| Busca em CPU | 59,90 | 40,00 | 16,69 | 9,36 |
| Busca em GPU | 54,16 | 20,41 | 18,46 | 10,58 |

Com a mesma resolução, a busca em CPU passou de 12,58 para 9,36 respostas por segundo sem mão, com a cena perto de 60 FPS nos dois casos. A simulação chegou a 19,97 Hz nas duas versões. Uma câmera real com mão visível ainda precisa de medição após os ajustes. A estabilidade prolongada e a tela de maior densidade também precisam de nova avaliação. Este ensaio não repetiu o teste de 15 minutos.

## Como verificar

- Rode `pnpm test` para verificar a resposta por tempo, perda da mão, confirmação do punho, pausa de busca e retorno. A suíte passou em 65 testes.
- Use `pnpm build:all` e `node scripts/tracking-qa.mjs --motion` para atualizar a captura e o relatório Web com câmera virtual. Para o macOS, execute `pnpm qa:webkit -- --tracking`.
- No MacBook, abra o painel com **H**, use **CPU**, clique em **Ativar câmera** e calibre a palma. Desloque a mão e incline o pulso. Tire a mão do campo por alguns segundos e volte. Observe a retomada e clique em **Parar** para ver o [resumo](resumo.png). A captura vinculada usou o dispositivo virtual, por isso só tem leituras sem mão.
