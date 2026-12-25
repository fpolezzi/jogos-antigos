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

## Pinball: estado em 12/12/2026 (versão 2)
- Arquivos: `pinball/engine.js` (física e regras), `pinball/index.html` (tela, sons, controles), `pinball/teste.js` e `pinball/teste-longo.js` (robôs de teste).
- **Pedido do Fabio após jogar a v1** (12/12): mais efeitos no cenário, jogar com 2 bolas conforme o lugar onde a bola cai, e dificuldade
  crescente com desafios. Feito na v2:
  - **Multibola**: completar raias do topo, um grupo de alvos ou 20 bumpers "arma" o **Buraco Negro** (anel dourado + "MULTIBOLA!").
    Bola que entra nele volta 2 bolas (3 a partir do nível 4), pontos x2, **Hiperespaço vira JACKPOT** (100 mil × nível). Bolas se chocam.
  - **Desafios e níveis**: cada desafio concluído (bumpers, estilingues, raias, buracos, alvos, multibola, asteroide) dá 25 mil × nível e sobe o nível.
    Por nível: gravidade +4,5%, flippers 1,5 px mais curtos (até 6 níveis), **asteroide móvel** a partir do nível 2. Cor do cenário muda a cada nível.
  - **Efeitos**: estrelas piscando, estrela cadente, luzes correndo no arco, planeta pulsando, anéis de choque, raios entre bumpers,
    fogos, aviso grande (NÍVEL / MULTIBOLA / JACKPOT / TILT), buracos em espiral, tremor de tela, rastro dourado na multibola.
  - **Sons novos**: nível, multibola, jackpot, asteroide, bola perdida, multibola encerrada, multibola armada.
- **Testado**: 12 partidas de robô normais + 6 partidas longas "imortais" (multibola, jackpot, asteroide e subida de nível aconteceram,
  sem travar nem erro de conta). Visto no navegador (palhetas de cor dos níveis 2 e 3, 2 bolas, banners).
- **NÃO testado**: humano jogando (equilíbrio da dificuldade: níveis podem estar fáceis/difíceis demais), som de verdade, iPhone real,
  desempenho do celular com tantos efeitos (se ficar lento, reduzo os brilhos).
- Ideias futuras (só se o Fabio pedir): rampa, bola extra, música, mais tipos de desafio, tabela de recordes.
- Testes: `node pinball/teste.js` e `node pinball/teste-longo.js`.

## Pesquisa no GitHub: jogos de arcade antigos abertos (12/12/2026)
Verificado pela busca do GitHub (estrelas e licença como o GitHub informa). A busca bateu no limite de uso no fim; faltou checar Ms. Pac-Man, Bomberman e Missile Command.

| Jogo | Melhor referência achada | Licença | Observação |
|---|---|---|---|
| Pac-Man | `daleharvey/pacman` (735★, JS) · `mumuy/pacman` (1.645★, JS) | WTFPL (livre) · MIT | as duas servem; `luciopanepinto/pacman` é GPL-3 (evitar copiar) |
| Space Invaders | `loadzero/si78c` (797★, C) · `victorqribeiro/invaderz` (710★, JS) | sem licença declarada · MIT | si78c é reimplementação fiel ao original (ótima para LER as regras) |
| Asteroids | `dmcinnes/HTML5-Asteroids` (355★, JS) · `nmikstas/asteroids-disassembly` | MIT · sem licença | o disassembly mostra o firmware original |
| Tetris | `jakesgordon/javascript-tetris` (746★) · `taylorconor/tinytetris` (3,3 mil★) | MIT · Apache-2 | |
| Pong | `jakesgordon/javascript-pong` (221★) · `vnglst/pong-wars` | MIT | |
| Breakout/Arkanoid | `jakesgordon/javascript-breakout` · `end3r/Gamedev-Canvas-workshop` (tutorial) | não informada | nenhum clone grande e bem avaliado |
| Frogger | `denodell/frogger` (39★) | sem licença | pequeno |
| Snake | `epidemian/snake` (1,4 mil★) · `donno2048/snake` | Unlicense · MIT | |
| Galaga / Donkey Kong | só emuladores: `harbaum/galagino` (566★, sem licença), `opengateware/arcade-galaga` (GPL-3, FPGA) | — | não achei clone aberto bom |
| Centipede | só clones pequenos (≤10★) | — | |
| Beat 'em up | `OpenBOR/openbor` (BSD-2, motor) | BSD-2 | |
| Emuladores | MAME (10,8 mil★, licença mista), FBNeo, Stella (GPL-2, Atari 2600), jsnes (6,4 mil★, Apache-2, NES em JS) | variam | rodam jogos, mas não trazem as ROMs |

Sugestão de próximos jogos (por qualidade da referência): **Pac-Man** (já no plano), **Space Invaders**, **Asteroids**, **Tetris**.


## Frogger — "Sapo na Travessia" (12/12/2026)
- Pasta `frogger/`: `engine.js` (regras, sem tela), `index.html` (tela, sons, controles), `teste.js` (robô; `node frogger/teste.js`).
- Regras (conferidas em `stamina/frogger-gameduino` e `denodell/frogger`, só lidas, nada copiado): 13 fileiras, 5 casinhas, 30 s por sapo, +10 avanço, +50 casinha, +10×segundos, +1000 fase, +200 mosca/sapa, vida extra a cada 20.000, tartarugas que mergulham, jacaré (fase 2+), cobras e jacaré na casinha (fase 3+), mais rápido a cada fase.
- Testado: robô perfeito vence casinhas nas fases 1,2,3,5,8; parado perde por tempo; aleatório não quebra. NÃO testado: humano jogando, som real, iPhone real.
- Controles: setas/WASD, botões na tela (celular), deslizar o dedo, toque = pula para frente.

## Elevator Action (Taito, 1983) — pesquisa (12/12/2026)
- É da **Taito**, não da Konami. Sequência: Elevator Action Returns (1994).
- Referências achadas no GitHub (poucas, todas pequenas): `TR348/ElevatorAction` (JS/Canvas, recriação de 1983, **sem licença declarada** e 0★ → só LER as regras, não copiar código; README tem regras detalhadas: portas vermelhas/azuis, elevadores, escada rolante, luzes que caem, pular na cabeça do guarda, 3 vidas, pontos 500 dado / 100 guarda / 300 lâmpada ou elevador / 1000+100 por andar); `ezpzlmnsqz1337/ElevatorActionPhaser` (MIT, 1★, incompleto); `jotd666/elevator_action` (Amiga, assembly, 7★, `game_specs.txt` fala só de hardware); `antxiko/ElevatorAction-disassembly` (MSX/SG-1000); `DanimanX/ProjectRedDoor` (Returns, MIT, C).
- Não há versão aberta grande e bem avaliada: construir do zero seguindo as regras do arcade.

## FILA DE TRABALHO (ordem decidida pelo Fabio em 12/12/2026)
1. **Pinball** — refazer o visual inspirado na foto de mesa estilo Star Trek (ver memória `pinball-visual-star-trek-pendente`).
2. **Frogger** — já publicado; segue na fila para ajustes que o Fabio pedir depois de jogar.
3. **Elevator Action** (Taito, 1983) — construir do zero e fiel ao original; referência de regras em `TR348/ElevatorAction` (só ler). Versão antiga "Agente Gigi" está em `~/Projetos/jogos-da-gigi` (`public/jogo/index.html`, função `agenteGigi`, linhas ~4134–4960): só aproveitar ideias e sons, não mexer lá.


## Pinball v3 — visual novo (12/12/2026)
Inspirado na foto de mesa estilo Star Trek (formas próprias, sem logos): nebulosa e mapa estelar, placa azul metálica com hexágonos de estado (ARMADA, MULTIBOLA, ASTEROIDE, DESAFIO, NÍVEL, JACKPOT), pilha de 7 setas que acende com o progresso do desafio, trilhos cromados, lâmpadas coloridas no arco, flippers brancos com borda vermelha, estilingues com seta azul, placar de LED vermelho. Física e regras não mudaram (testes `teste.js` e `teste-longo.js` passam). NÃO testado: aparência/desempenho no iPhone real.

## Referências visuais do Pinball (guardadas pelo Fabio em 12/12/2026)
- Foto 1 (Star Trek digital): aplicada no v3.
- Foto 2 (mesa de brinquedo "Racing Car Pinball Game"): tema de corrida — bumpers vermelhos com estrelas de raios coloridos, semáforos nas laterais, círculos de pontos (10–60), bandeiras xadrez, carro amarelo grande embaixo, flippers amarelos. Guardada para uma próxima rodada ou tema alternativo; descrição completa na memória do projeto.


## Elevator Action — "Agente no Prédio" (12/12/2026)
- Pasta `elevator/`: `engine.js` (regras, sem tela), `index.html` (tela, sons, controles), `teste.js` + `robo.js` (`node elevator/teste.js`).
- Regras feitas (lidas em recriações abertas, nada copiado): prédios de 6 andares +2 a cada prédio (máx. 16); 2 elevadores (3 a partir do prédio 5); escada rolante no prédio 3+ (a partir do 4 os elevadores só vão até o andar 1 e a escada é o único caminho para a saída); portas vermelhas (documento +500, depois vira esconderijo) e azuis (soltam guardas); guarda só vê para a frente, mira 0,5 s antes de atirar, vem atrás de você pelos elevadores; agachar faz a bala passar por cima; pular e atirar no alto derruba a lâmpada (escurece a seção; guarda embaixo morre, +300); pular na cabeça derruba o guarda 2,6 s (+50); elevador esmaga (+300) quem estiver embaixo ou em cima do poço; cair mais de 2 andares mata; 3 vidas; prédio limpo = 1000 + 100 por andar.
- Diferenças de propósito: a saída fica bloqueada (com aviso) enquanto faltam documentos, em vez de falhar a missão (mais fácil para quem joga); sem fuga de carro; só uma escada rolante (1→0); sem música, só efeitos; desenhos e nomes originais.
- Testado: robô cumpre os prédios 1 a 5 sem guardas; cenários de regras (esmagar, queda, agachar, lâmpada, pulo na cabeça, sala vermelha, saída bloqueada, fim de jogo); jogadas aleatórias com guardas sem travar. Visto no navegador (Mac e celular). NÃO testado: humano jogando (equilíbrio da dificuldade), som real, iPhone real, toque com vários dedos.
- Controles: setas (←→ andar, ↑ porta/chama elevador/sobe, ↓ agacha/desce/sai da sala), Espaço pula, F/Enter atira; celular: botões na tela.


## Pesquisa: jogos parecidos com Elevator Action que NÃO são de fliperama (12/12/2026)
- Gunpoint (2013): `rohit-n/Clonepoint` (72★, C++, GPL-3 → só ler ideias, não copiar).
- Impossible Mission (1984, C64): `eraserhd/im` (3★, C++, sem licença, parado desde 2010).
- Spy vs Spy (1984): `rudotim/Spy-vs-Spy-vs-Spy` (4★, JS, sem licença); desmontagens `hitchhikr/spyvsspy2` (BSD-2), `xrip/spy-vs-spy`.
- Flashback (1992): só `REminiscence` (interpretador dos arquivos originais; não serve para recriar).
- Metal Gear (1987), Mark of the Ninja, Shadow Complex: nada útil no GitHub.
- Sugestão: se escolher um, Impossible Mission (espião + elevadores, simples).

## FILA DE TRABALHO — atualizada (12/12/2026)
1. Pinball v3 — feito. 2. Frogger — feito. 3. Elevator Action — feito (aguarda o Fabio jogar).
4. **Pac-Man** — pedido pelo Fabio em 12/12/2026 para entrar na lista. Referências abertas (ver pesquisa de arcade acima): `daleharvey/pacman` (735★, WTFPL) e `mumuy/pacman` (1.645★, MIT); evitar copiar `luciopanepinto/pacman` (GPL-3). Regras a ler: labirinto, 4 fantasmas (Blinky/Pinky/Inky/Clyde) com alvos próprios, modos perseguir/espalhar, pílulas de poder, frutas, túnel, mais rápido a cada fase.
5. Paciência (Klondike) — continua "não começado".
6. Candidato opcional: Impossible Mission (ver acima), só se o Fabio escolher.

## Pesquisa: fliperamas dos anos 80 e 90 que existem no GitHub (12/12/2026)
Busca automática por ~100 títulos (estrelas ≥ 10). Muitos resultados eram ruído (nome parecido) e foram descartados; "nada achado" NÃO prova que não existe. Só entram aqui as **recriações jogáveis** ou emuladores úteis para ler as regras (decompilações, FPGA/MiSTer e "recomp" de console ficam de fora, não servem para recriar).

**Licença livre (MIT/Apache/zlib), boas para ler as regras:**
- Pac-Man / Ms. Pac-Man: `danicat/pacgo` (1,2k★, MIT, Go), `armin-reichert/pacman-javafx` (121★, MIT, Java) — mais `daleharvey/pacman` e `mumuy/pacman` já listados.
- Out Run (pseudo-3D de corrida): `jakesgordon/javascript-racer` (1,2k★, MIT, JS), `Overv/outrun` (Apache, Python).
- Asteroids: `rezoner/unfinished-asteroids` (775★, MIT, JS).
- Space Invaders: `victorqribeiro/invaderz` (710★, MIT, JS).
- Arkanoid: `noooway/love2d_arkanoid_tutorial` (237★, MIT, Lua), `x-hgg-x/arkanoid-go` (86★, MIT).
- Battlezone: `gre/dta` (58★, MIT, JS).
- Space Harrier: `BrunoAOR/Space-Harrier-Clone` (21★, MIT, C).
- Golden Axe: `deanthecoder/GoldenAxe` (45★, MIT, C#).

**Sem licença declarada (só ler ideias, não copiar):**
- Galaxian `straker/galaxian-canvas-game` (JS); Lode Runner `SimonHung/LodeRunner_TotalRecall` (235★, JS); Missile Command `unclebob/missile-command` (Clojure); Robotron `Ernir/robotron` (JS); Contra `jish/contra` (JS); Zaxxon `albertnadal/ZaxxonClone` (C++); Time Pilot `StewBC/Time-Pilot` (C); Pole Position `jonathanopalise/ppengine` (C); Bomb Jack `martinpiper/BombJack`; Joust `Jonty/Oust` (Python); Dig Dug `RedSiege/DigDug` (Python, licença "other").
- Emulador de vários clássicos em placa ESP32: `harbaum/galagino` (Pac-Man, Galaga, Donkey Kong; 566★).

**GPL (cuidado: só ler regras):** Moon Patrol `msokalski/ascii-patrol` (268★), Zaxxon `Gandi/zaxxon` (JS, GPL-2), Double Dragon `zruncho3d/double-dragon`.

**Não achei recriação aberta para:** Mario Bros, Defender, Rampage, 1942/1943, Scramble, Gauntlet, Spy Hunter, BurgerTime, Kung-Fu Master, Commando, Rolling Thunder, Wonder Boy, Tron, Gyruss, Operation Wolf, Bionic Commando (busca simples; pode existir com outro nome).

**Candidatos fáceis de recriar com visual fiel** (regras simples, referência MIT): Space Invaders, Asteroids, Arkanoid, Galaga/Galaxian, Missile Command, Dig Dug, Lode Runner. Mais trabalhosos: Out Run, Space Harrier (pseudo-3D).

## Pac-Man — "Come-Come" (13/12/2026)
- Pasta `pacman/`: `engine.js` (regras, sem tela), `index.html` (tela, sons, controles), `teste.js` + `robo.js` (`node pacman/teste.js`).
- Labirinto próprio 28×31 (simétrico, 250 bolinhas, túnel dos lados). Regras do clássico, escritas do zero (lidas em `mumuy/pacman` MIT e no conhecimento geral do jogo): 4 fantasmas com alvos próprios (vermelho persegue; rosa mira 4 à frente; azul usa o vermelho como apoio; laranja foge quando está perto); modos espalhar/perseguir por tempo (7/20/7/20/5/20/5/∞, mais curtos nas fases altas); pílula de poder (6 s na fase 1, diminuindo); fantasma comido vale 200/400/800/1600 e volta como olhos para a casa; túnel deixa os fantasmas lentos; vermelho acelera quando sobram poucas bolinhas; saída dos fantasmas da casa por contagem de bolinhas ou tempo parado; fruta com 70 e 170 bolinhas; vida extra aos 10.000; 3 vidas; velocidades sobem por fase.
- Desenhos originais (bichinho dourado com folhinha; fantasmas com chifres, laço, antena e gorro); sons sintetizados (sirene que sobe, "waka", pílula, fruta, morte).
- Controles: setas/WASD; celular: deslizar o dedo ou botões na tela; P/Espaço pausa; M som.
- Testado: labirinto simétrico e todo ligado; robô limpa as fases 1, 2, 3 e 5 (40–46 s); modos espalhar/perseguir; alvos de cada fantasma; pílula, sequência 200-400-800-1600 e olhos voltando; morte, perda de vidas e fim de jogo; túnel; fruta; vida extra; saída da casa; 8 partidas aleatórias sem travar nem atravessar parede. Visto no navegador (tela inicial, partida, fantasmas assustados, morte).
- NÃO testado: humano jogando (equilíbrio da dificuldade e sensação do controle), som real, iPhone real (toque/deslizar), fases acima de 5 com jogador. Ficaram de fora: cenas de intervalo entre fases, bônus de "perfeito", padrões exatos de cada fase do original (usei tabelas simplificadas).

## Trilhas sonoras originais (13/12/2026)
- Pedido do Fabio: música de fundo "como no original" para ajudar a jogar. As músicas originais são protegidas e NÃO foram recriadas; foram compostas trilhas novas, sintetizadas no navegador (`musica.js`, compartilhado pelos 4 jogos): `sapo` (Frogger, acelera quando o tempo acaba), `agente` (Elevator, fica tensa com guarda por perto ou no escuro), `mesa` (Pinball, acelera na multibola), `comecome` (Pac-Man, groove baixinho junto da sirene, acelera com a pílula).
- Testado: some sem erro de console, notas sendo agendadas no Frogger e no Elevator; testes dos 4 jogos seguem passando. NÃO testado: ouvido humano (volume/gosto), iPhone real.

## Pinball v4 — mesa em 3D (24/12/2026)
- Pedido do Fabio: tão detalhado quanto os pinballs da App Store. Disposição do Space Cadet, acabamento da foto Star Trek, arte própria.
- `pinball/mesa3d.js` desenha a mesa com Three.js 0.188.0 (MIT, em `pinball/three/`, sem internet externa). `index.html` põe por cima placar, faíscas e avisos (`drawOver3D`) usando `M3.project`. Regras continuam só no `engine.js`.
- Novidades de jogo: duas rampas (3.000 pontos x combo até 5), desafio das rampas, "bola salva" (cai em menos de 10 s, joga de novo, uma vez por bola).
- Sem WebGL, volta ao desenho 2D antigo. Se o aparelho ficar lento, `medeRitmo` baixa a nitidez e depois tira as sombras.
- Falta: testar em iPhone de verdade; ouvir os sons novos das rampas.
- Botões do celular (pedido do Fabio, 24/12/2026): ESQUERDA, LANÇAR e DIREITA fora da mesa (`#pes`), para o dedo não tapar o jogo; deitado, ficam nas laterais.
- Barreirinhas nos corredores laterais (pedido do Fabio, 24/12/2026; segmentos `guard`): perdas pelos lados no robô caíram de 3,8 para 0,5 por minuto. Pendência: o desenho 2D de reserva (sem WebGL) ainda não mostra as barreirinhas nem as rampas.
