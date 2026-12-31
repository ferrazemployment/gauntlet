# Rock de frente e na diagonal

O reconhecimento passou a usar também o contorno da câmera. Se o indicador e o mindinho se prolongam além da primeira articulação e o médio e o anelar estão recolhidos, a silhueta pode confirmar o gesto mesmo com profundidade inconsistente. A abertura lateral do polegar distingue as variantes.

O ensaio usou coordenadas aproximadas dos pontos visíveis nas capturas de frente e na diagonal, com profundidade simulada. Incluiu uma terceira amostra com dobra leve e polegar recolhido. No build anterior, as três ficaram em **parcial** e a manopla ficou aberta. No build atual, a cena assumiu Rock com o polegar aberto ou recolhido conforme cada amostra. [Frente](front.webp) · [Diagonal](angled.webp) · [Polegar recolhido](tucked.webp)

A comparação Web usou Apple M2 com ANGLE Metal, resolução 1000 × 800 e DPR 1. Os dois builds mantiveram 60 FPS médios, 59,5 FPS no P1, 16,67 ms por quadro, 35 draw calls e 62.283 triângulos. Com vídeo virtual sem mãos, a inferência por CPU ficou em 20 Hz, sem descartes e com médias de 25,1 ms antes e 24,2 ms depois. A simulação com pontos de mão foi limitada a cerca de 10 Hz para verificar o reconhecimento com leituras mais espaçadas. [Telemetria](telemetria.json)

A validação com câmera física segue pendente. O ajuste atua na classificação e o ensaio principal manteve o mesmo renderizador. As limitações da reprodução em SwiftShader estão documentadas no [ensaio anterior](../README.md).
