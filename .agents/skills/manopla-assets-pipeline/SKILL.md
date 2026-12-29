---
name: manopla-assets-pipeline
description: Ingere, cataloga e otimiza imagens e modelos 3D da pasta ./modelos sem alterar os originais, preparando LODs e texturas para Web, Mobile e Tauri.
---

# Pipeline de Assets (./modelos)

## Quando usar

Sempre que novos arquivos `.glb`, `.gltf`, `.fbx`, `.obj`, `.blend` ou imagens de referência entrarem em `./modelos`.

## Procedimento

1. **Reporte:** informe arquivos detectados, extensão, contagem de polígonos (quando aplicável) e tamanho.
2. **Preservação:** nunca sobrescreva `./modelos`. Exporte derivados otimizados para `dist-assets/` ou `public/models/`.
3. **Separação de joias e placas:** gere um manifesto `src/scene/manifest.json` mapeando `stones` (6 joias), `digits` (dedos/falanges), `palm`, `dorsal`, `cuff` e `frames` (referências de imagem).
4. **Orçamento de memória:** aplique compressão de texturas (KTX2/Basis quando suportado) e defina LODs para `web-desktop`, `mobile` e `tauri-avatar`.
