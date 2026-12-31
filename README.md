<div align="center">

# MANOPLA

**Uma manopla 3D interativa que vive no navegador e na sua área de trabalho.**

Gire, explore, feche o punho, estale os dedos e acompanhe a armadura se desmontar e montar novamente.

![Prévia da versão Web](reports/marco-3/qa/web.webp)

React · Three.js · TypeScript · Tailwind CSS · Tauri

</div>

> Projeto em desenvolvimento. A geometria, os movimentos e o acabamento continuam evoluindo.

## Três formas de explorar

A MANOPLA foi projetada para funcionar com vídeo integrado, sem exigir placa de vídeo dedicada. A cena 3D usa WebGL 2 com aceleração gráfica. O rastreamento opcional de mão usa a CPU por padrão. A opção GPU no painel muda apenas o processamento da câmera.

- **Web** — cena em tela cheia com guia de movimentos.
- **Mobile** — interface adaptada e fundo cósmico opcional.
- **Desktop** — avatar transparente para macOS, com seis joias em órbita, zoom e qualidade gráfica selecionável.

[Ver o estalo](reports/marco-4/punho-estalo.webp) · [Ver a onda](reports/marco-4/onda.webp) · [Ver a armadura se desmontar e remontar](reports/punho/armadura.webp)

<!-- Vídeos do desktop -->

### Joias em órbita na Web e no avatar

As seis joias giram perto do pulso e deixam um rastro de luz e poeira da própria cor. A órbita acompanha a inclinação da manopla. Cada volta leva 26 segundos em relação ao pulso.

![A órbita acompanha a inclinação da manopla](reports/joias/pulso/inclinacao.webp)

[Ver uma volta completa](reports/joias/pulso/volta.webp) · [Ver o encaixe da Joia do Poder](reports/marco-5/encaixe/orbita-e-encaixe.webp)

Clique para ativar o poder. Manter o botão pressionado sem mover também preserva o encaixe. Para encaixar uma joia em órbita, comece a arrastá-la. A manopla vira o encaixe para o centro da tela e o metal se ilumina na cor da joia. Solte-a sobre a luz. Para retirar uma joia, mantenha o botão pressionado, puxe-a para fora do encaixe e solte longe dele. Durante o arraste, `Esc` cancela o gesto. `R` restaura a vista e devolve as seis joias à órbita.

Na versão Mobile, as joias começam encaixadas.

### Poderes das joias

Clique ou toque em uma joia para ativar seu poder por 3,4 segundos. Na Web, também é possível clicar no nome da joia no menu lateral. Com o teclado em foco, use os atalhos abaixo.

| Tecla | Joia | Efeito |
|---|---|---|
| 1 | Poder | Onda de choque violeta |
| 2 | Espaço | Portal azul e ondulação do metal |
| 3 | Realidade | Fragmentação e recomposição das placas |
| 4 | Alma | Névoa âmbar com partículas ascendentes |
| 5 | Mente | Pulsos dourados concêntricos |
| 6 | Tempo | Anéis verdes e inversão temporária da órbita das joias soltas |

Arrastar a manopla interrompe o efeito. A troca de poder preserva os encaixes.

[Marco 5 — capturas e testes dos poderes](reports/marco-5/README.md)

## Rastreamento experimental de uma mão

O painel e a câmera começam desligados. Use **H** com a janela em foco para abrir ou fechar o painel na Web ou no avatar. Em telas sem teclado, acrescente `?tracking=debug` à URL. O avatar continua transparente, sem tutorial.

Após `pnpm install --frozen-lockfile`, escolha um comando por vez. Ambos usam o Vite em `127.0.0.1:5179`.

| Comando | O que acontece |
|---|---|
| `pnpm dev:tracking:mock` | Simula uma mão em ciclos de 12 segundos, sem câmera, modelo ou permissões. |
| `pnpm dev:tracking:camera` | Abre o painel. A câmera só é solicitada após **Ativar câmera**. |
| `pnpm dev:desktop` | Inicia o avatar. Clique na manopla para dar foco à janela e pressione **H**. |
| `pnpm test:tracking` | Executa os testes do módulo sem câmera física. |
| `pnpm qa:tracking` | Compila a Web e executa o Playwright com vídeo virtual e modelo local. |
| `pnpm qa:tracking --gestures` | Confere as animações de onda, estalo e punho com a mão simulada. |
| `pnpm qa:tracking --turn` | Verifica a meia-volta e o retorno. Salva capturas do dorso, do perfil e da palma. |
| `pnpm qa:webkit -- --tracking` | Compara simulação, CPU e GPU no exemplo nativo de QA com vídeo sintético. |
| `pnpm qa:webkit -- --soak` | Mede 15 minutos de inferência em CPU no exemplo nativo. |

Para testar com câmera, use localhost, HTTPS ou o aplicativo macOS. Selecione CPU ou GPU e o dispositivo, se disponível. Alguns navegadores só identificam as câmeras depois da primeira autorização. Nesse caso, use **Parar**, escolha a câmera e ative novamente. Autorize apenas vídeo. Mantenha uma mão visível e use **Calibrar posição neutra**. Mova a palma, incline, gire o pulso, abra ou feche a mão. O percentual ao lado de direita ou esquerda é a confiança na lateralidade.

A câmera acompanha a posição, as inclinações e o giro da mão em torno do eixo do pulso. Com os dedos para cima, mostre a palma, vire a mão de perfil e continue até mostrar o dorso. Mantenha o pulso e a base dos dedos visíveis. Para corrigir um pequeno desalinhamento, use **Calibrar posição neutra** com a palma ou o dorso de frente para a câmera. A sensibilidade de deslocamento não limita a meia-volta. [Veja a sequência simulada](reports/tracking/giro/README.md).

A câmera reconhece poses fixas e animações. O simulador demonstra onda, estalo, punho e giro em um ciclo de 12 segundos.

| Movimento | Como acionar pela câmera | Atalho |
|---|---|---|
| Onda | Com a mão aberta, acene para um lado, volte e mude de direção mais uma vez, em ritmo contínuo. | `V` |
| Punho | Feche a mão e mantenha a posição por três leituras. Abra a mão para soltar. | `F` |
| Estalo | Encoste o polegar no dedo médio por um instante e solte o médio rapidamente em direção à palma. | `E` |
| Vitória | Estenda o indicador e o médio. A manopla recolhe os outros três dedos. | `7` |
| Rock com polegar dobrado | Estenda o indicador e o mindinho. Dobre o polegar sobre o médio e o anelar. | `8` |
| Rock com polegar aberto | Estenda o indicador, o mindinho e o polegar. Dobre o médio e o anelar. | `9` |

Faça as poses com a mão principal. Após três leituras consistentes, a manopla assume a pose completa e mantém os mesmos ângulos enquanto você a sustenta. Abra a mão para voltar à pose aberta.

Na experiência Web, as três poses também podem ser acionadas pelo mouse na seção **Poses fixas** do guia **Teclado e mouse**. Repita o clique ou o atalho da mesma pose para voltar à mão aberta.

O estalo é visual e dispensa o microfone. A câmera precisa captar o contato e a soltura. Mantenha a mão bem iluminada e visível. O painel indica **Onda** ou **Estalo** durante a animação. Há uma pausa de 1,5 segundo entre esses dois comandos para evitar repetições. [Testes e capturas](reports/tracking/gestos/README.md)

**Parar**, **×**, **H** ou ocultar a página libera a câmera. **−** apenas recolhe o painel e mantém o indicador visível. O processamento é local, sem gravação ou envio de quadros. Mouse, teclado e animações em curso têm prioridade. Para excluir o modelo, o Worker e o painel do pacote, use `VITE_TRACKING=0 pnpm build:all` ou `VITE_TRACKING=0 pnpm build:desktop`.

O painel atualiza os tempos a cada meio segundo. **Inferência recente** mede o reconhecimento. **Até a resposta** inclui também a preparação e transferência da imagem até o retorno do resultado. O tempo de exibição da cena fica fora dessa medida.

Quando a palma está visível, o rastreamento busca cerca de 20 leituras por segundo. A suavização considera o intervalo real entre as leituras. Após dois segundos sem mão, se uma busca levar 40 ms ou mais, o programa espera 50 ms antes de tentar outra vez. Isso pode atrasar um pouco a primeira detecção no retorno da mão. O ritmo normal volta assim que ela é reconhecida.

Com a câmera ligada, mire uma joia com a ponta do indicador esquerdo. A órbita mantém 40% da velocidade enquanto você mira. Após 0,5 segundo, a joia segue o indicador. Faça a mesma pausa no soquete iluminado para encaixar, ou na energia colorida da órbita para devolver a joia. O painel permite selecionar a pinça ou desligar o controle da esquerda.

Para comparar os dois estados, mantenha a mão visível por alguns segundos, tire-a do campo da câmera e clique em **Parar**. O resumo mostra as médias de inferência com e sem mão detectada até a última atualização. Exclui a primeira leitura e os resultados descartados por atraso de 250 ms ou mais. O resumo desaparece ao fechar o painel ou iniciar outra sessão.

[Relatório da PoC, privacidade, métricas e limitações](reports/tracking/poc-01/README.md) · [Captura simulada](reports/tracking/poc-01/simulacao.png) · [Movimento com vídeo integrado](reports/tracking/poc-01/movimento/README.md)

## Comece pela Web

Você precisa de Node.js 24 e pnpm 9.15.4. Na pasta do projeto, execute:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev:web
```

Abra [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Pressione `Ctrl+C` no terminal para encerrar o servidor.

Para acompanhar outras versões, use um terminal separado para cada comando.

| Versão | Comando | Acesso |
|---|---|---|
| Web | `pnpm dev:web` | http://127.0.0.1:5173/ |
| Mobile | `pnpm dev:mobile` | http://127.0.0.1:5174/ |
| Desktop nativo | `pnpm dev:desktop` | Janela Tauri e Vite na porta 1420 |
| Prévia do avatar no navegador | `pnpm dev:avatar` | http://127.0.0.1:1420/ |

Os dois últimos comandos usam a mesma porta. Execute apenas um deles por vez. O desktop exige Rust e Cargo. Neste projeto, o script `scripts/local-rust.sh` procura a instalação local em `.cache/`. No macOS arm64, `sh scripts/local-rust.sh sh scripts/install-rust.sh` prepara essa instalação. O primeiro build pode demorar.

Para gerar e abrir o aplicativo macOS localmente:

```sh
pnpm build:desktop
open dist/Manopla.app
```

O pacote é assinado localmente para desenvolvimento e não é notarizado para distribuição.

## Movimentos

Arraste a manopla para girar e use a roda do mouse para aproximar. Um clique pode focalizar uma joia, flexionar um dedo, abrir ou fechar a mão e iniciar a montagem, conforme a região atingida.

| Cliques consecutivos | Movimento | Atalho |
|---|---|---|
| 2 | Abrir ou fechar o punho | `F` |
| 3 | Estalo | `E` |
| 4 | Onda nas falanges e joias, com sequência dos dedos definida pelo ângulo | `V` |
| 5 ou mais | Desmontar e remontar | `A` |

`S` alterna entre giro lento e repouso. No giro lento, a peça conserva um pouco do impulso horizontal ao soltar. Em repouso, ela para no ângulo escolhido. Experimente pressionar `V` com a palma virada para você e repetir com o dorso para ver a onda percorrer o caminho inverso.

Com o dorso virado para você, pressione `A` ou clique no punho. A placa em V sai inteira pela esquerda e o arco se solta pela direita. A base conserva a borda inferior. [Compare os encaixes antes e depois](reports/punho/comparacao.webp).

`C` liga ou desliga o ciclo automático. `R` restaura a visualização. A Web também apresenta os movimentos no botão **Movimentos**.

No desktop, arraste pela base ou use `Shift` enquanto arrasta para mover a manopla. Clique com o botão direito ou pressione `G` para escolher entre desempenho e qualidade. No zoom, o primeiro gesto para na vista inteira. Faça uma pequena pausa e aproxime novamente para ver detalhes. `+` e `−` ajustam o zoom, e `0` retorna ao tamanho inicial. `Esc` fecha o menu aberto ou encerra o avatar.

## Configuração de ambiente

Nenhuma variável é necessária para começar. O arquivo `.env` está reservado para configurações locais e não entra no Git. O arquivo `.env.example` pode ser compartilhado com a equipe.

O Vite expõe ao navegador variáveis com prefixo `VITE_`. Por isso, não coloque senhas, tokens privados ou outras credenciais nesses valores. Os scripts já selecionam `VITE_TARGET` para cada versão.

## Desenvolvimento

```sh
pnpm test          # testes automatizados
pnpm build:all     # builds Web, Mobile e avatar
pnpm assets        # recria os modelos derivados a partir dos originais
```

Os originais ficam em `modelos/`. O pipeline gera derivados em `public/models/` e registra o mapeamento em `src/scene/manifest.json`. Para a verificação visual automatizada, `pnpm qa` usa o Chromium local após `pnpm build:all`. Os relatórios em `reports/` reúnem capturas, testes e limitações observadas.

```text
src/app/           Interfaces e configuração de cada versão
src/scene/         Cena 3D, materiais, articulações e animações
src/interaction/   Controles e máquina de estados
src-tauri/         Janela e comandos nativos do avatar
modelos/           Referências e modelos originais
public/models/     Modelos derivados para execução
reports/           Capturas e relatórios de desenvolvimento
```

O Tauri usa uma lista mínima de permissões e comandos específicos para interação com a janela. O projeto ainda precisa de validação em diferentes monitores e dispositivos físicos.

[Relatório do Marco 1](reports/marco-1.md) · [Marco 2](reports/marco-2/README.md) · [Marco 3](reports/marco-3/README.md) · [Marco 4](reports/marco-4/README.md) · [Zoom desktop](reports/zoom-desktop/README.md)

[Joias em órbita — comparativo visual e desempenho](reports/joias/README.md)

[Desempenho do avatar no WebKit e testes de enquadramento](reports/desempenho/README.md)
