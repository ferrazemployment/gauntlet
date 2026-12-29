# MANOPLA · Marco 1

## Modelo e aparência

O arquivo ZIP contém um GLB de 4.764.512 bytes com 19.988 vértices, 34.272 triângulos, uma malha e nenhum esqueleto, além de três arquivos PNG. O original tem dois polegares e dois encaixes verdes. A cópia de trabalho mantém o polegar do lado da joia roxa. Reconstruí a outra lateral como uma placa curva com frisos e reduzi o volume do encaixe junto ao punho.

As 12 imagens WebP de 1.000 × 1.000 foram classificadas por brilho e saturação aproximada. As fotos 11, 12 e 04 têm maior soma de brilho e croma. O HTML fornecido permanece inativo. O [manifesto](../src/scene/manifest.json) registra tamanhos, hashes SHA-256, pivôs e coordenadas das joias.

Os 20 componentes de metal são 15 falanges e cinco partes da carcaça. A separação e os pivôs são estimados a partir da malha. As seis joias facetadas recebem luz emissiva e focos independentes. Os três níveis de detalhe variam a resolução da textura JPEG entre 2048, 1024 e 512 pixels. A geometria é compartilhada. Os reflexos usam iluminação de estúdio gerada localmente. A sombra depende do material, das normais e da textura, sem mapa dinâmico de sombras.

[Origem](original.png) · [Referências](referencias.png) · [Primeira cena](base.png) · [Web](web.webp) · [Guia](guia.webp) · [Mobile](mobile.webp) · [Avatar transparente](avatar-inicial.webp)

[Lateral corrigida](detalhe-lateral.webp) · [Palma corrigida](detalhe-palma.webp) · [Três quartos](detalhe-tres-quartos.webp) · [Perfil](detalhe-perfil.webp) · [Punho fechado](punho.webp) · [Montagem](montagem.webp) · [Foco na joia do Tempo](tempo.webp)

## Verificação

Os 12 testes passaram. O arrasto pela base e o gesto Shift + arrastar foram testados com uma ponte Tauri simulada. A posição da janela vale para a sessão atual. A matriz cobre 15 regiões, cinco contagens e quatro velocidades, totalizando 300 combinações lógicas. O teste de navegador confere montagem, remontagem, clique duplo, rotação, foco, tutorial Web, fundo mobile e o alfa do avatar. A assinatura local do pacote arm64 foi verificada em disco. A janela nativa não foi aberta pela automação.

Medições de 120 quadros após aquecimento no Chromium com SwiftShader por software. O teste mede cada versão separadamente. O DPR adaptativo foi acionado nas duas versões compactas. A medição mobile ocorreu com o cenário opcional desligado. A cena usou 32 chamadas de desenho, 39.781 triângulos, 27 geometrias e três texturas. A telemetria não mede bytes reais de VRAM.

| Versão | Resolução CSS | DPR | FPS médio | FPS p1 | ms por quadro |
|---|---|---:|---:|---:|---:|
| Web | 1360 × 860 | 1 | 9,1 | 5,5 | 109,9 |
| Mobile | 390 × 844 | 0,75 | 14,2 | 7,5 | 70,6 |
| Avatar no Chromium | 300 × 360 | 0,75 | 17,6 | 8,6 | 56,7 |

O primeiro teste antes da revisão da placa lateral registrou 9,7, 16,3 e 26,0 FPS respectivamente, com 37.802 triângulos. A variação de carga entre execuções limita a comparação. Nenhuma dessas medições caracteriza a GPU do Mac, o WebKit nativo ou um celular real.

[Telemetria](telemetry.json) · [Testes](test.log) · [Builds Web](build.log) · [Compilação nativa](tauri.log) · [Arrasto da janela](tauri-move.log) · [Assets](assets.log)

## Ajustes do avatar

A janela passa a acompanhar o ponteiro pelo deslocamento em coordenadas lógicas da tela. O arrasto começa após cinco pontos de movimento. O ajuste da câmera usa a projeção dos vértices de cada peça articulada para preservar uma margem durante a rotação e a montagem.

No Chromium com ponte Tauri simulada, a altura inicial passou de 254 para 361 pixels. Com o zoom no máximo, a peça chegou a 551 pixels de altura, com margens de 28 pixels acima e 21 abaixo. A janela permaneceu em 396 × 600. O zoom interpola a projeção da câmera para evitar saltos do redimensionamento nativo. A sensação no trackpad do Mac ainda precisa de confirmação no aplicativo.

[Zoom e margens](avatar-qa.json) · [Build atualizado](tauri-compact.log)

## Joias no desktop

A coluna da direita acompanha a borda da manopla e mostra apenas as pedras. A distância inicial medida foi de 11 pixels. Os nomes são rótulos acessíveis. O teste de cliques considera a silhueta e os seis botões. A Web mantém a lista de nomes à esquerda.

[Vista inicial](desktop-inicial.png) · [Zoom máximo](desktop-zoom-maximo.png) · [Zoom mínimo](desktop-zoom-minimo.png)

## Marco 2

1. Revisar flexão das juntas, contato do polegar com o médio no estalo e junções internas visíveis na desmontagem.
2. Verificar na janela macOS a passagem dos cliques, arrasto, foco, saída e posição com Dock e monitores diferentes. O teste por raycast é periódico e pode apresentar atraso ao cruzar a borda.
3. Medir FPS e latência em GPU real e testar redução de geometria, luzes e custo de renderização em repouso. Os builds do Vite avisam sobre o tamanho do bloco que contém o Three.js.
