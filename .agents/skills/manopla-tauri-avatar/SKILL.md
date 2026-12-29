---
name: manopla-tauri-avatar
description: Configura o modo Tauri taskbar/avatar transparente, sem bordas, sem fundo, posicionamento no canto e remoção do modal de tutorial no desktop.
---

# Tauri Desktop Avatar & Paridade Web/Mobile

## Quando usar

Ao configurar `tauri.conf.json`, capabilities, hit-testing transparente ou flags de build (`VITE_TARGET`).

## Procedimento

1. **Janela flutuante:** configure `transparent: true`, `decorations: false`, tamanho compacto de avatar e ancoragem no canto/taskbar.
2. **Sem tutorial no desktop:** garanta em compile-time e runtime que `showTutorialModal` seja `false` no target `tauri-avatar`; mantenha a modal completa apenas no `web-desktop`.
3. **Fundo por plataforma:** `web-desktop` (fullscreen sem ruído), `mobile` (espaço cósmico opcional), `tauri-avatar` (alfa puro `0`, sem caixa/borda).
4. **Segurança:** documente e restrinja permissões Tauri; teste foco, clique em áreas transparentes e saída limpa.
