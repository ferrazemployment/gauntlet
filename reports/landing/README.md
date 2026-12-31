# Mídias da landing page

Os renders vêm diretamente do canvas WebGL da experiência, com o modelo Web de textura 2048. As imagens individuais têm 880 × 1120 pixels e foram gravadas em WebP sem perdas. A sequência do guia tem 1760 × 1680 pixels. As cinco demonstrações usam WebP animado a 880 × 1120 e 16 quadros por segundo. Elas são carregadas ao acionar o botão de reprodução.

A captura preserva a proporção original e verifica uma margem de segurança de 12 pixels em todos os quadros antes de gravá-los. A landing page usa `object-fit: contain` e mantém a imagem inteira em cada tamanho. A checagem em Chromium confirmou a abertura das imagens, a reprodução sob demanda, a ausência de rolagem horizontal e a entrada na experiência em viewports de 1440 × 960 e 390 × 844.

Para gerar as mídias, execute `pnpm build` e `node scripts/motion-preview.mjs --landing` com o Chromium de QA instalado. A primeira geração precisa de um build disponível da experiência Web.

[Dorso](media/inteira.webp) · [Palma](media/palma.webp) · [Giro](media/giro.webp) · [Joias](media/joias.webp) · [Punho e estalo](media/punho-estalo.webp) · [Montagem](media/armadura.webp) · [Onda](media/onda.webp)
