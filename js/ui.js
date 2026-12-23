// Affichage tête haute et panneaux.
import { S, PRODUCTS, GEAR, xpNeed, euro, hhmm, spend, save, tier } from './state.js';
import { DESIGNS, thumb } from './designs.js';
import { sfx } from './audio.js';

export const $ = id => document.getElementById(id);
const panel = $('panel'), card = $('card');
let onClose = null;
export const panelOpen = () => !panel.hidden;

/** Ouvre un panneau ; les boutons portent data-a="action". */
export function open(html, actions = {}, closable = true, closed = null) {
  card.innerHTML = (closable ? '<button class="x" data-a="close" aria-label="Fermer">✕</button>' : '') + html;
  panel.hidden = false; card.scrollTop = 0; onClose = closed;
  card.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    sfx('tap'); if (b.dataset.a === 'close') return close(); actions[b.dataset.a]?.(b.dataset.v, b);
  };
}
export function close() { panel.hidden = true; const f = onClose; onClose = null; f?.(); }

let toastT;
export function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); }
export const fade = fn => { $('fade').classList.add('on'); setTimeout(() => { fn(); $('fade').classList.remove('on'); }, 300); };
export const starStr = n => '★'.repeat(n) + '☆'.repeat(5 - n);

const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
export function hud(goal) {
  set('money', euro(S.money)); set('day', `Jour ${S.day}`); set('clock', hhmm(S.clock)); set('level', `Niv. ${S.level}`);
  $('xp').style.width = `${(S.xp / xpNeed(S.level)) * 100}%`; set('rep', starStr(Math.max(1, Math.round(S.rep / 20)))); set('goal', goal);
}

/** Commande d'un client. */
export function orderPanel(c, { accept, refuse }) {
  const o = c.order, opts = [['Ami', 0.8], ['Normal', 1], ['Élevé', 1.25], ['Luxe', 1.5]].map(([n, k]) => [n, Math.round((o.price * k) / 5) * 5]);
  let sel = 1; const colored = o.design.fills.length > 0;
  const miss = S.stock.aiguilles < 1 ? 'aiguilles' : S.stock.noir < 1 ? 'encre noire' : colored && S.stock.couleur < 1 ? 'encre couleur' : '';
  const draw = () => open(`<div class="order"><img src="${thumb(o.design)}" alt="${o.design.name}"><div><h2>${c.name}</h2><p>« ${o.phrase} »</p>
    <div class="tags"><span>${o.design.name}</span><span>${o.size.name}</span><span>${o.spot.name}</span><span>${colored ? 'Couleur' : 'Noir'}</span></div>
    <div class="prices">${opts.map(([n, p], i) => `<button data-a="price" data-v="${i}" class="${i === sel ? 'on' : ''}"><b>${p} €</b><small>${n}</small></button>`).join('')}</div></div></div>
    ${miss ? `<p style="margin-top:14px;color:var(--coralD)">Plus d'${miss} en réserve. Commande sur l'ordinateur.</p>` : ''}
    <div class="btns"><button class="btn" data-a="ok" ${miss ? 'disabled' : ''}>Proposer ce prix</button><button class="btn alt" data-a="no">Refuser</button></div>`,
  { price: v => { sel = +v; draw(); }, ok: () => { close(); accept(opts[sel][1], sel); }, no: () => { close(); refuse(); } });
  draw();
}

/** Ordinateur : fournitures et équipement. */
export function shopPanel(tab, { order, gear }) {
  const go = t => shopPanel(t, { order, gear });
  const tabs = [['stock', 'Fournitures'], ['gear', 'Équipement'], ['book', 'Motifs'], ['album', 'Mes tatouages']].map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
  let body = '';
  if (tab === 'stock') body = Object.entries(PRODUCTS).map(([k, p]) => `<div class="item"><i style="background:${p.color}"></i><div><b>${p.name}</b><small>Carton de ${p.qty}. En rayon : ${S.stock[k]}${p.sell ? `. Revente ${p.sell} € pièce` : ''}</small></div><button class="btn" data-a="buy" data-v="${k}" ${S.money < p.price ? 'disabled' : ''}>${p.price} €</button></div>`).join('');
  if (tab === 'gear') body = Object.entries(GEAR).map(([k, g]) => {
    const n = g.tiers[S.gear[k] + 1], cur = tier(k);
    return `<div class="item"><i style="background:var(--teal)"></i><div><b>${n ? n.label : cur.label}</b><small>${g.name}. ${n ? n.desc : 'Déjà au maximum.'}</small></div>${n ? `<button class="btn" data-a="gear" data-v="${k}" ${S.money < n.price || S.level < n.level ? 'disabled' : ''}>${S.level < n.level ? 'Niv. ' + n.level : n.price + ' €'}</button>` : '<b>✓</b>'}</div>`;
  }).join('');
  if (tab === 'book') body = `<div class="grid">${DESIGNS.map(d => `<div class="${d.level > S.level ? 'lock' : ''}"><img src="${thumb(d)}" alt="">${d.level > S.level ? 'Niveau ' + d.level : `${d.name}<br>${S.best[d.id] ? starStr(S.best[d.id]) : 'À tatouer'}`}</div>`).join('')}</div>`;
  if (tab === 'album') body = S.album.length ? `<div class="grid">${S.album.map(a => `<div><img src="${a.img}" alt=""><b>${a.who}</b><br>${starStr(a.stars)}</div>`).join('')}</div>` : '<p>Tes tatouages terminés apparaîtront ici.</p>';
  open(`<h2>Fourni-Tatou</h2><div class="tabs">${tabs}</div>${body}`, {
    tab: go,
    buy: k => { if (spend(PRODUCTS[k].price)) { order(k); save(); go(tab); } },
    gear: k => { const n = GEAR[k].tiers[S.gear[k] + 1]; if (spend(n.price)) { S.gear[k]++; gear(); save(); sfx('coin'); go(tab); } },
  });
}

export function resultPanel(c, r, photo, pay, tip, next) {
  const rows = [['Précision', r.prec], ['Lignes', r.cov], ...(r.fill === null ? [] : [['Couleur', r.fill]]), ['Régularité', r.reg], ['Soin', r.care]];
  const say = ['', 'Euh… ça part au laser, ça ?', 'Bon, de loin ça passe.', 'Sympa, merci !', 'Super boulot, j\'adore !', 'Incroyable, c\'est parfait !'][r.stars];
  open(`<div class="order"><img class="photo" src="${photo}" alt="Tatouage terminé"><div><div class="stars">${starStr(r.stars)}</div><p>${c.name} : « ${say} »</p>
    <div class="score">${rows.map(([n, v]) => `<span>${n}</span><i class="bar"><i style="width:${v * 100}%"></i></i><b>${Math.round(v * 100)}</b>`).join('')}</div>
    <div class="row2"><span>Prix payé</span><b>${euro(pay)}</b></div><div class="row2"><span>Pourboire</span><b>${euro(tip)}</b></div></div></div>
    <div class="btns"><button class="btn" data-a="ok">Encaisser</button></div>`, { ok: () => { close(); next(); } }, false);
}

export function dayPanel(rent, next) {
  const t = S.today, avg = t.tattoos ? (t.stars / t.tattoos).toFixed(1) : '–';
  open(`<h2>Fin du jour ${S.day}</h2>${[['Tatouages', t.tattoos], ['Note moyenne', avg], ['Clients perdus', t.lost], ['Recettes', euro(t.income)], ['Achats', '−' + euro(t.spent)], ['Loyer', '−' + euro(rent)]].map(([a, b]) => `<div class="row2"><span>${a}</span><b>${b}</b></div>`).join('')}
    <div class="row2"><span>Bilan</span><b style="font-size:24px">${euro(t.income - t.spent - rent)}</b></div><div class="btns"><button class="btn" data-a="ok">Jour suivant</button></div>`, { ok: () => { close(); next(); } }, false);
}

export function optionsPanel(quit) {
  const o = [['sound', 'Sons'], ['offset', 'Doigt : aiguille décalée au-dessus'], ['smooth', 'Lissage du tracé']];
  open(`<h2>Réglages</h2>${o.map(([k, n]) => `<div class="opt"><span>${n}</span><button class="sw ${S.opts[k] ? 'on' : ''}" data-a="sw" data-v="${k}" aria-label="${n}"></button></div>`).join('')}
    <div class="opt"><span>Vitesse de la vue</span><div class="tabs" style="margin:0">${[0.6, 1, 1.6].map((v, i) => `<button data-a="look" data-v="${v}" class="${S.opts.look === v ? 'on' : ''}">${['Lente', 'Normale', 'Rapide'][i]}</button>`).join('')}</div></div>
    <div class="btns"><button class="btn" data-a="close">Continuer</button><button class="btn alt" data-a="quit">Écran titre</button></div>`,
  { sw: k => { S.opts[k] = !S.opts[k]; save(); optionsPanel(quit); }, look: v => { S.opts.look = +v; save(); optionsPanel(quit); }, quit: () => { close(); quit(); } });
}

export function titlePanel(has, { play, fresh }) {
  let sure = false;
  open(`<h1>Point d'Encre</h1><p style="font-size:20px">Ton salon de tatouage, ta main, zéro droit à l'erreur.</p>
    <div class="btns"><button class="btn" data-a="play">${has ? `Continuer (jour ${S.day})` : 'Ouvrir mon salon'}</button>${has ? '<button class="btn alt" data-a="new">Nouvelle partie</button>' : ''}</div>`,
  { play: () => { close(); play(); }, new: (v, b) => { if (!sure) { sure = true; b.textContent = 'Tout effacer ?'; b.className = 'btn red'; } else { close(); fresh(); } } }, false);
}
export function tutoPanel(html, next) { open(html + '<div class="btns"><button class="btn" data-a="ok">Compris</button></div>', { ok: () => { close(); next?.(); } }, false); }
