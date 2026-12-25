# Jogos Antigos

Recriar 3 jogos clássicos de ~20 anos atrás, **fiéis ao original**: **Pinball** (estilo Space Cadet do
Windows), **Pac-Man** e **Paciência**. Pedido do Fabio em 12/12/2026. **Leia o `PLANO.md` primeiro.**

## Como falar com o Fabio
- Ele é leigo em programação. Português simples, **um passo de cada vez**, sempre o **link completo** da página.
- **Usabilidade em primeiro lugar**: poucos cliques, telas simples, **tem que funcionar bem no celular** e no Mac.
- Ele manda fotos da tela pelo iPhone (Controle Remoto). Mostre o visual (print) antes de seguir; rascunho feio é reprovado.
- Nunca digitar senhas, criar contas, nem mostrar chaves. Não instalar nada sem o "sim" dele.
- Commit e push automáticos ao GitHub depois de conferir que funciona (nunca chaves/.env). Repositório: https://github.com/fpolezzi/jogos-antigos (público, criado em 12/12/2026 com o OK do Fabio).
  **Endereço oficial (dar sempre este ao Fabio, desde 24/12/2026): https://jogosantigos.100ideias.com.br** (Pinball em `/pinball/` etc.).
  Os arquivos ficam no GitHub Pages (atualiza sozinho a cada push na main): https://fpolezzi.github.io/jogos-antigos/ (continua funcionando).
  O endereço oficial é uma ponte na Cloudflare (`endereco/`, Worker `jogos-antigos`); só republicar com `cd endereco && wrangler deploy` se a ponte mudar.

## Por que este projeto existe
Um jogo que eu montei antes para ele "ficou muito aquém", porque foi feito de cabeça, sem ver como o original
funciona de verdade. Por isso o método abaixo é obrigatório.

## Método (combinado em 12/12/2026)
1. Para cada jogo, achar no GitHub uma versão **aberta e bem avaliada** e **conferir a licença**
   (cuidado com AGPL/GPL; MIT/Apache/BSD são tranquilas).
2. **Ler o código** para entender as regras reais: velocidade, pontuação, comportamento dos fantasmas, física da bola.
3. **Construir do zero** (sem copiar código de programa comercial), com visual e jogabilidade parecidos.
4. **Jogar de verdade** para testar antes de entregar e dizer com honestidade o que não deu para testar.

## Primeira coisa a fazer
Perguntar ao Fabio: **qual jogo meu ele achou "aquém" e o que faltou** (jogabilidade, som, gráficos?).
Ele pode escolher por qual dos 3 jogos começar.

## Ferramentas
- Impeccable (design) está instalado no projeto `portfolio`; pode ser instalado aqui se ele quiser.

## Conversa única desde 25/12/2026
Este projeto agora é tratado na conversa **Jogos Clássicos** (`~/Projetos/jogos-classicos`, ler o `CLAUDE.md` de lá).
