# Regressão de distribuição e interação

Revisão 7a849f3 no MacBook com Apple M2. O Chromium executou o mesmo roteiro, com DPR 1, nas duas versões do renderizador. Cada medição reúne 120 intervalos de apresentação após o aquecimento. As cenas foram medidas com rastreamento desligado e, na versão Mobile, com o fundo cósmico desligado.

| Versão e viewport | Draw calls | Triângulos | Metal FPS / P1 / ms | SwiftShader FPS / P1 / ms |
|---|---:|---:|---:|---:|
| Web 1360 × 860 | 35 | 62.283 | 60,0 / 59,5 / 16,7 | 5,9 / 5,5 / 170,4 |
| Mobile 390 × 844 | 34 | 43.451 | 60,0 / 59,5 / 16,7 | 9,0 / 3,3 / 110,7 |
| Avatar 396 × 600 | 35 | 62.283 | 60,0 / 59,5 / 16,7 | 5,0 / 2,7 / 201,8 |

A Web passou pela desmontagem e remontagem, punho, guia, foco em joia, duplo clique e rotação por arrasto. O Mobile respondeu ao toque simulado no controle do fundo cósmico e ao arrasto por toque. O avatar passou na verificação de transparência e ausência de modal. SwiftShader executou o roteiro com fluidez baixa. Sua taxa de quadros representa renderização por software no Mac, não o desempenho de um celular real.

O pacote `dist/Manopla.app` compilou e passou no `codesign --verify --deep --strict` com assinatura local ad hoc. Os 96 testes automatizados passaram. Os tamanhos e SHA-256 dos 18 arquivos referenciados de `modelos/` correspondem ao manifesto.

Os testes com câmera física, toque no celular, trackpad e passagem de cliques entre aplicativos dependem de interação humana no hardware.

[Metal](metal.json) · [SwiftShader](swiftshader.json) · [Rastreamento no WebKit nativo](../tracking/qa-webkit-atual/README.md)

Na medição adicional de rastreamento Web com SwiftShader, a carga do modelo excedeu o tempo limite tanto em CPU quanto em GPU. A cena com rastreamento desligado apresentou 4,8 FPS nessa execução a 986 × 1055. A primeira tentativa também excedeu o tempo limite durante a simulação de gestos. [Telemetria da tentativa de medição](swiftshader-tracking.json)

## Complemento Web e Tauri

O roteiro Web percorreu Vitória e as duas variações de Rock, tanto pelo botão do guia quanto pelo atalho. Cada par de interações confirmou a entrada na pose e a volta à mão aberta pela telemetria da cena. O guia fechou ao selecionar a pose.

O ensaio do avatar com ponte Tauri simulada confirmou arrasto pelo punho, encaminhamento esperado dentro e fora da silhueta e zoom compacto, inteiro e detalhe, com restauração da vista. O perfil Qualidade máxima manteve 35 draw calls e 62.283 triângulos nos quatro enquadramentos. A verificação de assinatura do pacote local passou novamente. O ensaio não encaminha cliques de verdade a outro aplicativo.

[Telemetria do avatar](avatar-zoom.json)
