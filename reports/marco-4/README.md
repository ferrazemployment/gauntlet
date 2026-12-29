# Marco 4 · Movimento da armadura

[Estalo e punho](punho-estalo.webp) · [Desmontagem e retorno](armadura.webp) · [Onda na palma](onda.webp) · [Guia da Web](guia.webp)

![Três sequências de quatro quadros do modelo em movimento](sequencia.webp)

Na primeira linha, o polegar fecha por último, solta o indicador na abertura e encontra o médio antes do estalo. A segunda linha mostra as placas girando antes de se afastar e retornando à posição original. A terceira mostra a onda passando entre os dedos.

As animações WebP usam imagens da cena WebGL obtidas com passos fixos de 62,5 ms. A cadência de reprodução é independente da taxa de quadros da máquina. Para gerar novas prévias, execute `pnpm build` e `node scripts/motion-preview.mjs` com o Chromium de QA instalado.

## Como explorar

1. Com o giro lento ligado, arraste rapidamente pelo dorso e solte. Um arrasto horizontal conserva até cerca de 18° de impulso. Um novo toque interrompe o movimento. Com S em repouso, soltar interrompe a rotação imediatamente.
2. Pressione V ou dê quatro cliques na mesma região. No dorso a onda parte do mínimo. Na palma parte do polegar. Na vista superior parte do médio e na inferior avança das extremidades para o centro. As laterais têm sequências próprias. Girar durante a onda mantém a ordem já iniciada.
3. Pressione F para fechar a mão e novamente para abrir. Pressione E para ver a preparação e o recuo do estalo. Na transição entre comandos, os dedos partem da pose anterior.
4. Pressione A com o punho fechado. Os dedos se abrem enquanto as placas se soltam. Ao fim do ciclo de 4,6 segundos a mão volta à pose fechada.

## Medições e limites

Chromium com renderização por software em 1080 × 720, 100 intervalos após aquecimento e DPR 1. Os tempos do ciclo foram observados via telemetria periódica. A primeira e a última amostra podem variar em relação ao instante exato de início e fim.

| Versão | FPS médio | FPS p1 | ms por quadro | Ciclo observado |
|---|---:|---:|---:|---:|
| [Antes](antes.json) | 10,81 | 6,00 | 92,50 | 4,55 s |
| [Depois](depois.json) | 11,28 | 9,99 | 88,66 | 4,50 s |

As duas execuções usaram 32 chamadas de desenho, 52.338 triângulos, 27 geometrias e três texturas. A diferença entre duas amostras não estabelece ganho de FPS. A telemetria conta recursos sem medir VRAM em bytes.

O relógio da animação acompanha o tempo entre quadros enquanto a janela está visível. O teste com passos de 200 ms confirmou a remontagem em andamento aos 4,4 s e a conclusão aos 4,65 s. Com poucos quadros é possível deixar de ver partes rápidas do gesto. A captura em passos fixos serve para revisar a coreografia.

[Estados dos gestos](movimentos.json) · [Verificação das três versões](targets.json) · [Testes de movimento](../../scripts/choreography.test.mjs)

Os 23 testes passaram. A verificação integrada no Chromium acionou a onda, interrompeu com o fechamento do punho e acompanhou o ciclo até o encaixe nas três versões. O guia apareceu na Web e os seis controles ficaram acessíveis no avatar. [Mobile](mobile.webp) · [Avatar](tauri-avatar.webp)

O pacote do macOS foi compilado e teve sua assinatura local conferida. A validação desta etapa usou os frontends no Chromium. O desempenho desses gestos no WebKit e num celular físico ainda precisa ser medido.

## Refinamento do encaixe

A remontagem recebeu uma pequena correção amortecida na etapa final do fechamento das travas. A duração continua em 4,6 segundos e as peças terminam na posição original. A prévia da armadura acima foi atualizada, assim como os três builds e o pacote desktop. Os 23 testes passaram. A alteração é sutil e ainda precisa ser avaliada na janela nativa.
