# Reconhecimento do V pela silhueta

O V agora também pode ser confirmado pelo contorno da câmera. Indicador e médio projetados para fora da palma, com anelar e mindinho recolhidos, selecionam a mesma pose fixa de Vitória. Dobras leves e variações na profundidade estimada foram cobertas pelos testes.

O ensaio comparou os mesmos pontos aproximados da captura enviada, com profundidade sintética e leituras espaçadas a cerca de 10 Hz. Antes, a leitura ficava em **parcial** e a manopla permanecia aberta. Depois, passou para **Vitória**. As duas variantes de Rock foram reconhecidas antes e depois. [Vitória](victory.webp) · [Rock com polegar aberto](front.webp) · [Rock com polegar dobrado](tucked.webp)

A câmera física não foi usada neste ensaio. As limitações da renderização por software continuam registradas no [ensaio das poses](../README.md).

A comparação Web em 1000 × 800 e DPR 1 manteve 60 FPS médios, P1 de 59,5 FPS, 16,67 ms por quadro, 35 draw calls e 62.283 triângulos no Apple M2 com Metal. A inferência por CPU, com vídeo virtual e sem detecções, ficou em cerca de 20 Hz e zero descartes nos dois builds. Nessa janela, a inferência média passou de 24,0 ms para 25,4 ms. Os ensaios com a mão simulada ficaram em 10 Hz, com aproximadamente 61 ms de atraso de injeção e zero descartes. [Telemetria](telemetria.json)

Os 86 testes automatizados passaram, e os três perfis foram compilados.
