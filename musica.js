/* Trilhas originais dos jogos (sintetizadas, nada para baixar). Usado por todos os jogos.
   Musica.make(ac, saida) -> { play(musica), stop(), tension(0..1) }. Tensão deixa o ritmo mais rápido. */
(function (root) {
  'use strict';
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const SONGS = {
    // Frogger: tema saltitante em Dó maior (acelera quando o tempo do sapo está acabando)
    sapo: { bpm: 132, speed: 0.45, len: 32, leadWave: 'square', leadVol: 0.05, bassWave: 'triangle', bassVol: 0.11,
      lead: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 83, 0, 86, 0, 83, 0, 84, 0, 79, 0, 76, 0, 72, 0],
      bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 57, 0, 0, 0, 55, 0, 0, 0, 59, 0, 0, 0, 48, 0, 55, 0, 48, 0, 55, 0],
      drums: 'k.h.s.h.k.h.s.h.k.h.s.h.k.hhs.hh' },
    // Elevator Action: groove de espionagem em Lá menor (fica mais tenso com guarda perto ou no escuro)
    agente: { bpm: 112, speed: 0.35, len: 32, leadWave: 'sawtooth', leadVol: 0.035, bassWave: 'triangle', bassVol: 0.13,
      lead: [0, 0, 0, 0, 69, 0, 0, 72, 0, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0, 69, 0, 72, 0, 76, 0, 0, 0, 71, 0, 0, 0],
      bass: [45, 0, 45, 0, 48, 0, 45, 0, 43, 0, 43, 0, 47, 0, 50, 0, 45, 0, 45, 0, 48, 0, 45, 0, 52, 0, 50, 0, 47, 0, 43, 0],
      lead2: [57, 0, 57, 57, 0, 57, 60, 0, 57, 0, 57, 57, 0, 55, 0, 52, 57, 0, 57, 57, 0, 57, 60, 0, 64, 0, 62, 0, 60, 0, 59, 0],
      drums: 'k...h.s.k.k.h.s.k...h.s.k.k.hhs.' },
    // Pinball: arpejo animado em Mi menor (mais rápido na multibola)
    mesa: { bpm: 138, speed: 0.25, len: 32, leadWave: 'square', leadVol: 0.04, bassWave: 'sawtooth', bassVol: 0.06,
      lead: [64, 0, 67, 0, 71, 0, 76, 0, 74, 0, 71, 0, 67, 0, 71, 0, 62, 0, 66, 0, 69, 0, 74, 0, 72, 0, 69, 0, 66, 0, 69, 0],
      bass: [40, 0, 0, 40, 0, 0, 40, 0, 38, 0, 0, 38, 0, 0, 38, 0, 36, 0, 0, 36, 0, 0, 36, 0, 35, 0, 0, 35, 0, 0, 47, 0],
      drums: 'k.h.s.h.k.h.s.hhk.h.s.h.k.hhs.hh' },
    // Come-Come: groove baixinho em Dó menor, só para dar ritmo junto da sirene
    comecome: { bpm: 124, speed: 0.4, len: 16, leadWave: 'square', leadVol: 0.0, bassWave: 'triangle', bassVol: 0.08,
      lead: [], bass: [36, 0, 43, 0, 36, 0, 43, 0, 34, 0, 41, 0, 34, 0, 41, 0], drums: 'k.h.s.h.k.h.s.hh' }
  };
  function make(ac, out) {
    const bus = ac.createGain(); bus.gain.value = 0.55; bus.connect(out);
    const nb = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    let song = null, step = 0, next = 0, tens = 0, timer = null;
    function note(m, t, dur, type, vol) {
      const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m);
      v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(v); v.connect(bus); o.start(t); o.stop(t + dur + 0.02);
    }
    function drum(ch, t) {
      if (ch === 'k') { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); v.gain.setValueAtTime(0.22, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(v); v.connect(bus); o.start(t); o.stop(t + 0.16); return; }
      if (ch !== 's' && ch !== 'h') return;
      const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = ch === 's' ? 1800 : 6500;
      const v = ac.createGain(); v.gain.setValueAtTime(ch === 's' ? 0.12 : 0.045, t); v.gain.exponentialRampToValueAtTime(0.0001, t + (ch === 's' ? 0.11 : 0.04));
      s.connect(f); f.connect(v); v.connect(bus); s.start(t); s.stop(t + 0.13);
    }
    function tick() {
      if (!song) return;
      if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.14) {
        const i = step % song.len, sd = 60 / (song.bpm * (1 + tens * song.speed)) / 4;
        const lead = (tens > 0.5 && song.lead2) ? song.lead2 : song.lead;
        if (lead[i]) note(lead[i], next, sd * 1.7, song.leadWave, song.leadVol);
        if (song.bass[i]) note(song.bass[i], next, sd * 1.9, song.bassWave, song.bassVol);
        const dc = song.drums[i % song.drums.length]; if (dc && dc !== '.') drum(dc, next);
        next += sd; step++;
      }
    }
    return {
      play(name) { const s = SONGS[name]; if (!s || s === song) return; song = s; step = 0; next = ac.currentTime + 0.06; if (!timer) timer = setInterval(tick, 30); },
      stop() { song = null; if (timer) { clearInterval(timer); timer = null; } },
      tension(x) { tens = Math.max(0, Math.min(1, x || 0)); }
    };
  }
  root.Musica = { make, SONGS };
})(typeof window !== 'undefined' ? window : globalThis);
