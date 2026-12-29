# MANOPLA · Marco 2

## Articulação

A separação segue as partes conectadas da malha para preservar as pontas do indicador e do anelar. Ajustei os 15 pivôs, a flexão em sequência e as bordas internas. As placas giram em torno dos próprios centros. Os dedos se abrem antes de separar as falanges.

O estalo aproxima o polegar e o médio de 420 a 580 ms e solta o médio em direção à palma. Nos três modelos, a distância entre os vértices mais próximos das pontas passou de 0,361 em repouso para 0,00083 durante o contato e 0,164 após a soltura. Essa medida verifica proximidade. Ainda pode haver interseções entre superfícies durante a flexão.

[Gestos](gestos.png) · [Separação](separacao.webp) · [Desmontagem](desmontada.webp) · [Remontagem](remontagem.webp) · [Resultado](travada.webp) · [16 testes](test.log)

## Avatar no Mac

Executei uma janela temporária Tauri com WebKit e o frontend local. A posição real da janela variou 64 pontos para a esquerda e 28 para cima após o comando de movimento. A janela fechou ao receber um evento de teclado Escape gerado pelo teste. A janela tinha 396 × 600 pontos, seis botões de joias e nenhum tutorial.

| Estado | Quadros | FPS médio | FPS p1 | ms por quadro | DPR |
|---|---:|---:|---:|---:|---:|
| Giro | 188 | 59,2 | 55,6 | 16,88 | 1 |
| Repouso | 39 | 20,0 | 19,6 | 50,00 | 1 |

Na [primeira execução](webkit-inicial.log), um pico de abertura levou o DPR a 0,75. Passei a usar o percentil 60 após pelo menos 60 quadros para decidir se a resolução precisa cair. A [segunda execução](webkit.log) manteve DPR 1. São amostras curtas com durações diferentes. O limite de 20 FPS só se aplica após a estabilização no modo parado. O processamento de comandos continua no ritmo da tela.

O arrasto com ponteiro e o encaminhamento de cliques foram exercitados com a ponte simulada em Chromium. Ainda falta verificar manualmente a passagem de cliques para outro aplicativo, o gesto físico no trackpad e a troca entre monitores com escalas diferentes.

[Vista inicial](qa/desktop-inicial.png) · [Zoom máximo](qa/desktop-zoom-maximo.png) · [Desmontagem em zoom](qa/desktop-zoom-desmontagem.png) · [Margens e botões](qa/avatar-qa.json)

## Geometria

O Marco 1 usava 38.689 triângulos de metal por modelo. Cada build agora inclui um único GLB. Com os encaixes novos, a Web usa 51.246 triângulos de metal, o mobile usa 35.494 e o desktop usa 25.466. As joias e halos somam 1.092 triângulos. O avatar nativo ficou com 26.558 triângulos e 32 chamadas de desenho. O Vite ainda sinaliza o tamanho dos módulos que incluem Three.js.

[Assets](assets.log) · [Builds](build.log) · [Pacote nativo](tauri.log)

## Chromium com SwiftShader

Os testes funcionais das três versões passaram. Na medição de 120 quadros em software, o FPS médio caiu frente ao Marco 1. A carga da máquina variou e a execução começou durante a compilação. A causa da queda permanece em aberto. Esses números não medem o WebKit nativo nem um celular físico.

| Versão | FPS anterior | FPS atual | FPS p1 | ms por quadro |
|---|---:|---:|---:|---:|
| Web | 9,1 | 5,8 | 3,8 | 172,4 |
| Mobile | 14,2 | 7,0 | 4,6 | 142,1 |
| Avatar | 17,6 | 10,0 | 4,6 | 100,4 |

[Telemetria](qa/telemetry.json) · [Web](qa/web.webp) · [Mobile](qa/mobile.webp) · [Avatar](qa/avatar.webp)
