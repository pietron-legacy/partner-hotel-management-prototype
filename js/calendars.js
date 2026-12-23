/* Costs and Availability: room list on the left, calendar and edit bar on the right. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc;

  /* What each calendar remembers while you move around. */
  P.cal = (h, kind) => {
    const k = kind + ':' + h.id, u = (S.ui.cals = S.ui.cals || {});
    if (!u[k]) u[k] = { kind, room: kind === 'costs' ? (h.rooms[0] || {}).id : 'all', view: 'rooms', zoom: 'months', y: 2027, m: 1, q: '', nights: [], range: null, d: {}, t: {}, err: {}, base: null, just: null };
    const c = u[k]; if (c.room !== 'all' && !h.rooms.some((r) => r.id === c.room)) c.room = kind === 'costs' ? (h.rooms[0] || {}).id : 'all';
    return c;
  };
  const room = (h, c) => h.rooms.find((r) => r.id === c.room);
  const shown = (c) => { if (c.zoom === 'year') return [D.iso(c.y, 0, 1), D.iso(c.y, 11, 31)]; return [D.iso(c.y, c.m, 1), D.iso(c.y, c.m + 2, 0)]; };
  const past = (s) => s <= P.TODAY;

  /* ---------- selection ---------- */
  /* A range: first and last night, days of the week, and single nights taken out (skip) or added (add) by clicking. */
  P.newRange = (from, to, dows) => ({ from, to, dows: dows || Array(7).fill(true), skip: [], add: [] });
  P.rangeNights = (r) => [...new Set(D.range(r.from, r.to).filter((s) => r.dows[D.dow(s)] && !r.skip.includes(s)).concat(r.add))].filter((s) => !past(s)).sort();
  P.toggleNight = (h, c, s) => {
    const on = c.nights.includes(s), r = c.range; if (!r) { P.setNights(h, c, on ? c.nights.filter((x) => x !== s) : c.nights.concat(s)); return; }
    const base = s >= r.from && s <= r.to && r.dows[D.dow(s)], q = Object.assign({}, r, { skip: r.skip.filter((x) => x !== s), add: r.add.filter((x) => x !== s) });
    if (on && base) q.skip.push(s); if (!on && !base) q.add.push(s); P.setNights(h, c, P.rangeNights(q), q);
  };
  P.setNights = (h, c, nights, range) => {
    c.nights = [...new Set(nights)].filter((s) => !past(s)).sort(); c.range = range || null; c.just = null; c.err = {};
    if (!c.nights.length) { c.d = {}; c.t = {}; c.range = null; }
    P.fill(h, c);
  };
  /* Fields show the current value, or stay empty ("Mixed") when the nights differ. Typed values are kept. */
  P.current = (h, c) => {
    if (c.kind === 'costs') { const r = room(h, c), l = c.nights.map((s) => P.nightCost(r, s)); return Object.fromEntries(['room', 'adult', 'child'].map((k) => [k, l.map((x) => x[k])])); }
    const T = P.targets(h, c.room), on = P.onSale(h, c), l = []; T.forEach((r) => on.forEach((s) => l.push(P.av(h, r, s)))); return { a: l.map((x) => x.a), rel: l.map((x) => x.rel), b: l.map((x) => x.b) };
  };
  P.onSale = (h, c) => c.nights.filter((s) => !P.targets(h, c.room).every((r) => P.av(h, r, s).stop));
  P.fill = (h, c) => {
    if (!c.nights.length || (c.kind === 'costs' && !(room(h, c) || {}).cost)) return; const v = P.current(h, c);
    Object.keys(v).forEach((k) => { if (k === 'b' || c.t[k]) return; const x = P.common(v[k]); c.d[k] = x == null ? '' : c.kind === 'costs' ? x.toFixed(2) : String(x); });
  };
  const describe = (c) => {
    const l = c.nights, n = l.length; if (n === 1) return D.full(l[0]); if (n === 2) return D.pair(l[0], l[1], 'and'); if (D.contig(l)) return D.pair(l[0], l[n - 1], 'to');
    const [a, b] = shown(c), i = l.filter((s) => s >= a && s <= b).length, late = l.filter((s) => s > b).length, early = n - i - late;
    if (i === n) return D.pair(l[0], l[n - 1], 'to').replace(/^/, 'Between ').replace(' to ', ' and ');
    return [i + ' in the months shown', early && early + ' earlier', late && late + ' later'].filter(Boolean).join(', ');
  };

  /* ---------- pieces ---------- */
  const periodHead = (h, c, line) => {
    const yr = c.zoom === 'year', n = D.parts(D.iso(c.y, c.m + 1, 1)), title = yr ? String(c.y) : c.y === n.y ? `${D.MON[c.m]} – ${D.MON[n.m]} ${c.y}` : `${D.MON[c.m]} ${c.y} – ${D.MON[n.m]} ${n.y}`;
    const lo = yr ? c.y <= 2027 : c.y === 2027 && c.m === 0, hi = yr ? c.y >= 2028 : c.y === 2028 && c.m >= 10;
    return `<div class="bar-head"><div><div class="period"><span class="arrows"><button type="button" data-act="calMove" data-d="-1" aria-label="${yr ? 'Previous year' : 'Previous month'}"${lo ? ' disabled' : ''}>${P.icon('left', 18)}</button><button type="button" data-act="calMove" data-d="1" aria-label="${yr ? 'Next year' : 'Next month'}"${hi ? ' disabled' : ''}>${P.icon('right', 18)}</button></span><h2>${title}</h2></div>${line ? `<p>${e(line)}</p>` : ''}</div><div class="acts">${P.seg('calZoom', [['months', '2 months'], ['year', 'Year']], c.zoom)}</div></div>`;
  };
  /* cell(iso) -> {lv, v, tip, own, dead} */
  const months = (c, cell, edit) => {
    const one = (y, m) => {
      let x = D.WD.map((w, i) => (edit ? `<button type="button" class="wd" data-act="weekday" data-y="${y}" data-m="${m}" data-w="${i}" aria-label="Every ${D.WDL[i]} in ${D.MON[m]}">${w}</button>` : `<div class="wd">${w}</div>`)).join('') + '<span></span>'.repeat(D.dow(D.iso(y, m, 1)));
      for (let d = 1; d <= D.days(y, m); d++) x += night(c, D.iso(y, m, d), cell, edit, d);
      return `<div class="month"><h3>${D.MON[m]}</h3><div class="grid7">${x}</div></div>`;
    };
    const n = D.parts(D.iso(c.y, c.m + 1, 1));
    return `<div class="months ${c.base ? 'dim' : ''}" data-cal>${one(c.y, c.m)}${one(n.y, n.m)}</div>`;
  };
  const night = (c, s, cell, edit, d) => {
    const q = cell(s), dead = past(s) || !edit, sel = c.nights.includes(s);
    return `<button type="button" class="n lv-${q.lv}${dead ? ' past' : ''}${sel ? ' sel' : ''}" data-act="night" data-n="${s}" data-tip="${e(q.tip)}" aria-label="${e(q.tip.replace(/\n/g, ', '))}"${dead ? ' aria-disabled="true"' : ` aria-pressed="${sel}"`}>${d ? d + `<b>${e(q.v)}</b>` : ''}${q.own && d ? '<i class="own"></i>' : ''}</button>`;
  };
  const year = (c, cell, edit) => {
    let x = '<span></span>'; for (let d = 1; d <= 31; d++) x += `<div class="h">${d}</div>`;
    for (let m = 0; m < 12; m++) { x += `<button type="button" class="m" data-act="openMonth" data-m="${m}" aria-label="Open ${D.MON[m]}">${D.MON[m].slice(0, 3)}</button>`; for (let d = 1; d <= 31; d++) x += d <= D.days(c.y, m) ? night(c, D.iso(c.y, m, d), cell, edit, 0) : '<span></span>'; }
    return `<div class="year-wrap"><div class="year ${c.base ? 'dim' : ''}" data-cal>${x}</div></div>`;
  };
  const LG = (groups) => `<div class="legend">${groups.map(([t, l]) => `<div${l.length > 2 ? ' class="wide"' : ''}><b>${t}</b><div class="${l.length > 2 ? 'two' : 'one'}">${l.map(([k, x]) => `<span><i class="${k === 'dot' ? 'dot' : 'lv-' + k}">${k === 'stopped' ? '×' : k === 'closed' ? '–' : ''}</i>${x}</span>`).join('')}</div></div>`).join('')}</div>`;
  const list = (h, c, rows) => { const q = c.q.toLowerCase(), l = rows.filter((r) => !q || r.name.toLowerCase().includes(q)); return `<div class="rooms"><div class="s">${P.search('cq', 'calSearch', 'Search room types', c.q)}</div><div class="list" data-keep="rooms">${l.map((r) => `<button type="button" data-act="calRoom" data-id="${r.id}" aria-pressed="${r.id === c.room}"><span><b>${e(r.name)}</b><small>${e(r.sub)}</small></span>${r.end || ''}</button>`).join('') || '<div class="empty">No room types match.</div>'}</div></div>`; };
  const barHead = (t, p, acts) => `<div class="bar-head"><div><h2>${t}</h2><p>${e(p)}</p></div><div class="acts">${acts || ''}</div></div>`;
  /* The same in Costs and Availability: the offer after two clicks, then the date range with its days. */
  const idleBar = () => `<div class="editbar idle">${barHead('Change nights', 'Click nights to select them. For a range, drag, or click its first and last night.')}</div>`;
  const rangePart = (c) => {
    const n = c.nights.length;
    let extra = '';
    if (n === 2 && !c.range && D.diff(c.nights[1], c.nights[0]) > 1) { const [a, b] = c.nights, p = D.parts(a), q = D.parts(b), cnt = D.range(a, b).length; extra = `<div class="offer"><span>Need every night from ${p.m === q.m ? p.d : p.d + ' ' + D.MON[p.m]} to ${q.d} ${D.MON[q.m]}?</span>${P.btn(`Select all ${cnt} nights`, 'takeRange', 'link')}</div>`; }
    if (c.range) { const r = c.range, p = D.parts(r.from), q = D.parts(r.to), y = q.y, from = p.y !== y ? D.short(r.from) + ' ' + p.y : p.m === q.m ? p.d : D.short(r.from), days = r.from === r.to ? '' : from + ' – '; extra = `<div class="rangerow"><div style="position:relative"><button type="button" class="field in icon" data-act="popOpen" data-pop="bar">${P.icon('cal', 18)}<span class="lab">Date range</span><span>${days}${D.short(r.to)} ${y}</span></button>${S.ui.pop && S.ui.pop.id === 'bar' ? P.popover(S.ui.pop) : ''}<div class="help">The first and last night to change.</div></div><div role="group" aria-label="Days of the week"><span class="muted">Days of the week</span><div class="dows">${D.WD.map((w, i) => `<button type="button" class="pill" id="dow-${i}" data-act="dow" data-w="${i}" aria-pressed="${r.dows[i]}" aria-label="${D.WDL[i]}">${w}</button>`).join('')}</div></div></div>`; }
    return extra;
  };
  const noRooms = (h) => `<div class="card empty">${P.isStaff() ? 'This hotel has no room types yet.' : 'Add a room type first. Its costs and availability are set here.<br><br>' + P.btn('Go to Room types', 'goRooms', 'secondary')}</div>`;

  /* ---------- H6 to H7a, H18a: Costs ---------- */
  P.costPerm = (h, c) => {
    const r = room(h, c), up = P.can('raiseCosts'), down = P.can('lowerCosts'), cur = c.nights.length && r.cost ? P.current(h, c) : null, out = {}; let miss = null;
    ['room', 'adult', 'child'].forEach((k) => {
      const raw = c.d[k]; if (raw == null || raw === '') return; const v = P.num(raw);
      if (isNaN(v)) { out[k] = 'Enter an amount, such as 190.00.'; return; } if (k === 'room' && v === 0) { out[k] = 'Enter more than 0.'; return; }
      const mx = Math.max(...cur[k]), mn = Math.min(...cur[k]);
      if (v < mx && !down) { out[k] = `Enter ${P.money(h, mx)} or more.`; miss = 'lower'; } else if (v > mn && !up) { out[k] = `Enter ${P.money(h, mn)} or less.`; miss = 'raise'; }
    });
    return { out, miss };
  };
  P.basePerm = (h, c) => {
    const r = room(h, c), out = {}; let miss = null;
    Object.keys(c.base).forEach((k) => { const v = P.num(c.base[k]); if (isNaN(v)) { out[k] = 'Enter an amount, such as 190.00.'; return; } if (k === 'room' && v === 0) { out[k] = 'Enter more than 0.'; return; } if (!r.cost) return;
      if (v < r.cost[k] && !P.can('lowerCosts')) { out[k] = `Enter ${P.money(h, r.cost[k])} or more.`; miss = 'lower'; } else if (v > r.cost[k] && !P.can('raiseCosts')) { out[k] = `Enter ${P.money(h, r.cost[k])} or less.`; miss = 'raise'; } });
    return { out, miss };
  };
  const costAlert = (m, what) => (m ? P.alert('bad', `You don’t have the “${m === 'lower' ? 'Lower' : 'Raise'} costs” permission`, m === 'lower' ? `You can raise the cost${what}, not lower it. To charge less, ask the operator you have the contract with.` : `You can lower the cost${what}, not raise it. To charge more, ask the operator you have the contract with.`) : '');
  const costSub = (h, r) => { const l = []; if (r.cost && P.hasAdult(r) && r.cost.adult) l.push('Adult +' + P.money(h, r.cost.adult)); if (r.cost && P.hasChild(r) && r.cost.child) l.push('Child +' + P.money(h, r.cost.child)); return l.join(' · ') || 'No extra guests'; };

  P.tabCosts = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const c = P.cal(h, 'costs'), r = room(h, c), can = P.can('raiseCosts') || P.can('lowerCosts'), edit = can && !!r.cost, yr = c.zoom === 'year', A = P.hasAdult(r), C = P.hasChild(r), sy = P.sym(h);
    const cell = (s) => { const v = P.nightCost(r, s); if (!v) return { lv: 'base', v: '–', tip: D.full(s) + ': no cost yet' }; const p = Math.round((v.room / r.cost.room - 1) * 100); return { lv: P.costLevel(v.room, r.cost.room), v: P.moneyInt(h, v.room), tip: `${D.full(s)}: ${P.moneyInt(h, v.room)}${p ? `, ${Math.abs(p)}% ${p > 0 ? 'above' : 'below'} base` : ', base cost'}` }; };
    const fields = (id, on, v, er, help, lab) => `<div class="cols c3">${[['room', lab, true], ['adult', 'Extra adult per night', A], ['child', 'Extra child per night', C]].filter((f) => f[2]).map(([k, l]) => P.field({ id: id + k, on, k, label: l, pre: sy, value: v[k] == null ? '' : v[k], ph: 'Mixed', err: er[k], help: help(k) })).join('')}</div>`;
    let top;
    const own = r.cost ? P.ownNights(r, c.y) : 0;
    if (c.base) {
      const er = c.err || {};
      top = barHead(e(r.name), r.cost ? (own ? `The ${P.plural(own, 'night')} with their own cost keep it.` : 'No nights have their own cost, so every night changes.') : 'The base cost applies on every night without its own cost.', P.btn('Cancel', 'baseCancel', 'tertiary') + P.btn('Save base cost', 'baseSave', 'primary')) +
        fields('b-', 'baseIn', c.base, er, (k) => (k === 'room' ? (r.cost ? `Now ${P.money(h, r.cost.room)}. ` : '') + `Covers ${P.plural(r.base, 'guest')}.` : `For each one above ${P.plural(r.base, 'guest')}.`), 'Base cost per night') + costAlert(c.miss, '');
    } else {
      const may = r.cost ? can : P.can('baseCosts');
      top = barHead(e(r.name), r.cost ? 'The base cost applies on every night without its own cost.' : 'This room type has no base cost yet, so its nights have no cost.', may ? P.btn(r.cost ? 'Edit base cost' : 'Set base cost', 'baseEdit', 'secondary') : '') +
        `<div class="figs">${[['Base cost', r.cost ? P.money(h, r.cost.room) : 'Not set'], ['Covers', P.plural(r.base, 'guest')], ['Extra adult', A && r.cost ? P.money(h, r.cost.adult) : 'None'], ['Extra child', C && r.cost ? P.money(h, r.cost.child) : 'None'], ['Own-cost nights', `${own} in ${c.y}`]].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;
    }
    const line = c.base ? 'Save or cancel the base cost to select nights.' : edit ? (yr ? 'Hover over a night to see its cost.' : '') : can ? 'Set the base cost first. Then single nights can be changed.' : 'You can see costs but not change them.';
    let bar = '';
    if (edit && !c.base && !c.nights.length) bar = idleBar();
    if (c.nights.length && !c.base && edit) {
      const cur = P.current(h, c), er = c.err || {}, v = Object.fromEntries(['room', 'adult', 'child'].map((k) => [k, P.num(c.d[k])]));
      const lowers = cur.room.some((x) => x > r.cost.room), raises = cur.room.some((x) => x < r.cost.room), ub = c.nights.some((s) => P.nightCost(r, s).own) && !(lowers && !P.can('lowerCosts')) && !(raises && !P.can('raiseCosts'));
      const help = (k) => { const x = P.common(cur[k]); return (x == null ? 'Now different on these nights. ' : `Now ${P.money(h, x)}. `) + (k === 'room' ? `Covers ${P.plural(r.base, 'guest')}.` : `Each above ${P.plural(r.base, 'guest')}.`); };
      bar = `<div class="editbar">${barHead(P.plural(c.nights.length, 'night') + ' selected', describe(c) + '. Live as soon as you save.', P.btn('Clear', 'selClear', 'tertiary') + (ub ? P.btn('Use base cost', 'useBase', 'secondary') : '') + P.btn('Save nights', 'costSave', 'primary'))}${rangePart(c)}${fields('c-', 'barIn', c.d, er, help, 'Room cost per night')}${costAlert(c.miss, ' of these nights')}<p class="meta" id="example">${P.example(h, r, v, A, C)}</p></div>`;
    }
    return `<p class="meta">What the hotel charges per room and night, in ${h.cur}, tax included.</p><div class="split">${list(h, c, h.rooms.map((x) => ({ id: x.id, name: x.name, sub: costSub(h, x), end: x.cost ? `<b>${P.money(h, x.cost.room)}</b>` : P.tag(['Not set', 'yellow']) })))}
      <div class="detail"><div class="panel">${top}<hr>${periodHead(h, c, line)}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG([['At or below the base cost', [['base', 'Base cost'], ['below', 'Below base']]], ['Above the base cost', [['up1', 'Up to 20% above'], ['up3', 'Up to 40% above'], ['up2', 'Up to 30% above'], ['up4', 'Over 40% above']]]])}</div>${bar}</div></div>`;
  };
  /* The highest extra cost is always covered first. */
  P.example = (h, r, v, A, C) => {
    if (isNaN(v.room) || (A && isNaN(v.adult)) || (C && isNaN(v.child)) || (!A && !C)) return ''; const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'], m = (x) => P.money(h, x), b = r.base, bt = P.plural(b, 'adult');
    if (A && C && r.maxG >= b + 2) return `Example: ${b + 1} adults and 1 child cost ${m(v.room + v.adult + v.child)} a night: ${m(v.room)} for ${bt}, ${m(v.adult)} for the ${ORD[b + 1] || 'extra one'} and ${m(v.child)} for the child.`;
    if (A) return `Example: ${b + 1} adults cost ${m(v.room + v.adult)} a night: ${m(v.room)} for ${bt} and ${m(v.adult)} for the ${ORD[b + 1] || 'extra one'}.`;
    return `Example: ${bt} and 1 child cost ${m(v.room + v.child)} a night: ${m(v.room)} for ${bt} and ${m(v.child)} for the child.`;
  };

  /* ---------- H8 to H10a, H18: Availability ---------- */
  P.allotPerm = (h, c) => {
    const out = {}, cur = P.current(h, c); let miss = null;
    if (c.d.a !== '' && c.d.a != null) {
      if (!/^\d+$/.test(c.d.a.trim())) out.a = 'Enter a whole number of rooms, 0 or more.';
      else { const v = +c.d.a, l = cur.a.map((x) => x || 0), mx = Math.max(...l), mn = Math.min(...l); if (v < mx && !P.can('lowerAllot')) { out.a = `Enter ${P.plural(mx, 'room')} or more.`; miss = 'lower'; } else if (v > mn && !P.can('raiseAllot')) { out.a = `Enter ${P.plural(mn, 'room')} or fewer.`; miss = 'raise'; } }
    }
    if (c.d.rel !== '' && c.d.rel != null && !/^\d{1,3}$/.test(c.d.rel.trim())) out.rel = 'Enter a whole number of days, 0 or more.';
    return { out, miss };
  };
  const statLine = (h, c, T) => {
    const [a, b] = shown(c), all = c.room === 'all'; let cap = 0, bk = 0, so = 0, st = 0; const am = new Map(), extra = {}; let diff = 0;
    D.range(a, b).forEach((s) => { const q = P.night(h, T, s, 'rooms'); if (q.past) return; if (q.stop) { st++; return; } if (all && q.stops) T.forEach((r) => { if (P.av(h, r, s).stop) extra[r.id] = (extra[r.id] || 0) + 1; }); if (!q.unset) am.set(q.a, (am.get(q.a) || 0) + 1); if (q.own) diff++; if (!q.open) return; cap += q.cap; bk += q.booked; if (!q.unset && q.left === 0) so++; });
    if (c.view === 'release') return `The hotel’s usual is ${P.plural(h.release, 'day')}. ${diff ? diff + (diff === 1 ? ' night is' : ' nights are') : 'No nights are'} different.`;
    if (!am.size) return (T.every((r) => r.allot == null) ? 'No rooms yet. Select nights to add an allotment.' : 'No nights on sale in this period.') ;
    if (c.view === 'allotment') { const k = [...am.keys()], m = k.sort((x, y) => am.get(y) - am.get(x))[0]; return k.length === 1 ? `${P.plural(m, 'room')} every night.` : `${P.plural(m, 'room')} on most nights, between ${Math.min(...k)} and ${Math.max(...k)}.`; }
    const x = Object.values(extra), tail = x.length ? ` ${P.plural(x.length, 'room type')} ${x.length === 1 ? 'has' : 'have'} ${st ? (x.length === 1 ? x[0] + ' more' : 'more') : 'stopped nights'}.` : '';
    return `${cap ? Math.round((bk / cap) * 100) : 0}% of rooms booked, ${so ? P.plural(so, 'night') : 'no nights'} sold out${st ? `, ${st} stopped` : ''}.${tail}`;
  };
  const usual = (h, c, T) => { const [a, b] = shown(c), m = new Map(); D.range(a, b).forEach((s) => { const q = P.night(h, T, s, 'allotment'); if (!q.past && !q.unset) m.set(q.a, (m.get(q.a) || 0) + 1); }); return m.size ? [...m].sort((x, y) => y[1] - x[1])[0][0] : null; };

  P.tabAvailability = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const staff = P.isStaff(), c = P.cal(h, 'availability'), all = c.room === 'all', T = P.targets(h, c.room), yr = c.zoom === 'year', allot = P.can('raiseAllot') || P.can('lowerAllot'), edit = allot || P.can('release') || P.can('stop'), mode = c.view === 'allotment' ? usual(h, c, T) : null;
    const cell = (s) => {
      const q = P.night(h, T, s, c.view), p = D.parts(s); if (c.view === 'allotment' && q.lv === 'base' && mode != null) q.lv = q.a > mode ? 'up2' : q.a < mode ? 'below' : 'base';
      const why = q.past ? 'Past night' : q.stop ? 'Selling stopped' : !q.open ? 'Taken back by the hotel' : '';
      q.tip = `${D.wd(s)} ${D.MON[p.m]}${why ? '\n' + why : `\nRooms left: ${q.left}`}\nAllotment: ${q.unset ? 'Not set' : q.a}\nRelease period: ${q.rel == null ? 'Mixed' : P.plural(q.rel, 'day')}`; if (c.view !== 'rooms') q.own = false; return q;
    };
    const V = staff ? [['rooms', 'Rooms left', 'Rooms still on sale that night.'], ['allotment', 'Allotment', 'Rooms on sale that night, booked or not.'], ['release', 'Release period', 'How many days before arrival unsold rooms go back to the hotel.']] : [['rooms', 'Rooms left', 'Rooms you can still sell that night.'], ['allotment', 'Allotment', 'Rooms the hotel gives you to sell, booked or not.'], ['release', 'Release period', 'How many days before arrival unsold rooms go back.']];
    const no = ['Not on sale', [['stopped', 'Selling stopped'], ['closed', 'Taken back by the hotel']]];
    const lg = c.view === 'rooms' ? [['Rooms booked', [['low', 'Up to 40%'], ['high', 'Over 70%'], ['medium', 'Up to 70%'], ['sold', 'Sold out']]], no].concat(yr ? [] : [['Marked nights', [['dot', 'Different release period']]]]) : c.view === 'allotment' ? [[staff ? 'Rooms on sale' : 'Rooms from the hotel', [['base', 'Same as most nights'], ['below', 'Fewer than most nights'], ['up2', 'More than most nights']]], no] : [['Release period', [['base', 'The hotel’s usual'], ['up2', 'Different']]], no];
    const max = (r) => (r.maxG ? 'Up to ' + P.plural(r.maxG, 'guest') : 'Guests not set');
    return `<p class="meta">${staff ? 'The rooms your hotel has on sale each night.' : 'The rooms you can sell at this hotel each night.'}</p><div class="split">${list(h, c, [{ id: 'all', name: 'Whole hotel', sub: P.plural(h.rooms.length, 'room type') }].concat(h.rooms.map((r) => ({ id: r.id, name: r.name, sub: max(r) }))))}
      <div class="detail"><div class="panel">${barHead(all ? 'Whole hotel' : e(T[0].name), edit ? (all ? 'Changes apply to every room type.' : 'Changes apply to this room type only.') : 'You can see availability but not change it.')}
      <div class="views" role="group" aria-label="What the calendar shows">${V.map(([k, t, x]) => `<button type="button" data-act="calView" data-v="${k}" aria-pressed="${k === c.view}"><b>${t}</b>${x}</button>`).join('')}</div><hr>
      ${periodHead(h, c, statLine(h, c, T))}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG(lg)}</div>${edit ? P.availBar(h, c, T) : ''}</div></div>`;
  };

  P.availBar = (h, c, T) => {
    const n = c.nights.length; if (!n) return idleBar();
    const on = P.onSale(h, c), any = c.nights.some((s) => T.some((r) => P.av(h, r, s).stop)), off = !on.length, st = P.can('stop'), allot = P.can('raiseAllot') || P.can('lowerAllot');
    const title = P.plural(n, 'night') + ' selected', acts = P.btn('Clear', 'selClear', 'tertiary') + (any && st ? P.btn('Sell again', 'sellAgain', 'secondary') : '') + (!off && st ? P.btn('Stop selling', 'stopSell', 'secondary') : '') + (!off ? P.btn('Save nights', 'availSave', 'primary') : '');
    if (off) {
      const J = c.just === 'stopped'; let al = '';
      if (J) { const bk = c.nights.map((s) => T.reduce((t, r) => t + P.av(h, r, s).b, 0)), sum = bk.reduce((a, b) => a + b, 0), day = (s) => D.WDL[D.dow(s)]; al = P.alert('info', n === 1 ? 'You stopped selling this night' : `You stopped selling these ${n} nights`, n === 1 ? `Bookings are kept: ${P.plural(bk[0], 'room')}. New stays can’t include this night.` : n === 2 && day(c.nights[0]) !== day(c.nights[1]) ? `Bookings are kept: ${P.plural(bk[0], 'room')} on ${day(c.nights[0])} and ${bk[1]} on ${day(c.nights[1])}. New stays can’t include either night.` : `Bookings are kept: ${P.plural(sum, 'room night')} in all. New stays can’t include any of these nights.`); }
      return `<div class="editbar">${barHead(title, describe(c) + (J ? '. Not on sale.' : `. Not on sale, so new stays can’t include ${n === 1 ? 'it' : 'them'}.`), acts)}${al}</div>`;
    }
    const cur = P.current(h, c), er = c.err || {}, a = P.common(cur.a), rel = P.common(cur.rel), up = P.can('raiseAllot'), dn = P.can('lowerAllot'), lim = up && !dn ? ' You can raise this, not lower it.' : dn && !up ? ' You can lower this, not raise it.' : '';
    const ah = (cur.a.every((x) => x == null) ? 'Not set yet.' : a == null ? 'Now different on these nights.' : `Now ${P.plural(a, 'room')}.`) + (c.room === 'all' ? ' Each room type gets this number.' : '') + lim;
    const rh = rel == null ? 'Now different on these nights.' : `Now ${P.plural(rel, 'day')} before arrival${rel === h.release ? ', the hotel’s usual.' : `. The hotel’s usual is ${h.release}.`}`;
    const unit = (v, w) => (String(v).trim() === '1' ? w : w + 's');
    const fs = (allot ? P.field({ id: 'a-a', on: 'barIn', k: 'a', label: 'Allotment per night', unit: unit(c.d.a, 'room'), value: c.d.a == null ? '' : c.d.a, ph: cur.a.every((x) => x == null) ? '0' : 'Mixed', err: er.a, help: ah }) : '') + (P.can('release') ? P.field({ id: 'a-rel', on: 'barIn', k: 'rel', label: 'Release period', unit: unit(c.d.rel, 'day'), value: c.d.rel == null ? '' : c.d.rel, ph: 'Mixed', err: er.rel, help: rh }) : '');
    const back = P.can('release') && cur.rel.some((x) => x !== h.release) ? `<div>${P.btn(`Use the usual ${P.plural(h.release, 'day')}`, 'useUsual', 'link')}</div>` : '';
    return `<div class="editbar">${barHead(title, describe(c) + '. Live as soon as you save.', acts)}${rangePart(c)}<div class="cols c2">${fs}</div>${back}<div id="barmsg">${P.availMsg(h, c)}</div></div>`;
  };
  /* Messages that follow what is typed. */
  P.availMsg = (h, c) => {
    if (c.miss) return P.alert('bad', `You don’t have the “${c.miss === 'lower' ? 'Lower' : 'Raise'} allotment” permission`, c.miss === 'lower' ? 'You can add rooms on these nights, not take them away. To lower the allotment, ask the operator you have the contract with.' : 'You can take rooms away on these nights, not add them. To raise the allotment, ask the operator you have the contract with.');
    const cur = P.current(h, c), n = P.onSale(h, c).length, out = [], a = /^\d+$/.test((c.d.a || '').trim()) ? +c.d.a : null, r = /^\d{1,3}$/.test((c.d.rel || '').trim()) ? +c.d.rel : null;
    const ch = a != null && cur.a.some((x) => (x || 0) !== a), over = a == null ? [] : cur.b.filter((x) => x > a);
    if (ch && over.length && P.can('lowerAllot')) { const x = P.common(over), one = over.length === cur.b.length && x != null; out.push(P.alert('warn', one ? `${P.plural(a, 'room')} is below the ${x} already booked` : `${P.plural(a, 'room')} is below the rooms already booked on some nights`, `You can still save. ${one ? `The ${P.plural(x, 'booking')} on ${n === 1 ? 'this night' : 'each night'} are kept` : 'All bookings are kept'}, and no new rooms are sold${one ? '' : ' there'}.`)); }
    const o = P.common(cur.rel);
    if (r != null && o != null && r !== o) { const g = o - r, l = P.onSale(h, c); out.push(P.alert('info', `${P.plural(Math.abs(g), `${g > 0 ? 'more' : 'fewer'} day`)} to sell ${n === 1 ? 'this night' : 'these nights'}`, n === 1 ? `Unsold rooms go back on ${D.full(D.add(l[0], -r)).replace(/ \d{4}$/, '')} instead of ${D.full(D.add(l[0], -o)).replace(/ \d{4}$/, '')}. Rooms already booked are kept.` : `Unsold rooms go back ${P.plural(r, 'day')} before each night instead of ${o}. Rooms already booked are kept.`)); }
    return out.join('<div style="height:8px"></div>');
  };
})(window.PHM);
