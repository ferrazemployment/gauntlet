# Suavização da joia

A posição da joia e do indicador visual usa suavização adaptativa enquanto a joia está presa. Pequenas oscilações recebem mais suavização, e deslocamentos maiores respondem mais rápido. O teste alternou a entrada em 16 pixels e verificou uma variação da joia inferior a 8 pixels. A captura simulada confirmou pausa, encaixe e devolução à órbita.

No Apple M2 com Metal, a cena simulada permaneceu em 60 FPS médios, P1 de 59,5 FPS, 35 draw calls e 62.283 triângulos. A inferência por CPU sem mão detectada variou entre 6 e 8 Hz nos ensaios, sob carga variável. A validação com câmera física e renderização por software segue pendente. [Captura](poeira.webp) · [Telemetria](telemetria.json)
