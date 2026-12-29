# Gráficos do avatar

Clique com o botão direito sobre a manopla ou use G com a janela em foco. O menu permite escolher um perfil. Esc fecha o menu antes de encerrar o avatar. O padrão é Desempenho máximo. A opção é guardada no armazenamento local do aplicativo após o carregamento do modelo.

[Menu](menu.png) · [Comparação com o mesmo zoom](comparacao.webp) · [Desempenho à esquerda](desempenho.webp) · [Qualidade à direita](qualidade.webp)

| Perfil | Textura | Triângulos | DPR medido em tela 2× | Chamadas de desenho |
|---|---:|---:|---:|---:|
| Desempenho máximo | 512 | 26.558 | 1,5 adaptativo | 32 |
| Qualidade máxima | 2048 | 52.338 | 2 fixo | 32 |

O perfil de qualidade usa a malha e a textura da Web e mantém o enquadramento do desktop. A escala depende da tela. A renderização em repouso continua limitada a 20 FPS nos dois perfis. A escolha de qualidade pode aumentar o consumo de energia. O aplicativo inclui os dois modelos. Durante a troca, a cena antiga permanece disponível até a nova ficar pronta.

Os [testes de seleção](telemetry.json) foram executados em Chromium com uma ponte Tauri simulada. Cobrem clique direito, G, Esc, setas, seleção pelo clique, recarregamento nos dois perfis, mudança em repouso e recuperação após falha simulada de carregamento. As amostras de FPS são curtas e servem apenas para diagnóstico funcional. A experiência no WebKit nativo ainda precisa de validação manual.

[17 testes](test.log) · [Builds](build.log) · [Assinatura](tauri.log)
