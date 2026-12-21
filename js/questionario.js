/* Questionário (a maleta): o jogador preenche a ficha e recebe o RG. */
(() => {
'use strict';
const A = window.OBL_APP, $ = s => box.querySelector(s);
const FONT = '"Comic Sans MS","Comic Sans","Comic Neue",cursive';
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const box = document.createElement('div');
box.id = 'quest'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
document.body.appendChild(box);
let d, step = 0, sheetId;

const inp = (k, label, hint, extra = 'maxlength="60"') =>
  `<label>${label}<small>${hint}</small><input data-q="${k}" value="${esc(d[k])}" ${extra}></label>`;
const area = (k, label, hint, max) =>
  `<label>${label}<small>${hint}</small><textarea data-q="${k}" maxlength="${max}" rows="4">${esc(d[k])}</textarea></label>`;

const STEPS = [
  ['Quem é você?', () => `
    <label class="q-photo">Portrait<small>Toque para escolher a foto do personagem</small>
      <input type="file" accept="image/*" data-photo hidden>
      <span>${d.img ? `<img src="${esc(d.img)}" alt="Portrait escolhida">` : '+'}</span></label>
    ${inp('name', 'Nome', 'Como vai aparecer no RG')}
    ${inp('idade', 'Idade', 'Em anos', 'inputmode="numeric" maxlength="4"')}
    ${inp('nascimento', 'Data de nascimento', 'Dia, mês e ano', 'maxlength="20" placeholder="01/01/2000"')}`],
  ['De onde você vem?', () => `
    ${inp('origem', 'Origem', 'Cidade, família ou passado')}
    ${inp('occupation', 'Ocupação', 'O que você faz da vida')}
    ${area('aparencia', 'Aparência', 'Cabelo, roupas, marcas…', 200)}
    ${area('historia', 'História', 'Um resumo, até 400 letras', 400)}`],
  ['Como você é?', () => `<p><small>Escolha uma descrição</small></p>` +
    Object.entries(A.DESCS).map(([id, x]) => `<label class="q-opt"><input type="radio" name="desc" data-q="desc" value="${id}" ${d.desc === id ? 'checked' : ''}>
      <span>${esc(x.name)}<small>${esc(x.text)}</small></span></label>`).join('')],
  ['Atributos', () => `<p><small>Digite o resultado do d12 ou role aqui</small></p>` +
    A.ATTRS.map(a => `<div class="q-row"><span>${a.name}</span>
      <input type="number" min="1" max="12" data-attr="${a.id}" value="${d.attrs[a.id]}" aria-label="${a.name}">
      <button type="button" data-roll="${a.id}">Rolar d12</button></div>`).join('')],
  ['Perícias', () => `<p><small>d4 destreinado, d8 treinado, d10 veterano, d12 mestre</small></p>` +
    A.SKILLS.map(k => `<label class="q-row"><span>${k.name}<small>${esc(k.desc)}</small></span>
      <select data-skill="${k.id}">${[4, 8, 10, 12].map(n => `<option value="${n}" ${d.skills[k.id] === n ? 'selected' : ''}>d${n}</option>`).join('')}</select></label>`).join('')],
];

function paint() {
  const [title, html] = STEPS[step];
  box.innerHTML = `<div class="q-page"><button type="button" class="q-x" data-close>Fechar</button>
    <small>Parte ${step + 1} de ${STEPS.length}</small><h2>${title}</h2>${html()}
    <p class="q-err" role="alert"></p>
    <div class="q-nav">${step ? '<button type="button" data-go="-1">Voltar</button>' : '<span></span>'}
    <button type="button" data-go="1">${step === STEPS.length - 1 ? 'Gerar meu RG' : 'Continuar'}</button></div></div>`;
  box.scrollTop = 0;
}

function open() {
  const s = A.cur();
  if (s.kind === 'ameaca') return A.flash('Abra uma ficha de personagem para usar a maleta.');
  if (sheetId !== s.id) {
    sheetId = s.id; step = 0;
    const f = s.ficha || {};
    d = { name: s.name === 'Novo Agente' ? '' : s.name, idade: f.idade || '', nascimento: f.nascimento || '',
      origem: f.origem || '', aparencia: f.aparencia || '', historia: f.historia || '', occupation: s.occupation,
      desc: s.desc, img: s.portrait.img || s.avatar, attrs: { ...s.attrs },
      skills: Object.fromEntries(A.SKILLS.map(k => [k.id, s.skills[k.id].die])) };
  }
  box.hidden = false; document.body.style.overflow = 'hidden';
  s.ficha && s.ficha.done ? showRG() : paint();
}
const close = () => { box.hidden = true; document.body.style.overflow = ''; };

function finish() {
  A.update(sheetId, s => {
    s.name = d.name.trim(); s.occupation = d.occupation; s.desc = d.desc;
    Object.assign(s.attrs, d.attrs);
    A.SKILLS.forEach(k => s.skills[k.id].die = d.skills[k.id]);
    if (d.img) { s.avatar = d.img; s.portrait.img = d.img; }
    s.ficha = { done: true, idade: d.idade, nascimento: d.nascimento, origem: d.origem, aparencia: d.aparencia, historia: d.historia };
  });
  showRG();
}

/* ---------- RG ---------- */
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// gira um lado do modelo (736×566) em 90° para ficar na horizontal
function side(tpl, sx) {
  const c = document.createElement('canvas'); c.width = 1596; c.height = 1017;
  const g = c.getContext('2d'); g.scale(3, 3); g.translate(532, 0); g.rotate(Math.PI / 2);
  const k = tpl.width / 736;
  g.drawImage(tpl, sx * k, 16 * k, 339 * k, 532 * k, 0, 0, 339, 532);
  g.setTransform(3, 0, 0, 3, 0, 0);
  return [c, g];
}
function wrap(g, text, w) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    for (const ch of par.split(/(\s+)/)) {
      if (g.measureText(line + ch).width <= w) { line += ch; continue; }
      if (line.trim()) out.push(line.trim());
      line = ch.trimStart();
      while (g.measureText(line).width > w) {
        let n = line.length; while (g.measureText(line.slice(0, n)).width > w) n--;
        out.push(line.slice(0, n)); line = line.slice(n);
      }
    }
    out.push(line.trim());
  });
  return out;
}
// diminui a letra até tudo caber no verso
function back(g) {
  const desc = A.DESCS[d.desc];
  const fields = [['Nome', d.name], ['Idade', d.idade], ['Nascimento', d.nascimento], ['Origem', d.origem],
    ['Ocupação', d.occupation], ['Descrição', desc && desc.name],
    ['Atributos', A.ATTRS.map(a => `${a.name} ${d.attrs[a.id]}`).join(', ')],
    ['Perícias', A.SKILLS.filter(k => d.skills[k.id] > 4).map(k => `${k.name} d${d.skills[k.id]}`).join(', ') || 'Nenhuma treinada (todas d4)'],
    ['Aparência', d.aparencia], ['História', d.historia]];
  for (let f = 14; f >= 5; f -= .5) {
    let y = 26; const ops = [];
    for (const [label, val] of fields) {
      g.font = `${f * .75}px Arial,sans-serif`; ops.push([g.font, label, 28, y + f * .75]); y += f * .85;
      g.font = `${f}px ${FONT}`;
      for (const l of wrap(g, val || '—', 472)) { ops.push([g.font, l, 28, y + f]); y += f * 1.15; }
      y += f * .15;
    }
    if (y <= 314 || f === 5) { g.fillStyle = '#10261a'; ops.forEach(([font, t, x, ty]) => { g.font = font; g.fillText(t, x, ty); }); return; }
  }
}

async function showRG() {
  box.innerHTML = '<div class="q-page"><p>Imprimindo seu RG…</p></div>';
  try {
    await Promise.all([document.fonts.load('16px "Comic Neue"')]).catch(() => {});
    const tpl = await load('img/rg.jpg');
    const [front, g] = side(tpl, 23), [verso, gv] = side(tpl, 377);
    if (d.img) {   // portrait no quadro grande, sem distorcer
      const p = await load(d.img), x = 18, y = 88, w = 216, h = 152;
      const s = Math.max(w / p.width, h / p.height), sw = w / s, sh = h / s;
      g.drawImage(p, (p.width - sw) / 2, (p.height - sh) / 2, sw, sh, x, y, w, h);
    }
    g.fillStyle = '#10261a'; g.textAlign = 'center';
    g.font = '10px Arial,sans-serif'; g.fillText('Assinatura do titular', 398, 225);
    let f = 24; do { g.font = `${f--}px ${FONT}`; } while (g.measureText(d.name).width > 148 && f > 6);
    g.fillText(d.name, 398, 170);
    back(gv);
    box.innerHTML = `<div class="q-page q-done"><button type="button" class="q-x" data-close>Fechar</button><h2>Seu RG</h2>
      <small>Frente</small><img alt="Frente do RG"><small>Verso</small><img alt="Verso do RG com os dados preenchidos">
      <div class="q-nav"><button type="button" data-edit>Editar respostas</button><button type="button" data-save>Baixar RG</button></div></div>`;
    const imgs = box.querySelectorAll('.q-done img');
    imgs[0].src = front.toDataURL(); imgs[1].src = verso.toDataURL();
    $('[data-save]').onclick = () => {
      const c = document.createElement('canvas'); c.width = 1596; c.height = 2064;
      const x = c.getContext('2d'); x.drawImage(front, 0, 0); x.drawImage(verso, 0, 1047);
      const a = document.createElement('a'); a.href = c.toDataURL(); a.download = 'rg.png'; a.click();
    };
  } catch (e) { box.innerHTML = '<div class="q-page"><p>Não deu para montar o RG. Abra o site por um servidor ou pelo GitHub Pages.</p><button type="button" data-close>Fechar</button></div>'; }
}

box.addEventListener('input', e => {
  const t = e.target, x = t.dataset;
  if (x.q) d[x.q] = t.value;
  if (x.attr) d.attrs[x.attr] = Math.min(12, Math.max(1, parseInt(t.value, 10) || 1));
  if (x.skill) d.skills[x.skill] = Number(t.value);
});
box.addEventListener('change', async e => {
  if (!e.target.matches('[data-photo]') || !e.target.files[0]) return;
  const url = URL.createObjectURL(e.target.files[0]);
  try {
    const p = await load(url), s = Math.min(1, 500 / Math.max(p.width, p.height));
    const c = document.createElement('canvas'); c.width = p.width * s; c.height = p.height * s;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(p, 0, 0, c.width, c.height);
    d.img = c.toDataURL('image/jpeg', .85); paint();
  } catch (err) { $('.q-err').textContent = 'Essa imagem não abriu. Tente um JPG ou PNG.'; }
  URL.revokeObjectURL(url);
});
box.addEventListener('click', e => {
  e.stopPropagation();   // não dispara atalhos/ações da ficha
  const t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-close')) close();
  else if (t.hasAttribute('data-edit')) { step = 0; paint(); }
  else if (t.dataset.roll) { const n = 1 + Math.floor(Math.random() * 12); d.attrs[t.dataset.roll] = n; $(`[data-attr="${t.dataset.roll}"]`).value = n; }
  else if (t.dataset.go) {
    const go = Number(t.dataset.go);
    if (go > 0 && !d.name.trim()) { $('.q-err').textContent = 'Escreva o nome do personagem para continuar.'; return; }
    if (step + go >= STEPS.length) finish(); else { step += go; paint(); }
  }
});
box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
window.OBL_Q = { open: () => { open(); if (!box.hidden) { box.tabIndex = -1; box.focus(); } } };
})();
