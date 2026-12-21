/* PROTOCOLO: OBLIVION — Ficha de personagem
 * App estático (sem build). Tudo é salvo no localStorage do navegador.
 */
(() => {
'use strict';

/* =====================================================================
   REGRAS / CONSTANTES  (ajuste aqui se as regras do sistema mudarem)
   ===================================================================== */
const STORE_KEY = 'protocolo-oblivion:v1';
const UI_KEY = 'protocolo-oblivion:ui';
const LIMITS = { abilities: 5, weapons: 4, items: 28, history: 80 };   // itens contam por unidade
const DIES = [4, 8, 10, 12];
const DIE_LABEL = { 4: 'Destreinado', 8: 'Treinado', 10: 'Veterano', 12: 'Mestre' };
const START = { pv: 17, san: 12, pa: 6, attr: 6 };

const ATTRS = [
  { id: 'corpo', name: 'Corpo' },
  { id: 'intelecto', name: 'Intelecto' },
  { id: 'instinto', name: 'Instinto' },
];
const ATTR_NAME = Object.fromEntries(ATTRS.map(a => [a.id, a.name]));

// id, nome, atributo, descrição
const SKILLS = [
  ['linguagem', 'Linguagem', 'intelecto', 'A capacidade de falar outras línguas ou de ler bem coisas em outras línguas.'],
  ['criacao', 'Criação/Fabricação', 'intelecto', 'A capacidade de fazer/craftar itens.'],
  ['religiao', 'Religião', 'intelecto', 'O nível de conhecimento religioso do personagem.'],
  ['artes', 'Artes', 'intelecto', 'Escrita, música, pintura, artesanato… todos os tipos de arte em geral.'],
  ['autocontrole', 'Autocontrole', 'intelecto', 'Controlar-se diante de acontecimentos estressantes; resistência a surtos, possessões etc.'],
  ['enganacao', 'Enganação', 'intelecto', 'O quão bom o personagem é em enganar e mentir para os outros.'],
  ['verdade', 'Verdade', 'intelecto', 'O quão apto o personagem é para procurar pela verdade.'],
  ['mobilidade', 'Mobilidade', 'corpo', 'Movimentos rápidos (esquivar, correr etc.).'],
  ['esforco', 'Esforço', 'corpo', 'O quão forte o personagem é.'],
  ['potencia', 'Potência', 'corpo', 'Força de golpes (em crítico, dano + potência).'],
  ['luta', 'Luta', 'corpo', 'O quanto o personagem sabe lutar.'],
  ['pontaria', 'Pontaria', 'corpo', 'O nível de mira do personagem.'],
  ['agilidade', 'Agilidade', 'corpo', 'O quão ágil o personagem é diante de certas ações.'],
  ['resistencia', 'Resistência', 'corpo', 'O quanto o corpo do personagem é resistente.'],
  ['vontade', 'Vontade', 'instinto', 'Nível de determinação para fazer algo.'],
  ['intimidacao', 'Intimidação', 'instinto', 'O quanto o personagem é apto em intimidar algo ou alguém.'],
  ['persuasao', 'Persuasão', 'instinto', 'O quanto o personagem consegue convencer alguém.'],
  ['percepcao', 'Percepção', 'instinto', 'O quanto o personagem consegue ver algo que ninguém mais vê.'],
].map(([id, name, attr, desc]) => ({ id, name, attr, desc }));
const SKILL_MAP = Object.fromEntries(SKILLS.map(s => [s.id, s]));

const DESCS = {
  mentalista: {
    name: 'Mentalista',
    text: 'Uma pessoa que sempre pensa em algo e já pensa em um plano assim que a situação começa.',
    ability: { name: 'Planejamento Prévio', custo: 2, dano: '', item: '',
      desc: 'Gasta 2 PA para descrever uma ação cometida antes da ação atual, assim que a ação atual é descrita.' },
  },
  investigador: {
    name: 'Investigador',
    text: 'Uma pessoa que analisa bem e sabe juntar fragmentos até formar uma informação completa.',
    ability: null,
  },
  impulsivo: {
    name: 'Impulsivo',
    text: 'Age antes, pensa depois.',
    ability: { name: 'Avanço Rápido', custo: 3, dano: '+3', item: '',
      desc: 'Aumenta o dano em +3, consumindo 3 PA.' },
  },
  sobrevivente: {
    name: 'Sobrevivente',
    text: 'Uma pessoa que consegue sobreviver em condições precárias e costuma ser mais resistente.',
    ability: null,
  },
};

const WEAPON_TYPES = [
  { id: 'corpo', name: 'Corpo a Corpo', skill: 'luta' },
  { id: 'baixo', name: 'Baixo Alcance', skill: 'pontaria' },
  { id: 'longo', name: 'Longo Alcance', skill: 'pontaria' },
  { id: 'arremesso', name: 'Arremesso', skill: 'pontaria' },
  { id: 'area', name: 'Arremesso em Área', skill: 'pontaria' },
];
const WTYPE = Object.fromEntries(WEAPON_TYPES.map(t => [t.id, t]));
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const PA_GAIN = [
  ['Ação Comum', 1], ['Ação Mediana', 2], ['Ação Difícil', 3], ['Ação Extrema', 4], ['Ação Extrema', 5],
];

/* =====================================================================
   UTIL
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const int = (v, d, a, b) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? clamp(n, a, b) : d; };
const str = (v, d = '', max = 500) => (typeof v === 'string' ? v : d).slice(0, max);
const signed = n => (n < 0 ? '− ' : '+ ') + Math.abs(n);

function rnd(sides) {            // 1..sides, usa crypto quando disponível
  if (window.crypto && crypto.getRandomValues) {
    const lim = Math.floor(0x100000000 / sides) * sides;
    const a = new Uint32Array(1);
    do { crypto.getRandomValues(a); } while (a[0] >= lim);
    return (a[0] % sides) + 1;
  }
  return Math.floor(Math.random() * sides) + 1;
}
const rollN = (n, sides) => Array.from({ length: n }, () => rnd(sides));

/** "1d8+2", "2d6", "1d4+1d6-1", "5" */
function parseExpr(input) {
  const s = String(input || '').replace(/\s+/g, '').toLowerCase();
  if (!s) return null;
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s)) return null;
  const terms = [];
  for (const tok of s.match(/[+-]?[^+-]+/g)) {
    const sign = tok[0] === '-' ? -1 : 1;
    const body = tok.replace(/^[+-]/, '');
    if (body.includes('d')) {
      const [n, sides] = body.split('d');
      const t = { sign, n: Number(n || 1), sides: Number(sides) };
      if (t.n < 1 || t.n > 50 || t.sides < 2 || t.sides > 1000) return null;
      terms.push(t);
    } else terms.push({ sign, flat: Number(body) });
  }
  return terms;
}
function evalExpr(input) {
  const terms = parseExpr(input);
  if (!terms) return null;
  let total = 0, text = '';
  terms.forEach((t, i) => {
    let bit, val;
    if (t.sides) { const r = rollN(t.n, t.sides); val = r.reduce((a, b) => a + b, 0); bit = `${t.n}d${t.sides} [${r.join(', ')}]`; }
    else { val = t.flat; bit = String(t.flat); }
    total += t.sign * val;
    text += i === 0 ? (t.sign < 0 ? '− ' : '') + bit : (t.sign < 0 ? ' − ' : ' + ') + bit;
  });
  return { total, text };
}

/* =====================================================================
   ÍCONES
   ===================================================================== */
const svg = (inner, vb = '0 0 24 24', attrs = '') => `<svg viewBox="${vb}" aria-hidden="true" ${attrs}>${inner}</svg>`;
const stroke = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
function gearPath() {
  const pts = [], teeth = 8, ro = 10, ri = 7.6;
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / (teeth * 2);
    const r = i % 2 === 0 ? ro : ri;
    const a1 = a0 + (Math.PI * 2) / (teeth * 2) * 0.55;
    pts.push([12 + r * Math.cos(a0), 12 + r * Math.sin(a0)], [12 + r * Math.cos(a1), 12 + r * Math.sin(a1)]);
  }
  return 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
}
const I = {
  menu: svg(`<path d="M3 6h18M3 12h18M3 18h18" ${stroke} stroke-width="2.6"/>`),
  swap: svg(`<path d="M17 2l4 4-4 4" ${stroke}/><path d="M3 11V9a3 3 0 0 1 3-3h15" ${stroke}/><path d="M7 22l-4-4 4-4" ${stroke}/><path d="M21 13v2a3 3 0 0 1-3 3H3" ${stroke}/>`),
  d12: svg(`<path d="M12 2l8.5 6.2-3.2 10H6.7l-3.2-10z" ${stroke} stroke-width="1.6"/><path d="M12 2v5M20.5 8.2L16 9.5M17.3 18.2L14.5 14.5M6.7 18.2l2.8-3.7M3.5 8.2L8 9.5M8 9.5l4-2.5 4 2.5-1.5 5h-5z" ${stroke} stroke-width="1.4"/>`),
  gear: svg(`<path d="${gearPath()}" ${stroke} stroke-width="1.7"/><circle cx="12" cy="12" r="3.3" ${stroke} stroke-width="1.7"/>`),
  clock: svg(`<rect x="3" y="2.5" width="18" height="19" rx="2.5" ${stroke} stroke-width="1.7"/><circle cx="12" cy="13" r="5" ${stroke} stroke-width="1.7"/><path d="M12 10.5V13l1.8 1.2M8 2.5V5M16 2.5V5" ${stroke} stroke-width="1.7"/>`),
  pencil: svg(`<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 3 0l0 0a2 2 0 0 1 0 3L8 19z" ${stroke} stroke-width="1.7"/><path d="M4 20h16" ${stroke} stroke-width="1.7"/>`),
  trash: svg(`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" ${stroke} stroke-width="1.8"/>`),
  copy: svg(`<rect x="8" y="8" width="12" height="12" rx="2" ${stroke}/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" ${stroke}/>`),
  download: svg(`<path d="M12 3v12M7 10l5 5 5-5M4 20h16" ${stroke}/>`),
  close: svg(`<path d="M5 5l14 14M19 5L5 19" ${stroke} stroke-width="2.4"/>`),
  plus: svg(`<path d="M12 5v14M5 12h14" ${stroke} stroke-width="2.4"/>`),
  cam: svg(`<path d="M4 8h3l2-3h6l2 3h3v11H4z" ${stroke} stroke-width="2"/><circle cx="12" cy="13" r="3.3" ${stroke} stroke-width="2"/>`),
  chevL: svg(`<path d="M15 5l-7 7 7 7" ${stroke} stroke-width="2.6"/>`),
  chevR: svg(`<path d="M9 5l7 7-7 7" ${stroke} stroke-width="2.6"/>`),
  arrowUp: svg(`<path d="M7 17L17 7M9 7h8v8" ${stroke} stroke-width="2.4"/>`),
  arrowDown: svg(`<path d="M7 7l10 10M17 9v8H9" ${stroke} stroke-width="2.4"/>`),
  eye: svg(`<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" ${stroke} stroke-width="1.8"/><circle cx="12" cy="12" r="3" ${stroke} stroke-width="1.8"/>`),
  heart: svg(`<path d="M12 21.5C6 17.2 2.5 13.4 2.5 9.3A5 5 0 0 1 12 6.8a5 5 0 0 1 9.5 2.5c0 4.100-3.500 7.900-9.500 12.200z" fill="currentColor"/><path d="M12 7v6m-3-3.500 3 2 3-3M9 14l3 2.500" fill="none" stroke="#c2171d" stroke-width="1.2" stroke-linecap="round"/>`),
  brain: svg(`<path d="M10.500 3.500a3 3 0 0 0-5 1.800 3.300 3.300 0 0 0-2 3.500 3.400 3.400 0 0 0 .800 4.700 3.200 3.200 0 0 0 2.400 5 3.100 3.100 0 0 0 3.800 1.800zM13.500 3.500a3 3 0 0 1 5 1.800 3.300 3.300 0 0 1 2 3.500 3.400 3.400 0 0 1-.800 4.700 3.200 3.200 0 0 1-2.400 5 3.100 3.100 0 0 1-3.800 1.800z" fill="currentColor"/><path d="M10 8c-1.500 0-2.500 1-2.500 2.500M14 8c1.500 0 2.500 1 2.500 2.500M9.500 14c1 0 1.800.600 2 1.500M14.500 14c-1 0-1.800.600-2 1.500" fill="none" stroke="#c2171d" stroke-width="1.100" stroke-linecap="round"/>`),
  person: svg(`<circle cx="24" cy="15" r="9" fill="currentColor"/><path d="M6 43c0-10 8-16 18-16s18 6 18 16c0 2-1.500 3-3 3H9c-1.500 0-3-1-3-3z" fill="currentColor"/>`, '0 0 48 48'),
  dice: svg(`<path d="M5 40L17 18l12 22z" fill="currentColor"/><rect x="24" y="6" width="15" height="15" rx="2.500" transform="rotate(28 31.500 13.500)" fill="currentColor"/><rect x="29" y="27" width="13" height="13" rx="2.500" transform="rotate(14 35.500 33.500)" fill="currentColor"/>`, '0 0 48 48'),
  doc: svg(`<path fill-rule="evenodd" fill="currentColor" d="M9 4h21l10 10v30H9zM15 17h8v3h-8zM15 25h18v3H15zM15 32h18v3H15z"/>`, '0 0 48 48'),
  eyeF: svg(`<path fill-rule="evenodd" fill="currentColor" d="M2 24C7 14 14 9 24 9s17 5 22 15c-5 10-12 15-22 15S7 34 2 24zM24 15a9 9 0 1 0 0 18 9 9 0 1 0 0-18z"/><circle cx="24" cy="24" r="4.500" fill="currentColor"/>`, '0 0 48 48'),
  frame: svg(`<path fill-rule="evenodd" fill="currentColor" d="M4 7h40v34H4zM8 11v26h32V11z"/><circle cx="24" cy="20" r="5.500" fill="currentColor"/><path d="M13 35c1-6 5-9 11-9s10 3 11 9z" fill="currentColor"/>`, '0 0 48 48'),
  share: svg(`<circle cx="18" cy="5" r="3" ${stroke}/><circle cx="6" cy="12" r="3" ${stroke}/><circle cx="18" cy="19" r="3" ${stroke}/><path d="M8.600 10.500l6.800-4M8.600 13.500l6.800 4" ${stroke}/>`),
  hand: svg(`<g fill="currentColor"><rect x="9" y="14" width="6" height="20" rx="3" transform="rotate(-24 12 34)"/><rect x="16.500" y="6" width="6" height="26" rx="3" transform="rotate(-9 19.500 32)"/><rect x="24.500" y="5" width="6" height="27" rx="3" transform="rotate(3 27.500 32)"/><rect x="32.500" y="8" width="6" height="25" rx="3" transform="rotate(15 35.500 33)"/><path d="M7 33c-1.500 4 1 10 6 12 5 2 11 2 15 0 5-2 8-7 8-12-4-1-8 2-12 3-3 .500-5-1-7-3-3-3-8-3-10 0z"/></g>`, '0 0 48 48'),
};
const dieSVG = sides => {
  const shapes = {
    4: '<polygon points="50,8 95,90 5,90" />',
    8: '<polygon points="50,4 94,50 50,96 6,50" />',
    10: '<polygon points="50,3 92,38 50,97 8,38" />',
    12: '<polygon points="50,4 96,38 79,93 21,93 4,38" />',
  };
  const y = sides === 4 ? 74 : 56;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="var(--die)" stroke="#5a0b0f" stroke-width="3" stroke-linejoin="round">${shapes[sides]}</g><text x="50" y="${y}" text-anchor="middle" font-size="${sides >= 10 ? 34 : 38}" font-weight="700" fill="var(--die-ink)" font-family="Optima,sans-serif">${sides}</text></svg>`;
};

const AVATAR = 'icons/avatar.png';

/* =====================================================================
   DADOS
   ===================================================================== */
function blankSheet(kind = 'jogador') {
  const skills = {};
  SKILLS.forEach(k => skills[k.id] = { die: 4 });
  const s = {
    id: uid(), kind, name: kind === 'ameaca' ? '' : 'Novo Agente', occupation: '', desc: '', avatar: null,
    pa: START.pa,
    attrs: { corpo: START.attr, intelecto: START.attr, instinto: START.attr },
    pv: START.pv, san: START.san, sanMax: START.san,   // PV não tem máximo
    skills, abilities: [], weapons: [], items: [], tabs: [], history: [],
  };
  s.portrait = { img: null, first: '', last: '', pvRef: kind === 'ameaca' ? 0 : 17, showPa: true, showSan: true };
  if (kind === 'ameaca') {
    Object.assign(s, { num: 1, codename: '', category: '', threat: '', description: '', behavior: '',
      rec: { pistas: '', padroes: '', ocultas: '', condicoes: '', obs: '' } });
  }
  return s;
}
const THREAT_FIELDS = ['name', 'codename', 'category', 'threat', 'description', 'behavior'];
const REC_KEYS = ['pistas', 'padroes', 'ocultas', 'condicoes', 'obs'];
const pad4 = n => String(n).padStart(4, '0');
const pfx = (s, n) => (s.kind === 'ameaca' ? n + ' — ' : '');
const nextThreatNum = () => Math.max(0, ...Object.values(db.sheets).filter(x => x.kind === 'ameaca').map(x => x.num || 0)) + 1;
function syncFixed(s) {
  s.abilities = s.abilities.filter(a => !a.fixed);
  const d = DESCS[s.desc];
  if (d && d.ability) s.abilities.unshift({ id: 'fx-' + s.desc, fixed: true, ...d.ability });
}
function normalizeSheet(r) {
  r = r && typeof r === 'object' ? r : {};
  const kind = r.kind === 'ameaca' ? 'ameaca' : 'jogador';
  const s = blankSheet(kind);
  s.name = str(r.name, s.name, 60) || s.name;
  s.occupation = str(r.occupation, '', 60);
  s.desc = kind === 'jogador' && DESCS[r.desc] ? r.desc : '';
  if (kind === 'ameaca') {
    s.num = int(r.num, 1, 1, 9999);
    ['codename', 'category', 'threat'].forEach(k => s[k] = str(r[k], '', 80));
    ['description', 'behavior'].forEach(k => s[k] = str(r[k], '', 5000));
    REC_KEYS.forEach(k => s.rec[k] = str(r.rec && r.rec[k], '', 5000));
  }
  s.avatar = typeof r.avatar === 'string' && /^data:image\/(png|jpe?g|webp|gif|svg\+xml)/.test(r.avatar) ? r.avatar : null;
  if (kind === 'jogador' && r.ficha && typeof r.ficha === 'object') {
    s.ficha = { done: !!r.ficha.done };
    ['idade', 'nascimento', 'origem', 'aparencia', 'historia'].forEach(k => s.ficha[k] = str(r.ficha[k], '', 400));
  }
  s.pa = int(r.pa, s.pa, 0, 999);
  ATTRS.forEach(a => s.attrs[a.id] = int(r.attrs && r.attrs[a.id], START.attr, 0, 30));
  const pr = r.portrait && typeof r.portrait === 'object' ? r.portrait : {};
  s.portrait = {
    img: typeof pr.img === 'string' && /^data:image\/(png|jpe?g|webp)/.test(pr.img) ? pr.img : null,
    first: str(pr.first, '', 40), last: str(pr.last, '', 60),
    pvRef: pr.pvRef == null ? s.portrait.pvRef : int(pr.pvRef, 17, 0, 999999),
    showPa: pr.showPa !== false, showSan: pr.showSan !== false,
  };
  s.pv = int(r.pv, START.pv, 0, 999999);
  s.sanMax = int(r.sanMax, START.san, 1, 999); s.san = int(r.san, s.sanMax, 0, s.sanMax);
  SKILLS.forEach(k => {
    const x = r.skills && r.skills[k.id];
    s.skills[k.id] = { die: DIES.includes(x && x.die) ? x.die : 4 };
  });
  const arr = v => (Array.isArray(v) ? v.filter(o => o && typeof o === 'object') : []);
  s.abilities = arr(r.abilities).filter(a => !a.fixed).slice(0, LIMITS.abilities).map(a => ({
    id: str(a.id, uid(), 20) || uid(), name: str(a.name, 'Habilidade', 60), dano: str(a.dano, '', 30),
    custo: int(a.custo, 0, 0, 99), item: str(a.item, '', 60), desc: str(a.desc, '', 1000),
  }));
  s.weapons = arr(r.weapons).slice(0, LIMITS.weapons).map(w => ({
    id: str(w.id, uid(), 20) || uid(), name: str(w.name, 'Arma', 60), cat: int(w.cat, 1, 1, 10),
    type: WTYPE[w.type] ? w.type : 'corpo', dano: str(w.dano, '', 30),
    skill: w.skill === 'none' || SKILL_MAP[w.skill] ? w.skill : 'auto', desc: str(w.desc, '', 1000),
  }));
  s.items = arr(r.items).map(i => ({ id: str(i.id, uid(), 20) || uid(), name: str(i.name, 'Item', 60), qty: int(i.qty, 1, 1, 99) }));
  let units = 0;
  s.items = s.items.filter(i => (units += i.qty) <= LIMITS.items);
  s.tabs = arr(r.tabs).slice(0, 12).map(t => ({ id: str(t.id, uid(), 20) || uid(), name: str(t.name, 'Notas', 30), text: str(t.text, '', 20000) }));
  s.history = arr(r.history).slice(0, LIMITS.history).map(h => ({
    t: int(h.t, Date.now(), 0, 9e15), title: str(h.title, '', 80), total: str(String(h.total ?? ''), '', 12), detail: str(h.detail, '', 300),
  }));
  syncFixed(s);
  return s;
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.sheets && typeof d.sheets === 'object') {
        const sheets = {};
        const order = (Array.isArray(d.order) ? d.order : Object.keys(d.sheets)).filter(id => d.sheets[id]);
        order.forEach(id => { const n = normalizeSheet(d.sheets[id]); n.id = id; sheets[id] = n; });
        if (order.length) return { order, sheets, current: sheets[d.current] ? d.current : order[0] };
      }
    }
  } catch (e) { /* ignora */ }
  const s = blankSheet();
  return { order: [s.id], sheets: { [s.id]: s }, current: s.id };
}
let db = loadDB();
let saveFailed = false;
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); saveFailed = false; }
  catch (e) { if (!saveFailed) flash('Não foi possível salvar neste navegador (armazenamento cheio ou bloqueado).'); saveFailed = true; }
}
const cur = () => db.sheets[db.current];

let ui = { edit: true, page: 'ficha', tab: 'habilidades', sort: 'nome', dir: 1, group: false };
try { Object.assign(ui, JSON.parse(localStorage.getItem(UI_KEY) || '{}')); } catch (e) { /* ignora */ }
if (!['ficha', 'pericias', 'itens', 'registros', 'portrait'].includes(ui.page)) ui.page = 'ficha';
if (!/^(transparent|black|green)$/.test(ui.ptbg)) ui.ptbg = 'transparent';
const saveUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* ignora */ } };
save();

/* =====================================================================
   RENDER
   ===================================================================== */
const view = $('#view');
let lastPage = null;

function pagesFor(s) {
  const base = [['ficha', s.kind === 'ameaca' ? I.doc : I.person, s.kind === 'ameaca' ? 'Registro' : 'Ficha'], ['pericias', I.dice, 'Perícias'], ['itens', I.hand, 'Habilidades e equipamentos']];
  if (s.kind === 'ameaca') base.push(['registros', I.eyeF, 'Registros da Oblivius Veritas']);
  base.push(['portrait', I.frame, 'Portrait (OBS)']);
  return base;
}
function render() {
  const s = cur();
  document.body.classList.toggle('editing', ui.edit);
  $('#modeLabel').textContent = ui.edit ? 'Modo de edição' : 'Modo de jogo';
  const threat = s.kind === 'ameaca';
  const pages = pagesFor(s);
  if (!pages.some(p => p[0] === ui.page)) ui.page = 'ficha';
  $('#bottomnav').innerHTML = pages.map(([id, ic, label]) =>
    `<button data-action="goto" data-page="${id}" aria-label="${label}" class="${ui.page === id ? 'on' : ''}" aria-current="${ui.page === id ? 'page' : 'false'}">${ic}<span class="nl">${label}</span></button>`).join('');
  const y = window.scrollY;
  view.innerHTML = ui.page === 'ficha' ? (threat ? renderThreat(s) : renderFicha(s)) : ui.page === 'pericias' ? renderSkills(s) : ui.page === 'registros' ? renderRecords(s) : ui.page === 'portrait' ? renderPortrait(s) : renderItems(s);
  if (ui.page === 'portrait') mountPortrait(s); else OBL_PT.reset();
  autosizeAll();
  $$('button[aria-label]').forEach(b => { if (!b.title) b.title = b.getAttribute('aria-label'); });
  window.scrollTo(0, lastPage === ui.page ? y : 0);
  lastPage = ui.page;
  document.title = `${s.name || (threat ? 'Ameaça Nº ' + pad4(s.num) : 'Ficha')} — Protocolo: Oblivion`;
}

function vitalHTML(s, k, label, icon, max) {
  return `
    <div class="vital">
      <div class="vital-ico"><div>${icon}</div></div>
      <div class="vital-bar"><div class="vital-in" style="--p:${(max ? Math.round((s[k] / s[max]) * 100) : 100)}%">
        <button class="arrow" data-action="vital" data-k="${k}" data-d="-1" aria-label="Diminuir ${label}">${I.chevL}</button>
        <button class="vital-val" data-action="vital-edit" data-k="${k}"><small>${label}</small>${s[k]}${max ? '/' + s[max] : ''}</button>
        <button class="arrow" data-action="vital" data-k="${k}" data-d="1" aria-label="Aumentar ${label}">${I.chevR}</button>
      </div></div>
    </div>`;
}

function attrsHTML(s) {
  return ATTRS.map(a => `
    <div class="attr">
      <div class="a-name">${a.name}</div>
      <div class="a-val"><input class="a-input" type="number" inputmode="numeric" min="0" max="30" value="${s.attrs[a.id]}" data-input="attr" data-k="${a.id}" ${ui.edit ? '' : 'readonly'} aria-label="${a.name} (resultado do d12)"></div>
      <div class="stepper">
        <button data-action="attr" data-k="${a.id}" data-d="-1" aria-label="Diminuir ${a.name}">−</button>
        <button data-action="attr" data-k="${a.id}" data-d="1" aria-label="Aumentar ${a.name}">+</button>
      </div>
    </div>`).join('');
}

function renderFicha(s) {
  const d = DESCS[s.desc];
  const attrs = attrsHTML(s);
  const vital = (k, label, icon, max) => vitalHTML(s, k, label, icon, max);
  return `
  <div class="g-profile">
  <section class="card profile">
    <button class="avatar" data-action="avatar" aria-label="Alterar imagem do personagem"><img src="${esc(s.avatar || AVATAR)}" alt=""><span class="cam">${I.cam}</span></button>
    <div class="pinfo">
      <input class="name-input" data-input="name" value="${esc(s.name)}" maxlength="60" aria-label="Nome do personagem" placeholder="Nome">
      <div class="line">
        <button class="desc-tag ${d ? '' : 'unset'}" data-action="pick-desc">${d ? d.name : 'Descrição'}</button>
        <button class="pencil only-edit" data-action="pick-desc" aria-label="Escolher descrição">${I.pencil}</button>
      </div>
      <div class="line">
        <input class="occ-input" data-input="occupation" value="${esc(s.occupation)}" maxlength="60" placeholder="Ocupação" aria-label="Ocupação">
        <span class="pencil" aria-hidden="true">${I.pencil}</span>
      </div>
      <div class="pa-row">
        <button class="pa-label" data-action="pa-ref" aria-label="Pontos de ação — ver tabela">PA: <b>${s.pa}</b></button>
        <div class="pa-btns">
          <button data-action="pa" data-d="1" aria-label="Ganhar 1 PA">+</button>
          <button data-action="pa" data-d="-1" aria-label="Gastar 1 PA">−</button>
        </div>
      </div>
    </div>
  </section></div>

  <div class="g-attrs">
  <div class="section-title"><div class="banner"><h2>Atributos</h2></div></div>
  <div class="hr-red"></div>
  <div class="attrs">${attrs}</div>
  <div class="hr-red" style="margin-top:18px"></div>
  </div>

  <div class="g-vitals">
  ${vital('pv', 'PV', I.heart, null)}
  ${vital('san', 'SAN', I.brain, 'sanMax')}
  </div>`;
}

function autosize(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight + 2, 700) + 'px'; }
function autosizeAll() { $$('textarea.autosize').forEach(autosize); }
const secHead = (n, t) => `<div class="sec-h"><b>${n}</b><span>${t}</span></div>`;
const tf = (label, k, v, ph = '') => `<div class="dfield"><label>${label}<input data-input="field" data-k="${k}" value="${esc(v)}" maxlength="80" placeholder="${esc(ph)}"></label></div>`;
const ta = (label, k, v, scope = 'field', ph = '') => `<div class="dfield"><label>${label}<textarea class="autosize" data-input="${scope}" data-k="${k}" rows="3" maxlength="5000" placeholder="${esc(ph)}">${esc(v)}</textarea></label></div>`;

function renderThreat(s) {
  return `
  <header class="dossier">
    <div class="d-kicker">Registro de ameaça</div>
    <div class="d-num">OBL — AMEAÇA Nº <span class="hide-edit">${pad4(s.num)}</span><input class="num-input only-edit" type="number" inputmode="numeric" min="1" max="9999" value="${s.num}" data-input="num" aria-label="Número da ameaça"></div>
    <h1 class="d-title" id="dTitle">${esc(s.name || 'Nome da ameaça')}</h1>
    <p class="d-sub">Identificação ou codinome atribuído pela corporação.</p>
  </header>

  <div class="t-grid"><div class="t-left">
  ${secHead('01', 'Identificação')}
  <section class="card dcard">
    <div class="id-top">
      <button class="avatar" data-action="avatar" aria-label="Alterar imagem da ameaça"><img src="${esc(s.avatar || AVATAR)}" alt=""><span class="cam">${I.cam}</span></button>
      <div class="id-fields">${tf('Nome', 'name', s.name, 'Nome da ameaça')}${tf('Codinome', 'codename', s.codename)}</div>
    </div>
    <div class="row2">${tf('Categoria', 'category', s.category)}${tf('Classificação de ameaça', 'threat', s.threat)}</div>
    ${ta('Descrição', 'description', s.description)}
    ${ta('Comportamento conhecido', 'behavior', s.behavior)}
  </section>

  </div><div class="t-right">
  ${secHead('02', 'Atributos')}
  <div class="attrs">${attrsHTML(s)}</div>

  ${secHead('03', 'Barra de vida')}
  ${vitalHTML(s, 'pv', 'PV', I.heart, null)}
  </div></div>`;
}
function renderRecords(s) {
  const r = s.rec;
  return `
  <header class="dossier slim">
    <div class="d-kicker">OBL — Ameaça Nº ${pad4(s.num)}</div>
    <h1 class="d-title sm">${esc(s.name || 'Nome da ameaça')}</h1>
  </header>
  ${secHead('07', 'Registros da Oblivius Veritas')}
  <section class="card dcard">
    ${ta('Pistas', 'pistas', r.pistas, 'rec')}
    ${ta('Padrões de comportamento', 'padroes', r.padroes, 'rec')}
    ${ta('Informações ocultas', 'ocultas', r.ocultas, 'rec')}
    ${ta('Condições especiais', 'condicoes', r.condicoes, 'rec')}
    ${ta('Observações', 'obs', r.obs, 'rec')}
  </section>`;
}

function renderPortrait(s) {
  const p = s.portrait, threat = s.kind === 'ameaca';
  const q = (k, label, val, steps) => `<div class="pt-q"><span class="l">${label}</span><span class="v">${val}</span><div class="b">${steps.map(d => `<button data-action="pt-adj" data-k="${k}" data-d="${d}" aria-label="${d > 0 ? 'Aumentar' : 'Diminuir'} ${label} em ${Math.abs(d)}">${d > 0 ? '+' : '−'}${Math.abs(d) > 1 ? Math.abs(d) : ''}</button>`).join('')}</div></div>`;
  return `
  <div class="pt-page">
    <div class="banner-wrap"><div class="banner"><h2>Portrait</h2></div></div>
    <div class="pt-card" id="ptHost"></div>
    <div class="pt-quick">
      ${q('pv', 'PV', s.pv, [-5, -1, 1, 5])}
      ${threat ? '' : q('san', 'SAN', s.san + '/' + s.sanMax, [-1, 1])}
      ${threat ? '' : q('pa', 'PA', s.pa, [-1, 1])}
    </div>
    <p class="pt-note">As mudanças de PV, SAN e PA feitas aqui (ou na ficha) aparecem no portrait com +/− animado.</p>
    <div class="pt-cols">
      <section class="card dcard pt-set">
        <h3>Aparência</h3>
        <div class="menu-list" style="flex-direction:row;flex-wrap:wrap">
          <button class="btn ghost" data-action="pt-img">${I.cam} Imagem do portrait</button>
          ${p.img ? '<button class="btn ghost" data-action="pt-img-clear">Usar a da ficha</button>' : ''}
        </div>
        <div class="row2">
          <div class="dfield"><label>Nome grande<input data-input="ptf" data-k="first" value="${esc(p.first)}" maxlength="40" placeholder="Automático"></label></div>
          <div class="dfield"><label>Sobrenome<input data-input="ptf" data-k="last" value="${esc(p.last)}" maxlength="60" placeholder="Automático"></label></div>
        </div>
        <div class="dfield"><label>PV exibido como NÚMERO/…<input data-input="ptf" data-k="pvRef" type="number" inputmode="numeric" min="0" max="999999" value="${p.pvRef}" placeholder="17"></label><span class="hint">0 esconde o “/valor”.</span></div>
        ${threat ? '' : `<label class="chk"><input type="checkbox" data-input="ptc" data-k="showPa" ${p.showPa ? 'checked' : ''}> Mostrar PA</label>
        <label class="chk"><input type="checkbox" data-input="ptc" data-k="showSan" ${p.showSan ? 'checked' : ''}> Mostrar sanidade</label>`}
      </section>
      <section class="card dcard pt-obs">
        <h3>Usar no OBS</h3>
        <div class="dfield"><label>Fundo da janela/link
          <select data-input="ptbg"><option value="transparent" ${ui.ptbg === 'transparent' ? 'selected' : ''}>Transparente (fonte de navegador)</option><option value="green" ${ui.ptbg === 'green' ? 'selected' : ''}>Verde (captura de janela + chroma key)</option><option value="black" ${ui.ptbg === 'black' ? 'selected' : ''}>Preto</option></select></label></div>
        <div class="menu-list" style="flex-direction:row;flex-wrap:wrap">
          <button class="btn" data-action="pt-open">Abrir janela do portrait</button>
          <button class="btn ghost" data-action="pt-copy">Copiar link</button>
        </div>
        <p class="pt-help"><b>Janela:</b> abra no mesmo navegador da ficha e capture com <i>Captura de janela</i> no OBS (fundo verde + filtro Chroma key). Ela acompanha a ficha ao vivo.<br>
        <b>Link:</b> use numa <i>Fonte de navegador</i> (1480×851). A fonte do OBS tem armazenamento próprio: ela só acompanha a ficha ao vivo se a ficha estiver aberta numa Doca de navegador do próprio OBS; fora disso o link mostra o estado do momento em que foi copiado.</p>
      </section>
    </div>
  </div>`;
}
function mountPortrait(s) {
  const stage = OBL_PT.mount($('#ptHost'));
  OBL_PT.render(stage, OBL_PT.snapFromSheet(s), s.id);
}
function refreshPortrait() {
  const st = $('#ptHost .pt-stage'); if (st) OBL_PT.render(st, OBL_PT.snapFromSheet(cur()), cur().id);
}

function sortedSkills(s) {
  const attrOrder = { corpo: 0, intelecto: 1, instinto: 2 };
  const list = [...SKILLS];
  const cmpName = (a, b) => a.name.localeCompare(b.name, 'pt-BR');
  list.sort((a, b) => {
    let r = 0;
    if (ui.sort === 'atributo') r = attrOrder[a.attr] - attrOrder[b.attr] || s.attrs[a.attr] - s.attrs[b.attr];
    else if (ui.sort === 'treino') r = s.skills[a.id].die - s.skills[b.id].die;
    return (r || cmpName(a, b)) * ui.dir;
  });
  return list;
}
function skillRow(s, k) {
  const st = s.skills[k.id];
  return `
  <li>
    <div class="skill" data-action="roll-skill" data-id="${k.id}" role="button" tabindex="0" aria-label="Rolar ${k.name}">
      <span class="s-name">${esc(k.name).replace("/", "/<wbr>")}</span>
      <button class="die" data-action="cycle-die" data-id="${k.id}" aria-label="${DIE_LABEL[st.die]} (d${st.die}) — tocar para mudar o treino">${dieSVG(st.die)}</button>
      <span class="plus">+</span>
      <span class="s-attr">${s.attrs[k.attr]}</span>
      <span class="s-tag">${ATTR_NAME[k.attr]}</span>
    </div>
    <div class="skill-edit">
      <span class="lvl">${DIE_LABEL[st.die]} · d${st.die}</span>
      <span class="hint">Toque no dado para mudar o treino</span>
    </div>
  </li>`;
}
function renderSkills(s) {
  const labels = { nome: 'Nome', atributo: 'Atributo', treino: 'Treino' };
  let body;
  if (ui.group) {
    body = ATTRS.map(a => `<div class="group-title">${a.name}</div><ul class="skills">${sortedSkills(s).filter(k => k.attr === a.id).map(k => skillRow(s, k)).join('')}</ul>`).join('');
  } else body = `<ul class="skills">${sortedSkills(s).map(k => skillRow(s, k)).join('')}</ul>`;
  return `
  <div class="banner-wrap"><div class="banner"><h2>${pfx(s, '04')}Perícias</h2></div></div>
  <div class="subhead">
    <button class="chip" data-action="sort">${labels[ui.sort]}</button>
    <button class="chip ghost" data-action="sortdir" aria-label="Inverter ordem">${ui.dir > 0 ? I.arrowUp : I.arrowDown}</button>
    <button class="chip ${ui.group ? 'on' : 'ghost'}" data-action="group">Agrupar</button>
  </div>
  ${body}`;
}

function renderItems(s) {
  const base = [{ id: 'habilidades', name: 'Habilidades' }, { id: 'equipamentos', name: 'Equipamentos' }, ...s.tabs];
  if (!base.some(t => t.id === ui.tab)) ui.tab = 'habilidades';
  const tabs = base.map(t => `<button class="tab ${ui.tab === t.id ? 'on' : ''}" data-action="tab" data-id="${t.id}"><span>${esc(t.name)}</span></button>`).join('')
    + `<button class="tab add" data-action="add-tab" aria-label="Nova aba"><span>+</span></button>`;
  let panel;
  if (ui.tab === 'habilidades') panel = panelAbilities(s);
  else if (ui.tab === 'equipamentos') panel = panelEquip(s);
  else panel = panelNotes(s, s.tabs.find(t => t.id === ui.tab));
  return `<div class="tabs" role="tablist">${tabs}</div><div class="panel">${panel}</div>`;
}
const tools = (kind, id) => `<div class="ic-tools only-edit">
  <button class="pencil" data-action="${kind}-edit" data-id="${id}" aria-label="Editar">${I.pencil}</button>
  <button class="pencil" data-action="${kind}-del" data-id="${id}" aria-label="Excluir">${I.trash}</button></div>`;

function panelAbilities(s) {
  const own = s.abilities.filter(a => !a.fixed).length;
  const cards = s.abilities.map(a => `
    <article class="item-card">
      <div class="ic-head"><div>
        <div class="ic-name">${esc(a.name)}</div>
        <div class="badges">
          ${a.fixed ? `<span class="badge fixed">Descrição · ${DESCS[s.desc].name}</span>` : ''}
          ${a.dano ? `<span class="badge red">Dano ${esc(a.dano)}</span>` : ''}
          ${a.custo ? `<span class="badge">${a.custo} PA</span>` : ''}
        </div></div>
        ${a.fixed ? '' : tools('ability', a.id)}
      </div>
      ${a.desc ? `<div class="ic-desc">${esc(a.desc)}</div>` : ''}
      ${a.item ? `<div class="ic-meta">Item/Arma: ${esc(a.item)}</div>` : ''}
      <div class="ic-actions"><button class="btn sm" data-action="ability-use" data-id="${a.id}">${a.custo ? `Usar · −${a.custo} PA` : a.dano ? 'Rolar dano' : 'Usar'}</button></div>
    </article>`).join('');
  return `
    <div class="panel-head"><h3>${pfx(s, '05')}Habilidades</h3><span class="count ${own >= LIMITS.abilities ? 'full' : ''}">${own}/${LIMITS.abilities}</span></div>
    ${cards || '<div class="empty">Adicione novas habilidades para vê-las aqui.</div>'}
    <button class="btn" data-action="ability-add">${I.plus} Nova habilidade</button>`;
}
function weaponDmgLabel(w) {
  const sk = w.skill === 'auto' ? WTYPE[w.type].skill : w.skill;
  return `${w.dano || '—'}${sk && sk !== 'none' ? ' + ' + SKILL_MAP[sk].name : ''}`;
}
function panelEquip(s) {
  const units = s.items.reduce((a, i) => a + i.qty, 0);
  const weapons = s.weapons.map(w => `
    <article class="item-card">
      <div class="ic-head"><div>
        <div class="ic-name">${esc(w.name)}</div>
        <div class="badges"><span class="badge red">Categoria ${ROMAN[w.cat - 1]}</span><span class="badge">${WTYPE[w.type].name}</span><span class="badge">Dano ${esc(weaponDmgLabel(w))}</span></div>
      </div>${tools('weapon', w.id)}</div>
      ${w.desc ? `<div class="ic-desc">${esc(w.desc)}</div>` : ''}
      ${w.type === 'area' ? '<div class="ic-meta">Área do dano definida pelo mestre.</div>' : ''}
      <div class="ic-actions">
        <button class="btn sm ghost" data-action="weapon-attack" data-id="${w.id}">Atacar</button>
        <button class="btn sm" data-action="weapon-damage" data-id="${w.id}">Dano</button>
      </div>
    </article>`).join('');
  const items = s.items.map(i => `
    <div class="inv-row">
      <span class="nm">${esc(i.name)}</span>
      <button class="qbtn" data-action="item-qty" data-id="${i.id}" data-d="-1" aria-label="Diminuir quantidade">−</button>
      <span class="qty">${i.qty}x</span>
      <button class="qbtn" data-action="item-qty" data-id="${i.id}" data-d="1" aria-label="Aumentar quantidade">+</button>
      <span class="only-edit"><button class="pencil" data-action="item-del" data-id="${i.id}" aria-label="Excluir item">${I.trash}</button></span>
    </div>`).join('');
  return `
    <div class="panel-head"><h3>${pfx(s, '06')}Armas</h3><span class="count ${s.weapons.length >= LIMITS.weapons ? 'full' : ''}">${s.weapons.length}/${LIMITS.weapons}</span></div>
    ${weapons || '<div class="ic-meta">Nenhuma arma equipada.</div>'}
    <button class="btn ghost" data-action="weapon-add">${I.plus} Nova arma</button>
    <div class="sub-title"><h3>Inventário</h3><span class="count ${units >= LIMITS.items ? 'full' : ''}">${units}/${LIMITS.items}</span></div>
    ${items || '<div class="ic-meta">Adicione novos equipamentos para vê-los aqui.</div>'}
    <button class="btn ghost" data-action="item-add">${I.plus} Novo item</button>`;
}
function panelNotes(s, t) {
  return `
    <div class="panel-head"><h3>${esc(t.name)}</h3>
      <div class="ic-tools only-edit">
        <button class="pencil" data-action="tab-rename" data-id="${t.id}" aria-label="Renomear aba">${I.pencil}</button>
        <button class="pencil" data-action="tab-del" data-id="${t.id}" aria-label="Excluir aba">${I.trash}</button>
      </div></div>
    <textarea class="notes" data-input="tabtext" data-id="${t.id}" placeholder="Escreva aqui…" aria-label="Anotações">${esc(t.text)}</textarea>`;
}

/* =====================================================================
   MODAL / TOAST / ROLAGENS
   ===================================================================== */
const modalRoot = $('#modal-root');
function openModal(html, cls = '') {
  modalRoot.innerHTML = `<div class="overlay" data-action="overlay"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
}
const closeModal = () => { modalRoot.innerHTML = ''; };

function fieldHTML(f) {
  if (Array.isArray(f)) return `<div class="row2">${f.map(fieldHTML).join('')}</div>`;
  const id = 'f_' + f.k, v = esc(f.value ?? '');
  let input;
  if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}" maxlength="${f.max || 1000}" placeholder="${esc(f.ph || '')}">${v}</textarea>`;
  else if (f.type === 'select') input = `<select id="${id}" name="${f.k}">${f.options.map(([val, lab]) => `<option value="${esc(val)}" ${String(val) === String(f.value) ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
  else input = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${v}" maxlength="${f.max || 60}" placeholder="${esc(f.ph || '')}" ${f.min != null ? `min="${f.min}"` : ''} ${f.maxn != null ? `max="${f.maxn}"` : ''} ${f.type === 'number' ? 'inputmode="numeric"' : ''} ${f.req ? 'required' : ''} ${f.disabled ? 'disabled' : ''}>`;
  return `<div class="field"><label for="${id}">${esc(f.label)}</label>${input}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
}
function formModal({ title, fields, submit = 'Salvar', onSubmit }) {
  openModal(`<h2>${esc(title)}</h2><form id="mform" autocomplete="off">${fields.map(fieldHTML).join('')}
    <div class="actions"><button type="button" class="btn ghost" data-action="close-modal">Cancelar</button><button type="submit" class="btn">${esc(submit)}</button></div></form>`);
  const form = $('#mform');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form), v = {};
    fields.flat().forEach(f => { v[f.k] = String(fd.get(f.k) ?? f.value ?? '').trim(); });
    if (onSubmit(v) !== false) closeModal();
  });
  const first = form.querySelector('input:not([disabled]),textarea,select');
  if (first && !matchMedia('(pointer:coarse)').matches) first.focus();
}
function confirmBox(msg, onYes, yes = 'Confirmar') {
  openModal(`<h2>Confirmar</h2><p>${esc(msg)}</p><div class="actions"><button class="btn ghost" data-action="close-modal">Cancelar</button><button class="btn danger" id="cYes">${esc(yes)}</button></div>`);
  $('#cYes').addEventListener('click', () => { closeModal(); onYes(); });
}

let flashT;
function flash(msg) {
  const el = $('#flash'); el.textContent = msg; el.classList.add('show');
  clearTimeout(flashT); flashT = setTimeout(() => el.classList.remove('show'), 2600);
}

let rollT, animT;
function showRoll(r, { log = true } = {}) {
  const s = cur();
  if (log) { s.history.unshift({ t: Date.now(), title: r.title, total: String(r.total), detail: r.detail }); s.history.length = Math.min(s.history.length, LIMITS.history); save(); }
  const root = $('#roll-root');
  root.innerHTML = `<div class="roll-card" data-action="dismiss-roll" role="status">
    <div class="roll-total" id="rt">…</div>
    <div class="roll-info"><div class="roll-title">${esc(r.title)}</div><div class="roll-detail">${esc(r.detail)}</div>${r.note ? `<div class="roll-note">${esc(r.note)}</div>` : ''}</div></div>`;
  const el = $('#rt'); let n = 0;
  clearInterval(animT);
  if (typeof r.total === 'number' && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    animT = setInterval(() => { el.textContent = rnd(20); if (++n > 7) { clearInterval(animT); el.textContent = r.total < 0 ? '−' + Math.abs(r.total) : r.total; } }, 45);
  } else el.textContent = String(r.total).replace('-', '−');
  clearTimeout(rollT); rollT = setTimeout(() => { root.innerHTML = ''; }, 8000);
}

function rollSkill(id) {
  const s = cur(), k = SKILL_MAP[id], st = s.skills[id], av = s.attrs[k.attr];
  const r = rnd(st.die), total = r + av;
  showRoll({
    title: k.name, total,
    detail: `d${st.die} [${r}] + ${ATTR_NAME[k.attr]} ${av}`,
    note: DIE_LABEL[st.die],
  });
}
function weaponSkill(w) { return w.skill === 'auto' ? WTYPE[w.type].skill : w.skill; }
function weaponDamage(id) {
  const s = cur(), w = s.weapons.find(x => x.id === id); if (!w) return;
  const e = w.dano ? evalExpr(w.dano) : null;
  let total = e ? e.total : 0, detail = e ? e.text : '';
  const sk = weaponSkill(w);
  if (sk && sk !== 'none') {
    const die = s.skills[sk].die, r = rnd(die);
    total += r; detail += `${detail ? ' + ' : ''}${SKILL_MAP[sk].name} d${die} [${r}]`;
  }
  showRoll({ title: `${w.name} — dano`, total, detail: detail || '—', note: w.type === 'area' ? 'Área definida pelo mestre' : '' });
}
function weaponAttack(id) {
  const s = cur(), w = s.weapons.find(x => x.id === id); if (!w) return;
  const sk = weaponSkill(w);
  if (!sk || sk === 'none') { flash('Esta arma não tem perícia associada.'); return; }
  rollSkill(sk);
  const h = s.history[0]; h.title = `${w.name} — ataque (${SKILL_MAP[sk].name})`; save();
  $('#roll-root .roll-title').textContent = h.title;
}
function useAbility(id) {
  const s = cur(), a = s.abilities.find(x => x.id === id); if (!a) return;
  if (a.custo > 0) {
    if (s.pa < a.custo) { flash(`PA insuficiente (${s.pa}/${a.custo}).`); return; }
    s.pa -= a.custo;
  }
  const note = a.custo ? `−${a.custo} PA · restam ${s.pa}` : '';
  if (/^[+-]\d+$/.test(a.dano)) showRoll({ title: a.name, total: a.dano.replace('-', '−'), detail: `Bônus de dano ${a.dano}`, note });
  else if (a.dano && evalExpr(a.dano)) { const e = evalExpr(a.dano); showRoll({ title: a.name, total: e.total, detail: e.text, note }); }
  else showRoll({ title: a.name, total: '✓', detail: 'Habilidade usada', note });
  save(); render();
}

/* =====================================================================
   AÇÕES
   ===================================================================== */
const H = {};   // handlers por data-action

H['toggle-edit'] = () => { ui.edit = !ui.edit; saveUI(); render(); flash(ui.edit ? 'Modo de edição' : 'Modo de jogo'); };
H['goto'] = el => { ui.page = el.dataset.page; saveUI(); render(); };
H['overlay'] = (el, e) => { if (e.target === el) closeModal(); };
H['close-modal'] = closeModal;
H['dismiss-roll'] = () => { $('#roll-root').innerHTML = ''; };

/* --- ficha --- */
H['avatar'] = () => $('#fileAvatar').click();
H['pa'] = el => { const s = cur(); s.pa = clamp(s.pa + Number(el.dataset.d), 0, 999); save(); render(); };
H['pa-ref'] = () => {
  openModal(`<h2>Pontos de Ação</h2>
    <p>Ganhe PA ao fazer ações ou tarefas bem-sucedidas (individualmente ou em grupo). Toque para somar:</p>
    <div class="menu-list">${PA_GAIN.map(([n, v]) => `<button class="btn ghost" data-action="pa-gain" data-v="${v}">${n} · +${v} PA</button>`).join('')}</div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button></div>`);
};
H['pa-gain'] = el => { const s = cur(); s.pa += Number(el.dataset.v); save(); render(); closeModal(); flash(`+${el.dataset.v} PA`); };
H['attr'] = el => { const s = cur(), k = el.dataset.k; s.attrs[k] = clamp(s.attrs[k] + Number(el.dataset.d), 0, 30); save(); render(); };
H['vital'] = el => {
  const s = cur(), k = el.dataset.k, max = k === 'pv' ? 999999 : s.sanMax;
  s[k] = clamp(s[k] + Number(el.dataset.d), 0, max); save(); render();
};
H['vital-edit'] = el => {
  const s = cur(), k = el.dataset.k, label = k === 'pv' ? 'PV' : 'SAN', mk = k + 'Max';
  if (k === 'pv') {
    formModal({ title: 'Pontos de vida', fields: [{ k: 'v', label: 'PV atual', type: 'number', value: s.pv, min: 0, max: 7, hint: 'Sem limite máximo.' }],
      onSubmit: v => { s.pv = int(v.v, s.pv, 0, 999999); save(); render(); } });
    return;
  }
  formModal({
    title: label,
    fields: [[
      { k: 'v', label: 'Atual', type: 'number', value: s[k], min: 0, max: 5 },
      { k: 'm', label: 'Máximo', type: 'number', value: s[mk], min: 1, max: 5, disabled: !ui.edit, hint: ui.edit ? '' : 'Só no modo de edição' },
    ]],
    onSubmit: v => {
      if (ui.edit) s[mk] = int(v.m, s[mk], 1, 999);
      s[k] = int(v.v, s[k], 0, s[mk]); save(); render();
    },
  });
};
H['pick-desc'] = () => {
  const s = cur();
  const list = Object.entries(DESCS).map(([id, d]) => `
    <button type="button" class="${s.desc === id ? 'sel' : ''}" data-action="set-desc" data-id="${id}">
      <b>${d.name}</b><span>${esc(d.text)}</span>
      ${d.ability ? `<em>Habilidade: ${esc(d.ability.name)} — ${esc(d.ability.desc)}</em>` : ''}
    </button>`).join('');
  openModal(`<h2>Descrição</h2>${ui.edit ? '' : '<p>Para trocar a descrição, ative o modo de edição.</p>'}
    <div class="pick">${list}${ui.edit && s.desc ? '<button type="button" data-action="set-desc" data-id=""><b>Nenhuma</b></button>' : ''}</div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button></div>`);
};
H['set-desc'] = el => {
  if (!ui.edit) return;
  const s = cur(); s.desc = el.dataset.id; syncFixed(s); save(); closeModal(); render();
};

/* --- perícias --- */
H['roll-skill'] = el => rollSkill(el.dataset.id);
H['cycle-die'] = el => {
  const st = cur().skills[el.dataset.id];
  if (!ui.edit) { rollSkill(el.dataset.id); return; }
  st.die = DIES[(DIES.indexOf(st.die) + 1) % DIES.length]; save(); render();
};
H['sort'] = () => { const o = ['nome', 'atributo', 'treino']; ui.sort = o[(o.indexOf(ui.sort) + 1) % o.length]; saveUI(); render(); };
H['sortdir'] = () => { ui.dir *= -1; saveUI(); render(); };
H['group'] = () => { ui.group = !ui.group; saveUI(); render(); };

/* --- habilidades --- */
function abilityForm(a) {
  const s = cur(), isNew = !a;
  a = a || { name: '', dano: '', custo: 0, item: '', desc: '' };
  formModal({
    title: isNew ? 'Nova habilidade' : 'Editar habilidade',
    fields: [
      { k: 'name', label: 'Nome', value: a.name, req: true },
      [{ k: 'dano', label: 'Dano', value: a.dano, ph: '1d8', hint: 'Ex.: 1d8, 2d6+1, +3' },
       { k: 'custo', label: 'Custo (PA)', type: 'number', value: a.custo, min: 0 }],
      { k: 'item', label: 'Item/Arma', value: a.item, ph: 'Punhos' },
      { k: 'desc', label: 'Descrição', type: 'textarea', value: a.desc, rows: 4 },
    ],
    onSubmit: v => {
      if (!v.name) return false;
      if (v.dano && !parseExpr(v.dano)) { flash('Dano inválido. Use algo como 1d8+2.'); return false; }
      const data = { name: v.name, dano: v.dano.toLowerCase().replace(/\s+/g, ''), custo: int(v.custo, 0, 0, 99), item: v.item, desc: v.desc };
      if (isNew) s.abilities.push({ id: uid(), ...data });
      else Object.assign(a, data);
      save(); render();
    },
  });
}
H['ability-add'] = () => {
  if (cur().abilities.filter(a => !a.fixed).length >= LIMITS.abilities) { flash(`Limite de ${LIMITS.abilities} habilidades (as de Descrição não contam).`); return; }
  abilityForm();
};
H['ability-edit'] = el => abilityForm(cur().abilities.find(a => a.id === el.dataset.id));
H['ability-del'] = el => {
  const s = cur(), a = s.abilities.find(x => x.id === el.dataset.id);
  confirmBox(`Excluir "${a.name}"?`, () => { s.abilities = s.abilities.filter(x => x !== a); save(); render(); }, 'Excluir');
};
H['ability-use'] = el => useAbility(el.dataset.id);

/* --- armas --- */
function weaponForm(w) {
  const s = cur(), isNew = !w;
  w = w || { name: '', cat: 1, type: 'corpo', dano: '', skill: 'auto', desc: '' };
  formModal({
    title: isNew ? 'Nova arma' : 'Editar arma',
    fields: [
      { k: 'name', label: 'Nome', value: w.name, req: true },
      [{ k: 'cat', label: 'Categoria', type: 'select', value: w.cat, options: ROMAN.map((r, i) => [i + 1, r]) },
       { k: 'type', label: 'Tipo', type: 'select', value: w.type, options: WEAPON_TYPES.map(t => [t.id, t.name]) }],
      { k: 'dano', label: 'Dano da arma', value: w.dano, ph: '1d6', hint: 'Somado ao dado de treino da perícia escolhida.' },
      { k: 'skill', label: 'Perícia somada ao dano', type: 'select', value: w.skill,
        options: [['auto', 'Automática (pelo tipo da arma)'], ['none', 'Nenhuma'], ...SKILLS.map(k => [k.id, k.name])] },
      { k: 'desc', label: 'Notas', type: 'textarea', value: w.desc, rows: 3 },
    ],
    onSubmit: v => {
      if (!v.name) return false;
      if (v.dano && !parseExpr(v.dano)) { flash('Dano inválido. Use algo como 1d6+1.'); return false; }
      const data = { name: v.name, cat: int(v.cat, 1, 1, 10), type: v.type, dano: v.dano.toLowerCase().replace(/\s+/g, ''), skill: v.skill, desc: v.desc };
      if (isNew) s.weapons.push({ id: uid(), ...data }); else Object.assign(w, data);
      save(); render();
    },
  });
}
H['weapon-add'] = () => {
  if (cur().weapons.length >= LIMITS.weapons) { flash(`Limite de ${LIMITS.weapons} armas.`); return; }
  weaponForm();
};
H['weapon-edit'] = el => weaponForm(cur().weapons.find(w => w.id === el.dataset.id));
H['weapon-del'] = el => {
  const s = cur(), w = s.weapons.find(x => x.id === el.dataset.id);
  confirmBox(`Excluir "${w.name}"?`, () => { s.weapons = s.weapons.filter(x => x !== w); save(); render(); }, 'Excluir');
};
H['weapon-attack'] = el => weaponAttack(el.dataset.id);
H['weapon-damage'] = el => weaponDamage(el.dataset.id);

/* --- inventário --- */
const unitsOf = s => s.items.reduce((a, i) => a + i.qty, 0);
H['item-add'] = () => {
  const s = cur();
  if (unitsOf(s) >= LIMITS.items) { flash(`Inventário cheio (${LIMITS.items} itens).`); return; }
  formModal({
    title: 'Novo item',
    fields: [{ k: 'name', label: 'Nome', req: true, ph: 'Bilhete' }, { k: 'qty', label: 'Quantidade', type: 'number', value: 1, min: 1, max: 3 }],
    onSubmit: v => {
      if (!v.name) return false;
      const q = int(v.qty, 1, 1, 99);
      if (unitsOf(s) + q > LIMITS.items) { flash(`Só cabem mais ${LIMITS.items - unitsOf(s)} itens.`); return false; }
      const ex = s.items.find(i => i.name.toLowerCase() === v.name.toLowerCase());
      if (ex) ex.qty += q; else s.items.push({ id: uid(), name: v.name, qty: q });
      save(); render();
    },
  });
};
H['item-qty'] = el => {
  const s = cur(), i = s.items.find(x => x.id === el.dataset.id), d = Number(el.dataset.d);
  if (d > 0) { if (unitsOf(s) >= LIMITS.items) { flash(`Inventário cheio (${LIMITS.items} itens).`); return; } i.qty = Math.min(99, i.qty + 1); }
  else if (i.qty > 1) i.qty--;
  else { confirmBox(`Remover "${i.name}" do inventário?`, () => { s.items = s.items.filter(x => x !== i); save(); render(); }, 'Remover'); return; }
  save(); render();
};
H['item-del'] = el => { const s = cur(); s.items = s.items.filter(x => x.id !== el.dataset.id); save(); render(); };

/* --- abas --- */
H['tab'] = el => { ui.tab = el.dataset.id; saveUI(); render(); };
H['add-tab'] = () => {
  const s = cur();
  if (s.tabs.length >= 12) { flash('Limite de abas atingido.'); return; }
  formModal({ title: 'Nova aba', fields: [{ k: 'name', label: 'Nome da aba', req: true, ph: 'Anotações', max: 30 }], submit: 'Criar',
    onSubmit: v => { if (!v.name) return false; const t = { id: uid(), name: v.name, text: '' }; s.tabs.push(t); ui.tab = t.id; saveUI(); save(); render(); } });
};
H['tab-rename'] = el => {
  const t = cur().tabs.find(x => x.id === el.dataset.id);
  formModal({ title: 'Renomear aba', fields: [{ k: 'name', label: 'Nome', value: t.name, req: true, max: 30 }],
    onSubmit: v => { if (!v.name) return false; t.name = v.name; save(); render(); } });
};
H['tab-del'] = el => {
  const s = cur(), t = s.tabs.find(x => x.id === el.dataset.id);
  confirmBox(`Excluir a aba "${t.name}" e todo o texto dela?`, () => { s.tabs = s.tabs.filter(x => x !== t); ui.tab = 'habilidades'; saveUI(); save(); render(); }, 'Excluir');
};

/* --- dados livres / histórico / config --- */
H['dice'] = () => {
  openModal(`<h2>Rolar dados</h2>
    <div class="row2">
      <div class="field"><label for="dN">Quantidade</label><input id="dN" type="number" inputmode="numeric" min="1" max="20" value="1"></div>
      <div class="field"><label for="dM">Modificador</label><input id="dM" type="number" inputmode="numeric" min="-99" max="99" value="0"></div>
    </div>
    <div class="dice-grid">${[4, 6, 8, 10, 12, 20, 100].map(d => `<button data-action="free-roll" data-d="${d}">d${d}</button>`).join('')}</div>
    <div class="dice-out" id="dOut">Escolha um dado</div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button></div>`);
};
H['free-roll'] = el => {
  const n = int($('#dN').value, 1, 1, 20), m = int($('#dM').value, 0, -99, 99), d = Number(el.dataset.d);
  const r = rollN(n, d), sum = r.reduce((a, b) => a + b, 0), total = sum + m;
  const detail = `${n}d${d} [${r.join(', ')}]${m ? ' ' + signed(m) : ''}`;
  $('#dOut').innerHTML = `<div><b>${total}</b><small>${esc(detail)}</small></div>`;
  const s = cur(); s.history.unshift({ t: Date.now(), title: 'Dados livres', total: String(total), detail }); s.history.length = Math.min(s.history.length, LIMITS.history); save();
};
H['history'] = () => {
  const s = cur();
  const li = s.history.map(h => `<li><div class="h1"><b>${esc(h.title)}</b><span class="tot">${esc(h.total)}</span></div>
    <small>${new Date(h.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(h.detail)}</small></li>`).join('');
  openModal(`<h2>Histórico de rolagens</h2>${li ? `<ul class="hist">${li}</ul>` : '<p>Nenhuma rolagem ainda.</p>'}
    <div class="actions">${li ? '<button class="btn danger" data-action="clear-history">Limpar</button>' : ''}<button class="btn ghost" data-action="close-modal">Fechar</button></div>`);
};
H['clear-history'] = () => { cur().history = []; save(); closeModal(); flash('Histórico limpo'); };

H['settings'] = () => {
  openModal(`<h2>Configurações</h2>
    <p>As fichas ficam salvas só neste navegador. Faça backup de vez em quando para não perdê-las ao limpar os dados do site.</p>
    <div class="menu-list">
      <button class="btn ghost" data-action="share" data-id="${db.current}">${I.share} Compartilhar esta ficha por link</button>
      <button class="btn ghost" data-action="sheet-export" data-id="${db.current}">${I.download} Exportar esta ficha (.json)</button>
      <button class="btn ghost" data-action="export-all">${I.download} Backup de todas as fichas</button>
      <button class="btn ghost" data-action="import">${I.plus} Importar ficha ou backup</button>
      <button class="btn ghost" data-action="reference">Regras rápidas</button>
      <button class="btn danger" data-action="reset-all">${I.trash} Apagar todas as fichas</button>
    </div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button></div>`);
};
H['reference'] = () => {
  openModal(`<div class="ref"><h2>Regras rápidas</h2>
    <h3>Teste de perícia</h3><dd>Rolagem do dado de treino + valor do atributo correspondente (+ bônus, se houver). Treino: d4 destreinado · d8 treinado · d10 veterano · d12 mestre.</dd>
    <h3>Descrições</h3><dl>${Object.values(DESCS).map(d => `<dt>${d.name}</dt><dd>${esc(d.text)}${d.ability ? ` <i>(${esc(d.ability.name)})</i>` : ''}</dd>`).join('')}</dl>
    <h3>Perícias</h3><dl>${SKILLS.map(k => `<dt>${k.name} <small>(${ATTR_NAME[k.attr]})</small></dt><dd>${esc(k.desc)}</dd>`).join('')}</dl>
    <h3>Atalhos de teclado (PC)</h3><dd>1–5 trocam de seção · E modo de edição · D rolar dados · H histórico · M minhas fichas · Esc fecha janelas.</dd>
    <h3>Limites</h3><dd>${LIMITS.abilities} habilidades (as de Descrição não contam) · ${LIMITS.weapons} armas · ${LIMITS.items} itens no inventário.</dd>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button></div></div>`);
};
H['reset-all'] = () => confirmBox('Apagar TODAS as fichas deste navegador? Isso não pode ser desfeito.', () => {
  const s = blankSheet(); db = { order: [s.id], sheets: { [s.id]: s }, current: s.id }; ui.edit = true; ui.page = 'ficha'; save(); saveUI(); closeModal(); render(); flash('Tudo apagado');
}, 'Apagar tudo');

/* --- portrait --- */
H['pt-adj'] = el => {
  const s = cur(), k = el.dataset.k, d = Number(el.dataset.d);
  if (k === 'pv') s.pv = clamp(s.pv + d, 0, 999999);
  else if (k === 'san') s.san = clamp(s.san + d, 0, s.sanMax);
  else if (k === 'pa') s.pa = clamp(s.pa + d, 0, 999);
  save(); render();
};
H['pt-img'] = () => $('#filePortrait').click();
H['pt-img-clear'] = () => { cur().portrait.img = null; save(); render(); };
$('#filePortrait').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
    cur().portrait.img = c.toDataURL('image/jpeg', 0.88); URL.revokeObjectURL(url); save(); render();
  };
  img.onerror = () => { URL.revokeObjectURL(url); flash('Não consegui ler essa imagem.'); };
  img.src = url;
});
const baseURL = () => location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
const portraitURL = s => `${baseURL()}portrait.html?id=${encodeURIComponent(s.id)}&bg=${ui.ptbg}`;
H['pt-open'] = () => {
  const w = window.open(portraitURL(cur()), 'oblivion-portrait', 'width=1480,height=851');
  if (!w) flash('O navegador bloqueou a janela. Permita pop-ups para este site.');
};
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* tenta o método antigo */ }
  try {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  } catch (e) { return false; }
}
function showText(title, text) {
  openModal(`<h2>${esc(title)}</h2><div class="field"><textarea readonly rows="6" id="txtOut" style="font-family:var(--mono);font-size:.8rem">${esc(text)}</textarea></div><div class="actions"><button class="btn" data-action="close-modal">Fechar</button></div>`);
  setTimeout(() => { const t = $('#txtOut'); if (t) { t.focus(); t.select(); } }, 30);
}
H['pt-copy'] = async () => {
  const s = cur();
  const lite = { kind: s.kind, name: s.name, codename: s.codename, avatar: s.avatar, pa: s.pa, pv: s.pv, san: s.san, sanMax: s.sanMax, portrait: s.portrait };
  const url = portraitURL(s) + '#s=' + await OBL_SHARE.encode({ sheet: lite });
  if (await copyText(url)) flash('Link do portrait copiado'); else showText('Link do portrait', url);
};

/* --- compartilhar por link --- */
H['share'] = el => {
  const s = db.sheets[el.dataset.id || db.current];
  openModal(`<h2>Compartilhar ficha</h2>
    <p>Gera um link com os dados de <b>${esc(s.name || 'ficha sem nome')}</b>. Quem abrir o link pode adicionar uma cópia às próprias fichas. Nada vai para servidor nenhum: os dados viajam dentro do link.</p>
    <label class="chk"><input type="checkbox" id="shImg"> Incluir imagens (deixa o link bem maior)</label>
    <div class="field"><label for="shUrl">Link</label><textarea id="shUrl" readonly rows="4" style="font-family:var(--mono);font-size:.78rem;word-break:break-all">Gerando…</textarea><span class="hint" id="shInfo"></span></div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Fechar</button>${navigator.share ? '<button class="btn ghost" id="shNative">Compartilhar…</button>' : ''}<button class="btn" id="shCopy">Copiar link</button></div>`);
  let token = 0, url = '';
  const gen = async () => {
    const t = ++token, withImg = $('#shImg').checked;
    const copy = JSON.parse(JSON.stringify(s)); copy.history = [];
    if (!withImg) { copy.avatar = null; copy.portrait.img = null; }
    const code = await OBL_SHARE.encode({ app: 'protocolo-oblivion', kind: 'sheet', version: 1, sheet: copy });
    if (t !== token || !$('#shUrl')) return;
    url = baseURL() + '#share=' + code;
    $('#shUrl').value = url;
    $('#shInfo').textContent = `${url.length.toLocaleString('pt-BR')} caracteres` + (url.length > 8000 ? ' — link longo: alguns apps podem cortá-lo. Se der problema, use “Exportar (.json)”.' : '');
  };
  $('#shImg').addEventListener('change', gen);
  $('#shCopy').addEventListener('click', async () => { if (await copyText(url)) flash('Link copiado'); else { $('#shUrl').select(); flash('Selecione e copie o link manualmente.'); } });
  const nat = $('#shNative'); if (nat) nat.addEventListener('click', () => navigator.share({ title: s.name || 'Ficha', url }).catch(() => {}));
  gen();
};
async function checkShareHash() {
  const m = /^#share=(.+)$/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', location.href.split('#')[0]);
  try {
    const o = await OBL_SHARE.decode(m[1]), raw = o && (o.sheet || o);
    if (!raw || typeof raw !== 'object' || (!raw.skills && !raw.attrs)) throw new Error('formato');
    const n = normalizeSheet(raw);
    openModal(`<h2>Ficha compartilhada</h2><p>Adicionar <b>${esc(n.name || 'ficha sem nome')}</b> (${n.kind === 'ameaca' ? 'Ameaça' : 'Personagem'}) às suas fichas neste navegador?</p>
      <div class="actions"><button class="btn ghost" data-action="close-modal">Cancelar</button><button class="btn" id="shAdd">Adicionar</button></div>`);
    $('#shAdd').addEventListener('click', () => {
      n.id = uid(); db.sheets[n.id] = n; db.order.push(n.id); db.current = n.id;
      ui.page = 'ficha'; ui.edit = false; save(); saveUI(); closeModal(); render(); flash('Ficha adicionada');
    });
  } catch (e) { flash(e.message === 'sem-suporte' ? 'Este navegador não consegue abrir links compactados. Atualize o navegador.' : 'Link inválido ou incompleto.'); }
}
window.addEventListener('hashchange', checkShareHash);

/* --- gaveta de fichas --- */
const drawer = $('#drawer');
function drawerHTML() {
  const items = db.order.map(id => {
    const s = db.sheets[id], d = DESCS[s.desc], th = s.kind === 'ameaca';
    return `<div class="sheet-item ${id === db.current ? 'cur' : ''} ${th ? 'threat' : ''}">
      <button class="open" data-action="sheet-open" data-id="${id}"><img src="${esc(s.avatar || AVATAR)}" alt=""><span class="t"><b>${esc(s.name || (th ? 'Ameaça sem nome' : 'Sem nome'))}</b><small>${th ? 'Ameaça Nº ' + pad4(s.num) + (s.category ? ' · ' + esc(s.category) : '') : (d ? d.name : 'Sem descrição') + (s.occupation ? ' · ' + esc(s.occupation) : '')}</small></span></button>
      <span class="acts">
        <button data-action="share" data-id="${id}" aria-label="Compartilhar por link">${I.share}</button>
        <button data-action="sheet-dup" data-id="${id}" aria-label="Duplicar">${I.copy}</button>
        <button data-action="sheet-export" data-id="${id}" aria-label="Exportar">${I.download}</button>
        <button data-action="sheet-del" data-id="${id}" aria-label="Excluir">${I.trash}</button>
      </span></div>`;
  }).join('');
  return `<div class="dr-head"><h2>Minhas fichas</h2><button class="icon-btn" data-action="close-drawer" aria-label="Fechar">${I.close}</button></div>
    <div class="dr-list">${items}</div>
    <div class="dr-foot"><button class="btn" data-action="sheet-new">${I.plus} Nova ficha</button><button class="btn ghost" data-action="import">Importar</button></div>`;
}
const drawerOpen = () => drawer.classList.contains('open');
function paintDrawer() { $('#drawerPanel').innerHTML = drawerHTML(); }
H['open-drawer'] = () => { paintDrawer(); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); };
H['close-drawer'] = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); };
H['sheet-open'] = el => { db.current = el.dataset.id; save(); H['close-drawer'](); render(); };
H['sheet-new'] = () => {
  openModal(`<h2>Nova ficha</h2><div class="pick">
    <button type="button" data-action="sheet-create" data-kind="jogador"><b>Personagem</b><span>Ficha de agente (jogador).</span></button>
    <button type="button" data-action="sheet-create" data-kind="ameaca"><b>Ameaça</b><span>Registro de ameaça da Oblivius Veritas.</span></button></div>
    <div class="actions"><button class="btn ghost" data-action="close-modal">Cancelar</button></div>`);
};
H['sheet-create'] = el => {
  const s = blankSheet(el.dataset.kind === 'ameaca' ? 'ameaca' : 'jogador');
  if (s.kind === 'ameaca') s.num = nextThreatNum();
  db.sheets[s.id] = s; db.order.push(s.id); db.current = s.id;
  ui.edit = true; ui.page = 'ficha'; saveUI(); save(); closeModal(); H['close-drawer'](); render();
};
H['sheet-dup'] = el => {
  const src = db.sheets[el.dataset.id], c = normalizeSheet(JSON.parse(JSON.stringify(src)));
  c.id = uid(); c.name = ((src.name ? src.name + ' ' : '') + '(cópia)').slice(0, 60); c.history = [];
  if (c.kind === 'ameaca') c.num = nextThreatNum();
  db.sheets[c.id] = c; db.order.splice(db.order.indexOf(src.id) + 1, 0, c.id); save(); paintDrawer(); flash('Ficha duplicada');
};
H['sheet-del'] = el => {
  const id = el.dataset.id, s = db.sheets[id];
  confirmBox(`Excluir a ficha "${s.name}"? Isso não pode ser desfeito (exporte antes, se quiser guardar).`, () => {
    delete db.sheets[id]; db.order = db.order.filter(x => x !== id);
    if (!db.order.length) { const n = blankSheet(); db.sheets[n.id] = n; db.order = [n.id]; ui.edit = true; }
    if (db.current === id) db.current = db.order[0];
    save(); saveUI(); paintDrawer(); render();
  }, 'Excluir');
};

/* --- import/export --- */
const fileSlug = s => (s.name || 'ficha').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'ficha';
function download(name, obj) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
H['sheet-export'] = el => {
  const s = db.sheets[el.dataset.id];
  download(`oblivion-${fileSlug(s)}.json`, { app: 'protocolo-oblivion', kind: 'sheet', version: 1, sheet: s });
};
H['export-all'] = () => download('oblivion-backup.json', { app: 'protocolo-oblivion', kind: 'backup', version: 1, sheets: db.order.map(id => db.sheets[id]) });
H['import'] = () => $('#fileImport').click();
$('#fileImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const raw = Array.isArray(data.sheets) ? data.sheets : data.sheet ? [data.sheet] : data.attrs || data.skills ? [data] : null;
    if (!raw || !raw.length) throw new Error('formato');
    let last;
    raw.slice(0, 100).forEach(r => { const n = normalizeSheet(r); n.id = uid(); db.sheets[n.id] = n; db.order.push(n.id); last = n.id; });
    db.current = last; save(); render(); if (drawerOpen()) paintDrawer(); closeModal();
    flash(`${raw.length} ficha(s) importada(s)`);
  } catch (err) { flash('Arquivo inválido. Use um .json exportado por esta ficha.'); }
});

/* --- avatar --- */
$('#fileAvatar').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const m = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
    cur().avatar = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url); save(); render();
  };
  img.onerror = () => { URL.revokeObjectURL(url); flash('Não consegui ler essa imagem.'); };
  img.src = url;
});

/* =====================================================================
   EVENTOS
   ===================================================================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = H[el.dataset.action];
  if (fn) fn(el, e);
});
document.addEventListener('change', e => {
  const t = e.target, k = t.dataset && t.dataset.input;
  if (k === 'ptc') { cur().portrait[t.dataset.k] = t.checked; save(); refreshPortrait(); return; }
  if (k === 'ptbg') { ui.ptbg = t.value; saveUI(); return; }
  if (e.target.dataset && e.target.dataset.input === 'attr') { const v = e.target.value === '' ? 0 : int(e.target.value, 0, 0, 30); cur().attrs[e.target.dataset.k] = v; save(); render(); } });
document.addEventListener('keydown', e => {
  const t = e.target, typing = t && t.matches && t.matches('input,textarea,select,[contenteditable]');
  if (!typing && !modalRoot.firstChild && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const pages = pagesFor(cur()).map(p => p[0]);
    const k = e.key.toLowerCase();
    if (/^[1-5]$/.test(k) && pages[+k - 1]) { ui.page = pages[+k - 1]; saveUI(); render(); }
    else if (k === 'e') H['toggle-edit']();
    else if (k === 'd') H['dice']();
    else if (k === 'h') H['history']();
    else if (k === 'm') H['open-drawer']();
  }
  if (e.key === 'Escape') { if (modalRoot.firstChild) closeModal(); else if (drawerOpen()) H['close-drawer'](); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.skill')) { e.preventDefault(); rollSkill(e.target.dataset.id); }
});
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset && el.dataset.input; if (!k) return;
  const s = cur();
  if (k === 'name') { s.name = el.value.slice(0, 60); document.title = `${s.name || 'Ficha'} — Protocolo: Oblivion`; }
  else if (k === 'attr') { const v = el.value === '' ? null : int(el.value, 0, 0, 30); if (v === null) return; s.attrs[el.dataset.k] = v; }
  else if (k === 'field' && s.kind === 'ameaca') {
    const f = el.dataset.k;
    if (THREAT_FIELDS.includes(f)) s[f] = el.value.slice(0, f === 'description' || f === 'behavior' ? 5000 : 80);
    if (f === 'name') { const t = $('#dTitle'); if (t) t.textContent = s.name || 'Nome da ameaça'; document.title = `${s.name || 'Ameaça'} — Protocolo: Oblivion`; }
    if (el.tagName === 'TEXTAREA') autosize(el);
  }
  else if (k === 'ptf') {
    const f = el.dataset.k;
    if (f === 'pvRef') s.portrait.pvRef = el.value === '' ? 17 : int(el.value, 17, 0, 999999);
    else s.portrait[f] = el.value.slice(0, f === 'first' ? 40 : 60);
    refreshPortrait();
  }
  else if (k === 'rec' && s.rec) { if (REC_KEYS.includes(el.dataset.k)) s.rec[el.dataset.k] = el.value.slice(0, 5000); autosize(el); }
  else if (k === 'num') { const n = Math.trunc(Number(el.value)); if (Number.isFinite(n) && n >= 1 && n <= 9999) s.num = n; }
  else if (k === 'occupation') s.occupation = el.value.slice(0, 60);
  else if (k === 'tabtext') { const t = s.tabs.find(x => x.id === el.dataset.id); if (t) t.text = el.value.slice(0, 20000); }
  save();
});

/* =====================================================================
   INÍCIO
   ===================================================================== */
H['questionario'] = () => window.OBL_Q.open();
window.OBL_APP = { DESCS, ATTRS, SKILLS, cur, flash,
  update(id, fn) { const s = db.sheets[id]; if (!s) return; fn(s); syncFixed(s); save(); render(); } };

$('#btnMenu').innerHTML = I.menu;
$('#icoSwap').innerHTML = I.swap;
$('#btnDice').innerHTML = I.d12;
$('#btnGear').innerHTML = I.gear;
$('#btnClock').innerHTML = I.clock;
render();
checkShareHash();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
