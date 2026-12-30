# Marco 5 · Poderes das joias

Um clique curto ou toque na joia inicia o efeito. A Web também oferece o menu lateral. Com a janela em foco, use as teclas de 1 a 6. Arrastar a manopla, iniciar a montagem ou restaurar a vista interrompe o efeito. Cada ativação dura 3,4 segundos, com preparação, ativação e dissipação.

![Poder, Espaço e Realidade acima. Alma, Mente e Tempo abaixo.](poderes.webp)

| Tecla e poder | Avatar | Web | Mobile |
|---|---|---|---|
| 1 · Poder | [Onda](tauri-avatar-power.webp) | [Web](web-desktop-power.webp) | [Mobile](mobile-power.webp) |
| 2 · Espaço | [Portal](tauri-avatar-space.webp) | [Web](web-desktop-space.webp) | [Mobile](mobile-space.webp) |
| 3 · Realidade | [Fragmentos](tauri-avatar-reality.webp) | [Web](web-desktop-reality.webp) | [Mobile](mobile-reality.webp) |
| 4 · Alma | [Névoa](tauri-avatar-soul.webp) | [Web](web-desktop-soul.webp) | [Mobile](mobile-soul.webp) |
| 5 · Mente | [Ondas](tauri-avatar-mind.webp) | [Web](web-desktop-mind.webp) | [Mobile](mobile-mind.webp) |
| 6 · Tempo | [Anéis](tauri-avatar-time.webp) | [Web](web-desktop-time.webp) | [Mobile](mobile-time.webp) |

A [referência 02-8](../../modelos/02-8_optmzd_80.webp) orientou a névoa e os brilhos atrás da silhueta. A camada de fundo respeita a profundidade do metal e fica fora do teste de cliques. O efeito de Realidade é visual e preserva a geometria usada para interação. Tempo inverte apenas a trajetória das joias livres e o giro delas. No Mobile, as joias estão encaixadas e o efeito mostra os anéis verdes.

## Polegar e encaixe

A cavidade da Joia do Tempo foi modelada na própria base do polegar. O acabamento segue os encaixes das outras quatro falanges. A face verde permanece visível de perfil pelo dorso. [Dorso](polegar/completa.webp) · [Punho](polegar/punho-zoom.webp) · [Sem a gema](polegar/polegar-vazio.webp) · [Web](polegar/web/completa.webp)

Ao pressionar, a joia permanece no lugar. Soltar sem arrastar ativa o poder. Para retirar, mantenha o botão pressionado e puxe a joia até sair de sua face. O arraste exige um deslocamento mínimo de 8 pixels. A luz do encaixe aumenta conforme a joia se aproxima. [Pressão sem movimento](polegar/pressionada.webp) · [Ativação](polegar/ativada.webp) · [Arraste](encaixe/puxando.webp)

As bordas que a palma e o polegar compartilham recebem a mesma influência dos dois primeiros pivôs. Durante a desmontagem, o peso dessa correção diminui e as peças podem se separar. O teste de regressão compara as coordenadas das duas bordas na meia flexão, no fechamento, na preparação e soltura do estalo e no repouso.

![Comparação da articulação. Antes à esquerda, depois à direita](articulacao/comparacao.webp)

[Perfil](articulacao/depois/perfil.webp) · [Meia flexão](articulacao/depois/meia-flexao.webp) · [Estalo](articulacao/depois/estalo.webp)

## Articulações dos quatro dedos

Da esquerda para a direita, a imagem mostra as articulações originais, o teste com esferas e a dobra contínua usada na versão final. As esferas atravessavam as placas no punho fechado. A dobra mantém o metal contínuo e elimina as frestas claras na base dos dedos.

![Comparação das três articulações com o punho fechado](dedos/comparacao.webp)

Na base de cada dedo, a primeira falange acompanha o movimento sem deslocar a placa do dorso. Nas outras duas juntas, as falanges vizinhas dividem a rotação. Durante a desmontagem, as peças recuperam a forma rígida.

O teste do Mobile em Chromium registrou 14 capturas em cinco ângulos, sem erros. Após a remontagem, a cena voltou ao estado `locked`, com 43.451 triângulos e 34 chamadas de desenho. No avatar em Chromium, um clique na joia verde ativou o poder de Tempo com as seis joias encaixadas.

[Perfil na Web](dedos/final-perfil.webp) · [Punho no avatar](polegar/punho-zoom.webp) · [Desmontagem](articulacao/depois/separada.webp) · [Remontagem](articulacao/depois/remontada.webp) · [Estados registrados](articulacao/depois/estados.json)

Para repetir após `pnpm build:all`, execute `node scripts/thumb-qa.mjs` e `node --experimental-strip-types scripts/stones-qa.mjs --quick --tempo`.

## Verificação

O roteiro ativa cada poder por teclado em Chromium, captura o momento ativo, verifica a dissipação e confirma o fim do efeito. No avatar, verifica também a transparência do canto superior esquerdo e a ausência de tutorial. Os testes automatizados cobrem o clique, a interrupção por gesto, a inversão da órbita com quadros irregulares e a direção do rastro.

| Alvo | Chamadas sem e com aura | Triângulos sem e com aura |
|---|---:|---:|
| [Avatar](tauri-avatar.json) | 35 → 36 | 62.283 → 62.285 |
| [Web](web-desktop.json) | 35 → 36 | 62.283 → 62.285 |
| [Mobile](mobile.json) | 34 → 35 | 43.451 → 43.453 |

### Amostra de desempenho do avatar antes da alteração dos quatro dedos

| Estado | FPS médio | FPS p1 | ms por quadro |
|---|---:|---:|---:|
| Sem aura | 12,12 | 9,99 | 82,50 |
| Poder | 10,35 | 9,99 | 96,67 |

O ensaio usou Chromium com SwiftShader em 396 × 600, DPR 1. Cada amostra mede 20 intervalos reais de apresentação após quatro quadros de aquecimento. O relógio da cena avança em passos de 40 ms. Com essa amostra curta, o p1 corresponde ao pior quadro. A queda observada precisa de investigação com aceleração por hardware. Ainda falta verificar o desempenho em WebKit nativo, a passagem de cliques entre aplicativos e o toque em celular físico.

Para repetir, rode `pnpm test`, `pnpm build:all` e `node --experimental-strip-types scripts/powers-qa.mjs --perf` com o Chromium de QA local.
