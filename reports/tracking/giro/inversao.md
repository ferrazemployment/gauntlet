# Inversão da face no rastreamento

O teste de cena em `pnpm test:tracking` confirmou esta sequência com a mão simulada:

| Pose simulada | Ângulo alvo da cena | Setor exibido |
|---|---:|---|
| Dorso | 180° | Palma |
| Perfil durante o giro | −90° (270°) | Polegar |
| Palma | 0° (360°) | Dorso |

A perda breve da mão mantém o perfil e o arraste assume a partir do ângulo exibido. O build Web passou. O sandbox bloqueou a inicialização do Chromium, então faltam novas capturas, métricas de renderização e confirmação com câmera física.
