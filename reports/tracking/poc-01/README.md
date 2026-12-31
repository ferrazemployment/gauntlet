# PoC 01 · Uma mão na MANOPLA

**Atualização posterior à PoC.** O usuário confirmou que a câmera física funcionou tanto na Web quanto no avatar do MacBook com vídeo integrado. A avaliação foi qualitativa. O relato e os testes de suavização estão no [acompanhamento da movimentação](movimento/README.md). As medições originais abaixo usaram entradas simuladas.

**🟡 GO COM RESSALVAS.** A integração é viável para continuar a avaliação. O modelo local funciona simultaneamente com a cena, e a simulação movimenta e fecha a manopla. A decisão de avançar depende de validar a câmera física, a precisão e a latência percebida com uma mão real. Na Web, a GPU ultrapassou o orçamento de memória. Mantive a CPU como padrão.

![Punho fechado com o esqueleto simulado no painel](punho.png)

[Mão aberta](aberta.png) · [Simulação após calibração](simulacao.png)

## Como experimentar

1. Com Node 24 e pnpm 9.15.4, rode `pnpm install --frozen-lockfile`. O modelo já está no projeto. Nenhum instalador global é necessário.
2. Para simular, use `pnpm dev:tracking:mock`. O ciclo determinístico de 12 s inclui mão aberta, deslocamentos horizontal e vertical, inclinação, rotação, abertura parcial, punho, tremor, perda e retorno. Não solicita permissões.
3. Para vídeo, use `pnpm dev:tracking:camera`. Esses dois atalhos abrem o Vite em `127.0.0.1:5179`, um de cada vez. A porta habitual 5173 estava ocupada. Na Web já aberta, pressione **H**. Em telas sem teclado use `?tracking=debug` ou `?tracking=mock`. Para o avatar, use `pnpm dev:desktop` ou o pacote local em `dist/Manopla.app`. Dê foco à janela antes de pressionar **H**. O atalho é local.
4. Selecione CPU ou GPU e a câmera, se enumerável. Clique em **Ativar câmera** e conceda acesso somente a vídeo. Caso os dispositivos estejam ocultos, a lista é atualizada após a autorização. Pare a captura antes de trocar de câmera ou processador.
5. Mantenha a palma em posição confortável, pressione **Calibrar posição neutra** e experimente os deslocamentos, a inclinação e a rotação. Abra e feche a mão. Ajuste sensibilidade, suavização e zona morta. A porcentagem é a confiança na classificação de lateralidade. A API usada não devolve a confiança de presença por quadro.
6. **−** mantém o processamento e o indicador, **Parar** encerra a sessão, **×** e **H** encerram e fecham o painel. Ocultar a página também encerra a sessão. O retorno exige nova ativação. Cancelar enquanto a permissão está pendente não fecha o diálogo do sistema. Se a autorização chegar depois, a trilha é encerrada imediatamente.

## O que foi integrado

A revisão inicial `92446e5` estava limpa. Confirmei React 19, TypeScript 5.9, Three.js 0.180, Vite 7, pnpm, Rust e Tauri 2.13.1. Os 49 testes Node originais passaram antes da alteração. A [avaliação anterior](../../desempenho/README.md) registrava cerca de 60 FPS em movimento e aproximadamente 20 FPS em repouso limitado. Repeti a linha de base no WebKit antes da integração. Os tamanhos e SHA-256 das referências conferiram com o manifesto.

- `src/main.tsx` escolhe Web, Mobile ou Tauri. O painel experimental é outra raiz React carregada por demanda. A cena continua em `ManoplaScene`, com WebGL, relógio de animação, enquadramento próprio, telemetria, rig de metal, montagem e seis joias. O tutorial continua exclusivo da Web.
- Captura com `getUserMedia`, resolução ideal 640 × 480, máximo 30 FPS, áudio desativado. O navegador pode negociar outra resolução. Uma sessão controla a trilha, as chamadas de vídeo, o Worker e os timers. Erros de permissão, dispositivo, reprodução e inferência deixam o painel disponível para nova tentativa.
- Um Worker de módulo executa Hand Landmarker em modo VIDEO com uma mão. O detector síncrono roda fora da animação. `requestVideoFrameCallback` ou, se ausente, a mudança de tempo do vídeo, alimenta um relógio de aproximadamente 20 Hz. Há apenas um ImageBitmap em trânsito, sem fila. O Worker fecha cada bitmap e é terminado ao parar. Resultados a partir de 250 ms são descartados. A inicialização e o primeiro quadro admitem até 20 s cada. Os seguintes têm limite de 5 s.
- A interface de entrada contém 21 pontos normalizados, coordenadas espaciais quando disponíveis, lado e escore. O filtro estima o centro pelo pulso e quatro bases dos dedos. A inclinação usa profundidade relativa do eixo pulso–médio, e a rotação usa o ângulo desse eixo no plano corrigido pela proporção do vídeo. A prévia e o deslocamento horizontal são espelhados. O detector recebe o vídeo original.
- O primeiro sinal válido define a posição neutra. O filtro aplica EMA com peso inicial de 62% para a nova amostra e zona morta de 0,006 nos eixos normalizados. A classificação compara a distância da ponta e da primeira articulação intermediária ao pulso em quatro dedos. Três dedos concordantes e três amostras consecutivas permitem transição. A abertura parcial conserva a última pose mecânica.
- `HandControls` interpola os quatro eixos no ritmo da cena. Usa as transições existentes de palma e dorso, sem comandar falanges. A perda breve mantém a pose por até 250 ms desde a última amostra. Depois os deslocamentos retornam gradualmente e o adaptador devolve a abertura anterior quando ainda é dono da transição. Arrasto, comandos manuais, cliques pendentes, joias e montagem prevalecem. A pausa após entrada manual é de 1,5 s e após zoom é de 0,9 s. Durante o acompanhamento, o giro e o ciclo automático aguardam. O relógio da órbita continua.
- O avatar só inclui botões, seletores e controles deslizantes no hit-test adicional. Imagem, esqueleto, texto e fundo do painel ignoram ponteiro. O modelo conserva o raycast existente. Nenhum comando Rust de produção, ponte de automação, poder por gesto ou atalho global foi adicionado.

## Métricas da Web

Chromium 141 headless com ANGLE Metal, Apple M2, janela de 986 × 1.055 e DPR 1. O teste do build original foi repetido em uma cópia isolada de `92446e5` com os mesmos arquivos de saída da Web. O Playwright serviu somente arquivos locais e interceptou o tráfego da sessão. Os testes de inferência usam vídeo sintético **sem mão**. Eles exercitam a busca de palma, transferência e inferência. O teste de movimento usa landmarks simulados sem inferência. Nenhuma dessas duas medições quantifica a precisão em vídeo pessoal.

| Métrica | Original | Desligado | Simulação | CPU | GPU |
|---|---:|---:|---:|---:|---:|
| FPS médio | 60,00 | 60,00 | 60,00 | 60,00 | 60,00 |
| FPS p1 | 59,52 | 59,52 | 59,52 | 59,52 | 59,52 |
| ms por quadro | 16,67 | 16,67 | 16,67 | 16,67 | 16,67 |
| Draw calls | 35 | 35 | 35 | 35 | 35 |
| Triângulos | 62.283 | 62.283 | 62.283 | 62.283 | 62.283 |
| CPU do Chromium, % de um núcleo | 23,0 | 29,2 | 36,5 | 61,5 | 42,4 |
| Memória privada do Chromium, MiB | 198,57 | 198,63 | 230,87 | 381,12 | 446,56 |
| Início até primeira telemetria, ms | 300,4 | 311,4 | — | — | — |
| Vídeo até primeiro resultado, ms | — | — | — | 468,0 | 928,3 |
| Frequência após primeiro resultado, Hz | — | — | 20,36 | 19,67 | 19,99 |
| Inferência média incluindo o primeiro quadro, ms | — | — | — | 24,41 | 17,60 |
| Inferência sem primeiro quadro, ms | — | — | — | 24,17 | 15,24 |
| Captura do bitmap até resposta, ms | — | — | — | 24,72 | 18,20 |
| Amostra até consumo pela cena, ms | — | — | 8,52 | — | — |

[Web original](web-antes.json) · [Web com o módulo](web-depois.json) · [Regressão nos três alvos](regressao.json)

O teste mediu 6 s com o recurso desligado, 5 s de simulação e 10 s por backend após pelo menos nove resultados. A telemetria usa os últimos 240 quadros, com p1 igual ao inverso do percentil 99 do tempo por quadro. A frequência média exclui a inicialização. A fonte virtual entregou cerca de 20 FPS, o que limita a taxa de inferência e deixa ambas as amostras ligeiramente abaixo de 20 Hz. A primeira inferência GPU levou 514,2 ms e seu resultado foi descartado.

A CPU soma os tempos dos processos comuns aos dois extremos da janela pelo Chrome DevTools Protocol. A memória soma os valores private_footprint_bytes disponíveis em um dump leve. A diferença ligada contra desligada foi de 182,48 MiB na CPU e 247,92 MiB na GPU. Os modos foram medidos em sequência, então caches podem permanecer. Cinco segundos após fechar, a memória privada estava em 254,67 MiB e a CPU em 15,1%. A diferença de CPU com o recurso desligado merece mais repetições. O teste confirmou que o navegador não carregou modelo, Worker ou WASM antes de ativar a câmera.

Utilização real de GPU, VRAM e latência percebida de ponta a ponta ficaram sem medição. A memória privada do navegador é um indicador de consumo, sujeito a caches e memória compartilhada. A coluna GPU identifica o delegado solicitado. Os tempos de resposta excluem exposição do sensor, a espera pelo próximo quadro de tela e a interpolação. Confirmar uma pose a 20 Hz requer cerca de 100 ms entre a primeira e a terceira amostra, antes de concluir a animação.

O Chromium com SwiftShader ficou em 5,58 FPS já [antes](soft-antes.json) e o [primeiro ensaio](soft-depois.json) teve timeout na GPU. A captura do roteiro geral também excedeu 30 s nesse modo. Repeti os mesmos testes com aceleração Metal sem reduzir qualidade. A opção `--metal` em `scripts/check.mjs` preserva o comportamento padrão quando omitida.

## WebKit nativo no macOS

Janela de QA do Tauri com protocolo de produção, 986 × 1.055, DPR 1, qualidade máxima, canal alfa ativo e nenhum modal. O contexto declarou origem segura, getUserMedia, WASM, Worker e OffscreenCanvas. A inferência usou um MediaStream gerado por canvas a 640 × 480 e aproximadamente 30 FPS. O canvas exibe um quadrado em movimento. Não houve uso de câmera física.

| Métrica | Original | Desligado | Simulação | CPU | GPU |
|---|---:|---:|---:|---:|---:|
| FPS médio | 60,00 | 59,98 | 60,00 | 59,99 | 60,00 |
| FPS p1 | 55,56 | 52,63 | 52,63 | 55,56 | 52,63 |
| ms por quadro | 16,67 | 16,67 | 16,67 | 16,67 | 16,67 |
| Draw calls | 35 | 35 | 35 | 35 | 35 |
| Triângulos | 62.283 | 62.283 | 62.283 | 62.283 | 62.283 |
| Frequência na janela de teste, Hz | — | — | 20,06 | 20,18 | 20,08 |
| Vídeo até primeiro resultado, ms | — | — | — | 323 | 5.553 |
| Inferência média incluindo primeiro quadro, ms | — | — | — | 23,53 | 44,26 |
| Inferência sem primeiro quadro, ms | — | — | — | 23,24 | 20,29 |
| Captura do bitmap até resposta, ms | — | — | — | 25,00 | 47,19 |
| Amostra até consumo pela cena, ms | — | — | 8,47 | — | — |

[Base nativa](antes.json) · [Roteiro original depois da integração](depois.json) · [Comparação de backends](nativo.json) · [Primeiro ensaio](ensaio-inicial.json)

O comparativo usa intervalos de requestAnimationFrame durante 3 s de giro, 12 s de simulação e 10 s por delegado após ao menos 15 resultados. O contador de inferências é atualizado a cada 500 ms e a frequência divide a diferença de contagens pelo intervalo correspondente. O primeiro quadro da GPU levou 5.319 ms, excedendo o timeout anterior de 5 s. Ele foi descartado pelo limite de idade. Depois, a GPU sustentou o ritmo sem queda relevante de FPS. A CPU oferece início mais rápido e cumpre a média de 25 ms nesta amostra. O primeiro ensaio, sob carga concorrente, chegou a 29,45 ms em CPU e 18,63 Hz. Não se mediram CPU, RAM total, VRAM, ocupação da GPU ou tempo de inicialização completo dos processos nativos.

O roteiro original repetido mediu 60 FPS no giro e no poder. O p1 do giro passou de 55,56 para 50,00 FPS e o do poder permaneceu em 55,56. O perfil de desempenho, a montagem, o retorno ao estado locked e o limite de repouso passaram. Uma queda de p1 numa janela curta justifica acompanhamento. Não foram mudados shaders, rig, materiais, joias, malhas ou parâmetros de qualidade.

### Estabilidade

O [teste inicial sob carga](estresse.json) completou três minutos a cerca de 60 FPS e 20 Hz. No quarto minuto, o giro caiu para 47,42 FPS e o rastreamento para 11,26 Hz. A sessão se interrompeu antes da validação do quinto minuto. Houve sobreposição com a regressão em SwiftShader, que também excedeu o tempo limite de captura. Não foi possível determinar a causa exata da interrupção. Para distinguir a carga concorrente, a repetição foi feita sem outro benchmark gráfico.

A [repetição completa de 15 minutos](continuidade.json) terminou sem erros e com liberação da trilha sintética. A média das 15 janelas de um minuto foi **56,83 FPS e 14,83 Hz**. Das 13.375 respostas até o último registro da sessão, 35 foram descartadas por idade. A média acumulada de inferência foi **45,81 ms** e o intervalo médio entre coleta e resposta foi **48,47 ms**. Houve uma tentativa de comunicação bloqueada. O vídeo continuou ativo, mas os limites de frequência e tempo de inferência não foram sustentados. O p1 abaixo se refere a cada minuto. Não há p1 global calculado a partir dessas médias.

| Minuto | FPS | p1 | Hz | Inferência acumulada em ms | Descartes acumulados |
|---:|---:|---:|---:|---:|---:|
| 1 | 36,23 | 9,90 | 8,78 | 83,68 | 17 |
| 2 | 43,21 | 18,18 | 7,19 | 96,93 | 19 |
| 3 | 60,00 | 55,56 | 19,22 | 60,31 | 19 |
| 4 | 60,00 | 52,63 | 20,07 | 48,90 | 19 |
| 5 | 60,00 | 52,63 | 18,50 | 45,00 | 19 |
| 6 | 59,80 | 52,63 | 12,97 | 47,48 | 19 |
| 7 | 58,03 | 32,26 | 9,88 | 50,88 | 24 |
| 8 | 58,45 | 34,48 | 8,33 | 54,67 | 29 |
| 9 | 58,35 | 28,57 | 7,80 | 58,22 | 32 |
| 10 | 58,32 | 30,30 | 9,49 | 59,97 | 35 |
| 11 | 60,00 | 55,56 | 19,36 | 56,03 | 35 |
| 12 | 60,00 | 55,56 | 20,30 | 52,37 | 35 |
| 13 | 60,00 | 55,56 | 19,98 | 49,75 | 35 |
| 14 | 60,00 | 55,56 | 20,25 | 47,60 | 35 |
| 15 | 60,00 | 55,56 | 20,28 | 45,81 | 35 |

A queda reapareceu sem outro benchmark gráfico iniciado por mim. A taxa de entrada do vídeo permaneceu próxima de 30 FPS em vários trechos lentos. A diferença entre a taxa de vídeo e a de respostas, junto com o aumento do tempo de inferência, aponta para o custo de processamento. Por exemplo, no segundo minuto a média acumulada já era 96,93 ms. Como só há um quadro em voo, aumentar a frequência de coleta não resolve essa limitação. O desempenho se recuperou nos minutos finais, o que não comprova uma causa térmica ou de memória. Faltam medidas do consumo nativo durante essas oscilações.

### Critérios de decisão

| Meta | Resultado |
|---|---|
| Cena ≥ 55 FPS | Atingida na média longa. Dois minutos ficaram abaixo de 55. |
| Rastreamento ≥ 20 Hz e inferência ≤ 25 ms | Atingidos na amostra curta de CPU nativa. Não sustentados no ensaio de 15 min. |
| Latência percebida ≤ 100 ms | Pendente com uma mão real. O valor médio de coleta até resposta não inclui a trajetória completa. |
| RAM extra ≤ 200 MB | Web CPU acrescentou 191,35 MB. GPU acrescentou 259,97 MB. Memória nativa pendente. |
| Armazenamento extra ≤ 32 MB | Atingido nos builds Web e macOS. |
| Consumo desligado desprezível | Nenhuma carga de IA ou câmera. FPS e memória próximos da base. A variação de CPU requer mais amostras. |
| 15 min contínuos | Concluídos na repetição com vídeo sintético, com variação de desempenho. Primeiro ensaio interrompido. |
| Testes e regressões | 62/62 e roteiros Web e nativo aprovados com aceleração de hardware. Sem regressão funcional detectada nesses roteiros. |
| Liberação da câmera | Confirmada com trilhas virtuais nos dois ambientes e em testes unitários. Dispositivo físico pendente. |
| Web e Tauri/macOS | Processamento e integração simulada validados. Permissões do sistema e precisão reais pendentes. |

## Armazenamento e distribuição

| Item | Antes | Com a PoC | Diferença |
|---|---:|---:|---:|
| Aplicativo macOS, soma dos arquivos | 13.985.738 B | 23.084.009 B | 8,68 MiB |
| Diretório Web, sem compressão | 3.940.777 B | 27.459.539 B | 22,43 MiB |
| Web, arquivos iniciais incluindo a cena | 3.940.777 B | 3.943.044 B | 2.267 B |

A instalação de desenvolvimento acrescenta uma única dependência direta, `@mediapipe/tasks-vision@1.5.0`. O pacote npm descompactado declara 69.106.155 B. O build copia apenas o WASM de visão para módulos (13.793.942 B), seu carregador (345.266 B), o modelo (7.819.105 B), LICENSE e NOTICE (1.398.309 B). O Worker empacotado mede 147.103 B. Não são enviados o rastreador de máscaras ou a outra variante de WASM. O diretório Web e o aplicativo são distribuições alternativas, com os mesmos recursos. Ligar e desligar não altera o tamanho instalado.

O [inventário](arquivos.json) registra os tamanhos e SHA-256. A integridade npm está fixada no lockfile. O Vite confere o SHA-256 do [Hand Landmarker FP16 versão 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) ao servir o arquivo em desenvolvimento e ao empacotar. O arquivo original contém os dois modelos TFLite de detecção e localização. A [ficha do modelo](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full#license-and-citation) identifica a procedência e Apache 2.0. O SDK declara a mesma licença. Preserve a licença, os avisos de terceiros e a indicação de eventuais modificações na distribuição.

Os arquivos são locais no aplicativo e da própria origem na Web. O avatar funciona com os recursos embutidos. Na Web offline, mantenha o build servido em localhost ou os arquivos disponíveis em cache. Não há service worker nem garantia de reabertura offline de um site remoto. Um pacote opcional futuro precisaria de instalador separado, controle de versão e verificação de integridade. A PoC oferece exclusão no build.

## Segurança e permissões

- O navegador necessita de contexto seguro e autorização para vídeo. O aplicativo traz [NSCameraUsageDescription](https://developer.apple.com/documentation/bundleresources/information-property-list/nscamerausagedescription) no Info.plist. A [exposição da câmera em WKWebView](https://webkit.org/blog/11353/) depende do host e das autorizações. A presença da API foi medida antes da substituição por vídeo sintético no exemplo de QA. Nenhuma permissão real do macOS foi solicitada. Não há microfone, Acessibilidade, comandos de sistema, arquivos pessoais, gravação ou persistência de landmarks.
- O único ajuste de CSP foi `script-src 'self' 'wasm-unsafe-eval'`, conforme a [orientação do Tauri](https://v2.tauri.app/security/csp/). Worker e arquivos seguem locais. A política de conexão e as capabilities permanecem iguais. O exemplo de QA tem uma ponte própria para retornar métricas, ausente no binário de produção.
- O [aviso oficial](https://developers.google.com/edge/mediapipe/solutions/privacy) descreve métricas de utilização. No SDK fixado encontrei um POST para `odml.pa.googleapis.com/v1/log` com envio periódico de 60 s e uma origem padrão de CDN. O Worker configura caminhos locais e restringe seu próprio fetch a GET do modelo e do WASM, com redirecionamentos proibidos. O contador blocked registrou uma tentativa rejeitada no primeiro minuto. O contador não guarda corpo nem URL. O Playwright não observou requisição externa saindo da sessão de teste. Isso cobre a versão auditada e não garante o comportamento de uma atualização futura. Reauditar o transporte e os [termos do MediaPipe](https://developers.google.com/edge/mediapipe/legal/tos) antes de distribuir.
- Consultei o [guia oficial do Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web), o [exemplo Web do Google no GitHub](https://github.com/google-ai-edge/mediapipe-samples/tree/main/examples/hand_landmarker/js) e a [API de captura](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). A integração aproveita as entradas existentes do projeto. Não foi incorporado outro aplicativo.

## Repetição e reversão

- `pnpm test` passou em 62 de 62 testes Node, incluindo os 49 originais. `pnpm test:tracking` executa apenas os 13 novos, sem dependência de câmera ou MediaPipe. Cobrem as duas representações de pontos, EMA, zona morta, simulação, calibração, gestos, repetição, perda, restauração, prioridade, encerramento, falhas, quadro único em voo e hit-test.
- `pnpm build:all` verifica tipos e gera os três alvos. `pnpm build:desktop` gerou o aplicativo e verificou a assinatura ad hoc. Não atesta notarização. O Vite continua avisando sobre o chunk da cena acima de 500 kB. No desenvolvimento também sinaliza a importação dinâmica interna do SDK. A pré-otimização evita recarregar a página na primeira abertura da câmera.
- `pnpm qa --metal` executa o roteiro existente em Chromium com Metal no macOS. Nesta avaliação, o executei em uma pasta de saída isolada para preservar as capturas antigas. `pnpm qa:tracking` usa câmera virtual do Chromium e salva a captura somente durante a simulação. Para a base, `node scripts/tracking-qa.mjs --before` espera o build da revisão original em `.cache/tracking-base/dist/web-desktop`. Os testes usam o Chromium instalado pelo projeto em `.cache/browsers`.
- `pnpm qa:webkit` repete a regressão nativa. `pnpm qa:webkit -- --tracking` executa o comparativo e `pnpm qa:webkit -- --soak` faz o teste longo. Ambos substituem a câmera por um canvas com formas geométricas em janela privada e sem captura de ponteiro. A saída JSON vem na linha WEBKIT.
- Para manter a funcionalidade inativa, basta não abrir o painel. Para excluir código de visão e recursos dos pacotes use `VITE_TRACKING=0 pnpm build:all` e `VITE_TRACKING=0 pnpm build:desktop`. Verifiquei o build Web sem painel, modelo, Worker ou WASM. Esse modo conserva o pequeno adaptador inerte, a descrição da câmera e a diretiva WASM.
- Para remoção do repositório, retire as ligações em main, ManoplaScene, Machine e avatarHitTest, o plugin e a flag de tracking do Vite, os scripts específicos e a instrumentação do exemplo de QA. Remova os módulos e o arquivo .task listados abaixo. Retire a chave de câmera e a diretiva WASM caso nenhum outro recurso dependa delas. Execute `pnpm remove @mediapipe/tasks-vision`, ajuste o README e repita os builds e a regressão. Os originais em modelos e os GLBs de produção são independentes dessa remoção.

## Inventário da mudança

| Grupo | Caminhos |
|---|---|
| Novos módulos | `src/tracking/{types,filter,mock,camera,vision,tracking.worker,session}.ts`, `src/tracking/TrackingDebug.tsx`, `src/tracking/tracking.css`, `src/interaction/handControls.ts` |
| Novos recursos | `public/tracking/hand_landmarker.task`, `src-tauri/Info.plist` |
| Novos testes | `scripts/tracking.test.mjs`, `scripts/tracking-qa.mjs`, `scripts/tracking-webkit.js` |
| Integração modificada | `src/main.tsx`, `src/app/avatarHitTest.ts`, `src/interaction/stateMachine.ts`, `src/scene/ManoplaScene.tsx` |
| Build, QA e documentação modificados | `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `src-tauri/tauri.conf.json`, `src-tauri/examples/avatar_qa.rs`, `scripts/check.mjs`, `README.md` |
| Evidências novas | Neste diretório, README, capturas simuladas, inventário e dados JSON dos ensaios vinculados no texto. |

## Riscos e próximas decisões

A câmera física continua sendo o maior ponto de incerteza. Valide autorização, recusa, desconexão e liberação no aplicativo empacotado, em seguida teste luz fraca, oclusão, troca de lado, distância, perfis e retorno ao perder a mão. Não grave vídeo pessoal. A classificação por distância pode falhar com dedos ocultos ou palma de perfil. O estimador angular aproxima o eixo da mão. A resposta percebida precisa de medição com movimento real. O clique entre aplicativos e o toque em celular físico continuam pendentes.

Para navegadores sem Worker, ImageBitmap, WebAssembly ou OffscreenCanvas, o painel oferece a simulação. O fallback automático na thread de renderização foi descartado porque a inferência síncrona pode exceder o orçamento de 16,7 ms. Alternativas para estudo são um modo explícito de frequência limitada na thread principal e Apple Vision específico para macOS. Não foram implementadas. Se houver pressão de memória, testar sessões separadas por delegado e manter CPU como primeira opção. Se a frequência cair, medir em vídeo real a taxa entregue pela câmera e o custo de localização após a primeira detecção antes de trocar o backend. Preservar a qualidade 3D.

Estimativas de planejamento, sem implementação nesta etapa, para uma pessoa familiarizada com o projeto. Reservar 4–8 h para a validação física e ajustes desta PoC. A fase 2 pode exigir 32–64 h para correspondência das articulações, profundidade e calibração. A fase 3 pode exigir 24–48 h para seleção, encaixes e validação de gestos. A fase 4 pode exigir 48–96 h para o primeiro sistema operacional, com 24–48 h adicionais para cada outro sistema, incluindo segurança e regressão. Essas faixas têm alta incerteza até medir a precisão real.
