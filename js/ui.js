// Affichage tête haute et panneaux.
import { S, PRODUCTS, GEAR, ROOMS, WALLS, FLOORS, CHAIRS, SKILLS, MAXRANK, xpNeed, euro, hhmm, spend, save, tier, rent, wages, AD, coursePrice } from './state.js';
import { DESIGNS, STYLES, thumb } from './designs.js';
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
  card.innerHTML = (closable ? '<button class="x" data-a="close" aria-label="Fermer">✕</button>' : '') + html; card.classList.toggle('wide', wide);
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
  const k = Object.values(S.stock).join(); if (k !== stockKey) { stockKey = k; $('stock').innerHTML = Object.entries(S.stock).map(([p, n]) => `<span class="${n < 2 && p !== 'creme' ? 'low' : ''}">${img(p)}<b>${n}</b></span>`).join(''); }
}

/** Commande d'un client. */
export function orderPanel(c, { accept, refuse, give }, helper) {
  const o = c.order, opts = [['Ami', 0.8], ['Normal', 1], ['Élevé', 1.25], ['Luxe', 1.5]].map(([n, k]) => [n, Math.round((o.price * k) / 5) * 5]);
  let sel = 1; const colored = o.design.fills.length > 0, st = STYLES[o.design.style];
  const miss = S.stock.aiguilles < 1 ? 'aiguilles' : S.stock.noir < 1 ? 'encre noire' : colored && S.stock.couleur < 1 ? 'encre couleur' : '';
  const mood = p => { const a = accepts(c, p); return a > 0.85 ? ['ok', 'Ça lui va'] : a > 0.35 ? ['mid', 'Ça hésite'] : ['no', 'Trop cher']; };
  const draw = () => open(`<div class="who"><img src="${face(c.p.look)}" alt=""><div><h2>${c.name}${c.reg ? `<em>Habitué·e, ${c.reg.visits} visite${c.reg.visits > 1 ? 's' : ''}</em>` : ''}</h2><p>« ${o.phrase} »</p></div></div>
    <div class="order"><div class="flash"><img src="${thumb(o.design)}" alt=""><b>${o.design.name}</b><small>${st.name}</small>${dots(o.design.diff)}</div><div>
    <dl class="facts"><dt>Zone</dt><dd>${o.spot.name}</dd><dt>Taille</dt><dd>${o.size.name}</dd><dt>Budget</dt><dd>${BUDGET(o.wealth)}</dd><dt>Exigence</dt><dd>${EXIG[o.exig]}</dd><dt>Douleur</dt><dd>${TOL(o.tol)}</dd></dl>
    <div class="prices">${opts.map(([n, p], i) => `<button data-a="price" data-v="${i}" class="${i === sel ? 'on' : ''}"><small>${n}</small><b>${p} €</b><i class="${mood(p)[0]}">${mood(p)[1]}</i></button>`).join('')}</div></div></div>
    ${miss ? `<p class="warn">Il manque : ${miss}. Commande sur l'ordinateur.</p>` : ''}
    <div class="btns"><button class="btn" data-a="ok" ${miss || helper.busy ? 'disabled' : ''}>${helper.busy ? 'Ton fauteuil est pris' : 'Je m\'en occupe'}</button>${helper.free ? `<button class="btn alt" data-a="give" ${miss ? 'disabled' : ''}>Confier à ${helper.free.t.name}</button>` : ''}<button class="btn ghost" data-a="no">Refuser</button></div>`,
  { price: v => { sel = +v; draw(); }, ok: () => { close(); accept(opts[sel][1]); }, give: () => { close(); give(opts[sel][1]); }, no: () => { close(); refuse(); } });
  draw();
}

const TABS = [['stock', 'Fournitures'], ['gear', 'Matériel'], ['deco', 'Décor'], ['room', 'Local'], ['team', 'Équipe'], ['skill', 'Technique'], ['book', 'Motifs'], ['fans', 'Habitués'], ['album', 'Book']];
/** Ordinateur : achats, salon, équipe, progression. */
export function shopPanel(tab, h) {
  const go = t => shopPanel(t, h), item = (pic, name, txt, btn) => `<div class="item"><span class="pic">${pic}</span><div><b>${name}</b><small>${txt}</small></div>${btn}</div>`, buy = (a, v, price, off, label) => `<button class="btn" data-a="${a}" data-v="${v}" ${off || S.money < price ? 'disabled' : ''}>${label ?? price + ' €'}</button>`;
  let b = '';
  if (tab === 'stock') b = Object.entries(PRODUCTS).map(([k, p]) => item(img(k), p.name, `Carton de ${p.qty}. En réserve : ${S.stock[k]}${p.sell ? `. Revente ${p.sell} € pièce` : ''}`, buy('buy', k, p.price))).join('');
  if (tab === 'gear') b = Object.entries(GEAR).map(([k, g]) => { const n = g.tiers[S.gear[k] + 1], cur = tier(k), ic = k === 'machine' || k === 'chaise' ? k + (S.gear[k] + (n ? 1 : 0)) : k; return item(img(ic), n ? n.label : cur.label, `${g.name}. ${n ? n.desc : 'Déjà au maximum.'}`, n ? buy('gear', k, n.price, S.level < n.level, S.level < n.level ? 'Niv. ' + n.level : null) : '<b class="own">✓</b>'); }).join('') + item(img('affiches'), 'Campagne d\'affiches', 'Trois personnes de plus entendent parler de toi. Une fois par jour.', buy('ad', 1, AD, S.ad === S.day, S.ad === S.day ? 'Fait' : null));
  if (tab === 'deco') { const row = (k, t, list, f) => `<h3>${t}</h3><div class="sw-row">${list.map((w, i) => `<button data-a="deco" data-v="${k},${i}" class="${S.style[k] === i ? 'on' : ''}" ${S.style[k] !== i && S.money < 60 ? 'disabled' : ''}><i style="background:${f(w)}"></i>${w.name}</button>`).join('')}</div>`; b = '<p>60 € par changement.</p>' + row('wall', 'Murs', WALLS, w => `linear-gradient(${w.up} 45%,${w.trim} 45% 52%,${w.low} 52%)`) + row('floor', 'Sol', FLOORS, f => f.c) + row('chair', 'Fauteuils', CHAIRS, c => c.c); }
  if (tab === 'room') b = ROOMS.map((r, i) => item(img('local' + i), r.name, `${r.desc} Loyer ${r.rent} € par jour.`, i === S.room ? '<b class="own">Ici</b>' : i < S.room ? '<b class="own">✓</b>' : i > S.room + 1 ? '<b class="own">Plus tard</b>' : buy('room', i, r.price, S.level < r.level, S.level < r.level ? 'Niv. ' + r.level : null))).join('');
  if (tab === 'team') { const max = ROOMS[S.room].posts, line = (t, k, mine) => item(`<img src="${face(t.look)}" alt="">`, t.name, `${STYLES[t.style].name}. Talent ${Math.round(t.skill * 100)}. ${t.wage} € par jour`, mine ? `<button class="btn ghost" data-a="fire" data-v="${k}">Renvoyer</button>` : `<button class="btn" data-a="hire" data-v="${k}" ${S.team.length >= max ? 'disabled' : ''}>Engager</button>`); b = `<h3>Ton équipe (${S.team.length}/${max})</h3>${S.team.map((t, i) => line(t, i, true)).join('') || `<p>${max ? 'Un employé prend seul les clients assis et te reverse 55 % du prix.' : 'Agrandis le local pour accueillir une équipe.'}</p>`}<h3>Candidatures du jour</h3>${candidates().map((t, i) => line(t, i, false)).join('')}`; }
  if (tab === 'skill') b = `<p>Points à répartir : <b>${S.pts}</b>. Tu en gagnes un à chaque niveau.</p>` + Object.entries(SKILLS).map(([k, s]) => item(img({ main: 'machine2', rythme: 'pedale', douceur: 'gants', charme: 'affiches' }[k]), s.name, s.desc + '<br>' + dots(S.skills[k], MAXRANK), S.skills[k] >= MAXRANK ? '<b class="own">✓</b>' : `<button class="btn" data-a="skill" data-v="${k}" ${S.pts ? '' : 'disabled'}>+1</button>`)).join('') + (Object.values(S.skills).reduce((a, n) => a + n, 0) + S.pts < MAXRANK * 4 ? item(img('machine1'), 'Stage chez un maître', 'Un point de technique de plus. Chaque stage coûte plus cher.', buy('course', 1, coursePrice())) : '');
  if (tab === 'book') b = `<div class="grid">${[...DESIGNS].sort((x, y) => x.level - y.level).map(d => `<div class="${d.level > S.level ? 'lock' : ''}"><img src="${thumb(d)}" alt="">${d.level > S.level ? 'Niveau ' + d.level : `<b>${d.name}</b>${dots(d.diff)}<small>${S.best[d.id] ? starStr(S.best[d.id]) : STYLES[d.style].name}</small>`}</div>`).join('')}</div>`;
  if (tab === 'fans') b = S.regulars.length ? S.regulars.map(r => item(`<img src="${face(r.look)}" alt="">`, r.name, `Aime le style ${STYLES[r.style].name}. ${r.visits} visite${r.visits > 1 ? 's' : ''}`, `<b class="own">${Math.round(r.sat * 100)} %</b>`)).join('') : '<p>Un client ravi revient, dépense plus et te recommande. Soigne tes premiers tatouages.</p>';
  if (tab === 'album') b = S.album.length ? `<div class="grid">${S.album.map(a => `<div><img src="${a.img}" alt=""><b>${a.who}</b><small>${starStr(a.stars)}</small></div>`).join('')}</div>` : '<p>Tes tatouages terminés apparaîtront ici.</p>';
  const refresh = () => { save(); go(tab); };
  open(`<div class="top"><h2>Bureau</h2><b class="cash">${euro(S.money)}</b></div><div class="tabs">${TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${n}${k === 'skill' && S.pts ? `<u>${S.pts}</u>` : ''}</button>`).join('')}</div><div class="body" data-tab="${tab}">${b}</div>`, {
    tab: t => { card.querySelector('.body').scrollTop = 0; go(t); },
    buy: k => { if (spend(PRODUCTS[k].price)) { h.order(k); refresh(); } },
    gear: k => { const n = GEAR[k].tiers[S.gear[k] + 1]; if (spend(n.price)) { S.gear[k]++; h.refit(k); sfx('coin'); refresh(); } },
    deco: v => { const [k, i] = v.split(','); if (S.style[k] !== +i && spend(60)) { S.style[k] = +i; h.refit(); sfx('coin'); refresh(); } },
    room: i => { if (spend(ROOMS[i].price)) { S.room = +i; h.refit(); sfx('level'); toast(`Bienvenue dans : ${ROOMS[i].name} !`); refresh(); } },
    hire: k => { if (hire(+k)) { h.staff(); sfx('coin'); refresh(); } }, fire: k => { if (h.fire(+k)) refresh(); },
    ad: () => { if (S.ad !== S.day && spend(AD)) { S.ad = S.day; S.buzz = Math.min(6, S.buzz + 3); sfx('coin'); refresh(); } }, course: () => { if (spend(coursePrice())) { S.courses++; S.pts++; sfx('level'); refresh(); } },
    skill: k => { if (S.pts > 0) { S.pts--; S.skills[k]++; sfx('level'); refresh(); } },
  }, true, null, true);
  card.querySelector('.tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export function resultPanel(c, r, photo, pay, tip, j, next) {
  const rows = [['Précision', r.prec], ['Proportions', r.shape], ['Contours', r.cov], ['Régularité', r.reg], ...(r.fill === null ? [] : [['Remplissage', r.fill], ['Homogénéité', r.even]]), ['Soin', r.care]], low = [...rows].sort((a, b) => a[1] - b[1])[0];
  const tips = { Précision: 'reste au plus près du tracé violet', Proportions: 'évite de décaler tout un segment', Contours: 'il reste des lignes sans encre', Régularité: 'garde la vitesse dans le vert', Remplissage: 'couvre tout sans dépasser', Homogénéité: 'avance par bandes égales', Soin: r.drops ? 'essuie les gouttes avant de finir' : 'laisse souffler le client' };
  const say = ['', 'Euh… ça part au laser, ça ?', 'Bon, de loin ça passe.', 'Sympa, merci !', 'Super boulot, j\'adore !', 'Incroyable, c\'est parfait !'][r.stars];
  open(`<div class="order"><img class="photo" src="${photo}" alt="Tatouage terminé"><div><div class="stars">${starStr(r.stars)}</div><p>${c.name} : « ${say} »</p>
    <div class="score">${rows.map(([n, v]) => `<span>${n}</span><i class="bar"><i class="${v < 0.6 ? 'bad' : v < 0.8 ? 'mid' : ''}" style="width:${v * 100}%"></i></i><b>${Math.round(v * 100)}</b>`).join('')}</div>
    ${low[1] < 0.9 ? `<p class="hint">Pour progresser : ${tips[low[0]]}.</p>` : ''}
    <div class="row2"><span>Satisfaction</span><b>${Math.round(j.sat * 100)} %</b></div><div class="row2"><span>Payé, pourboire</span><b>${euro(pay)} + ${euro(tip)}</b></div>${r.stars < 2 ? '<p class="hint">Tatouage raté : tu rembourses le client.</p>' : ''}${j.news ? `<p class="hint">${j.news}</p>` : ''}</div></div>
    <div class="btns"><button class="btn" data-a="ok">Encaisser</button></div>`, { ok: () => { close(); next(); } }, false);
}

export function dayPanel(next) {
  const t = S.today, avg = t.tattoos ? (t.stars / t.tattoos).toFixed(1) : '–', w = wages(), r = rent();
  open(`<h2>Fin du jour ${S.day}</h2>${[['Tatouages', t.tattoos], ['Note moyenne', avg], ['Clients perdus', t.lost], ['Recettes', euro(t.income)], ['Achats', '−' + euro(t.spent)], ['Loyer', '−' + euro(r)], ...(w ? [['Salaires', '−' + euro(w)]] : [])].map(([a, b]) => `<div class="row2"><span>${a}</span><b>${b}</b></div>`).join('')}
    <div class="row2 sum"><span>Bilan</span><b>${euro(t.income - t.spent - r - w)}</b></div><div class="btns"><button class="btn" data-a="ok">Jour suivant</button></div>`, { ok: () => { close(); next(); } }, false);
}

export function optionsPanel(quit) {
  const o = [['sound', 'Sons'], ['offset', 'Doigt : aiguille décalée au-dessus'], ['smooth', 'Lissage du tracé'], ['fx', 'Rendu détaillé (ombres de contact, halos)']];
  open(`<h2>Réglages</h2>${o.map(([k, n]) => `<div class="opt"><span>${n}</span><button class="sw ${S.opts[k] ? 'on' : ''}" data-a="sw" data-v="${k}" aria-label="${n}"></button></div>`).join('')}
    <div class="opt"><span>Vitesse de la vue</span><div class="tabs" style="margin:0">${[0.6, 1, 1.6].map((v, i) => `<button data-a="look" data-v="${v}" class="${S.opts.look === v ? 'on' : ''}">${['Lente', 'Normale', 'Rapide'][i]}</button>`).join('')}</div></div>
    <div class="btns"><button class="btn" data-a="close">Continuer</button><button class="btn ghost" data-a="quit">Écran titre</button></div>`,
  { sw: k => { S.opts[k] = !S.opts[k]; save(); optionsPanel(quit); }, look: v => { S.opts.look = +v; save(); optionsPanel(quit); }, quit: () => { close(); quit(); } });
}

export function titlePanel(has, { play, fresh }) {
  let sure = false;
  open(`<h1>Point d'Encre</h1><p class="lead">Ton salon de tatouage, ta main, zéro droit à l'erreur.</p>
    <div class="btns"><button class="btn" data-a="play">${has ? `Continuer (jour ${S.day})` : 'Ouvrir mon salon'}</button>${has ? '<button class="btn ghost" data-a="new">Nouvelle partie</button>' : ''}</div>`,
  { play: () => { close(); panel.classList.remove('title'); play(); }, new: (v, b) => { if (!sure) { sure = true; b.textContent = 'Tout effacer ?'; b.className = 'btn red'; } else { close(); panel.classList.remove('title'); fresh(); } } }, false);
  panel.classList.add('title');
}
export function tutoPanel(html, next) { open(html + '<div class="btns"><button class="btn" data-a="ok">Compris</button></div>', { ok: () => { close(); next?.(); } }, false); }
