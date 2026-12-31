# Joias por permanência

Apenas a ponta do indicador esquerdo controla a mira. Enquanto ela é o alvo, a velocidade da órbita cai para 40%. Após 0,5 segundo de permanência, a joia segue o indicador. A mesma pausa confirma o encaixe e a devolução à órbita. O teste manteve a joia presa durante uma pausa no caminho, encaixou a joia da Realidade no soquete iluminado e devolveu a joia da Mente à órbita pelo alvo dedicado.

[Desaceleração e mira](indicador/mira.webp) · [Encaixe](indicador/encaixe.webp) · [Voltar à órbita](indicador/soltar.webp)

A comparação Web usou Chromium com ANGLE Metal no Apple M2, em 1000 × 800 e DPR 1. Os quadros usados para a interação foram injetados para manter a trajetória da ponta do dedo reproduzível. O ensaio sem mãos usou inferência real por CPU e vídeo virtual. [Telemetria](indicador/telemetria.json)

Os 91 testes e os builds Web, Mobile e Tauri passaram. A câmera física ainda precisa ser testada. As limitações de cadência sob SwiftShader estão registradas no [ensaio de poses](../poses/README.md). A permanência não foi medida nesse renderizador.

Os dois builds ficaram em 60 FPS médios, P1 de 59,5 FPS, 16,67 ms por quadro, 35 draw calls e 62.283 triângulos. Sem detecções, a inferência ficou em cerca de 20 Hz e zero descartes, com médias de 23,2 ms antes e 23,3 ms depois. Durante o arraste simulado, a cena manteve 60 FPS médios, cerca de 20 leituras por segundo e zero descartes.
