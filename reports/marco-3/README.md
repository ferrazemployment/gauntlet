# Marco 3 · Acabamento do ouro

Ajustei o reflexo do metal usando como referência as imagens 11, 12 e 04 de modelos. Mantive as seis joias, os seus controles e os encaixes. O novo ambiente de luz também pode aparecer refletido nas pedras.

[Comparação no zoom máximo](ouro.webp) · [Antes](../marco-2/qa/desktop-zoom-maximo.png) · [Depois](qa/desktop-zoom-maximo.png) · [Gestos](gestos.png) · [Desmontagem](desmontada.webp)

Na comparação, a imagem da esquerda mostra o Marco 2 e a da direita mostra o Marco 3. O fundo escuro da prévia ajuda a visualizar os contornos. A [captura com transparência](qa/avatar-zoom-maximo.webp) preserva o alfa da janela.

## Como o metal responde à luz

- Uma faixa estreita e inclinada e uma fonte ampla acima da manopla criam reflexos diferentes no punho e nas falanges.
- As áreas polidas refletem com mais nitidez. Os sulcos espalham a luz. A textura de grão fino usa o atlas do modelo.
- O cálculo de oclusão estima quanta luz cada vértice recebe considerando os triângulos vizinhos. O resultado fica gravado nas cores dos vértices dos três GLBs. Essa aproximação corresponde à posição de montagem. As sombras de contato não se recalculam quando as peças se separam.
- A orientação do ambiente e a rugosidade mudam gradualmente ao variar a velocidade ou cruzar o topo e a base.

## Validação

Os [17 testes](test.log) passaram. O [teste de enquadramento](qa/avatar-qa.json) registrou 361 pixels de altura na posição inicial e 551 no zoom máximo. As margens superior e inferior no zoom máximo foram de 28 e 21 pixels. Os seis botões foram acionados com a ponte Tauri simulada. O [registro de gestos](rig.json) termina com a manopla remontada.

Os [três frontends](build.log) compilaram. O Vite continua avisando sobre o tamanho dos módulos 3D. A assinatura local do [aplicativo macOS](tauri.log) foi verificada. O teste anterior de 59,2 FPS no WebKit pertence ao Marco 2. Ainda falta medir esta atualização no WebKit e verificar o arrasto físico e a passagem de cliques entre aplicativos.

## Direção visual futura para a aura

A [referência 02-8](../../modelos/02-8_optmzd_80.webp) mostra uma névoa violeta descontínua, pontos finos e poucos brilhos fortes atrás da silhueta. O vazio entre o polegar e os dedos revela a nuvem sem cobrir o ouro.

Proposta para o Marco 5, ainda sem implementação. Reservar a aura para alguns movimentos vinculados a uma joia específica. Durante a preparação, a cor da joia começa a aparecer atrás do metal. No instante do gesto, a nuvem se expande e a luz se reflete nas bordas. Na recuperação, a névoa se desfaz e os pontos mais brilhantes desaparecem por último. Preservar o fundo transparente e a passagem de cliques fora da manopla. No avatar, ajustar o alcance ao espaço disponível no zoom máximo.

## Chromium com SwiftShader

[Telemetria](qa/telemetry.json) de 120 quadros por versão com renderização por software. A queda na Web precisa de investigação em GPU real. A carga do computador variou entre medições.

Versão | FPS anterior | FPS atual | FPS p1 | ms por quadro | Chamadas | Triângulos
---|---:|---:|---:|---:|---:|---:
web | 5,8 | 3,83 | 2,86 | 260,96 | 32 | 52.338
mobile | 7,04 | 7,24 | 6 | 138,05 | 32 | 36.586
avatar | 9,96 | 11,5 | 5,46 | 86,94 | 32 | 26.558
