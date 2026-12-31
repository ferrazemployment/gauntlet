# AGENTS.md — MANOPLA

## Projeto e produto

Evolua a MANOPLA para Web fullscreen, Mobile e Tauri Desktop (avatar/taskbar transparente e sem bordas), usando exclusivamente referências de `./modelos`. A manopla 3D deve flutuar sem mão, pele ou antebraço, ser articulada, montável/desmontável e reagir a ângulo, velocidade de rotação e quantidade/região de cliques.

- Ofereça ciclo periódico opcional de desmontagem e remontagem mecânica (`idle_cycle`) e gatilho manual/interativo.
- Garanta cobertura 360° e identidade/animação para joias, falanges, palma, dorso, punho/base e ângulos; destaque as joias.
- Mapeie velocidade angular contínua em faixas como `drift`, `brisk`, `surge` e `overdrive`. Combine cliques `1x` a `5x+` com a zona atingida, incluindo abrir/fechar punho e estalo. Permita repouso imóvel ou rotação lenta estável conforme o último comando/clique.
- Web: modal completo de movimentos e instruções. Tauri: os mesmos movimentos e interações, sem modal de tutorial. Mobile: cenário cósmico opcional.

## Desempenho

Tudo deve funcionar sem GPU dedicada, preservando a qualidade e a fluidez de referência do MacBook com vídeo integrado. WebGL integrado é parte do projeto; mantenha inferência por CPU e aceleração adicional opcional. Não exija GPU dedicada, VRAM exclusiva ou hardware de fabricante específico. Ao alterar renderização, modelos ou rastreamento, compare fluidez e custo no mesmo perfil, inclusive com cena e recurso novo simultâneos; registre diferenças e limitações de simulação, câmera física e renderização por software.

## Trabalho e comunicação

Atue autonomamente e informe o que faz antes, durante e ao concluir cada etapa. Em tarefas longas, use marcos curtos e indique o próximo passo sem pedir confirmação para ações seguras no repositório. Ao mudar geometria, rigging, shaders, desmontagem ou estados de interação, gere ou atualize evidência visual (preview local, capturas de ângulos ou telemetria de cena).

Consulte e siga as skills locais em `.agents/skills/` (ou `./skills/` conforme o runner): `manopla-assets-pipeline`, `manopla-rig-assembly`, `manopla-interaction-engine`, `manopla-tauri-avatar` e `manopla-qa-performance`.

Ao concluir tarefa com alterações no repositório, confira o diff e termine a resposta com **Mensagem de commit** e um bloco contendo apenas uma linha curta em português no formato `tipo: descrição` (por exemplo, `feat`, `fix`, `docs`, `test`, `refactor` ou `chore`). Isso não autoriza commit ou push. Sem alterações, dispense a sugestão.

## Segurança

- Leia e escreva somente dentro da raiz `manopla`; não acesse credenciais, variáveis de ambiente sensíveis ou configurações do SO.
- Não apague pastas fora do projeto, altere registro/serviços do sistema ou instale binários globais sem aviso explícito.
- Mantenha permissões/capabilities Tauri no mínimo necessário: sem shell irrestrito, filesystem arbitrário ou `alwaysOnTop` abusivo se não solicitado pelo perfil.
- Em janelas transparentes, diferencie áreas vazias do hit-test da manopla para não bloquear cliques no desktop.
- Valide hashes e tamanhos dos arquivos em `./modelos`; não execute scripts embutidos em modelos ou assets externos não confiáveis.
