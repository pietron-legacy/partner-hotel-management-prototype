/* Costs and Availability: room list on the left, calendar and edit bar on the right. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc;

  /* What each calendar remembers while you move around. */
  P.cal = (h, kind) => {
    const k = kind + ':' + h.id, u = (S.ui.cals = S.ui.cals || {});
    if (!u[k]) u[k] = { kind, room: (h.rooms[0] || {}).id, multi: null, zoom: 'months', y: 2027, m: 1, q: '', nights: [], range: null, d: {}, t: {}, err: {}, base: null, just: null };
    const c = u[k]; if (!h.rooms.some((r) => r.id === c.room)) c.room = (h.rooms[0] || {}).id; if (c.multi) c.multi = c.multi.filter((id) => h.rooms.some((r) => r.id === id));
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
    const T = P.targets(h, c), on = P.onSale(h, c), l = []; T.forEach((r) => on.forEach((s) => l.push(P.av(h, r, s)))); return { a: l.map((x) => x.a), rel: l.map((x) => x.rel), b: l.map((x) => x.b) };
  };
  P.onSale = (h, c) => c.nights.filter((s) => !P.targets(h, c).every((r) => P.av(h, r, s).stop));
  P.fill = (h, c) => {
    if (!c.nights.length || (c.kind === 'costs' && !(room(h, c) || {}).cost)) return; const v = P.current(h, c);
    Object.keys(v).forEach((k) => { if (k === 'b' || c.t[k]) return; const x = P.common(v[k]); c.d[k] = x == null ? '' : c.kind === 'costs' ? x.toFixed(2) : String(x); });
  };
  const describe = (c) => {
    const l = c.nights, n = l.length; if (n === 1) return D.full(l[0]); if (n === 2) return D.pair(l[0], l[1], 'and'); if (D.contig(l)) return D.pair(l[0], l[n - 1], 'to');
    const [a, b] = shown(c), i = l.filter((s) => s >= a && s <= b).length, late = l.filter((s) => s > b).length, early = n - i - late;
    if (i === n) return D.pair(l[0], l[n - 1], 'to').replace(/^/, 'Between ').replace(' to ', ' and ');
    return P.and([i && P.plural(i, 'night') + ' shown', early && early + ' earlier', late && late + ' later'].filter(Boolean));
  };

  /* ---------- pieces ---------- */
  const periodHead = (h, c, line) => {
    const yr = c.zoom === 'year', n = D.parts(D.iso(c.y, c.m + 1, 1)), title = yr ? String(c.y) : c.y === n.y ? `${D.MON[c.m]} – ${D.MON[n.m]} ${c.y}` : `${D.MON[c.m]} ${c.y} – ${D.MON[n.m]} ${n.y}`;
    const lo = yr ? c.y <= 2027 : c.y === 2027 && c.m === 0, hi = yr ? c.y >= 2028 : c.y === 2028 && c.m >= 10;
    return `<div class="bar-head"><div><div class="period"><span class="arrows"><button type="button" data-act="calMove" data-d="-1" aria-label="${yr ? 'Previous year' : 'Previous month'}"${lo ? ' disabled' : ''}>${P.icon('left', 18)}</button><button type="button" data-act="calMove" data-d="1" aria-label="${yr ? 'Next year' : 'Next month'}"${hi ? ' disabled' : ''}>${P.icon('right', 18)}</button></span><h2>${title}</h2></div>${line ? `<p>${e(line)}</p>` : ''}</div><div class="acts">${P.seg('calZoom', [['months', '2 months'], ['year', 'Year']], c.zoom)}</div></div>`;
  };
  /* cell(iso) -> {lv, body, tip, own, dead}. In 2 months a night is a card: day, value, and release period in Availability. */
  const months = (c, cell, edit) => {
    const one = (y, m) => {
      let x = D.WD.map((w, i) => (edit ? `<button type="button" class="wd" data-act="weekday" data-y="${y}" data-m="${m}" data-w="${i}" aria-label="Every ${D.WDL[i]} in ${D.MON[m]}">${w}</button>` : `<div class="wd">${w}</div>`)).join('') + '<span></span>'.repeat(D.dow(D.iso(y, m, 1)));
      for (let d = 1; d <= D.days(y, m); d++) x += night(c, D.iso(y, m, d), cell, edit, d);
      return `<div class="month"><h3>${D.MON[m]}</h3><div class="grid7">${x}</div></div>`;
    };
    const n = D.parts(D.iso(c.y, c.m + 1, 1));
    return `<div class="months ${c.base ? 'dim' : ''}" data-kind="${c.kind}" data-cal>${one(c.y, c.m)}${one(n.y, n.m)}</div>`;
  };
  const night = (c, s, cell, edit, d) => {
    const q = cell(s), dead = past(s) || !edit, sel = c.nights.includes(s);
    return `<button type="button" class="n ${d ? 'card-n' : 'lv-' + q.lv}${dead ? ' past' : ''}${sel ? ' sel' : ''}" data-act="night" data-n="${s}" data-tip="${e(q.tip)}" aria-label="${e(q.tip.replace(/\n/g, ', '))}"${dead ? ' aria-disabled="true"' : ` aria-pressed="${sel}"`}>${d ? `<span class="dn">${d}</span>${q.body}` : ''}${q.own && d ? '<i class="own"></i>' : ''}</button>`;
  };
  const year = (c, cell, edit) => {
    let x = '<span></span>'; for (let d = 1; d <= 31; d++) x += `<div class="h">${d}</div>`;
    for (let m = 0; m < 12; m++) { x += `<button type="button" class="m" data-act="openMonth" data-m="${m}" aria-label="Open ${D.MON[m]}">${D.MON[m].slice(0, 3)}</button>`; for (let d = 1; d <= 31; d++) x += d <= D.days(c.y, m) ? night(c, D.iso(c.y, m, d), cell, edit, 0) : '<span></span>'; }
    return `<div class="year-wrap"><div class="year ${c.base ? 'dim' : ''}" data-cal>${x}</div></div>`;
  };
  const LG = (groups) => `<div class="legend">${groups.map(([t, l, html]) => `<div${l.length > 3 ? ' class="wide"' : ''}><b>${t}</b>${html || `<div class="${l.length > 3 ? 'two' : 'one'}">${l.map(([k, x]) => `<span><i class="${k === 'dot' ? 'dot' : 'lv-' + k}">${k === 'stopped' ? '×' : k === 'closed' ? '–' : ''}</i>${x}</span>`).join('')}</div>`}</div>`).join('')}</div>`;
  const list = (h, c, rows) => { const q = c.q.toLowerCase(), l = rows.filter((r) => !q || r.name.toLowerCase().includes(q)); return `<div class="rooms"><div class="s">${P.search('cq', 'calSearch', 'Search room types', c.q)}</div><div class="list" data-keep="rooms">${l.map((r) => `<button type="button" data-act="calRoom" data-id="${r.id}" aria-pressed="${r.id === c.room}"><span><b>${e(r.name)}</b><small>${e(r.sub)}</small></span>${r.end || ''}</button>`).join('') || '<div class="empty">No room types match.</div>'}</div></div>`; };
  const barHead = (t, p, acts) => `<div class="bar-head"><div><h2>${t}</h2><p>${e(p)}</p></div><div class="acts">${acts || ''}</div></div>`;
  /* The same in Costs and Availability: the offer after two clicks, then the date range with its days. */
  const idleBar = (no) => `<div class="editbar idle">${barHead('Change nights', no || 'Click or drag to select the nights to change.')}</div>`;
  const rangePart = (c) => {
    const n = c.nights.length;
    let extra = '';
    if (n === 2 && !c.range && D.diff(c.nights[1], c.nights[0]) > 1) { const [a, b] = c.nights, p = D.parts(a), q = D.parts(b), cnt = D.range(a, b).length; extra = `<div class="offer"><span>Include every night from ${p.m === q.m ? p.d : p.d + ' ' + D.MON[p.m]} to ${q.d} ${D.MON[q.m]}</span>${P.btn(`Select all ${cnt} nights`, 'takeRange', 'link')}</div>`; }
    if (c.range) { const r = c.range, p = D.parts(r.from), q = D.parts(r.to), y = q.y, from = p.y !== y ? D.short(r.from) + ' ' + p.y : p.m === q.m ? p.d : D.short(r.from), days = r.from === r.to ? '' : from + ' – '; extra = `<div class="rangerow"><div style="position:relative"><button type="button" class="field in icon" data-act="popOpen" data-pop="bar">${P.icon('cal', 18)}<span class="lab">Date range</span><span>${days}${D.short(r.to)} ${y}</span></button>${S.ui.pop && S.ui.pop.id === 'bar' ? P.popover(S.ui.pop) : ''}<div class="help">The first and last night of the range.</div></div><div role="group" aria-label="Days of the week"><span class="muted">Days of the week</span><div class="dows">${D.WD.map((w, i) => `<button type="button" class="pill" id="dow-${i}" data-act="dow" data-w="${i}" aria-pressed="${r.dows[i]}" aria-label="${D.WDL[i]}">${w}</button>`).join('')}</div></div></div>`; }
    return extra;
  };
  const noRooms = (h) => `<div class="card empty">${P.isStaff() ? 'This hotel has no room types yet.' : 'This hotel has no room types yet.<br><br>' + P.btn('Go to Room types', 'goRooms', 'secondary')}</div>`;

  const pencil = (label, act, off) => P.btn(label, act, 'secondary', { off });
  const figs = (l) => `<div class="figs" style="--n:${l.length}">${l.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;

  /* ---------- permissions: the message says what the user can't do and which number is accepted ---------- */
  const limit = (v, mn, mx, up, down, what, show) => (v < mx && !down ? `You can’t lower the ${what}. Enter ${show(mx)} or more.` : v > mn && !up ? `You can’t raise the ${what}. Enter ${show(mn)} or less.` : '');
  const amount = (h, k, raw, l, what) => { const v = P.num(raw); return isNaN(v) ? 'Enter an amount.' : k === 'room' && v === 0 ? 'Enter more than 0.' : l ? limit(v, Math.min(...l), Math.max(...l), P.can('raiseCosts'), P.can('lowerCosts'), what, (x) => P.money(h, x)) : ''; };
  const WHAT = { room: 'room cost', adult: 'extra adult cost', child: 'extra child cost' };
  const whole = (raw, l) => (!/^\d{1,4}$/.test(String(raw).trim()) ? 'Enter a whole number of rooms.' : l.length ? limit(+raw, Math.min(...l), Math.max(...l), P.can('raiseAllot'), P.can('lowerAllot'), 'allotment', String) : '');
  P.costPerm = (h, c) => {
    const r = room(h, c), cur = c.nights.length && r.cost ? P.current(h, c) : null, out = {};
    if (cur) ['room', 'adult', 'child'].forEach((k) => { if (c.d[k] == null || c.d[k] === '') return; const m = amount(h, k, c.d[k], cur[k], WHAT[k]); if (m) out[k] = m; });
    return { out };
  };
  P.allotPerm = (h, c) => {
    const out = {}, cur = P.current(h, c), has = (k) => c.d[k] != null && c.d[k] !== '';
    if (has('a') && cur.a.length) { const m = whole(c.d.a, cur.a.map((x) => x || 0)); if (m) out.a = m; }
    if (has('rel') && (!/^\d{1,3}$/.test(c.d.rel.trim()) || +c.d.rel > 365)) out.rel = 'Enter a whole number of days from 0 to 365.';
    return { out };
  };
  P.basePerm = (h, c) => {
    const r = room(h, c), out = {};
    Object.keys(c.base).forEach((k) => { const m = c.kind === 'costs' ? amount(h, k, c.base[k], r.cost ? [r.cost[k]] : null, k === 'room' ? 'base cost' : WHAT[k]) : whole(c.base[k], r.allot == null ? [0] : [r.allot]).replace('the allotment', 'the base allotment'); if (m) out[k] = m; });
    return { out };
  };
  const bad = (c) => Object.keys(c.err || {}).length > 0;

  /* ---------- H6 to H7c, H18a to H18c: Costs ---------- */
  const costSub = (h, r) => { const l = []; if (r.cost && P.hasAdult(r) && r.cost.adult) l.push('Adult +' + P.money(h, r.cost.adult)); if (r.cost && P.hasChild(r) && r.cost.child) l.push('Child +' + P.money(h, r.cost.child)); return l.join(' · ') || 'No extra guests'; };
  P.tabCosts = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const c = P.cal(h, 'costs'), r = room(h, c), can = P.can('raiseCosts') || P.can('lowerCosts'), edit = can && !!r.cost, yr = c.zoom === 'year', A = P.hasAdult(r), C = P.hasChild(r), sy = P.sym(h);
    const cell = (s) => {
      const v = P.nightCost(r, s); if (!v) return { lv: 'base', body: '<span class="val lv-base">–</span>', tip: D.full(s) + ': no base cost' };
      const p = Math.round((v.room / r.cost.room - 1) * 100), lv = P.costLevel(v.room, r.cost.room), t = P.moneyInt(h, v.room);
      return { lv, body: `<span class="val lv-${lv}"><b>${e(t)}</b></span>`, tip: `${D.full(s)}: ${t}${p ? `, ${Math.abs(p)}% ${p > 0 ? 'above' : 'below'} base` : ', base cost'}` };
    };
    const gs = P.plural(r.base, 'guest');
    const fields = (id, on, v, er, now, lab) => `<div class="cols c3">${[['room', lab, true], ['adult', 'Extra adult per night', A], ['child', 'Extra child per night', C]].filter((f) => f[2]).map(([k, l]) => P.field({ id: id + k, on, k, label: l, pre: sy, value: v[k] == null ? '' : v[k], ph: 'Mixed', err: er[k], help: (k === 'room' ? `Cost for ${gs}.` : `Added for each guest above ${r.base}.`) + now(k) })).join('')}</div>`;
    const own = r.cost ? P.ownNights(r, c.y) : 0; let top;
    if (c.base) {
      top = barHead(e(r.name), !r.cost ? 'Sets the base cost. It applies to every night without its own cost.' : 'Changes the base cost. ' + (own ? `The ${P.plural(own, 'night')} with their own cost stay the same.` : 'It applies to every night.'), P.btn('Cancel', 'baseCancel', 'tertiary') + P.btn('Save base cost', 'baseSave', 'primary', { off: bad(c) })) +
        fields('b-', 'baseIn', c.base, c.err || {}, (k) => (r.cost ? ` Currently ${P.money(h, r.cost[k])}.` : ''), 'Base cost per night');
    } else {
      const may = r.cost ? can : P.can('baseCosts');
      top = barHead(e(r.name), (r.cost ? 'The base cost applies to every night without its own cost.' : 'This room type has no base cost.') + (may ? '' : r.cost ? ' You can’t change it.' : ' You can’t set the base cost.'), pencil(r.cost ? 'Edit base cost' : 'Add base cost', 'baseEdit', !may)) +
        figs([['Base cost', r.cost ? P.money(h, r.cost.room) : 'Not set'], ['Covers', gs], ['Extra adult', A && r.cost ? P.money(h, r.cost.adult) : 'None'], ['Extra child', C && r.cost ? P.money(h, r.cost.child) : 'None'], ['Own-cost nights', `${own} in ${c.y}`]]);
    }
    const line = c.base ? 'Nights can be selected once the base cost is saved or cancelled.' : yr ? 'Hover over a night to see its cost.' : '';
    let bar = c.base ? '' : idleBar(!can ? 'You can’t change the cost of these nights.' : !r.cost ? 'Nights can be selected once the base cost is saved.' : '');
    if (c.nights.length && !c.base && edit) {
      const cur = P.current(h, c), lowers = cur.room.some((x) => x > r.cost.room), raises = cur.room.some((x) => x < r.cost.room), ub = c.nights.some((s) => P.nightCost(r, s).own) && !(lowers && !P.can('lowerCosts')) && !(raises && !P.can('raiseCosts'));
      const now = (k) => { const x = P.common(cur[k]); return x == null ? ' Currently mixed.' : ` Currently ${P.money(h, x)}.`; };
      bar = `<div class="editbar">${barHead(P.plural(c.nights.length, 'night') + ' selected', describe(c) + '. Changes apply when you save.', P.btn('Clear', 'selClear', 'tertiary') + (ub ? P.btn('Use base cost', 'useBase', 'secondary') : '') + P.btn('Save nights', 'costSave', 'primary', { off: bad(c) }))}${rangePart(c)}${fields('c-', 'barIn', c.d, c.err || {}, now, 'Room cost per night')}${A || C ? `<p class="meta">The room cost covers the ${gs} with the highest extra cost. Every other guest adds their own extra cost.</p>` : ''}</div>`;
    }
    return `<p class="meta">The cost of each room per night${h.cur ? ', in ' + h.cur : ''} with tax included.</p><div class="split">${list(h, c, h.rooms.map((x) => ({ id: x.id, name: x.name, sub: costSub(h, x), end: x.cost ? `<b>${P.money(h, x.cost.room)}</b>` : P.tag(['Not set', 'yellow']) })))}
      <div class="detail"><div class="panel">${top}<hr>${periodHead(h, c, line)}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG([['At or below the base cost', [['base', 'Base cost'], ['below', 'Below base']]], ['Above the base cost', [['up1', 'Up to 20% above'], ['up3', 'Up to 40% above'], ['up2', 'Up to 30% above'], ['up4', 'Over 40% above']]]])}</div>${bar}</div></div>`;
  };

  /* ---------- H8 to H10a, H18, H18d: Availability ---------- */
  const relRow = (n, own) => `<span class="rel${own ? ' own-rel' : ''}">${P.icon('page', 14)}${n}</span>`;
  const statLine = (h, c, r) => {
    let cap = 0, bk = 0, so = 0, st = 0;
    D.range(...shown(c)).forEach((s) => { const q = P.night(h, r, s); if (q.past) return; if (q.stop) { st++; return; } if (q.closed || q.lv === 'none') return; cap += q.a; bk += Math.min(q.a, q.b); if (q.left === 0) so++; });
    if (r.allot == null && !cap) return 'No rooms on sale.';
    return `${cap ? Math.round((bk / cap) * 100) : 0}% of rooms booked, ${P.plural(so, 'night')} sold out${st ? `, ${st} stopped` : ''}.`;
  };
  P.tabAvailability = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const c = P.cal(h, 'availability'), r = room(h, c), yr = c.zoom === 'year', allot = P.can('raiseAllot') || P.can('lowerAllot'), edit = allot || P.can('release') || P.can('stop');
    const cell = (s) => {
      const q = P.night(h, r, s), why = q.past ? 'Past night' : q.stop && !q.closed ? 'Selling stopped' : q.closed ? 'Taken back by the hotel' : '';
      const body = q.closed ? '<span class="val lv-closed whole">–</span>' : `<span class="val lv-${q.lv}">${q.stop ? '×' : q.a == null ? '–' : `<b>${q.left}</b>/${q.a}`}</span>${relRow(q.rel, q.ownRel)}`;
      return { lv: q.lv, body, own: !q.closed && (q.ownA || q.ownRel), tip: `${D.wd(s)} ${D.MON[D.parts(s).m]}${why ? '\n' + why : `\nRooms left: ${q.left}`}\nAllotment: ${q.a == null ? 'Not set' : q.a}\nRelease period: ${P.plural(q.rel, 'day')}` };
    };
    let top;
    const own = P.ownAvail(h, r, c.y);
    if (c.base) {
      const er = c.err || {};
      top = barHead(e(r.name), r.allot == null ? 'Sets the base allotment. It applies to every night without its own allotment.' : 'Changes the base allotment. ' + (own.a ? `The ${P.plural(own.a, 'night')} with their own allotment stay the same.` : 'It applies to every night.'), P.btn('Cancel', 'baseCancel', 'tertiary') + P.btn('Save base allotment', 'baseSave', 'primary', { off: bad(c) })) +
        `<div class="cols c2">${P.field({ id: 'b-a', on: 'baseIn', k: 'a', label: 'Base allotment per night', unit: String(c.base.a).trim() === '1' ? 'room' : 'rooms', value: c.base.a, err: er.a, help: 'The rooms on sale each night.' + (r.allot == null ? '' : ` Currently ${r.allot}.`) })}</div>`;
    } else {
      top = barHead(e(r.name), (r.allot == null ? 'This room type has no base allotment.' : 'The base allotment applies to every night without its own allotment.') + (allot ? '' : ' You can’t change it.'), pencil(r.allot == null ? 'Add base allotment' : 'Edit base allotment', 'baseEdit', !allot)) +
        figs([['Base allotment', r.allot == null ? 'Not set' : P.plural(r.allot, 'room')], ['Own-allotment nights', `${own.a} in ${c.y}`], ['Hotel release period', P.plural(h.release, 'day')], ['Own-release nights', `${own.rel} in ${c.y}`]]);
    }
    const no = ['Not on sale', [['stopped', 'Selling stopped'], ['closed', 'Taken back by the hotel']]], booked = ['Rooms booked', [['low', 'Up to 40%'], ['high', 'Over 70%'], ['medium', 'Up to 70%'], ['sold', 'Sold out']]];
    const sample = ['Each night', [], `<div class="sample"><div class="n card-n"><span class="dn">14</span><span class="val lv-low"><b>3</b>/10</span>${relRow(7)}</div><div><span>Day</span><span>Rooms left / allotment</span><span>Release period, in days</span></div></div>`];
    const max = (x) => (x.maxG ? 'Up to ' + P.plural(x.maxG, 'guest') : 'Guests not set');
    return `<p class="meta">The number of rooms on sale each night.</p><div class="split">${list(h, c, h.rooms.map((x) => ({ id: x.id, name: x.name, sub: max(x) })))}
      <div class="detail"><div class="panel">${top}<hr>
      ${periodHead(h, c, c.base ? 'Nights can be selected once the base allotment is saved or cancelled.' : statLine(h, c, r))}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG(yr ? [booked, no] : [sample, booked, no, ['Marked nights', [['dot', 'Different from usual']]]])}</div>${c.base ? '' : edit ? P.availBar(h, c) : idleBar('You can’t change the availability of these nights.')}</div></div>`;
  };

  /* H9d: one change for several room types. The field only shows in that flow (c.multi), as in the design. */
  const roomsField = (h, c) => {
    if (!c.multi) return ''; const open = S.ui.pop && S.ui.pop.id === 'rooms', l = h.rooms.filter((r) => c.multi.includes(r.id));
    return `<div style="position:relative"><button type="button" class="field in" data-act="popOpen" data-pop="rooms" aria-expanded="${!!open}"><span class="lab">Room types</span><span class="names">${e(l.map((r) => r.name).join(', '))}</span><span class="chev">${P.icon('down', 16)}</span></button>${open ? `<div class="pop up picks" style="left:0">${h.rooms.map((r) => `<button type="button" role="checkbox" aria-checked="${c.multi.includes(r.id)}" data-act="popRoom" data-id="${r.id}"><i>${c.multi.includes(r.id) ? '✓' : ''}</i>${e(r.name)}</button>`).join('')}</div>` : ''}</div>`;
  };
  P.availBar = (h, c) => {
    const n = c.nights.length; if (!n) return idleBar();
    const T = P.targets(h, c), on = P.onSale(h, c), any = c.nights.some((s) => T.some((r) => P.av(h, r, s).stop)), off = !on.length, st = P.can('stop'), er = c.err || {}, up = P.can('raiseAllot'), dn = P.can('lowerAllot'), rl = P.can('release');
    const title = P.plural(n, 'night') + ' selected', acts = P.btn('Clear', 'selClear', 'tertiary') + (any ? P.btn('Sell again', 'sellAgain', 'secondary', { off: !st }) : '') + (!off ? P.btn('Stop selling', 'stopSell', 'secondary', { off: !st }) + (up || dn || rl ? P.btn('Save nights', 'availSave', 'primary', { off: bad(c) }) : '') : '');
    const cant = ' You can’t stop or reopen sales.';
    if (off) return `<div class="editbar">${barHead(title, describe(c) + '. Not on sale.' + (st ? '' : cant), acts)}${roomsField(h, c)}${c.just === 'stopped' ? P.alert('info', `You stopped selling ${n === 1 ? 'this night' : `these ${n} nights`}`, `New stays cannot include ${n === 1 ? 'this night' : 'these nights'}. The bookings already made are kept.`) : ''}</div>`;
    const cur = P.current(h, c), a = P.common(cur.a), rel = P.common(cur.rel), unset = cur.a.every((x) => x == null), unit = (v, w) => (String(v).trim() === '1' ? w : w + 's');
    const ah = !up && !dn ? 'You can’t change the allotment.' : up !== dn ? `Currently ${unset ? 'not set' : a == null ? 'mixed' : P.plural(a, 'room')}. It can only be ${up ? 'raised' : 'lowered'}.` : `The rooms on sale each night. Currently ${unset ? 'not set' : a == null ? 'mixed' : a}.`;
    const fs = P.field({ id: 'a-a', on: 'barIn', k: 'a', label: 'Allotment per night', unit: unit(c.d.a, 'room'), value: c.d.a == null ? '' : c.d.a, ph: unset ? 'Not set' : 'Mixed', err: er.a, help: ah, ro: !up && !dn }) + P.field({ id: 'a-rel', on: 'barIn', k: 'rel', label: 'Release period', unit: unit(c.d.rel, 'day'), value: c.d.rel == null ? '' : c.d.rel, ph: 'Mixed', err: er.rel, help: rl ? `When unsold rooms return. Currently ${rel == null ? 'mixed' : P.plural(rel, 'day')}.` : 'You can’t change the release period.', ro: !rl });
    const back = rl && cur.rel.some((x) => x !== h.release) ? `<div>${P.btn(`Use the usual ${P.plural(h.release, 'day')}`, 'useUsual', 'link')}</div>` : '';
    return `<div class="editbar">${barHead(title, describe(c) + '.' + (!st ? cant : c.multi && T.length > 1 ? ` Changes apply to ${T.length} room types when you save.` : ' Changes apply when you save.'), acts)}${roomsField(h, c)}${rangePart(c)}<div class="cols c2">${fs}</div>${back}<div id="barmsg">${P.availMsg(h, c)}</div></div>`;
  };
  /* Messages that follow what is typed. */
  P.availMsg = (h, c) => {
    if (bad(c)) return '';
    const cur = P.current(h, c), l = P.onSale(h, c), n = l.length, out = [], a = /^\d+$/.test((c.d.a || '').trim()) ? +c.d.a : null, r = /^\d{1,3}$/.test((c.d.rel || '').trim()) ? +c.d.rel : null;
    const ch = a != null && cur.a.some((x) => (x || 0) !== a), over = a == null ? [] : cur.b.filter((x) => x > a);
    if (ch && over.length && P.can('lowerAllot')) { const x = P.common(over), one = over.length === cur.b.length && x != null; out.push(P.alert('warn', `${P.plural(a, 'room')} is below the ${one ? x + ' already booked' : 'rooms already booked on some nights'}`, one ? `Saving keeps the ${P.plural(x, 'booking')} on ${n === 1 ? 'this night' : 'each night'} and stops new sales.` : 'Saving keeps all bookings and stops new sales on those nights.')); }
    const o = P.common(cur.rel), day = (k) => D.full(D.add(l[0], -k)).replace(/ \d{4}$/, '');
    if (r != null && o != null && r !== o) { const g = o - r; out.push(P.alert('info', `${P.plural(Math.abs(g), `${g > 0 ? 'more' : 'fewer'} day`)} to sell ${n === 1 ? 'this night' : 'these nights'}`, n === 1 ? `Unsold rooms return to the hotel on ${day(r)} instead of ${day(o)}.` : `Unsold rooms return to the hotel ${P.plural(r, 'day')} before each night instead of ${o}.`)); }
    return out.join('<div style="height:8px"></div>');
  };
})(window.PHM);
