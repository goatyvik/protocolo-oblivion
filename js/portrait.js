/* Portrait para OBS — componente compartilhado entre a ficha (index.html) e portrait.html.
 * Desenha numa "palco" fixo de 1480x851 e escala para caber no contêiner. */
(function (g) {
  'use strict';
  const W = 1480, H = 851;
  const DEFAULT_IMG = 'icons/avatar.png';
  const LAST = {};   // últimos valores por chave, para animar aumentos/reduções

  const GFX = `
<svg class="pt-gfx" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
  <defs>
    <filter id="ptSmoke" x="-15%" y="-30%" width="130%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.005 0.008" numOctaves="4" seed="8" result="n1"/>
      <feDisplacementMap in="SourceGraphic" in2="n1" scale="200" xChannelSelector="R" yChannelSelector="G" result="shape"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.011 0.019" numOctaves="5" seed="21" result="n2"/>
      <feColorMatrix in="n2" type="matrix" values="0 0 0 0 .62  0 0 0 0 .62  0 0 0 0 .62  2.7 0 0 0 -.86" result="tex"/>
      <feComposite in="tex" in2="shape" operator="in" result="smoke"/>
      <feGaussianBlur in="shape" stdDeviation="16" result="halo"/>
      <feColorMatrix in="halo" type="matrix" values="0 0 0 0 .20  0 0 0 0 .20  0 0 0 0 .20  0 0 0 .6 0" result="halo2"/>
      <feMerge><feMergeNode in="halo2"/><feMergeNode in="smoke"/></feMerge>
    </filter>
    <filter id="ptInk" x="-35%" y="-35%" width="170%" height="170%">
      <feTurbulence type="fractalNoise" baseFrequency="0.016 0.021" numOctaves="3" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="120" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="ptRag" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="12" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <radialGradient id="ptRed" cx="42%" cy="42%" r="62%">
      <stop offset="0" stop-color="#e51c25"/><stop offset=".55" stop-color="#a8121a"/><stop offset="1" stop-color="#46070b"/>
    </radialGradient>
    <mask id="ptMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <g filter="url(#ptRag)"><circle cx="360" cy="410" r="200" fill="#fff"/></g>
    </mask>
  </defs>
  <g filter="url(#ptSmoke)">
    <ellipse cx="880" cy="400" rx="560" ry="250" fill="#fff"/>
    <ellipse cx="470" cy="560" rx="340" ry="190" fill="#fff"/>
    <ellipse cx="1180" cy="300" rx="250" ry="160" fill="#fff"/>
  </g>
  <g filter="url(#ptInk)">
    <circle cx="335" cy="395" r="245" fill="url(#ptRed)"/>
    <circle cx="170" cy="300" r="88" fill="#c2171d"/>
    <circle cx="545" cy="575" r="58" fill="#6e0d12"/>
    <circle cx="250" cy="640" r="40" fill="#8f0f16"/>
  </g>
  <image class="pt-img" x="140" y="190" width="440" height="440" preserveAspectRatio="xMidYMid slice" mask="url(#ptMask)"/>
</svg>`;

  const STAGE = `
<div class="pt-stage">
  ${GFX}
  <div class="pt-name"><div class="pt-first"></div><div class="pt-last"></div></div>
  <div class="pt-pa pt-stat" data-k="pa"><span class="pt-lbl">PA</span><b class="pt-num"></b></div>
  <div class="pt-stats">
    <div class="pt-stat" data-k="pv"><span class="pt-lbl">PV</span><span class="pt-val"><b class="pt-num"></b><i class="pt-ref"></i></span></div>
    <div class="pt-stat" data-k="san"><span class="pt-lbl">SAN</span><span class="pt-val"><b class="pt-num"></b><i class="pt-ref"></i></span></div>
  </div>
</div>`;

  /** Cria o portrait dentro de `host` e devolve o elemento do palco. */
  function mount(host) {
    host.innerHTML = `<div class="pt-fit">${STAGE}</div>`;
    const fit = host.firstElementChild, stage = fit.firstElementChild;
    const setK = () => { stage.style.transform = `scale(${fit.clientWidth / W})`; };
    setK();
    if (g.ResizeObserver) new ResizeObserver(setK).observe(fit);
    else g.addEventListener('resize', setK);
    return stage;
  }

  const fs = (txt, max, width, k) => Math.max(44, Math.min(max, Math.floor(width / (Math.max(txt.length, 1) * k))));

  function animate(el, delta) {
    if (!delta) return;
    const up = delta > 0;
    const d = document.createElement('span');
    d.className = 'pt-delta ' + (up ? 'up' : 'down');
    d.textContent = (up ? '+' : '−') + Math.abs(delta);
    el.appendChild(d);
    setTimeout(() => d.remove(), 2400);
    const num = el.querySelector('.pt-num');
    num.classList.remove('pt-up', 'pt-down'); void num.offsetWidth;
    num.classList.add(up ? 'pt-up' : 'pt-down');
  }

  /** Atualiza o palco com um "snap" (ver snapFromSheet). `key` identifica o que está sendo exibido. */
  function render(stage, snap, key) {
    const first = stage.querySelector('.pt-first'), last = stage.querySelector('.pt-last');
    first.textContent = snap.first; last.textContent = snap.last;
    first.style.fontSize = fs(snap.first, 150, 800, 0.74) + 'px';
    last.style.fontSize = fs(snap.last, 92, 800, 0.74) + 'px';
    last.style.display = snap.last ? '' : 'none';
    const img = stage.querySelector('.pt-img');
    if (img.getAttribute('href') !== snap.img) { img.setAttribute('href', snap.img); img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', snap.img); }

    const vals = {
      pa: { v: snap.pa, ref: '', show: snap.showPa },
      pv: { v: snap.pv, ref: snap.pvRef ? '/' + snap.pvRef : '', show: true },
      san: { v: snap.san, ref: snap.sanMax ? '/' + snap.sanMax : '', show: snap.showSan },
    };
    const prev = LAST[key];
    for (const k of Object.keys(vals)) {
      const el = stage.querySelector(`[data-k="${k}"]`), o = vals[k];
      el.hidden = !o.show;
      el.querySelector('.pt-num').textContent = o.v;
      const ref = el.querySelector('.pt-ref'); if (ref) ref.textContent = o.ref;
      if (prev && o.show && prev[k] !== undefined && prev[k] !== o.v) animate(el, o.v - prev[k]);
    }
    stage.querySelector('.pt-stats').classList.toggle('single', !snap.showSan);
    LAST[key] = { pa: snap.pa, pv: snap.pv, san: snap.san };
  }
  const reset = key => { if (key === undefined) for (const k in LAST) delete LAST[k]; else delete LAST[key]; };

  /** Constrói o snap a partir de uma ficha. */
  function snapFromSheet(s) {
    const p = s.portrait || {}, threat = s.kind === 'ameaca';
    let first = (p.first || '').trim(), last = (p.last || '').trim();
    if (!first && !last) {
      const nm = (s.name || (threat ? s.codename : '') || '').trim() || (threat ? 'Ameaça' : 'Sem nome');
      const w = nm.split(/\s+/); first = w[0]; last = w.slice(1).join(' ');
    }
    return {
      first: first.toUpperCase(), last: last.toUpperCase(),
      img: p.img || s.avatar || DEFAULT_IMG,
      pa: s.pa | 0, pv: s.pv | 0, pvRef: p.pvRef == null ? 17 : p.pvRef | 0,
      san: s.san | 0, sanMax: s.sanMax | 0,
      showPa: !threat && p.showPa !== false, showSan: !threat && p.showSan !== false,
    };
  }

  g.OBL_PT = { mount, render, reset, snapFromSheet, W, H };
})(window);
