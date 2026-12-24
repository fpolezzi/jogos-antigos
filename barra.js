/* Barra de cima, igual nos 4 jogos: Menu, Pausa e Som (botões grandes, fáceis de tocar). */
(function () {
  const ALTURA = 56;
  window.BARRA_H = ALTURA;
  const css = document.createElement('style');
  css.textContent =
    'body{box-sizing:border-box;padding-top:' + ALTURA + 'px}' +
    '#barra{position:fixed;top:0;left:0;right:0;height:' + ALTURA + 'px;display:flex;gap:8px;align-items:center;justify-content:center;' +
    'padding:6px 8px;box-sizing:border-box;background:#0b1024;border-bottom:1px solid #26345f;z-index:10;' +
    'padding-top:max(6px,env(safe-area-inset-top))}' +
    '#barra button{flex:1 1 0;max-width:180px;height:44px;border:0;border-radius:12px;background:#1d2a55;color:#fff;' +
    'font:bold 18px "Trebuchet MS",system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '#barra button:active{background:#3a4f9a}' +
    '#barra button.off{background:#5a2330}';
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'barra';
  function botao(txt, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = txt;
    b.addEventListener('mousedown', (e) => e.preventDefault());           // não rouba o foco do jogo
    b.addEventListener('click', () => { fn(); const c = document.getElementById('c'); if (c) c.focus(); });
    bar.appendChild(b); return b;
  }
  let api = { pausar() {}, mudo() {}, sair() { location.href = '../'; } };
  const bMenu = botao('☰ Menu', () => api.sair());
  const bPausa = botao('⏸ Pausa', () => api.pausar());
  const bSom = botao('🔊 Som', () => api.mudo());
  document.body.insertBefore(bar, document.body.firstChild);
  window.Barra = {
    conectar(a) { api = Object.assign(api, a); },
    atualiza(pausado, mudo) {
      const p = pausado ? '▶ Seguir' : '⏸ Pausa', s = mudo ? '🔇 Sem som' : '🔊 Som';
      if (bPausa.textContent !== p) bPausa.textContent = p;
      if (bSom.textContent !== s) { bSom.textContent = s; bSom.className = mudo ? 'off' : ''; }
    }
  };
})();
