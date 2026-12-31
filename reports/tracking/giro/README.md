# Giro entre dorso e palma

![Dorso, perfil e palma na Web](sequencia.webp)

O ciclo simulado mostrou [dorso a 0°](dorso.png), [perfil a 84°](perfil.png), [palma a 179°](palma.png) e retorno ao dorso a 1°. Os ângulos são amostras do movimento. A animação é contínua nos dois sentidos.

## Como testar

Na Web ou no avatar em foco, pressione **H** e clique em **Simular**. A virada acontece na segunda metade do ciclo. Para testar com uma mão real, use **Ativar câmera**, mostre a palma de frente, vire o pulso até exibir as costas da mão e volte. Repita com o punho fechado. O rastreamento usa a identificação de esquerda ou direita no início do acompanhamento. Se trocar de mão, retire a primeira por mais de um segundo antes de apresentar a outra.

O filtro usa a linha entre o pulso e o centro das bases dos quatro dedos longos como eixo. Calcula o giro pela largura e profundidade da palma no plano perpendicular a esse eixo. Quando a mão fica de perfil, a largura aparente diminui e a profundidade ajuda a manter a direção. Se a medição ficar ambígua, o filtro mantém o último ângulo válido. Após uma perda de rastreamento, o giro aguarda até 650 ms desde a última leitura antes de voltar gradualmente à orientação manual.

Os testes cobrem o cruzamento de 180°, a mão espelhada, uma inversão temporária de lateralidade, a calibração, a ausência de coordenadas mundiais e o controle manual durante o giro. A cena, a leitura de ângulo e as animações usam a mesma orientação. O controle individual dos dedos continua desligado.

## Reprodução

- `pnpm test` executa os testes sem webcam.
- `pnpm qa:tracking --turn` registra os ângulos da cena Web e as capturas.
- `pnpm qa:webkit -- --tracking` verifica o ciclo no avatar de teste do macOS.

As capturas usam pontos simulados. A precisão da orientação com uma mão real e as perdas de rastreamento ao passar pelo perfil ainda precisam de validação física.

## Medições com vídeo integrado

No avatar, o observador registrou a entrada nos setores Dorso → Lateral → Palma → Lateral → Dorso e as ações de onda, estalo e fechamento. A leitura ocorre quando o setor muda, antes de terminar o movimento.

Janela de 986 × 1.055, DPR 1, Apple M2 e perfil de qualidade no avatar. A cena manteve 35 chamadas de desenho e 62.283 triângulos. Em comparação com a [versão anterior](../gestos/README.md), a média simulada permaneceu em 60,00 FPS na Web e passou de 59,92 a 60,00 FPS no avatar. O P1 do avatar na simulação passou de 55,56 a 50,00 FPS, igual ao P1 com o rastreamento desligado nesta rodada.

| Ensaio | FPS | P1 | Quadro (ms) | Leituras/s | Resposta (ms) | Descartes |
|---|---:|---:|---:|---:|---:|---:|
| Web desligado | 60,00 | 59,52 | 16,67 | — | — | — |
| Web simulação | 60,00 | 59,52 | 16,67 | 20,40 | — | 0 |
| Web CPU | 60,00 | 59,52 | 16,67 | 19,81 | 24,74 | 0 |
| Web GPU integrada | 60,00 | 59,52 | 16,67 | 19,99 | 18,71 | 1 |
| Avatar desligado | 60,00 | 50,00 | 16,67 | — | — | — |
| Avatar simulação | 60,00 | 50,00 | 16,67 | 19,97 | — | 0 |
| Avatar CPU | 60,00 | 55,56 | 16,67 | 20,38 | 24,63 | 0 |
| Avatar GPU integrada | 60,00 | 55,56 | 16,67 | 20,07 | 23,50 | 1 |

A Web registra os ângulos em uma passagem e mede uma segunda simulação de 5 segundos. O avatar mede o ciclo de 12 segundos. P1 corresponde ao inverso do percentil 99 do tempo de quadro. As linhas CPU e GPU medem a busca em vídeo sintético sem mão, com tempo de resposta após a primeira leitura.

[Dados Web](web-depois.json) · [Dados do avatar](nativo.json)
