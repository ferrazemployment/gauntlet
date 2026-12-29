# Zoom do avatar

[Comparação](comparacao.png) · [Compacta](compacta.webp) · [Inteira](inteira.webp) · [Detalhe](detalhe.webp) · [Restaurada](restaurada.webp)

O Tauri dimensiona a superfície transparente antes de exibir a janela. Usa a área útil do monitor de abertura. A vista inicial fica no canto inferior direito. A escala da câmera acompanha a rolagem e a coluna de ícones acompanha o modelo. O arrasto horizontal move a janela e o vertical desloca a cena dentro dos limites da tela.

| Vista | Altura visível em 840 px | Margem superior | Margem inferior |
|---|---:|---:|---:|
| Compacta | 361 | 362 | 117 |
| Inteira | 773 | 28 | 39 |
| Detalhe | 840 | 0 | 0 |
| Tecla 0 após arrasto | 361 | 351 | 128 |

A vista inteira é a primeira parada. Após pelo menos 320 ms sem rolagem, outro gesto sobre a manopla libera a aproximação de detalhe. O recorte superior e inferior nessa etapa é intencional. O modo de detalhe aproxima a escala central da projeção da Web. A perspectiva e a proporção da tela podem variar.

[19 testes](test.log) · [Capturas e medidas em Chromium](zoom.json) · [Janela WebKit temporária](webkit-pan.log) · [Compilação](build.log) · [Assinatura](tauri.log)

No Mac, a janela de teste usou 986 × 1055 pontos. Com eventos sintéticos, o deslocamento vertical de 60 pontos permaneceu após voltar à escala inicial. A janela moveu-se horizontalmente em 64 pontos. O teste inicial de 50 quadros em desempenho registrou 57,1 FPS em média, p1 de 15,4 FPS, 17,52 ms por quadro, 32 chamadas de desenho e 26.558 triângulos. Essa amostra curta inclui aquecimento. As capturas usam Chromium com ponte simulada. A sensação no trackpad físico e a troca de monitor com o app aberto ainda precisam de verificação.
