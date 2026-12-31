# Pinça com a segunda mão

## Pinça com a esquerda e arraste estável

A esquerda acionou a pinça mesmo quando entrou no quadro antes da direita. Com polegar e indicador separados por 35% do comprimento da palma, a versão anterior ainda não pegava a joia. A nova pegou e continuou segurando durante uma oscilação e uma ausência de aproximadamente 200 ms. Na sequência, a abertura sustentada encaixou a joia no último ponto do arraste, mesmo com o deslocamento do cursor simulado ao abrir os dedos. [Arraste](arraste-estavel.png) · [Encaixe](encaixe-estavel.png)

A [comparação](estabilidade.json) usou o mesmo perfil Web a 1000 × 800, DPR 1, com Metal no Apple M2. Na busca por duas mãos com vídeo virtual sem detecções, ambas as versões ficaram em 60 FPS médios, 59,5 FPS no P1, 16,7 ms por quadro, 35 draw calls e 62.283 triângulos. O rastreamento por CPU ficou em 20 Hz, com 24,6 ms antes e 24,0 ms depois por inferência e zero descartes. A cena com a captura e o arraste atual simulados registrou 58,8 FPS médios. Nesse ensaio, os landmarks foram injetados. O custo da inferência com duas mãos detectadas e a validação do gesto com câmera física seguem pendentes.

A repetição em SwiftShader ficou inconclusiva. Um ensaio pegou a joia, mas perdeu a captura entre a ausência simulada e a recuperação. A repetição apresentou intervalos de vários segundos no teste de seleção e foi encerrada antes do encaixe.

## Primeira implementação

A [captura](captura.png) mostra a joia do Espaço presa ao cursor. O cenário usa vídeo de teste do Chromium e duas mãos sintéticas. O ensaio confirmou que perder a mão da pinça libera a joia. Os testes automatizados também cobrem encaixe, histerese, perda de dados e disputa com o ponteiro.

A [telemetria](telemetria.json) foi coletada no perfil Web a 1000 × 800, DPR 1, com renderização Metal integrada no Apple M2. Com a mesma câmera virtual sem mãos, a inferência por CPU rodou a aproximadamente 20 Hz nos dois modos, com médias de 23,6 ms para uma mão e 23,1 ms para duas. A cena registrou 58,1 e 60,0 FPS médios, com 35 draw calls, 62.283 triângulos e zero descartes em ambos. O P1 de 20 FPS na primeira janela reflete uma queda pontual. As janelas curtas não demonstram ganho de desempenho.

A captura simulada manteve 60 FPS e injetou os pontos das mãos no lugar da inferência. O ensaio com renderização por software não confirmou a seleção da joia. O custo da inferência com duas mãos detectadas e a usabilidade com câmera física ainda precisam ser medidos. Web, Mobile e Tauri passaram pelo build.
