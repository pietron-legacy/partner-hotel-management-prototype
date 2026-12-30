/* H16 to H16g: Activity log. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc, SIZE = 7;
  const L = () => (S.ui.log = S.ui.log || { view: 'session', hotel: '', user: '', nights: null, changed: null, q: '', page: 0, open: {} });
  P.logUi = L;
  const span = (r) => { const a = D.parts(r[0]), b = D.parts(r[1]); return r[0] === r[1] ? D.short(r[0]) + ' ' + a.y : (a.y !== b.y ? D.short(r[0]) + ' ' + a.y : a.m === b.m ? a.d : D.short(r[0])) + ' – ' + D.short(r[1]) + ' ' + b.y; };
  const where = (x) => (Array.isArray(x.nights) ? D.nights(x.nights) : '');
  const join = (...a) => a.filter(Boolean).join(' · ');
  /* A line with no field name says what happened, such as "Room type created". */
  const value = ([l, o, n]) => (l ? `${e(l)}: <span class="sr">before </span><s>${e(o)}</s>${P.icon('arrow', 16)}<span class="sr"> after </span><b>${e(n)}</b>` : `<b class="first">${e(n)}</b>`);
  const time = (x) => x.ts.slice(11, 16);

  const when = (x) => { const a = time(x.items[x.items.length - 1]), b = time(x.items[0]); return a === b ? a : a + ' – ' + b; };

  /* One or two hotels are named; the rest are counted. */
  const places = (l) => (l.length < 3 ? l.join(', ') : `${l[0]}, ${l[1]} and ${l.length - 2} more`);

  P.pageLog = () => {
    const f = L(), ses = f.view === 'session', all = P.queryLog(f), rows = ses ? P.sessions(all) : all, max = Math.max(0, Math.ceil(rows.length / SIZE) - 1); if (f.page > max) f.page = max;
    const pg = rows.slice(f.page * SIZE, (f.page + 1) * SIZE), users = [...new Set(S.db.log.map((x) => x.user))].sort(), hotels = [...new Map(S.db.log.map((x) => [x.hotelId, x.hotel]))].sort((a, b) => (a[1] < b[1] ? -1 : 1));
    const date = (k, label, none, right) => `<div><button type="button" class="field in icon" data-act="popOpen" data-pop="${k}" aria-expanded="${!!(S.ui.pop && S.ui.pop.id === k)}">${P.icon('cal', 18)}<span class="lab">${label}</span><span>${f[k] ? span(f[k]) : none}</span></button>${S.ui.pop && S.ui.pop.id === k ? P.popover(Object.assign({ right }, S.ui.pop)) : ''}</div>`;
    let day = '', body = '';
    pg.forEach((x) => {
      const d = ses ? x.day : x.ts.slice(0, 10); if (d !== day) { day = d; body += `<h2 class="day" style="font-size:14px">${D.full(d)}</h2>`; }
      if (!ses) { body += `<div class="entry"><div class="bd"><div class="hd"><b>${e(x.scope)}</b><span>${e(x.user)} · ${time(x)}</span></div><div>${e(join(x.hotel, where(x)))}</div><p>${value(x.line)}</p>${x.note ? `<p>${e(x.note)}</p>` : ''}</div></div>`; return; }
      body += `<button type="button" class="entry ses" data-act="logOpen" data-key="${e(x.key)}"><span class="who3"><b>${e(x.user)}</b><span>${e(places(x.hotels))}</span></span><b class="cnt">${P.plural(x.items.length, 'change')}</b><span class="tm">${when(x)}</span>${P.icon('right', 16)}</button>`;
    });
    const on = f.hotel || f.user || f.nights || f.changed || f.q; let res = '';
    if (on) {
      const n = all.length, s = P.sessions(all).length, h = f.hotel && (hotels.find((x) => x[0] === f.hotel) || [])[1], ns = f.nights && D.range(...f.nights).length;
      const t = !n ? 'No changes match these filters.' : `${P.plural(n, 'change')} in ${P.plural(s, 'session')} ${f.nights ? (n === 1 ? 'affects' : 'affect') + (h ? ' ' + h + ' on' : '') + (ns === 1 ? ` the night of ${D.full(f.nights[0])}.` : ` the ${ns} nights from ${D.pair(f.nights[0], f.nights[1], 'to')}.`) : 'match these filters.'}`;
      res = `<div class="result"><span>${e(t)}</span>${P.btn('Clear filters', 'logClear', 'link')}</div>`;
    }
    return `<div class="page-head"><h1 class="grow">Activity log</h1>${P.btn('Export', 'logExport', 'secondary')}</div>
    <p class="meta">${ses ? 'The changes made to your partner hotels, grouped by user session.' : 'Every change made to your partner hotels, newest first.'}</p>
    <div class="filters"><div>${P.select('lh', 'logHotel', 'Hotel', [['', 'All hotels']].concat(hotels), f.hotel)}</div><div>${P.select('lu', 'logUser', 'User', [['', 'All users']].concat(users.map((u) => [u, u])), f.user)}</div>${date('nights', 'Nights affected', 'Any night', true)}${date('changed', 'Changed on', 'Any day', true)}</div>${res}
    <div class="log"><div class="toolbar">${P.seg('logView', [['session', 'By session'], ['every', 'Every change']], f.view)}${P.search('lq', 'logSearch', 'Search changes', f.q)}${P.pager(f.page, SIZE, rows.length, ses ? (rows.length === 1 ? 'session' : 'sessions') : rows.length === 1 ? 'change' : 'changes')}</div>${body || '<div class="empty">No changes to show.</div>'}</div>`;
  };
  /* H16c, H16e to H16g: everything one session changed. Always hotel, then room type, then one box for each tab. */
  const byKey = (l, f) => { const m = new Map(); l.forEach((x) => { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m.values()]; };
  const LONG = { Allotment: 'Allotment per night' }, PATH = { 'Hotel details': 'details', 'Room details': 'rooms', Costs: 'costs', Availability: 'availability' };
  /* The page of a box, with the room type and the nights of its latest change. Empty when that page no longer exists. */
  const openAt = (l) => {
    const x = l[0], h = P.hotel(x.hotelId), tab = PATH[x.tab]; if (!h) return ''; const at = `#/hotels/${h.id}/${tab}`; if (tab === 'details') return at;
    const r = h.rooms.find((y) => y.id === x.rid) || h.rooms.find((y) => y.name === x.scope); if (!r) return ''; if (tab === 'rooms') return at; const runs = [];
    if (Array.isArray(x.nights)) x.nights.forEach((s) => { const z = runs[runs.length - 1]; if (z && D.add(z[1], 1) === s) z[1] = s; else runs.push([s, s]); });
    return `${at}/${r.id}${runs.length ? '/' + runs.map((z) => z.join('_')).join('~') : ''}`;
  };
  const change = (x) => { const [f, a, b] = x.line, w = where(x); return `<div class="chg"><div class="t"><h5>${e(LONG[f] || f || b)}</h5><span>${time(x)}</span></div>${w ? `<p>${w}</p>` : ''}${f ? `<div class="ba"><span><span class="sr">Before: </span>${e(a)}</span>${P.icon('arrow', 16)}<span><span class="sr">After: </span>${e(b)}</span></div>` : ''}${x.note ? `<p>${e(x.note)}</p>` : ''}</div>`; };
  const box = (l) => { const to = openAt(l); return `<div class="grpbox"><div class="gt"><h4>${l[0].tab}</h4>${to ? `<a href="${e(to)}" target="_blank" rel="noopener" aria-label="Open ${e(join(l[0].hotel, l[0].tab === 'Hotel details' ? '' : l[0].scope, l[0].tab))} in a new tab">Open ${P.icon('open', 16)}</a>` : ''}</div>${l.map(change).join('')}</div>`; };
  P.modals.session = () => {
    const x = P.sessions(P.queryLog(L())).find((y) => y.key === S.ui.modal.key); if (!x) return ''; const n = x.items.length;
    const hotels = byKey(x.items, (y) => y.hotelId).map((l) => {
      const own = l.filter((y) => y.tab === 'Hotel details'), rooms = byKey(l.filter((y) => y.tab !== 'Hotel details'), (y) => y.scope);
      return `<section><h2>${e(l[0].hotel)}<span>${P.plural(l.length, 'change')}</span></h2>${own.length ? box(own) : ''}${rooms.map((r) => `<div class="rt"><h3>${e(r[0].scope)}</h3>${byKey(r, (y) => y.tab).map(box).join('')}</div>`).join('')}</section>`;
    });
    return `<div class="scrim right" data-scrim data-close><div class="modal sheet" role="dialog" aria-modal="true" aria-label="${e(x.user)}"><header><span>${e(x.user)}</span><button type="button" aria-label="Close" data-act="closeModal">${P.icon('x', 18)}</button></header><p class="sum">${P.plural(n, 'change')} in ${P.plural(x.hotels.length, 'hotel')}<br>${D.full(x.day)}, ${when(x)}</p>${hotels.join('')}</div></div>`;
  };
  P.saveFile = (name, text, done) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); P.toast(done); };
  /* Single changes, with the filters applied. Cells that look like formulas are made safe. */
  P.exportLog = () => {
    const c = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['Date', 'Time', 'User', 'Hotel', 'What', 'Nights', 'Field', 'Before', 'After', 'Note']]; P.queryLog(L()).forEach((x) => { const l = x.line; rows.push([x.ts.slice(0, 10), time(x), x.user, x.hotel, x.scope, where(x), l[0] || l[2], l[0] ? l[1] : '', l[0] ? l[2] : '', x.note]); });
    P.saveFile('activity-log.csv', '\ufeff' + rows.map((r) => r.map(c).join(',')).join('\r\n'), `Exported ${P.plural(rows.length - 1, 'change')}`);
  };
})(window.PHM);
