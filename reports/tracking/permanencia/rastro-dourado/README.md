# Indicador dourado

O indicador mede 8 pixels e deixa três pequenas marcas douradas que desaparecem em até 400 ms enquanto o dedo se desloca. A confirmação de captura, encaixe e devolução foi exercitada com câmera simulada. [Captura](mira.webp) · [Telemetria](telemetria.json)

Em Web a 1000 × 800 no Apple M2 com Metal, a cena manteve 60 FPS médios, P1 de 59,5 FPS e 35 draw calls. A busca sem mão em CPU permaneceu próxima de 20 Hz com zero descartes. O teste com câmera física e a renderização por software permanecem pendentes.
