# Plano: Jogos Antigos

| Jogo | Referência | Licença conferida? | Estado |
|---|---|---|---|
| Pinball (Space Cadet) | `k4zmu2a/SpaceCadetPinball` (decompilação, 4.8 mil estrelas) | **Sim: MIT** (12/12/2026) | **1ª versão jogável pronta** (`pinball/index.html`); falta afinar com o Fabio |
| Pac-Man | a pesquisar no GitHub | não | não começado |
| Paciência (Klondike) | a pesquisar no GitHub | não | não começado |

Decisões (12/12/2026):
- Fabio escolheu começar pelo **Pinball**. O jogo antigo dele ficou aquém em **jogabilidade, som e gráficos** (os três).
- A decompilação NÃO traz a mesa, as imagens nem os sons originais (isso é da Microsoft e vem do arquivo PINBALL.DAT,
  que não está no repositório). Então: **física e regras fiéis ao código real; mesa, imagens e sons feitos do zero**,
  inspirados no Space Cadet.

## O que o código do Space Cadet ensina (para copiar o *jeito*, não o código)
- **Bola**: velocidade máxima = 200 × raio. Em cada quadro ela anda em passos de **meio raio** (evita atravessar paredes).
  Se a bola quase parou (<0,8) e o quadro é longo, limita o passo a 10 ms.
- **Gravidade da mesa**: um vetor constante (mesa inclinada) **menos um atrito do ar** = `0,2 × velocidade`, com um
  pequeno sorteio aleatório no lado X. Esse atrito é o que dá o "peso" de bola de verdade.
- **Colisão (`basic_collision`)**: a bola reflete na parede com `elasticidade` e `suavidade` de cada peça; a velocidade
  perde `(1 − elasticidade) × componente que bateu`. Peças ativas (bumper, plunger, kickback) somam um **impulso extra
  (boost)** só se a batida passar de um limite (threshold).
- **Flippers**: giram em tempo fixo entre o ângulo de repouso e o de ataque; quando a bola está em contato com o
  flipper em movimento, ela recebe a velocidade da ponta (por isso a força depende de onde a bola bate).
- **Plunger**: recuo de até 100 (força), com um sorteio de +10% no impulso na saída.
- **Nudge/Tilt**: cada empurrão soma 4 por segundo; acima de 0,5 aparece o aviso, acima de 1,0 dá **TILT** e trava os flippers.
- **Pontos de referência** (do `control.cpp`): bumpers 500/1000/1500/2000 (sobe de nível); rollover 500–20.000;
  alvos 500–50.000; kickout 10.000–150.000; rampa 5.000; sink (buraco negro) 2.500–7.500.
- Física em ~dois ciclos de 150 ms de timers; renderização desacoplada da física.

## Pinball: estado em 12/12/2026
- Arquivos: `pinball/engine.js` (física e regras), `pinball/index.html` (tela, sons, controles), `pinball/teste.js` (robô de teste).
- Mesa própria: arco no topo, 3 raias, 3 bumpers (500→2000 pts, sobem de nível), 2 estilingues, alvos nas duas paredes,
  2 buracos (Hiperespaço 10k/20k/50k/150k e Buraco Negro 2,5k/5k/7,5k), canaletas de entrada e saída, 2 flippers, mola com força,
  multiplicador de bônus, 3 bolas, tilt, recorde salvo no aparelho. Sons sintetizados (nada para baixar).
- Controles: celular = tocar metade esquerda/direita; mola = segurar embaixo à direita e soltar (toque rápido = lançamento forte).
  Mac = ← →, Espaço, X e . para empurrar.
- **Testado**: robô jogou 12 partidas completas sem travar, sem sair da mesa e sem erro de conta; achei e corrigi 2 defeitos
  (bola quicando para sempre entre os estilingues; degrau entre guia e flipper que prendia a bola). Visto no navegador (Mac e formato celular).
- **NÃO testado**: um humano jogando (o "peso" e a força dos flippers precisam do olhar do Fabio), som de verdade (sem ouvir),
  iPhone real (desempenho e toque), vários dedos ao mesmo tempo.
- Ideias futuras (só se o Fabio pedir): rampa, modo missão, bola extra, luzes de combo, música.
- Teste: `node pinball/teste.js`.
