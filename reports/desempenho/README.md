# Desempenho e enquadramento do avatar

A câmera agrupa os vértices de cada peça em blocos de até 96 pontos. Se todo o bloco já cabe dentro das margens encontradas, a câmera pode ignorá-lo. Os vértices que podem mudar as margens passam pela projeção exata. A flexão de um dedo invalida os limites locais das peças que se deformaram.

## Custo do enquadramento

| Perfil do avatar | Vértices de metal | Antes em ms | Depois em ms | Redução |
|---|---:|---:|---:|---:|
| Qualidade máxima | 51.642 | 0,242 | 0,070 | 71% |
| Desempenho máximo | 35.188 | 0,167 | 0,056 | 67% |

O teste em Node mede apenas a atualização da câmera e das matrizes durante uma volta completa com a mão aberta. A tabela usa a mediana de nove voltas de 360 quadros após uma volta de aquecimento. A medição exclui a renderização e a flexão. Os testes automatizados comparam a projeção completa e a otimizada em 72 ângulos com três níveis de flexão e repetem a comparação nos três modelos.

## WebKit no macOS

| Cena | FPS médio antes → depois | FPS p1 antes → depois | ms por quadro antes → depois | Chamadas | Triângulos |
|---|---:|---:|---:|---:|---:|
| Giro em qualidade máxima | 60,00 → 60,00 | 52,63 → 50,00 | 16,67 → 16,67 | 35 | 62.283 |
| Joia do Poder em qualidade máxima | 60,02 → 59,96 | 55,56 → 47,62 | 16,66 → 16,68 | 36 | 62.285 |
| Giro em desempenho máximo | 60,00 → 60,00 | 52,63 → 47,62 | 16,67 → 16,67 | 35 | 32.351 |
| Repouso em desempenho máximo | 19,80 → 19,30 | 15,87 → 15,15 | 50,50 → 51,81 | 35 | 32.351 |

A janela nativa mediu 986 × 1.055 pontos com DPR 1. O teste usa os intervalos de requestAnimationFrame por três segundos em cada giro e por 1,65 segundo durante o efeito. Em repouso, usa a telemetria dos quadros efetivamente desenhados, limitados a cerca de 20 FPS. O p1 corresponde ao inverso do percentil 99 dos intervalos. Ele caiu na segunda amostra, especialmente durante o efeito. As janelas curtas tornam a medida sensível a poucos quadros lentos. A média em movimento ficou perto de 60 FPS em ambos os ensaios.

[Dados anteriores](antes.json) · [Dados após a mudança](depois.json)

Uma [execução adicional](alta-densidade.json) usou 863 × 919 pontos, com DPR 2 em qualidade máxima e 1,5 em desempenho máximo. O giro manteve 60 FPS nos dois perfis. Durante o poder, a média foi de 59,96 FPS e o p1 ficou em 55,56 FPS. Como o tamanho e a densidade mudaram, essa execução serve apenas para verificar o comportamento em outra escala.

A janela de teste usa o mesmo posicionamento do avatar, em sessão privada, com o ponteiro desativado. O roteiro verificou o canal alfa do WebGL, a ausência de tutorial, a ativação e o fim do poder, o punho, a desmontagem, a volta ao estado `locked`, a troca de perfil e o repouso. A passagem de cliques reais entre aplicativos e o toque em celular físico continuam sem validação.

## Zoom e transparência

O Chromium simulou a comunicação com o Tauri em uma janela de 792 × 840 pixels. Na vista inteira, a manopla ocupou 773 pixels de altura e manteve 30 pixels livres no topo e 37 na base. A vista compacta voltou à altura inicial de 361 pixels. O teste confirmou a transparência do canto superior esquerdo e a distinção entre a manopla e o espaço vazio.

[Compacta](compacta.webp) · [Inteira](inteira.webp) · [Detalhe](detalhe.webp) · [Restaurada](restaurada.webp) · [Telemetria](zoom.json)

## Como repetir

- `pnpm test` executa as verificações de geometria e interação.
- `node --experimental-strip-types scripts/fit-qa.mjs` mede o custo por quadro no código atual.
- `pnpm qa:webkit` compila o avatar e abre uma janela temporária no macOS com o Rust local e as dependências do Cargo em cache. O resultado aparece no terminal na linha `WEBKIT`.
- Após compilar o avatar, `node scripts/zoom-qa.mjs --perf` atualiza as capturas de zoom com o Chromium local.
