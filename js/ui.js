// Affichage tête haute et panneaux.
import { LITE } from './device.js';
import { S, PRODUCTS, GEAR, ROOMS, WALLS, FLOORS, CHAIRS, SKILLS, MAXRANK, xpNeed, euro, hhmm, spend, save, tier, rent, wages, AD, coursePrice, SUPPLIES, GOODIES, SLOTS, needs, lacks, credit, slotFree, ambiance, flair } from './state.js';
import { DESIGNS, STYLES, needlesOf, thumb } from './designs.js';
import { EXIG, TOL, BUDGET, accepts, candidates, hire } from './clients.js';
import { img, portrait } from './icons.js';
import { sfx } from './audio.js';

export const $ = id => document.getElementById(id);
const panel = $('panel'), card = $('card');
let onClose = null;
export const panelOpen = () => !panel.hidden;

/** Ouvre un panneau ; les boutons portent data-a="action". */
export function open(html, actions = {}, closable = true, closed = null, wide = false) {
  const keep = card.querySelector('.body')?.scrollTop ?? 0, same = !panel.hidden;
  card.innerHTML = (closable ? '<button class="x" data-a="close" aria-label="Fermer">✕</button>' : '') + html; card.className = wide ? 'wide' : '';
  panel.hidden = false; card.scrollTop = 0; onClose = closed; if (same && card.querySelector('.body')) card.querySelector('.body').scrollTop = keep;
  card.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    sfx('tap'); if (b.dataset.a === 'close') return close(); actions[b.dataset.a]?.(b.dataset.v, b);
  };
}
export function close() { panel.hidden = true; card.innerHTML = ''; const f = onClose; onClose = null; f?.(); }

let toastT;
export function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2800); }
export const fade = fn => { $('fade').classList.add('on'); setTimeout(() => { fn(); $('fade').classList.remove('on'); }, 300); };
export const starStr = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const dots = (n, m = 5) => `<span class="dots">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const faces = new Map(), face = look => { const k = JSON.stringify(look); if (!faces.has(k)) { if (faces.size > 40) faces.clear(); faces.set(k, portrait(look)); } return faces.get(k); };

const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
let stockKey = '';
export function hud(goal) {
  set('money', euro(S.money)); set('day', `Jour ${S.day}`); set('clock', hhmm(S.clock)); set('level', `Niv. ${S.level}`);
  $('xp').style.width = `${(S.xp / xpNeed(S.level)) * 100}%`; set('rep', starStr(Math.max(1, Math.round(S.rep / 20)))); set('goal', goal);
  const k = [S.tray, S.stock].map(o => Object.values(o).join()).join('/'); if (k !== stockKey) { stockKey = k; $('stock').innerHTML = '<em>Desserte</em><em>Réserve</em>' + SUPPLIES.map(p => `<span class="${S.tray[p] < 1 ? 'low' : ''}">${img(p)}<b>${S.tray[p]}</b></span><i class="${S.stock[p] < 3 ? 'low' : ''}">${S.stock[p]}</i>`).join(''); }
}

/** Commande d'un client. */
export function orderPanel(c, { accept, refuse, give }, helper) {
  const o = c.order, opts = o.redo ? [['Retouche offerte', 0]] : [['Ami', 0.8], ['Normal', 1], ['Élevé', 1.25], ['Luxe', 1.5]].map(([n, k]) => [n, Math.round((o.price * k) / 5) * 5]);
  let sel = o.redo ? 0 : 1; const hole = o.kind === 'pierce', st = STYLES[o.design.style] ?? { name: 'Piercing' }, need = needs(o), miss = lacks(o), out = lacks(o, S.stock), names = l => l.map(k => PRODUCTS[k].name.toLowerCase()).join(', ');
  const mood = p => { const a = accepts(c, p); return a > 0.85 ? ['ok', 'Ça lui va'] : a > 0.35 ? ['mid', 'Ça hésite'] : ['no', 'Trop cher']; };
  const draw = () => open(`<div class="who"><img src="${face(c.p.look)}" alt=""><div><h2>${c.name}${o.redo ? '<em>Retouche</em>' : c.reg ? `<em>Habitué·e, ${c.reg.visits} visite${c.reg.visits > 1 ? 's' : ''}</em>` : ''}</h2><p>« ${o.phrase} »</p></div></div>
    <div class="order"><div class="flash"><img src="${thumb(o.design)}" alt=""><b>${o.design.name}</b><small>${st.name}</small>${hole ? '' : dots(o.design.diff)}</div><div>
    <dl class="facts"><dt>Où</dt><dd>${o.spot.name}${o.at[0] ? ', ' + o.at[0] : ''}</dd>${hole ? '<dt>Bijou</dt><dd>Titane stérile</dd><dt>Séance</dt><dd>Rapide, un seul geste</dd>' : `<dt>Taille</dt><dd>${o.size.name}</dd><dt>Cartouches</dt><dd>${needlesOf(o.design)}${o.design.fills.length ? ' et magnum' : ''}</dd>`}<dt>Budget</dt><dd>${BUDGET(o.wealth)}</dd><dt>Exigence</dt><dd>${EXIG[o.exig]}</dd><dt>Douleur</dt><dd>${TOL(o.tol)}</dd></dl>
    <div class="need">${need.map(k => `<span class="${S.tray[k] < 1 ? 'no' : ''}" title="${PRODUCTS[k].name}">${img(k)}</span>`).join('')}</div>
    <div class="prices">${opts.map(([n, p], i) => `<button data-a="price" data-v="${i}" class="${i === sel ? 'on' : ''}"><small>${n}</small><b>${p} €</b>${o.redo ? '' : `<i class="${mood(p)[0]}">${mood(p)[1]}</i>`}</button>`).join('')}</div></div></div>
    ${o.redo ? '<p class="hint">Le premier essai était décevant. Une belle retouche rachète ta réputation.</p>' : ''}${miss.length ? `<p class="warn">À poser sur la desserte avant de commencer : ${names(miss)}.</p>` : ''}
    <div class="btns"><button class="btn" data-a="ok" ${helper.busy ? 'disabled' : ''}>${helper.busy ? 'Ton fauteuil est pris' : 'Je m\'en occupe'}</button>${helper.free ? `<button class="btn alt" data-a="give" ${out.length ? 'disabled' : ''}>${out.length ? 'Réserve trop vide pour ' : 'Confier à '}${helper.free.t.name}</button>` : ''}<button class="btn ghost" data-a="no">Refuser</button></div>`,
  { price: v => { sel = +v; draw(); }, ok: () => { close(); accept(opts[sel][1]); }, give: () => { close(); give(opts[sel][1]); }, no: () => { close(); refuse(); } });
  draw();
}

/* ---------- Goodies ---------- */
const KIND = { sol: 'À poser au sol', mur: 'À accrocher au mur', plafond: 'À suspendre', table: 'À poser sur un meuble' };
const placed = k => Object.keys(S.place).find(id => S.place[id] === k);
/** Contenu d'un emplacement : poser un goodie possédé, en acheter un, ou ranger. */
export function slotPanel(id, refit) {
  const s = SLOTS.find(q => q.id === id), cur = S.place[id], list = Object.entries(GOODIES).filter(([, g]) => g.kind === s.kind), done = () => { save(); refit(); slotPanel(id, refit); };
  open(`<h2>${s.name}</h2><p>${KIND[s.kind]}. Ambiance du salon : <b>${ambiance()}</b></p><div class="goods">${list.map(([k, g]) => { const at = placed(k), own = S.own[k]; return `<button data-a="${own ? 'put' : 'buy'}" data-v="${k}" class="${cur === k ? 'on' : ''}" ${!own && S.money < g.price ? 'disabled' : ''}>${img(k)}<b>${g.name}</b><small>${cur === k ? 'Ici' : own ? (at ? 'Déplacer ici' : 'Poser') : `${g.price} €, ambiance +${g.amb}`}</small></button>`; }).join('')}</div><div class="btns">${cur ? '<button class="btn ghost" data-a="off">Ranger ce goodie</button>' : ''}<button class="btn" data-a="close">Terminé</button></div>`, {
    put: k => { const at = placed(k); if (at) delete S.place[at]; S.place[id] = k; sfx('drop'); done(); }, buy: k => { if (spend(GOODIES[k].price)) { S.own[k] = 1; S.place[id] = k; sfx('coin'); done(); } }, off: () => { delete S.place[id]; done(); },
  }, true, null, true); card.classList.add('auto');
}
/** Plan du salon vu de dessus, avec les emplacements. */
function planSvg() {
  const zb = ROOMS[S.room].back, X = x => (x + 5) * 10, Z = z => (z - zb) * 10, D = (4 - zb) * 10, r = (x, z, w, d, c = 'f') => `<rect class="${c}" x="${X(x - w / 2)}" y="${Z(z - d / 2)}" width="${w * 10}" height="${d * 10}" rx="1.5"/>`;
  return `<svg class="plan" viewBox="-3 -3 106 ${D + 6}" role="img" aria-label="Plan du salon"><rect class="r" x="0" y="0" width="100" height="${D}" rx="2"/>${r(2.65, 1, 0.9, 2.3)}${r(-2.55, 3.35, 2.9, 0.8)}${r(-2.6, 1.55, 0.8, 0.8)}${r(-3.1, -1.75, 0.9, 1.8, 'c')}${r(4.72, -3, 0.5, 1.8)}${r(4.72, -1, 0.5, 1.6)}<line class="d" x1="${X(-0.6)}" x2="${X(0.6)}" y1="${D}" y2="${D}"/>${SLOTS.filter(s => (s.room ?? 0) <= S.room).map(s => { const x = X(s.x), y = Z(s.bz === undefined ? s.z : zb + s.bz), g = S.place[s.id], q = Math.max(4, Math.min(96, x)), w = Math.max(4, Math.min(D - 4, y)); return `<g data-a="slot" data-v="${s.id}" class="s ${s.kind} ${g ? 'on' : ''}"><circle cx="${q}" cy="${w}" r="6.5" class="h"/>${s.kind === 'mur' ? `<rect x="${q - 3}" y="${w - 3}" width="6" height="6" rx="1"/>` : s.kind === 'plafond' ? `<path d="M${q} ${w - 4}L${q + 4} ${w + 3}H${q - 4}Z"/>` : `<circle cx="${q}" cy="${w}" r="${s.kind === 'table' ? 2.2 : 3.6}"/>`}</g>`; }).join('')}</svg>`;
}
/** Nom du salon. */
export function namePanel(done) {
  open(`<h2>Le nom de ton salon</h2><p>Il s'affiche sur l'enseigne et sur la vitrine.</p><input id="nameIn" maxlength="24" value="" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"><div class="chips">${['La Crypte', 'Encre & Os', 'Le Corbeau Noir', 'Sang d\'Encre', 'Minuit Tattoo'].map(n => `<button data-a="pick">${n}</button>`).join('')}</div><div class="btns"><button class="btn" data-a="ok">Accrocher l'enseigne</button><button class="btn ghost" data-a="close">Annuler</button></div>`, {
    pick: (v, b) => { $('nameIn').value = b.textContent; }, ok: () => { const v = $('nameIn').value.replace(/[<>&"]/g, m => (m === '&' ? '&' : '')).trim(); if (v) S.name = v; close(); done(); },
  }); const i = $('nameIn'); i.value = S.name; i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') card.querySelector('[data-a=ok]').click(); }); i.focus();
}

const TABS = [['stock', 'Fournitures'], ['goods', 'Goodies'], ['deco', 'Décor'], ['gear', 'Matériel'], ['room', 'Local'], ['team', 'Équipe'], ['skill', 'Technique'], ['book', 'Flashs'], ['fans', 'Habitués'], ['news', 'Avis'], ['album', 'Book']];
/** Ordinateur : achats, salon, équipe, progression. */
export function shopPanel(tab, h) {
  const go = t => shopPanel(t, h), item = (pic, name, txt, btn) => `<div class="item"><span class="pic">${pic}</span><div><b>${name}</b><small>${txt}</small></div>${btn}</div>`, buy = (a, v, price, off, label) => `<button class="btn" data-a="${a}" data-v="${v}" ${off || S.money < price ? 'disabled' : ''}>${label ?? price + ' €'}</button>`;
  let b = '';
  if (tab === 'stock') b = ['pack', ...Object.keys(PRODUCTS).filter(k => k !== 'pack')].map(k => { const p = PRODUCTS[k]; return item(img(k), p.name, k === 'pack' ? 'Cinq de chaque consommable, prêt à ranger' : `Carton de ${p.qty}, ${p.use ?? `revente ${p.sell} € pièce`}<br><span class="${S.stock[k] < 3 && p.cap ? 'low' : ''}">Réserve ${S.stock[k]}</span>${p.cap ? `, desserte ${S.tray[k]}` : ''}`, k === 'pack' && credit() ? `<button class="btn alt" data-a="tick">À crédit</button>` : buy('buy', k, p.price)); }).join('');
  if (tab === 'goods') b = `<div class="gtop">${planSvg()}<div><p class="amb"><b>${ambiance()}</b> points d'ambiance</p><p>L'ambiance attire du monde, calme l'attente et gonfle les pourboires.</p><p>Achète un goodie : il se place au premier endroit libre. Touche un repère du plan pour le changer.</p><p class="leg"><i class="o"></i>sol <i class="q"></i>mur <i class="t"></i>plafond</p></div></div>${Object.keys(KIND).map(kd => `<h3>${KIND[kd]}</h3><div class="goods">${Object.entries(GOODIES).filter(([, g]) => g.kind === kd).map(([k, g]) => { const at = placed(k), own = S.own[k]; return `<button data-a="${own ? (at ? 'slot' : 'put') : 'good'}" data-v="${own && at ? at : k}" class="${at ? 'on' : ''}" ${!own && S.money < g.price ? 'disabled' : ''}>${img(k)}<b>${g.name}</b><small>${at ? SLOTS.find(q => q.id === at).name : own ? 'En réserve, poser' : `${g.price} €, ambiance +${g.amb}`}</small></button>`; }).join('')}</div>`).join('')}`;
  if (tab === 'gear') b = Object.entries(GEAR).map(([k, g]) => { const n = g.tiers[S.gear[k] + 1], cur = tier(k), ic = k === 'machine' || k === 'chaise' ? k + (S.gear[k] + (n ? 1 : 0)) : k; return item(img(ic), n ? n.label : cur.label, `${g.name}. ${n ? n.desc : 'Déjà au maximum.'}`, n ? buy('gear', k, n.price, S.level < n.level, S.level < n.level ? 'Niv. ' + n.level : null) : '<b class="own">✓</b>'); }).join('') + item(img('affiches'), 'Campagne d\'affiches', 'Trois personnes de plus entendent parler de toi. Une fois par jour.', buy('ad', 1, AD, S.ad === S.day, S.ad === S.day ? 'Fait' : null));
  if (tab === 'deco') { const row = (k, t, list, f) => `<h3>${t}</h3><div class="sw-row">${list.map((w, i) => `<button data-a="deco" data-v="${k},${i}" class="${S.style[k] === i ? 'on' : ''}" ${S.style[k] !== i && S.money < 60 ? 'disabled' : ''}><i style="background:${f(w)}"></i>${w.name}</button>`).join('')}</div>`; b = '<p>60 € par changement.</p>' + row('wall', 'Murs', WALLS, w => `radial-gradient(circle at 50% 24%,${w.fg} 12%,transparent 13%),linear-gradient(${w.up} 55%,${w.trim} 55% 62%,${w.low} 62%)`) + row('floor', 'Sol', FLOORS, f => (f.d ? `conic-gradient(${f.c} 25%,${f.d} 0 50%,${f.c} 0 75%,${f.d} 0) 0 0/28px 28px` : f.c)) + row('chair', 'Fauteuils', CHAIRS, c => c.c); }
  if (tab === 'room') b = ROOMS.map((r, i) => item(img('local' + i), r.name, `${r.desc} Loyer ${r.rent} € par jour.`, i === S.room ? '<b class="own">Ici</b>' : i < S.room ? '<b class="own">✓</b>' : i > S.room + 1 ? '<b class="own">Plus tard</b>' : buy('room', i, r.price, S.level < r.level, S.level < r.level ? 'Niv. ' + r.level : null))).join('');
  if (tab === 'team') { const max = ROOMS[S.room].posts, line = (t, k, mine) => item(`<img src="${face(t.look)}" alt="">`, t.name, `${STYLES[t.style].name}. Talent ${Math.round(t.skill * 100)}. ${t.wage} € par jour`, mine ? `<button class="btn ghost" data-a="fire" data-v="${k}">Renvoyer</button>` : `<button class="btn" data-a="hire" data-v="${k}" ${S.team.length >= max ? 'disabled' : ''}>Engager</button>`); b = `<h3>Ton équipe (${S.team.length}/${max})</h3>${S.team.map((t, i) => line(t, i, true)).join('') || `<p>${max ? 'Un employé prend seul les clients assis et te reverse 55 % du prix.' : 'Agrandis le local pour accueillir une équipe.'}</p>`}<h3>Candidatures du jour</h3>${candidates().map((t, i) => line(t, i, false)).join('')}`; }
  if (tab === 'skill') b = `<p>Points à répartir : <b>${S.pts}</b>. Tu en gagnes un à chaque niveau.</p>` + Object.entries(SKILLS).map(([k, s]) => item(img({ main: 'machine2', rythme: 'tracer', douceur: 'gants', charme: 'affiches' }[k]), s.name, s.desc + '<br>' + dots(S.skills[k], MAXRANK), S.skills[k] >= MAXRANK ? '<b class="own">✓</b>' : `<button class="btn" data-a="skill" data-v="${k}" ${S.pts ? '' : 'disabled'}>+1</button>`)).join('') + (Object.values(S.skills).reduce((a, n) => a + n, 0) + S.pts < MAXRANK * 4 ? item(img('machine1'), 'Stage chez un maître', 'Un point de technique de plus. Chaque stage coûte plus cher.', buy('course', 1, coursePrice())) : '');
  if (tab === 'book') b = `<div class="grid">${[...DESIGNS].sort((x, y) => x.level - y.level).map(d => `<div class="${d.level > S.level ? 'lock' : ''}"><img src="${thumb(d)}" alt="">${d.level > S.level ? 'Niveau ' + d.level : `<b>${d.name}</b>${dots(d.diff)}<small>${S.best[d.id] ? starStr(S.best[d.id]) : STYLES[d.style].name}</small>`}</div>`).join('')}</div>`;
  if (tab === 'fans') b = S.regulars.length ? S.regulars.map(r => item(`<img src="${face(r.look)}" alt="">`, r.name, `Aime le style ${STYLES[r.style].name}. ${r.visits} visite${r.visits > 1 ? 's' : ''}`, `<b class="own">${Math.round(r.sat * 100)} %</b>`)).join('') : '<p>Un client ravi revient, dépense plus et te recommande. Soigne tes premiers tatouages.</p>';
  if (tab === 'album') b = S.album.length ? `<div class="grid">${S.album.map(a => `<div><img src="${a.img}" alt=""><b>${a.who}</b><small>${starStr(a.stars)}</small></div>`).join('')}</div>` : '<p>Tes tatouages terminés apparaîtront ici.</p>';
  if (tab === 'news') { const n = S.reviews.length, m = n ? S.reviews.reduce((a, r) => a + r.stars, 0) / n : 0; b = n ? `<div class="avg"><b>${m.toFixed(1)}</b><div><span class="st">${starStr(Math.round(m))}</span><small>${n} avis récents. Série en cours : ${S.streak}${S.streak > 1 ? `, prix +${Math.round((flair() - 1) * 100)} %` : ''}</small></div></div>${S.shame ? '<p class="warn">Une mauvaise rumeur circule : les clients se font plus rares. Enchaîne les bons tatouages pour la faire taire.</p>' : ''}${S.reviews.map(r => `<div class="rev"><b>${r.who}</b><span class="st">${starStr(r.stars)}</span><p>${r.text}</p><small>Jour ${r.day}</small></div>`).join('')}` : '<p>Les avis de tes clients s\'afficheront ici après chaque tatouage.</p>'; }
  const refresh = () => { save(); go(tab); };
  open(`<div class="top"><h2>Le Corbeau, fournitures</h2><b class="cash">${euro(S.money)}</b></div><div class="tabs">${TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${n}${k === 'skill' && S.pts ? `<u>${S.pts}</u>` : ''}</button>`).join('')}</div><div class="body" data-tab="${tab}">${b}</div>`, {
    tab: t => { card.querySelector('.body').scrollTop = 0; go(t); },
    tick: () => { if (credit()) { spend(PRODUCTS.pack.price, true); h.order('pack'); refresh(); } }, buy: k => { if (spend(PRODUCTS[k].price)) { h.order(k); refresh(); } },
    gear: k => { const n = GEAR[k].tiers[S.gear[k] + 1]; if (spend(n.price)) { S.gear[k]++; h.refit(k); sfx('coin'); refresh(); } },
    deco: v => { const [k, i] = v.split(','); if (S.style[k] !== +i && spend(60)) { S.style[k] = +i; h.refit(); sfx('coin'); refresh(); } },
    good: k => { if (spend(GOODIES[k].price)) { S.own[k] = 1; const q = slotFree(GOODIES[k].kind); if (q) { S.place[q.id] = k; toast(`${GOODIES[k].name} : ${q.name.toLowerCase()}`); h.refit(); } else toast('Plus de place libre : touche un repère du plan pour échanger.'); sfx('coin'); refresh(); } },
    put: k => { const q = slotFree(GOODIES[k].kind); if (q) { S.place[q.id] = k; h.refit(); refresh(); } else toast('Plus de place libre : touche un repère du plan pour échanger.'); }, slot: id => slotPanel(id, h.refit),
    room: i => { if (spend(ROOMS[i].price)) { S.room = +i; h.refit(); sfx('level'); toast(`Bienvenue dans : ${ROOMS[i].name} !`); refresh(); } },
    hire: k => { if (hire(+k)) { h.staff(); sfx('coin'); refresh(); } }, fire: k => { if (h.fire(+k)) refresh(); },
    ad: () => { if (S.ad !== S.day && spend(AD)) { S.ad = S.day; S.buzz = Math.min(6, S.buzz + 3); sfx('coin'); refresh(); } }, course: () => { if (spend(coursePrice())) { S.courses++; S.pts++; sfx('level'); refresh(); } },
    skill: k => { if (S.pts > 0) { S.pts--; S.skills[k]++; sfx('level'); refresh(); } },
  }, true, null, true);
  card.querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export function resultPanel(c, r, photo, pay, tip, j, effects, next) {
  const rows = [['Pose du stencil', r.place], ['Précision', r.prec], ['Proportions', r.shape], ['Contours', r.cov], ['Régularité', r.reg], ...(r.fill === null ? [] : [['Remplissage', r.fill], ['Ombres et valeurs', r.even]]), ['Aiguille adaptée', r.match], ['Soin', r.care]].filter(q => q[1] !== undefined && q[1] !== null), low = [...rows].sort((a, b) => a[1] - b[1])[0];
  const tips = { 'Pose du stencil': 'cale la feuille sur le repère avant de coller', Précision: 'reste au plus près du tracé violet', Proportions: 'évite de décaler tout un segment', Contours: 'il reste des lignes sans encre', Régularité: 'garde la vitesse dans le vert', Remplissage: 'couvre tout sans dépasser', 'Ombres et valeurs': 'monte le dégradé en passes légères, foncé à la base et clair au bout', 'Aiguille adaptée': 'prends la cartouche qui correspond à chaque épaisseur de trait', Soin: r.drops ? 'essuie les gouttes avant de finir' : 'laisse souffler le client' };
  const say = ['', 'Euh… ça part au laser, ça ?', 'Bon, de loin ça passe.', 'Sympa, merci !', 'Super boulot, j\'adore !', 'Incroyable, c\'est parfait !'][r.stars], ti = ['', 'Raté', 'Décevant', 'Correct', 'Réussi', 'Chef-d\'œuvre'][r.stars];
  open(`<div class="order res s${r.stars}"><div class="pola big"><img src="${photo}" alt="Tatouage terminé"><span>${c.name}</span></div><div><h2>${ti}</h2><div class="stars">${starStr(r.stars)}</div><p>« ${say} »</p>
    <div class="score">${rows.map(([n, v]) => `<span>${n}</span><i class="bar"><i class="${v < 0.6 ? 'bad' : v < 0.8 ? 'mid' : ''}" style="width:${v * 100}%"></i></i><b>${Math.round(v * 100)}</b>`).join('')}</div>
    ${low[1] < 0.9 ? `<p class="hint">Pour progresser : ${tips[low[0]]}.</p>` : ''}
    <div class="row2"><span>Satisfaction</span><b>${Math.round(j.sat * 100)} %</b></div><div class="row2"><span>Payé, pourboire</span><b>${euro(pay)} + ${euro(tip)}</b></div></div></div>
    <ul class="fx">${(r.stars < 2 ? [['bad', 'Tatouage remboursé']] : r.stars === 2 ? [['mid', 'Payé à moitié prix']] : []).concat(effects, j.news ? [[j.sat > 0.6 ? 'ok' : 'bad', j.news]] : []).map(([k, t]) => `<li class="${k}">${t}</li>`).join('')}</ul>
    <div class="btns"><button class="btn" data-a="ok">Encaisser</button></div>`, { ok: () => { close(); next(); } }, false);
}

/** Bénéfices des derniers jours : barres au-dessus ou au-dessous de zéro, valeur du jour et du meilleur jour affichées. */
function bars(h) {
  const W = 330, H = 128, hi = Math.max(20, ...h.map(d => d.net)), lo = Math.min(0, ...h.map(d => d.net)), y = v => 18 + ((hi - v) / (hi - lo)) * (H - 40 - (lo < 0 ? 14 : 0)), n = Math.max(7, h.length), s = W / n, best = h.reduce((a, d, i) => (d.net > h[a].net ? i : a), 0);
  return `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bénéfice des ${h.length} derniers jours : ${h.map(d => `jour ${d.day}, ${d.net} euros`).join(' ; ')}">${h.map((d, i) => { const x = i * s + s / 2, w = Math.min(24, s - 6), a = y(Math.max(0, d.net)), b = y(Math.min(0, d.net)), t = Math.max(2, b - a), r = Math.min(4, t), up = d.net >= 0, last = i === h.length - 1; return `<g tabindex="0"><title>Jour ${d.day} : ${d.net} €, ${d.n} tatouage${d.n > 1 ? 's' : ''}</title><rect x="${i * s}" y="0" width="${s}" height="${H}" fill="transparent"/><path class="${up ? 'up' : 'dn'} ${last ? 'now' : ''}" d="${up ? `M${x - w / 2} ${a + t}V${a + r}q0 ${-r} ${r} ${-r}H${x + w / 2 - r}q${r} 0 ${r} ${r}V${a + t}Z` : `M${x - w / 2} ${a}V${a + t - r}q0 ${r} ${r} ${r}H${x + w / 2 - r}q${r} 0 ${r} ${-r}V${a}Z`}"/>${last || i === best ? `<text x="${x}" y="${up ? a - 5 : a + t + 12}">${d.net} €</text>` : ''}<text class="ax" x="${x}" y="${H - 3}">J${d.day}</text></g>`; }).join('')}<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
}
export function dayPanel(next) {
  const t = S.today, avg = t.tattoos ? t.stars / t.tattoos : 0, w = wages(), r = rent(), net = Math.round(t.income - t.spent - r - w), rec = S.hist.length > 1 && net > Math.max(...S.hist.slice(0, -1).map(d => d.net)), rv = S.reviews.filter(q => q.day === S.day).slice(0, 2);
  const say = !t.tattoos ? 'Une journée bien calme. Même les fantômes s\'ennuient.' : avg >= 4.5 ? 'Des mains d\'or. Toute la rue en parle.' : avg >= 3.5 ? 'Belle journée, le salon se fait un nom.' : avg >= 2.5 ? 'Honnête, mais tes lignes peuvent mieux faire.' : 'Une nuit de sommeil et on oublie tout ça.', cost = [['Pourboires', t.tips, 1], ['Tatouages, piercings, ventes', t.income - t.tips, 1], ['Achats', -t.spent], ['Loyer', -r], ...(w ? [['Salaires', -w]] : [])], mx = Math.max(1, ...cost.map(q => Math.abs(q[1])));
  open(`<div class="day"><header><small>${S.name}</small><h2>Fin du jour ${S.day}</h2><p>${say}</p></header>
    <div class="net ${net < 0 ? 'neg' : ''}"><small>Bénéfice du jour</small><b id="netN">${net} €</b><span>${rec ? 'Nouveau record !' : `Caisse : ${euro(S.money)}`}</span></div>
    <div class="tiles"><div>${img('machine' + S.gear.machine)}<b>${t.tattoos}</b><small>tatouage${t.tattoos > 1 ? 's' : ''}${t.by ? `, dont ${t.by} par l'équipe` : ''}${t.pierced ? `, ${t.pierced} piercing${t.pierced > 1 ? 's' : ''}` : ''}${t.sales ? `, ${t.sales} vente${t.sales > 1 ? 's' : ''}` : ''}</small></div><div><b class="st">${t.tattoos ? avg.toFixed(1) + ' ★' : '–'}</b><small>note moyenne${t.best ? `, meilleure ${t.best} ★` : ''}</small></div><div><b>${S.streak}</b><small>réussites d'affilée</small></div><div class="${t.lost ? 'bad' : ''}"><b>${t.lost}</b><small>client${t.lost > 1 ? 's' : ''} perdu${t.lost > 1 ? 's' : ''}</small></div></div>
    ${S.shots.length ? `<div class="polas">${S.shots.map((a, i) => `<div class="pola" style="--r:${((i * 37) % 9) - 4}deg"><img src="${a.img}" alt="${a.name ?? ''}"><span>${a.who}</span><i>${'★'.repeat(a.stars)}</i></div>`).join('')}</div>` : ''}
    <div class="cols"><section><h3>Les comptes</h3>${cost.map(([n, v, up]) => `<div class="cost"><span>${n}</span><i><i class="${up ? 'up' : 'dn'}" style="width:${(Math.abs(v) / mx) * 100}%"></i></i><b>${v < 0 ? '−' : ''}${euro(Math.abs(v))}</b></div>`).join('')}</section><section><h3>Bénéfice des derniers jours</h3>${bars(S.hist)}</section></div>
    ${rv.length ? `<div class="revs">${rv.map(q => `<div class="rev"><b>${q.who}</b><span class="st">${starStr(q.stars)}</span><p>${q.text}</p></div>`).join('')}</div>` : ''}</div>
    <div class="btns"><button class="btn" data-a="ok">Jour suivant</button></div>`, { ok: () => { close(); next(); } }, false, null, true); card.classList.add('auto');
  const el = $('netN'), t0 = performance.now(); (function run() { if (!el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 900); el.textContent = `${net > 0 ? '+' : ''}${Math.round(net * (1 - (1 - k) ** 3))} €`; if (k < 1) requestAnimationFrame(run); })();
}

export function optionsPanel(quit) {
  const o = [['sound', 'Sons'], ['offset', 'Doigt : aiguille décalée au-dessus'], ['smooth', 'Lissage du tracé'], ['fx', 'Rendu détaillé (ombres de contact, halos)']];
  open(`<h2>Réglages</h2>${o.map(([k, n]) => `<div class="opt"><span>${n}</span><button class="sw ${S.opts[k] ? 'on' : ''}" data-a="sw" data-v="${k}" aria-label="${n}"></button></div>`).join('')}
    <div class="opt"><span>Vitesse de la vue</span><div class="tabs" style="margin:0">${[0.6, 1, 1.6].map((v, i) => `<button data-a="look" data-v="${v}" class="${S.opts.look === v ? 'on' : ''}">${['Lente', 'Normale', 'Rapide'][i]}</button>`).join('')}</div></div>
    <div class="opt"><span>Qualité d'image (relance le jeu)</span><div class="tabs" style="margin:0">${['Complète', 'Légère', 'Minimale'].map((n, i) => `<button data-a="quality" data-v="${i}" class="${LITE === i ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="btns"><button class="btn" data-a="close">Continuer</button><button class="btn ghost" data-a="quit">Écran titre</button></div>`,
  { sw: k => { S.opts[k] = !S.opts[k]; save(); optionsPanel(quit); }, look: v => { S.opts.look = +v; save(); optionsPanel(quit); }, quality: v => { if (+v === LITE) return; save(); try { localStorage.setItem('pe-qualite', v); } catch { /* stockage indisponible */ } location.reload(); }, quit: () => { close(); quit(); } });
}

export function titlePanel(has, { play, fresh }) {
  let sure = false;
  open(`<h1>${S.name}</h1><p class="lead">Un salon de tatouage gothique, ta main, zéro droit à l'erreur.</p>
    <div class="btns"><button class="btn" data-a="play">${has ? `Continuer (jour ${S.day})` : 'Ouvrir mon salon'}</button>${has ? '<button class="btn ghost" data-a="new">Nouvelle partie</button>' : ''}</div>`,
  { play: () => { close(); panel.classList.remove('title'); play(); }, new: (v, b) => { if (!sure) { sure = true; b.textContent = 'Tout effacer ?'; b.className = 'btn red'; } else { close(); panel.classList.remove('title'); fresh(); } } }, false);
  panel.classList.add('title');
}
export function tutoPanel(html, next) { open(html + '<div class="btns"><button class="btn" data-a="ok">Compris</button></div>', { ok: () => { close(); next?.(); } }, false); }
