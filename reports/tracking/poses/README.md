# Poses fixas da mão principal

- [Vitória](victory.webp) mantém indicador e médio estendidos. Polegar, anelar e mindinho usam a dobra completa do punho.
- [Rock com polegar dobrado](horns.webp) mantém indicador e mindinho estendidos e recolhe os outros três.
- [Rock com polegar aberto](horns-thumb.webp) também estende o polegar. O médio e o anelar ficam recolhidos. [Vista em três quartos](horns-thumb-lateral.webp)

A câmera confirma uma pose em três leituras consistentes. O rig anima a entrada e mantém os mesmos ângulos, mesmo quando os dedos recolhidos variam de dobra. A simulação alternou entre dobras leves e completas. Web, Mobile e o perfil do avatar Tauri reconheceram as três poses, voltaram ao punho e à mão aberta e deixaram as poses a cargo da direita no modo de duas mãos. O perfil Tauri foi testado no navegador e manteve o painel de rastreamento sem modal de tutorial.

## Comparação no Apple M2

Mesma cena Web em 1000 × 800, DPR 1 e ANGLE Metal. Os dois builds mantiveram 60 FPS médios, 59,5 FPS no P1, 16,67 ms por quadro, 35 draw calls e 62.283 triângulos. A câmera virtual com inferência real por CPU, em busca sem mão detectada, ficou em aproximadamente 20 Hz nos dois builds. O tempo médio de inferência foi de 23,68 ms antes e 23,70 ms depois, com zero descartes. Na simulação com a mão detectada por injeção de landmarks, também foram mantidos cerca de 20 Hz e 60 FPS com as poses em cena. [Telemetria](telemetria.json)

A injeção testa a classificação e o rig. A validação com câmera física e o custo da inferência com mãos físicas visíveis seguem pendentes. Os três builds e os 82 testes automatizados passaram.

No mesmo perfil com SwiftShader, as três poses foram reconhecidas. A cena ficou em 5 FPS e o rastreamento simulado em cerca de 4 Hz. O retorno ao punho não foi confirmado dentro de dez segundos. [Telemetria por software](software.json)
