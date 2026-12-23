/* H16 to H16d: Activity log. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc, SIZE = 7;
  const L = () => (S.ui.log = S.ui.log || { view: 'session', hotel: '', user: '', nights: null, changed: null, q: '', page: 0, open: {} });
  P.logUi = L;
  const span = (r) => { const a = D.parts(r[0]), b = D.parts(r[1]); return r[0] === r[1] ? D.short(r[0]) + ' ' + a.y : (a.y !== b.y ? D.short(r[0]) + ' ' + a.y : a.m === b.m ? a.d : D.short(r[0])) + ' – ' + D.short(r[1]) + ' ' + b.y; };
  const where = (x) => (x.nights === 'all' ? 'All nights' : x.nights ? D.nights(x.nights) : '');
  const lines = (x) => x.lines.map(([l, o, n]) => `<p>${n == null ? e(l) : `${l ? e(l) + ':' : ''}${o ? `<s>${e(o)}</s>→` : ''}<b${l ? '' : ' style="margin:0"'}>${e(n)}</b>`}</p>`).join('');
  const labels = (s) => [...new Set(s.items.flatMap((x) => x.lines.filter((l) => l.length > 1).map((l) => l[0] || l[2])))].join(', ');
  const join = (...a) => a.filter(Boolean).join(' · ');
  const entry = (x, right, hotel) => `<div class="entry"><div class="bd"><div class="hd"><b>${e(x.scope)}</b><span>${e(right)}</span></div>${join(hotel, where(x)) ? `<div>${e(join(hotel, where(x)))}</div>` : ''}<div>${lines(x)}</div></div></div>`;
  const time = (x) => x.ts.slice(11, 16);

  P.pageLog = () => {
    const f = L(), ses = f.view === 'session', all = P.queryLog(f), rows = ses ? P.sessions(all) : all, max = Math.max(0, Math.ceil(rows.length / SIZE) - 1); if (f.page > max) f.page = max;
    const pg = rows.slice(f.page * SIZE, (f.page + 1) * SIZE), users = [...new Set(S.db.log.map((x) => x.user))].sort(), hotels = [...new Map(S.db.log.map((x) => [x.hotelId, x.hotel]))].sort((a, b) => (a[1] < b[1] ? -1 : 1));
    const date = (k, label, none, right) => `<div><button type="button" class="field in icon" data-act="popOpen" data-pop="${k}" aria-expanded="${!!(S.ui.pop && S.ui.pop.id === k)}">${P.icon('cal', 18)}<span class="lab">${label}</span><span>${f[k] ? span(f[k]) : none}</span></button>${S.ui.pop && S.ui.pop.id === k ? P.popover(Object.assign({ right }, S.ui.pop)) : ''}</div>`;
    let day = '', body = '';
    pg.forEach((x) => {
      const d = ses ? x.day : x.ts.slice(0, 10); if (d !== day) { day = d; body += `<h2 class="day" style="font-size:14px">${D.full(d)}</h2>`; }
      if (!ses) { body += entry(x, x.user + ' · ' + time(x), x.hotel); return; }
      const it = x.items, one = it.length === 1, open = !!f.open[x.key], a = time(it[it.length - 1]), b = time(it[0]);
      const head = `<div class="hd"><b>${e(x.user)}</b><span>${a === b ? a : a + ' – ' + b}</span></div>`;
      if (one) body += `<div class="entry"><span class="ch"></span><div class="bd">${head}<div>${e(join(x.hotel, it[0].scope, where(it[0])))}</div><div>${lines(it[0])}</div></div></div>`;
      else body += `<button type="button" class="entry" data-act="logOpen" data-key="${e(x.key)}" aria-expanded="${open}"><span class="ch">${P.icon('down', 18)}</span><span class="bd">${head}<span>${e(x.hotel)} · ${it.length} changes</span><span>${e(labels(x))}</span></span></button>${open ? `<div class="inner">${it.map((y) => entry(y, time(y), '')).join('')}</div>` : ''}`;
    });
    const on = f.hotel || f.user || f.nights || f.changed || f.q; let res = '';
    if (on) {
      const n = all.length, s = P.sessions(all).length, h = f.hotel && (hotels.find((x) => x[0] === f.hotel) || [])[1], ns = f.nights && D.range(...f.nights).length;
      const t = !n ? 'No changes match these filters.' : `${P.plural(n, 'change')} in ${P.plural(s, 'session')} ${f.nights ? (n === 1 ? 'affects' : 'affect') + (h ? ' ' + h + ' on' : '') + (ns === 1 ? ` the night of ${D.full(f.nights[0])}.` : ` the ${ns} nights from ${D.pair(f.nights[0], f.nights[1], 'to')}.`) : 'match these filters.'}`;
      res = `<div class="result"><span>${e(t)}</span>${P.btn('Clear filters', 'logClear', 'link')}</div>`;
    }
    return `<div class="page-head"><h1 class="grow">Activity log</h1>${P.btn('Export', 'logExport', 'secondary')}</div>
    <p class="meta">Every change to your partner hotels, newest first. ${ses ? 'A session is what one user changed at one hotel between signing in and signing out. ' : ''}Entries can’t be edited or deleted.</p>
    <div class="filters"><div>${P.select('lh', 'logHotel', 'Hotel', [['', 'All hotels']].concat(hotels), f.hotel)}</div><div>${P.select('lu', 'logUser', 'User', [['', 'All users']].concat(users.map((u) => [u, u])), f.user)}</div>${date('nights', 'Nights affected', 'Any night', true)}${date('changed', 'Changed on', 'Any day', true)}</div>${res}
    <div class="log"><div class="toolbar">${P.seg('logView', [['session', 'By session'], ['every', 'Every change']], f.view)}${P.search('lq', 'logSearch', 'Search changes', f.q)}${P.pager(f.page, SIZE, rows.length, ses ? (rows.length === 1 ? 'session' : 'sessions') : rows.length === 1 ? 'change' : 'changes')}</div>${body || '<div class="empty">Nothing to show. Clear the filters to see every change.</div>'}</div>`;
  };
  /* Single changes, with the filters applied. Cells that look like formulas are made safe. */
  P.exportLog = () => {
    const c = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['Date', 'Time', 'User', 'Hotel', 'What', 'Nights', 'Value', 'Old', 'New']]; P.queryLog(L()).forEach((x) => x.lines.forEach((l) => rows.push([x.ts.slice(0, 10), time(x), x.user, x.hotel, x.scope, where(x), l[0], l[1] || '', l[2] || ''])));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(c).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'activity-log.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    P.toast(`Exported ${P.plural(rows.length - 1, 'line')}`);
  };
})(window.PHM);
