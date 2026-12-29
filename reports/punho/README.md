# Encaixes do punho

À esquerda, a divisão antiga atravessava o relevo. À direita, a placa sai com as duas pontas do V e a moldura de baixo.

![Comparação dos encaixes](comparacao.webp)

[Ver o ciclo completo](armadura.webp) · [Manopla montada](depois-montada.webp) · [Vista inclinada](depois-aberta.webp) · [Perfil](depois-perfil.webp) · [Mobile](depois-mobile.webp) · [Avatar](depois-tauri-avatar.webp)

## Geometria e movimento

O GLB de 4.764.512 bytes no ZIP tem uma malha de 34.272 triângulos e nenhum esqueleto. O gerador segue o contorno do relevo para reconstruir quatro peças nos derivados. A placa em V e o arco saem primeiro para a frente e depois para lados opostos. A faixa acompanha o punho e a base desce com a borda inferior inteira. A base mantém um encaixe curvo sob a placa. Os perfis são específicos deste modelo.

## Verificação

- Os 26 testes passaram, incluindo as 300 combinações de região, cliques e velocidade, os hashes dos arquivos e a continuidade das quatro peças nos três modelos. As três peças removíveis também foram verificadas quanto a bordas abertas.
- Os três builds passaram. O pacote macOS passou na verificação de assinatura local. As capturas do avatar usam o frontend no Chromium. A janela nativa permaneceu fechada durante esta verificação.
- Na abertura em zoom inicial, a opacidade máxima nas laterais do canvas chegou a 6/255 no mobile e 0/255 no avatar. O teste verificou a volta ao repouso. A simulação a 5 FPS também terminou com o punho montado.
- Para repetir as capturas após `pnpm build:all`, execute `node scripts/wrist-qa.mjs` e `node scripts/motion-preview.mjs --punho`. O relógio dessas capturas avança em passos programados. Use os arquivos de desempenho para consultar FPS reais do teste.

## Custo de renderização

O modelo de qualidade passou de 51.246 para 57.311 triângulos. A cena completa passou de 32 para 34 chamadas de desenho. As versões mobile e de desempenho usam modelos de 39.677 e 29.429 triângulos.

As primeiras amostras de 100 quadros em Chromium com SwiftShader a 1080 × 720 deram 10,26 e 2,93 FPS. O ciclo automático começou durante a segunda medição. Para separar essa diferença de movimento, a comparação abaixo usa apenas o giro, com o ciclo desativado e o mesmo renderizador. A geometria anterior foi reconstruída no cache local. Cada modelo foi medido em duas séries de 50 quadros a 440 × 560, em ordem A, B, B, A.

| Punho | FPS médio | P1 | ms por quadro | ms por série, média por quadro |
|---|---:|---:|---:|---:|
| antes | 5,15 | 1,43 | 194,16 | 114,99 / 273,32 |
| depois | 3,11 | 1,22 | 321,32 | 254,32 / 388,32 |

O tempo de quadro variou bastante até entre as duas séries da mesma geometria. A queda observada no teste por software merece acompanhamento no WebKit com GPU. Estas amostras não permitem atribuir toda a variação à geometria ou estimar a taxa no app nativo. [Amostras do giro](giro.json) · [Cena e ângulos](depois.json) · [Ciclo](movimentos.json)
