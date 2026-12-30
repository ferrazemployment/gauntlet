# AGENTS.md — Projeto MANOPLA

## Missão

Construir e evoluir o projeto **MANOPLA** (HTML/Web fullscreen, Mobile com espaço cósmico opcional e app Desktop **Tauri** em modo avatar/taskbar transparente e sem bordas), usando exclusivamente as referências em `./modelos` para entregar uma manopla 3D articulada, desmontável/montável, flutuante (sem mão humana visível) e reativa a ângulo, velocidade de rotação e contagem/região de cliques.

## Compatibilidade com vídeo integrado

- Toda a MANOPLA deve funcionar sem placa de vídeo dedicada, inclusive os recursos futuros na Web, no Mobile e no avatar. A referência é a experiência fluida que o usuário já tem no MacBook com vídeo integrado.
- WebGL com aceleração integrada é parte do projeto. Preserve a qualidade visual atual, mantenha a inferência por CPU disponível e use aceleração adicional apenas como opção. Evite dependências que exijam GPU dedicada, VRAM exclusiva ou hardware de um fabricante específico.
- Ao alterar renderização, modelos ou rastreamento, compare fluidez e custo com a referência no mesmo perfil. Verifique o uso simultâneo da cena e do recurso novo. Registre limitações e diferenças entre simulação, câmera física e renderização por software.

## Autonomia e Comunicação Contínua

- Atue de forma **autônoma**, mas **sempre informe o que está fazendo** antes, durante e ao concluir cada etapa (ex.: `[PASSO]`, `[INSPEÇÃO]`, `[BUILD]`, `[RISCO]`, `[PRONTO]`).
- Sempre que alterar geometria, rigging, shaders, desmontagem ou estados de interação, **gere/atualize evidência visual** (preview local, captura de ângulos ou log de telemetria de cena) para o usuário acompanhar a evolução da manopla.
- Em tarefas longas, divida em marcos curtos e reporte o próximo passo sem pedir confirmação para ações seguras dentro do repositório.

## Mensagem de commit

- Ao concluir qualquer tarefa com alterações no repositório, termine a resposta com **Mensagem de commit** e um bloco de código contendo apenas a mensagem pronta para copiar. Faça isso automaticamente, inclusive em tarefas de documentação, testes ou atualização de skills.
- Escreva uma linha curta em português no formato `tipo: descrição`, com o prefixo adequado à mudança, como `feat`, `fix`, `docs`, `test`, `refactor` ou `chore`. Confira o diff e descreva apenas as alterações da tarefa.
- A sugestão não autoriza executar `git commit` ou `git push`. Se a tarefa não alterou arquivos, dispense a sugestão.

## Segurança do Sistema e do Computador (Estrita)

- **Escopo de escrita:** escreva apenas dentro da raiz do projeto `manopla`. Proibido ler, modificar ou exfiltrar arquivos fora do workspace, credenciais, variáveis de ambiente sensíveis ou configurações do SO.
- **Comandos destrutivos:** nunca execute comandos que apaguem pastas fora do projeto, alterem registro/serviços do sistema ou instalem binários globais sem aviso explícito.
- **Tauri / Permissões:** mantenha `capabilities` / allowlist no **mínimo necessário** (sem shell irrestrito, sem acesso arbitrário a filesystem, sem `alwaysOnTop` abusivo se não solicitado pelo perfil).
- **Transparência e Click-Through:** em janelas transparentes no Tauri, trate regiões vazias vs. hit-test da manopla com cuidado para não bloquear cliques acidentais no restante da área de trabalho.
- **Dependências e Assets:** valide hashes/tamanhos de arquivos em `./modelos`; não execute scripts embutidos em modelos ou assets externos não confiáveis.

## Guardrails de Produto e UX

1. **Sem mão humana:** apenas a manopla solta no ar, sem antebraço/pele.
2. **Montagem e desmontagem automática:** ciclo periódico opcional (ex.: `idle_cycle`) que explode/desmonta as placas e remontagem mecânica tipo armadura, além de gatilho manual/interativo.
3. **Cobertura 360° e joias:** cada região (joias do infinito, falanges, palma, dorso, punho/base, ângulos) deve ter identidade e animação própria, com foco/destaque nas joias.
4. **Física de interação:**
   - Velocidade angular contínua mapeada para faixas de animação (ex.: `drift`, `brisk`, `surge`, `overdrive`).
   - Cliques `1x`, `2x`, `3x`, `4x`, `5x+` combinados com a zona atingida (inclui fechar/abrir punho e estalo).
   - Repouso configurável: rotação lenta estável ou imóvel conforme o último comando/clique.
5. **Paridade de movimentos vs. Tutorial:**
   - **Web/HTML:** inclui o modal completo com a lista de movimentos e instruções.
   - **Tauri Desktop (Avatar/Taskbar):** **não** renderiza o modal de tutorial; mantém 100% dos movimentos e interações ativos.
   - **Mobile:** pode exibir o cenário de **espaço cósmico**.

## Skills Locais

Consulte e siga as skills em `.agents/skills/` (ou `./skills/` conforme seu runner):

- `manopla-assets-pipeline`
- `manopla-rig-assembly`
- `manopla-interaction-engine`
- `manopla-tauri-avatar`
- `manopla-qa-performance`
