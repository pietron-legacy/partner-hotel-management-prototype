/* Costs and Availability: room list on the left, calendar and edit bar on the right. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc;

  /* What each calendar remembers while you move around. */
  P.cal = (h, kind) => {
    const k = kind + ':' + h.id, u = (S.ui.cals = S.ui.cals || {});
    if (!u[k]) u[k] = { kind, room: (h.rooms[0] || {}).id, multi: null, view: 'rooms', zoom: 'months', y: 2027, m: 1, q: '', nights: [], range: null, d: {}, t: {}, err: {}, base: null, just: null };
    const c = u[k]; if (!h.rooms.some((r) => r.id === c.room)) c.room = (h.rooms[0] || {}).id; if (c.multi) { c.multi = h.rooms.filter((r) => c.multi.includes(r.id)).map((r) => r.id); if (c.multi.length === 1) c.room = c.multi[0]; if (c.multi.length < 2) c.multi = null; }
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
  /* Values of the chosen nights in every ticked room type. A null is a night with no value yet. */
  P.current = (h, c) => {
    const T = P.targets(h, c), l = [];
    if (c.kind === 'costs') { const g = (k, R) => R.reduce((a, r) => a.concat(c.nights.map((s) => { const q = P.nightCost(r, s); return q ? q[k] : null; })), []); return { room: g('room', T), adult: g('adult', T.filter(P.hasAdult)), child: g('child', T.filter(P.hasChild)) }; }
    const on = P.onSale(h, c); T.forEach((r) => on.forEach((s) => l.push(P.av(h, r, s)))); return { a: l.map((x) => x.a), rel: l.map((x) => x.rel), b: l.map((x) => x.b) };
  };
  P.onSale = (h, c) => c.nights.filter((s) => !P.targets(h, c).every((r) => P.av(h, r, s).stop));
  /* Fields show the current value, or stay empty when the values are mixed. Typed values are kept. */
  P.fill = (h, c) => {
    if (!c.nights.length) return; const v = P.current(h, c);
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
  /* cell(iso) -> {lv, body, tip, own}. In 2 months a night is a card: the date, then its value. */
  const months = (c, cell, edit) => {
    const one = (y, m) => {
      let x = D.WD.map((w, i) => (edit ? `<button type="button" class="wd" data-act="weekday" data-y="${y}" data-m="${m}" data-w="${i}" aria-label="Every ${D.WDL[i]} in ${D.MON[m]}">${w}</button>` : `<div class="wd">${w}</div>`)).join('') + '<span></span>'.repeat(D.dow(D.iso(y, m, 1)));
      for (let d = 1; d <= D.days(y, m); d++) x += night(c, D.iso(y, m, d), cell, edit, d);
      return `<div class="month"><h3>${D.MON[m]}</h3><div class="grid7">${x}</div></div>`;
    };
    const n = D.parts(D.iso(c.y, c.m + 1, 1));
    return `<div class="months ${c.base ? 'dim' : ''}" data-kind="${c.kind}"${c.multi ? ' data-many' : ''} data-cal>${one(c.y, c.m)}${one(n.y, n.m)}</div>`;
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
  const LG = (groups) => `<div class="legend${groups.length > 3 ? ' four' : ''}">${groups.map(([t, l, html]) => `<div${html ? ' class="each"' : l.length > 3 ? ' class="wide"' : ''}><b>${t}</b>${html || `<div class="${l.length > 3 ? 'two' : 'one'}">${l.map(([k, x]) => `<span><i class="${k === 'dot' ? 'dot' : 'lv-' + k}">${k === 'stopped' ? '×' : k === 'closed' ? '–' : ''}</i>${x}</span>`).join('')}</div>`}</div>`).join('')}</div>`;
  const sample = (val, lv, text) => ['Each night', [], `<div class="sample"><div class="n card-n"><span class="dn">14</span><span class="val lv-${lv}">${val}</span></div><div><span>Date</span><span>${text}</span></div></div>`];
  /* The box ticks a room type as well as the others; its name opens only that one. */
  const list = (h, c, rows) => { const q = c.q.toLowerCase(), l = rows.filter((r) => !q || r.name.toLowerCase().includes(q)), on = P.targets(h, c).map((r) => r.id); return `<div class="rooms"><div class="s">${P.search('cq', 'calSearch', 'Search room types', c.q)}</div><div class="list" data-keep="rooms">${l.map((r) => `<div class="rm${on.includes(r.id) ? ' on' : ''}"><label><input type="checkbox" id="tick-${r.id}" data-ch="roomTick" data-id="${r.id}"${on.includes(r.id) ? ' checked' : ''} aria-label="Select ${e(r.name)}"></label><button type="button" data-act="calRoom" data-id="${r.id}"${on.includes(r.id) ? ' aria-current="true"' : ''}><span><b>${e(r.name)}</b><small>${e(r.sub)}</small></span>${r.end || ''}</button></div>`).join('') || '<div class="empty">No room types match.</div>'}</div></div>`; };
  const names = (T) => P.and(T.map((r) => r.name));
  const barHead = (t, p, acts) => `<div class="bar-head"><div><h2>${t}</h2><p>${e(p)}</p></div><div class="acts">${acts || ''}</div></div>`;
  /* The same in Costs and Availability: the offer after two clicks, then the date range with its days. */
  const idleBar = (no) => `<div class="editbar idle">${barHead('Change nights', no || 'Click or drag to select the nights to change.')}</div>`;
  const rangePart = (c) => {
    const n = c.nights.length;
    let extra = '';
    if (n === 2 && !c.range && D.diff(c.nights[1], c.nights[0]) > 1) { const [a, b] = c.nights, p = D.parts(a), q = D.parts(b), cnt = D.range(a, b).length; extra = `<div class="offer"><span>Include every night from ${p.m === q.m ? p.d : p.d + ' ' + D.MON[p.m]} to ${q.d} ${D.MON[q.m]}</span>${P.btn(`Select all ${cnt} nights`, 'takeRange', 'link')}</div>`; }
    if (c.range) { const r = c.range, p = D.parts(r.from), q = D.parts(r.to), y = q.y, from = p.y !== y ? D.short(r.from) + ' ' + p.y : p.m === q.m ? p.d : D.short(r.from), days = r.from === r.to ? '' : from + ' – '; extra = `<div class="rangerow"><div style="position:relative"><button type="button" class="field in icon" data-act="popOpen" data-pop="bar">${P.icon('cal', 18)}<span class="lab">Date range</span><span>${days}${D.short(r.to)} ${y}</span></button>${S.ui.pop && S.ui.pop.id === 'bar' ? P.popover(S.ui.pop) : ''}<div class="help">The first and last night of the range.</div></div><div role="group" aria-label="Days of the week"><b class="flab">Days of the week</b><div class="dows">${D.WD.map((w, i) => `<button type="button" class="pill" id="dow-${i}" data-act="dow" data-w="${i}" aria-pressed="${r.dows[i]}" aria-label="${D.WDL[i]}">${w}</button>`).join('')}</div></div></div>`; }
    return extra;
  };
  const noRooms = (h) => `<div class="card empty">${P.isStaff() ? 'This hotel has no room types yet.' : 'This hotel has no room types yet.<br><br>' + P.btn('Go to Room types', 'goRooms', 'secondary')}</div>`;

  const pencil = (label, act, off) => P.btn(label, act, 'secondary', { off });
  const figs = (l) => `<div class="figs" style="--n:${l.length}">${l.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;

  /* ---------- permissions: the message says what the user can't do and which number is accepted ---------- */
  const limit = (v, mn, mx, up, down, what, show) => (v < mx && !down ? `You can’t lower the ${what}. Enter ${show(mx)} or more.` : v > mn && !up ? `You can’t raise the ${what}. Enter ${show(mn)} or less.` : '');
  const amount = (h, k, raw, l, what) => { const v = P.num(raw); l = l && l.filter((x) => x != null); return isNaN(v) ? 'Enter an amount.' : k === 'room' && v === 0 ? 'Enter more than 0.' : l && l.length ? limit(v, Math.min(...l), Math.max(...l), P.can('raiseCosts'), P.can('lowerCosts'), what, (x) => P.money(h, x)) : ''; };
  const WHAT = { room: 'room cost', adult: 'extra adult cost', child: 'extra child cost' };
  const whole = (raw, l) => (!/^\d{1,4}$/.test(String(raw).trim()) ? 'Enter a whole number of rooms.' : l.length ? limit(+raw, Math.min(...l), Math.max(...l), P.can('raiseAllot'), P.can('lowerAllot'), 'allotment', String) : '');
  P.costPerm = (h, c) => {
    const cur = c.nights.length ? P.current(h, c) : null, out = {};
    if (cur) ['room', 'adult', 'child'].forEach((k) => { if (c.d[k] == null || c.d[k] === '' || !cur[k].length) return; const m = amount(h, k, c.d[k], cur[k], WHAT[k]); if (m) out[k] = m; });
    return { out };
  };
  P.allotPerm = (h, c) => {
    const out = {}, cur = P.current(h, c), has = (k) => c.d[k] != null && c.d[k] !== '';
    if (has('a') && cur.a.length) { const m = whole(c.d.a, cur.a.map((x) => x || 0)); if (m) out.a = m; }
    if (has('rel') && (!/^\d{1,3}$/.test(c.d.rel.trim()) || +c.d.rel > 365)) out.rel = 'Enter a whole number of days from 0 to 365.';
    return { out };
  };
  /* The room types a base value is for: extra costs only apply to those that take extra guests. */
  P.baseFor = (h, c, k) => P.targets(h, c).filter((r) => (k === 'adult' ? P.hasAdult(r) : k === 'child' ? P.hasChild(r) : true));
  P.baseVals = (h, c, k) => P.baseFor(h, c, k).map((r) => (k === 'a' ? r.allot : r.cost ? r.cost[k] : null));
  const mixed = (l) => l.length > 1 && P.common(l) == null && l.some((x) => x != null);
  P.mixed = mixed;
  P.basePerm = (h, c) => {
    const out = {};
    Object.keys(c.base).forEach((k) => { const l = P.baseVals(h, c, k), v = String(c.base[k]).trim(); if (v === '' && mixed(l)) return; const m = c.kind === 'costs' ? amount(h, k, v, l, k === 'room' ? 'base cost' : WHAT[k]) : whole(v, l.map((x) => x || 0)).replace('the allotment', 'the base allotment'); if (m) out[k] = m; });
    return { out };
  };
  const bad = (c) => Object.keys(c.err || {}).length > 0;

  /* ---------- H6 to H7f, H18a to H18c: Costs ---------- */
  const costSub = (h, r) => { const l = []; if (r.cost && P.hasAdult(r) && r.cost.adult) l.push('Adult +' + P.money(h, r.cost.adult)); if (r.cost && P.hasChild(r) && r.cost.child) l.push('Child +' + P.money(h, r.cost.child)); return l.join(' · ') || 'No extra guests'; };
  P.tabCosts = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const c = P.cal(h, 'costs'), T = P.targets(h, c), many = T.length > 1, r = T[0], priced = T.filter((x) => x.cost), none = T.filter((x) => !x.cost), can = P.can('raiseCosts') || P.can('lowerCosts'), edit = can && priced.length > 0, yr = c.zoom === 'year', sy = P.sym(h);
    const EX = { room: T, adult: T.filter(P.hasAdult), child: T.filter(P.hasChild) }, bases = T.map((x) => x.base), one = P.common(bases), gs = one != null ? P.plural(one, 'guest') : P.span(bases) + ' guests';
    const cell = (s) => {
      if (!many) {
        const v = P.nightCost(r, s); if (!v) return { lv: 'base', body: '<span class="val lv-base">–</span>', tip: D.full(s) + ': no base cost' };
        const p = r.cost ? Math.round((v.room / r.cost.room - 1) * 100) : 0, lv = r.cost ? P.costLevel(v.room, r.cost.room) : 'base', t = P.moneyInt(h, v.room);
        return { lv, body: `<span class="val lv-${lv}"><b>${e(t)}</b></span>`, tip: `${D.full(s)}: ${t}${p ? `, ${Math.abs(p)}% ${p > 0 ? 'above' : 'below'} base` : r.cost ? ', base cost' : ''}` };
      }
      /* Several room types: lowest and highest cost, coloured by the average distance from each base cost. */
      const l = T.map((x) => [x, P.nightCost(x, s)]), v = l.filter((x) => x[1]).map((x) => x[1].room), far = l.filter((x) => x[1] && x[0].cost).map((x) => x[1].room / x[0].cost.room - 1);
      const lv = far.length ? P.costLevel(Math.round((1 + far.reduce((a, b) => a + b, 0) / far.length) * 1e4) / 1e4, 1) : 'base', a = Math.min(...v), b = Math.max(...v);
      return { lv, body: `<span class="val lv-${lv}"><b>${!v.length ? '–' : a === b ? e(P.moneyInt(h, a)) : `${e(P.moneyInt(h, a))}–<br>${e(P.moneyInt(h, b))}`}</b></span>`, tip: `${D.wd(s)} ${D.MON[D.parts(s).m]}\n` + l.map(([x, q]) => `${x.name}: ${q ? P.money(h, q.room) : 'Not set'}`).join('\n') };
    };
    /* vals: what each field holds today. base: the fields of the base cost. */
    const fields = (id, on, v, er, vals, lab, base) => `<div class="cols c3">${[['room', lab], ['adult', 'Extra adult per night'], ['child', 'Extra child per night']].filter(([k]) => EX[k].length).map(([k, l]) => {
      const mix = P.mixed(vals[k]), x = P.common(vals[k]), part = k !== 'room' && EX[k].length < T.length, now = x == null ? '' : ` Currently ${P.money(h, x)}.`;
      const what = k === 'room' ? (one != null ? `Cost for ${gs}.` : 'Cost for the guests each room type covers.') : one != null ? `Added for each guest above ${one}.` : 'Added for each extra guest.';
      const help = part ? `For ${names(EX[k])}${EX[k].length === 1 ? ' only' : ''}.` + (mix ? ' Mixed values.' : now) : mix ? 'Mixed values. Kept unless you enter a cost.' : what + (base && k !== 'room' && !many ? '' : now);
      return P.field({ id: id + k, on, k, label: l, pre: sy, value: v[k] == null ? '' : v[k], ph: mix ? P.span(vals[k], (y) => y.toFixed(2)) : '', err: er[k], help });
    }).join('')}</div>`;
    const own = P.ownNights(T, c.y), fig = (k) => P.span(priced.filter((x) => EX[k].includes(x)).map((x) => x.cost[k]), (x) => P.money(h, x)); let top;
    const title = many ? T.length + ' room types selected' : e(r.name);
    if (c.base) {
      top = barHead(title, many ? 'Changes the base cost of every room type selected. Nights with their own cost stay the same.' : !r.cost ? 'Sets the base cost. It applies to every night without its own cost.' : 'Changes the base cost. ' + (own ? `The ${P.plural(own, 'night')} with their own cost stay the same.` : 'It applies to every night.'), P.btn('Cancel', 'baseCancel', 'tertiary') + P.btn('Save base cost', 'baseSave', 'primary', { off: bad(c) })) +
        fields('b-', 'baseIn', c.base, c.err || {}, Object.fromEntries(['room', 'adult', 'child'].map((k) => [k, P.baseVals(h, c, k)])), 'Base cost per night', true);
    } else {
      const may = (!priced.length || can) && (!none.length || P.can('baseCosts'));
      top = barHead(title, (many ? names(T) + '.' : r.cost ? 'The base cost applies to every night without its own cost.' : 'This room type has no base cost.') + (may ? '' : r.cost || many ? ` You can’t change ${many ? 'their base cost' : 'it'}.` : ' You can’t set the base cost.'), pencil(priced.length ? 'Edit base cost' : 'Add base cost', 'baseEdit', !may)) +
        figs([['Base cost', fig('room') || 'Not set'], ['Covers', gs], ['Extra adult', fig('adult') || 'None'], ['Extra child', fig('child') || 'None'], ['Own-cost nights', `${own} in ${c.y}`]]);
    }
    const line = c.base ? 'Nights can be selected once the base cost is saved or cancelled.' : many && none.length && priced.length ? `${names(none)} ${none.length === 1 ? 'has' : 'have'} no cost yet, so the nights don’t include ${none.length === 1 ? 'it' : 'them'}.` : yr ? 'Hover over a night to see its cost.' : '';
    let bar = c.base ? '' : idleBar(!can ? 'You can’t change the cost of these nights.' : !priced.length ? 'Nights can be selected once the base cost is saved.' : '');
    if (c.nights.length && !c.base && edit) {
      const cur = P.current(h, c), all = priced.reduce((a, x) => a.concat(c.nights.map((s) => [P.nightCost(x, s), x.cost.room])), []), lowers = all.some(([q, b]) => q.room > b), raises = all.some(([q, b]) => q.room < b), ub = all.some(([q]) => q.own) && !(lowers && !P.can('lowerCosts')) && !(raises && !P.can('raiseCosts'));
      bar = `<div class="editbar">${barHead(P.plural(c.nights.length, 'night') + ' selected', describe(c) + (many ? `, in ${T.length} room types.` : '. Changes apply when you save.'), P.btn('Clear', 'selClear', 'tertiary') + (ub ? P.btn('Use base cost', 'useBase', 'secondary') : '') + P.btn('Save nights', 'costSave', 'primary', { off: bad(c) }))}${rangePart(c)}${fields('c-', 'barIn', c.d, c.err || {}, cur, 'Room cost per night')}${(EX.adult.length || EX.child.length) && P.can('lowerCosts') ? `<p class="meta">The room cost covers the ${gs} with the highest extra cost. Every other guest adds their own extra cost.</p>` : ''}</div>`;
    }
    const legend = [['At or below the base cost', [['base', 'Base cost'], ['below', 'Below base']]], ['Above the base cost', [['up1', 'Up to 20% above'], ['up3', 'Up to 40% above'], ['up2', 'Up to 30% above'], ['up4', 'Over 40% above']]]];
    if (!yr) legend.unshift(many ? sample(`<b>${sy}150–<br>${sy}190</b>`, 'base', 'Lowest and<br>highest cost') : sample(`<b>${sy}190</b>`, 'base', 'Cost per night'));
    return `<p class="meta">The cost of each room per night${h.cur ? ', in ' + h.cur : ''} with tax included.</p><div class="split">${list(h, c, h.rooms.map((x) => ({ id: x.id, name: x.name, sub: costSub(h, x), end: x.cost ? `<b>${P.money(h, x.cost.room)}</b>` : P.tag(['Not set', 'yellow']) })))}
      <div class="detail"><div class="panel">${top}<hr>${periodHead(h, c, line)}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG(legend)}</div>${bar}</div></div>`;
  };

  /* ---------- H8 to H10a, H18, H18d: Availability ---------- */
  /* One night of all the ticked room types together. Colours follow the rooms that are still on sale. */
  const together = (h, T, s) => {
    const l = T.map((r) => P.night(h, r, s)), open = l.filter((q) => !q.closed && !q.stop), on = open.filter((q) => q.lv !== 'none'), sum = (k) => on.reduce((a, q) => a + (k === 'b' ? Math.min(q.a || 0, q.b) : q.a || 0), 0), a = sum('a'), b = sum('b');
    const lv = !open.length ? (l.every((q) => q.closed) ? 'closed' : 'stopped') : !on.length ? 'none' : on.every((q) => q.left === 0) ? 'sold' : b / a > 0.7 ? 'high' : b / a > 0.4 ? 'medium' : 'low';
    return { l, open, on, lv, a, b, past: l[0].past };
  };
  const statLine = (h, c, T) => {
    let cap = 0, bk = 0, so = 0, st = 0, rel = 0;
    D.range(...shown(c)).forEach((s) => { const q = together(h, T, s); if (q.past) return; if (q.l.some((x) => x.ownRel)) rel++; if (q.lv === 'stopped') { st++; return; } if (q.lv === 'closed' || q.lv === 'none') return; cap += q.a; bk += q.b; if (q.lv === 'sold') so++; });
    if (c.view === 'release') return rel ? `${P.plural(rel, 'night')} with ${rel === 1 ? 'its' : 'their'} own release period.` : 'Every night follows the default release period.';
    if (!cap && T.every((r) => r.allot == null)) return 'No rooms on sale.';
    return `${cap ? Math.round((bk / cap) * 100) : 0}% of rooms booked, ${P.plural(so, 'night')} sold out${st ? `, ${st} stopped` : ''}.`;
  };
  const views = (c) => `<div class="views" role="group" aria-label="What each night shows">${[['rooms', 'Rooms', 'The rooms left and the allotment of each night.'], ['release', 'Release period', 'The days before arrival when unsold rooms return to the hotel.']].map(([k, t, p]) => `<button type="button" data-act="calView" data-v="${k}" aria-pressed="${c.view === k}"><b>${t}</b><span>${p}</span></button>`).join('')}</div>`;
  /* A whole number, or the range of values while they are mixed. */
  const numField = (o) => `<div class="nf"><b class="flab">${o.label}</b>${o.mix ? `<div class="mixv"><b>${o.mix}</b>${P.btn('Set one value', 'setOne', 'secondary', { data: { k: o.k }, off: o.ro })}</div>` : P.stepper(o)}${o.err ? P.errMsg(o.err) : `<div class="help">${e(o.help)}</div>`}</div>`;
  P.tabAvailability = (h) => {
    if (!h.rooms.length) return noRooms(h);
    const c = P.cal(h, 'availability'), T = P.targets(h, c), many = T.length > 1, r = T[0], yr = c.zoom === 'year', rv = c.view === 'release', allot = P.can('raiseAllot') || P.can('lowerAllot'), edit = allot || P.can('release') || P.can('stop');
    const cell = (s) => {
      const x = together(h, T, s), day = `${D.wd(s)} ${D.MON[D.parts(s).m]}`, off = x.lv === 'closed' ? '–' : x.lv === 'stopped' ? '×' : '', ownRel = x.open.some((q) => q.ownRel), lv = off ? x.lv : rv ? (ownRel ? 'medium' : 'base') : x.lv;
      const why = (q) => (q.past ? 'Past night' : q.closed ? 'Taken back by the hotel' : q.stop ? 'Selling stopped' : '');
      const val = off || (rv ? `<b>${P.span(x.open.map((q) => q.rel))}</b>` : many ? `<b>${x.on.length ? P.span(x.on.map((q) => q.left)) : '–'}</b>` : x.l[0].a == null ? '–' : `<b>${x.l[0].left}</b>/${x.l[0].a}`);
      const q = x.l[0], tip = many ? day + '\n' + T.map((t, i) => { const y = x.l[i]; return `${t.name}: ${why(y) || (rv ? P.plural(y.rel, 'day') : y.a == null ? 'Not set' : `${y.left} of ${y.a}`)}`; }).join('\n') : `${day}\n${why(q) || `Rooms left: ${q.left}`}\nAllotment: ${q.a == null ? 'Not set' : q.a}\nRelease period: ${P.plural(q.rel, 'day')}`;
      return { lv, body: `<span class="val lv-${lv}"><span>${val}</span></span>`, own: !rv && x.open.some((y) => y.ownA), tip };
    };
    const own = P.ownAvail(h, T, c.y), title = many ? T.length + ' room types selected' : e(r.name), al = T.map((x) => x.allot), unset = al.every((x) => x == null); let top;
    if (c.base) {
      const er = c.err || {}, mix = P.mixed(al) && !c.t.a, x = P.common(al);
      top = barHead(title, many ? 'Changes the base allotment of every room type selected. Nights with their own allotment stay the same.' : unset ? 'Sets the base allotment. It applies to every night without its own allotment.' : 'Changes the base allotment. ' + (own.a ? `The ${P.plural(own.a, 'night')} with their own allotment stay the same.` : 'It applies to every night.'), P.btn('Cancel', 'baseCancel', 'tertiary') + P.btn('Save base allotment', 'baseSave', 'primary', { off: bad(c) })) +
        `<div class="cols c2">${numField({ id: 'b-a', on: 'baseIn', k: 'a', label: 'Base allotment per night', unit: ['room', 'rooms'], value: c.base.a, min: 0, max: 9999, err: er.a, mix: mix ? P.spanOf(al.map((y) => y || 0), 'room') : '', help: mix ? 'Mixed values. Each room type keeps its own.' : 'The rooms on sale each night.' + (x == null ? '' : ` Currently ${x}.`) })}</div>`;
    } else {
      top = barHead(title, (many ? names(T) + '.' : unset ? 'This room type has no base allotment.' : 'The base allotment applies to every night without its own allotment.') + (allot ? '' : many ? ' You can’t change their base allotment.' : ' You can’t change it.'), pencil(unset ? 'Add base allotment' : 'Edit base allotment', 'baseEdit', !allot)) +
        figs([['Base allotment', unset ? 'Not set' : P.spanOf(al, 'room')], ['Own-allotment nights', `${own.a} in ${c.y}`], ['Default release period', P.plural(h.release, 'day')], ['Own-release nights', `${own.rel} in ${c.y}`]]);
    }
    const no = ['Not on sale', [['stopped', 'Selling stopped'], ['closed', 'Taken back by the hotel']]], booked = ['Rooms booked', [['low', 'Up to 40%'], ['high', 'Over 70%'], ['medium', 'Up to 70%'], ['sold', 'Sold out']]], rel = ['Release period', [['base', 'Default'], ['medium', 'Different from the default']]], marked = ['Marked nights', [['dot', 'Different from the base allotment']]];
    const each = rv ? sample('<b>7</b>', 'base', 'Release period, in days') : many ? sample('<b>3–7</b>', 'low', 'Lowest and highest<br>rooms left') : sample('<span><b>3</b>/10</span>', 'low', 'Rooms left / allotment');
    const max = (x) => (x.maxG ? 'Up to ' + P.plural(x.maxG, 'guest') : 'Guests not set');
    return `<p class="meta">${rv ? 'The days before arrival when unsold rooms return to the hotel.' : 'The number of rooms on sale each night.'}</p><div class="split">${list(h, c, h.rooms.map((x) => ({ id: x.id, name: x.name, sub: max(x) })))}
      <div class="detail"><div class="panel">${top}<hr>${views(c)}
      ${periodHead(h, c, c.base ? 'Nights can be selected once the base allotment is saved or cancelled.' : statLine(h, c, T))}${yr ? year(c, cell, edit) : months(c, cell, edit)}${LG((yr ? [] : [each]).concat(rv ? [rel, no] : yr ? [booked, no] : [booked, no, marked]))}</div>${c.base ? '' : edit ? P.availBar(h, c) : idleBar('You can’t change the availability of these nights.')}</div></div>`;
  };

  P.availBar = (h, c) => {
    const n = c.nights.length; if (!n) return idleBar();
    const T = P.targets(h, c), many = T.length > 1, on = P.onSale(h, c), any = c.nights.some((s) => T.some((r) => P.av(h, r, s).stop)), off = !on.length, st = P.can('stop'), er = c.err || {}, up = P.can('raiseAllot'), dn = P.can('lowerAllot'), rl = P.can('release');
    const title = P.plural(n, 'night') + ' selected', acts = P.btn('Clear', 'selClear', 'tertiary') + (any ? P.btn('Sell again', 'sellAgain', 'secondary', { off: !st }) : '') + (!off ? P.btn('Stop selling', 'stopSell', 'secondary', { off: !st }) + (up || dn || rl ? P.btn('Save nights', 'availSave', 'primary', { off: bad(c) }) : '') : '');
    const cant = ' You can’t stop or reopen sales.', where = describe(c) + (many ? `, in ${T.length} room types.` : '.');
    if (off) return `<div class="editbar">${barHead(title, where + ' Not on sale.' + (st ? '' : cant), acts)}${c.just === 'stopped' ? P.alert('info', `You stopped selling ${n === 1 ? 'this night' : `these ${n} nights`}`, `New stays cannot include ${n === 1 ? 'this night' : 'these nights'}. The bookings already made are kept.`) : ''}</div>`;
    const cur = P.current(h, c), a = P.common(cur.a), rel = P.common(cur.rel), unset = cur.a.every((x) => x == null), ma = P.mixed(cur.a) && !c.t.a, mr = P.mixed(cur.rel) && !c.t.rel, keep = `Mixed values. Each ${many ? 'room type' : 'night'} keeps its own.`;
    const now = unset ? 'Currently not set.' : a == null ? '' : `Currently ${up !== dn ? P.plural(a, 'room') : a}.`;
    const ah = !up && !dn ? 'You can’t change the allotment.' : ma ? keep : up !== dn ? `${now} It can only be ${up ? 'raised' : 'lowered'}.`.trim() : `The rooms on sale each night. ${now}`.trim();
    const fs = numField({ id: 'a-a', on: 'barIn', k: 'a', label: 'Allotment per night', unit: ['room', 'rooms'], value: c.d.a, min: 0, max: 9999, err: er.a, help: ah, ro: !up && !dn, mix: ma ? P.spanOf(cur.a.map((x) => x || 0), 'room') : '' }) +
      numField({ id: 'a-rel', on: 'barIn', k: 'rel', label: 'Release period', unit: ['day', 'days'], value: c.d.rel, min: 0, max: 365, err: er.rel, help: !rl ? 'You can’t change the release period.' : mr ? keep : 'When unsold rooms return.' + (rel == null ? '' : ` Currently ${P.plural(rel, 'day')}.`), ro: !rl, mix: mr ? P.spanOf(cur.rel, 'day') : '' });
    const back = rl && !mr && cur.rel.some((x) => x !== h.release) && String(c.d.rel) !== String(h.release) ? `<div>${P.btn(`Use the usual ${P.plural(h.release, 'day')}`, 'useUsual', 'link')}</div>` : '';
    return `<div class="editbar">${barHead(title, where + (!st ? cant : many ? '' : ' Changes apply when you save.'), acts)}${rangePart(c)}<div class="cols c2">${fs}</div>${back}<div id="barmsg">${P.availMsg(h, c)}</div></div>`;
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
