# Joias em órbita no pulso

Na Web e no avatar, as seis joias começam soltas. A volta dura 26 segundos em relação ao pulso. O raio passou de 0,76 para 0,54 unidade do modelo. O giro e a inclinação da manopla também movem a órbita, o rastro e a poeira. As partículas respeitam a profundidade do metal e ficam fora do teste de cliques.

![Inclinação e giro no avatar](pulso/inclinacao.webp)

[Volta completa](pulso/volta.webp) · [Arraste até o encaixe](pulso/orbita-e-encaixe.webp) · [Vista da palma](pulso/palma.webp) · [Órbita na Web](pulso/web/orbita.webp)

## Desempenho do avatar

| Versão em Chromium | FPS médio | FPS p1 | ms por quadro | Chamadas de desenho | Triângulos |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Órbitas anteriores](depois.json) | 12,20 | 6,67 | 82,00 | 34 | 58.403 |
| [Pulso com rastros](pulso/depois.json) | 13,16 | 8,57 | 76,00 | 35 | 59.939 |

As seis trilhas usam uma chamada de desenho. O modo econômico reduz a poeira de 36 para 12 partículas por joia. As medições são amostras separadas em Chromium com SwiftShader e DPR 1. A variação entre elas não comprova ganho de velocidade nem mede o desempenho nativo do macOS.

Para repetir depois de `pnpm build:all`, execute `node --experimental-strip-types scripts/stones-qa.mjs --clip` para o avatar e `node --experimental-strip-types scripts/stones-qa.mjs --web --quick` para o navegador.

## Histórico do formato e da iluminação

O [registro de gestos](gestos.json) e a [execução completa](depois.json) mostram a progressão de zero a seis joias encaixadas e o retorno a zero, sem erros registrados. O [roteiro automatizado](../../scripts/stones-qa.mjs) verifica também se a remontagem preserva as cinco joias restantes após retirar a do Poder.

![Órbita e encaixe](orbita-e-encaixe.webp)

| Vista | Antes | Depois |
| --- | --- | --- |
| Avatar | ![Inicial](antes.webp) | ![Atual](depois.webp) |
| Joia do Tempo de frente | ![Frente inicial](tempo-antes-frente.webp) | ![Frente atual](tempo-depois-frente.webp) |
| Joia do Tempo de lado | ![Perfil inicial](tempo-antes-lado.webp) | ![Perfil atual](tempo-depois-lado.webp) |

### Medições anteriores no Chromium

Avatar em 396 × 600, qualidade alta e DPR 1. Valores dos arquivos históricos do projeto.

| Medição | FPS médio | FPS p1 | ms por quadro | Chamadas de desenho | Triângulos |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Antes](antes.json) | 14,22 | 7,50 | 70,33 | 34 | 58.403 |
| [Depois](depois.json) | 12,20 | 6,67 | 82,00 | 34 | 58.403 |

O tempo médio por quadro aumentou 11,67 ms. Uma execução por versão é insuficiente para atribuir a diferença à iluminação. Para confirmar o impacto no macOS, repita as medições no avatar nativo com a mesma janela, qualidade e trajetória. O [ensaio em WebKit](webkit.json) usa relógio controlado e serve apenas para conferir estados da cena.
