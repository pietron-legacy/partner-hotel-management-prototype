/* State, rules and everything that changes data. No drawing here. */
(function (P) {
  'use strict';
  const D = P.D, KEY = 'phm-prototype-v3';
  const S = (P.S = { db: null, user: 'operator', sid: 'live1', ui: {} });

  P.save = () => { try { localStorage.setItem(KEY, JSON.stringify({ db: S.db, user: S.user })); } catch (e) { /* private window: changes last until reload */ } };
  P.load = () => {
    let v = null; try { v = JSON.parse(localStorage.getItem(KEY)); } catch (e) { v = null; }
    if (v && v.db && v.db.hotels) { S.db = v.db; S.user = P.USERS[v.user] ? v.user : 'operator'; } else P.reset();
    S.sid = 'live' + Date.now();
  };
  P.reset = () => { S.db = { hotels: P.seedHotels(), log: P.seedLog(), next: 1 }; S.user = 'operator'; S.sid = 'live' + Date.now(); P.save(); };

  P.user = () => P.USERS[S.user];
  P.can = (p) => P.user().can.includes(p);
  P.isStaff = () => !!P.user().hotel;
  P.hotel = (id) => S.db.hotels.find((h) => h.id === id);
  P.uid = (p) => p + 'n' + S.db.next++;
  P.sym = (h) => (P.CURRENCIES[h.cur] || ['', ''])[0];
  P.money = (h, v) => P.sym(h) + Number(v).toFixed(2);
  P.moneyInt = (h, v) => P.sym(h) + (v % 1 ? Number(v).toFixed(2) : v);
  P.plural = (n, w, many) => n + ' ' + (n === 1 ? w : many || w + 's');
  P.and = (l) => l.join(', ').replace(/, ([^,]*)$/, ' and $1');

  /* lines: [field, before, after]. A line with one text is a remark on the line above it. */
  P.log = (h, scope, nights, lines) => {
    const t = new Date(), p = (n) => String(n).padStart(2, '0');
    S.db.log.unshift({ id: P.uid('l'), ts: P.TODAY + 'T' + p(t.getHours()) + ':' + p(t.getMinutes()), user: P.user().email, hotelId: h.id, hotel: h.name, scope, nights, lines, sid: S.sid });
  };

  /* ---------- Draft, Ready and Archived ---------- */
  P.addressOk = (h) => !!(h.address && h.country);
  /* Everything Ready needs, in the order of the check. */
  P.hotelNeeds = (h) => [['Needs an address', P.addressOk(h)], ['Needs a time zone', !!h.tz], ['Needs a currency', !!h.cur], ['Needs an email', !!h.res], ['Needs a room type set to Ready', h.rooms.some((r) => r.status === 'ready')]];
  P.roomMissing = (r) => { const m = []; if (!r.code) m.push('a code'); if (!r.name) m.push('a name'); if (!r.maxG) m.push('most guests'); if (!r.maxA) m.push('most adults'); if (!r.cost) m.push('a base cost'); return m; };
  const TAGS = { ready: ['Ready', 'green'], archived: ['Archived', 'outline'] };
  P.roomTag = (r) => { if (TAGS[r.status]) return TAGS[r.status]; const m = P.roomMissing(r); return m.length ? ['Needs ' + m[0], 'yellow'] : ['Draft', 'grey']; };
  P.hotelTag = (h) => { if (TAGS[h.status]) return TAGS[h.status]; const m = P.hotelNeeds(h).find((x) => !x[1]); return m ? [m[0], 'yellow'] : ['Draft', 'grey']; };
  P.hotelReady = (h) => P.hotelNeeds(h).every((x) => x[1]);
  P.STATUS = { ready: 'Ready', draft: 'Draft', archived: 'Archived' };
  P.setStatus = (h, r, to) => { const x = r || h, from = x.status; x.status = to; P.log(h, r ? r.name : 'Hotel details', null, [['Status', P.STATUS[from], P.STATUS[to]]]); P.save(); };

  /* ---------- costs ---------- */
  const year = (y) => D.range(D.iso(y, 0, 1), D.iso(y, 11, 31));
  P.hasAdult = (r) => r.maxG > r.base && (r.maxA == null || r.maxA > r.base);
  P.hasChild = (r) => r.maxG > r.base && r.maxC > 0;
  P.nightCost = (r, s) => {
    if (!r.cost) return null;
    const o = r.costs[s] || {}, sd = o.reset ? null : P.seedCost(r, s);
    return { room: o.room != null ? o.room : sd != null ? sd : r.cost.room, adult: o.adult != null ? o.adult : r.cost.adult, child: o.child != null ? o.child : r.cost.child, own: o.room != null || o.adult != null || o.child != null || sd != null };
  };
  P.ownNights = (r, y) => (r.cost ? year(y).filter((s) => P.nightCost(r, s).own).length : 0);
  P.costLevel = (v, b) => { const x = v / b - 1; return x < 0 ? 'below' : x === 0 ? 'base' : x <= 0.2 ? 'up1' : x <= 0.3 ? 'up2' : x <= 0.4 ? 'up3' : 'up4'; };

  /* ---------- availability ---------- */
  /* a: allotment, b: booked, rel: release period. A night follows the base allotment and the hotel's release period unless it has its own. */
  P.av = (h, r, s) => {
    const o = r.av[s] || {}, a = o.a != null ? o.a : r.allot, b = h.status === 'draft' ? 0 : P.seedBooked(r, s), rel = o.rel != null ? o.rel : h.release, past = s <= P.TODAY;
    return { a, b, rel, ownA: o.a != null && o.a !== r.allot, ownRel: rel !== h.release, stop: !!o.stop, past, closed: past || D.diff(s, P.TODAY) <= rel, left: a == null ? 0 : Math.max(0, a - b) };
  };
  const share = (a, b) => (b / a > 0.7 ? 'high' : b / a > 0.4 ? 'medium' : 'low');
  P.night = (h, r, s) => { const q = P.av(h, r, s); q.lv = q.closed ? 'closed' : q.stop ? 'stopped' : !q.a && !q.b ? 'none' : q.left === 0 ? 'sold' : share(q.a, q.b); return q; };
  P.ownAvail = (h, r, y) => { let a = 0, rel = 0; year(y).forEach((s) => { const q = P.av(h, r, s); if (q.ownA) a++; if (q.ownRel) rel++; }); return { a, rel }; };

  /* Common value of a list, or null when they differ. */
  P.common = (l) => (l.length && l.every((x) => x === l[0]) ? l[0] : null);
  /* The room types a change applies to: the one on screen, or all the chosen ones. */
  P.targets = (h, c) => h.rooms.filter((r) => (c.multi ? c.multi.includes(r.id) : r.id === c.room));

  P.saveAvailability = (h, rooms, nights, v) => {
    rooms.forEach((r) => {
      const l = nights.filter((s) => !P.av(h, r, s).stop), q = l.map((s) => P.av(h, r, s)), lines = []; if (!l.length) return;
      if (v.a != null && q.some((x) => x.a !== v.a)) {
        const o = P.common(q.map((x) => x.a)), over = q.map((x) => x.b).filter((b) => b > v.a), c = P.common(over);
        lines.push(['Allotment', q.every((x) => x.a == null) ? 'Not set' : o == null ? 'Mixed' : P.plural(o, 'room'), P.plural(v.a, 'room')]);
        if (over.length) lines.push([c != null ? P.plural(c, 'room') + ' already booked' : 'Below the rooms already booked']);
      }
      if (v.rel != null && q.some((x) => x.rel !== v.rel)) { const o = P.common(q.map((x) => x.rel)); lines.push(['Release period', o == null ? 'Mixed' : P.plural(o, 'day'), P.plural(v.rel, 'day')]); }
      l.forEach((s) => { const o = (r.av[s] = r.av[s] || {}); if (v.a != null) { if (v.a === r.allot) delete o.a; else o.a = v.a; } if (v.rel != null) { if (v.rel === h.release) delete o.rel; else o.rel = v.rel; } });
      if (lines.length) P.log(h, r.name, l, lines);
    });
    P.save();
  };
  P.setSales = (h, rooms, nights, stop) => {
    rooms.forEach((r) => {
      const l = nights.filter((s) => P.av(h, r, s).stop !== stop); if (!l.length) return;
      l.forEach((s) => { const o = (r.av[s] = r.av[s] || {}); if (stop) o.stop = true; else delete o.stop; });
      P.log(h, r.name, l, [stop ? ['Sales', 'On sale', 'Stopped'] : ['Sales', 'Stopped', 'On sale']]);
    });
    P.save();
  };
  P.saveBaseAllot = (h, r, v) => { if (r.allot === v) return false; P.log(h, r.name, 'all', [['Base allotment', r.allot == null ? 'Not set' : P.plural(r.allot, 'room'), P.plural(v, 'room')]]); r.allot = v; P.save(); return true; };
  const CL = { room: 'Room cost per night', adult: 'Extra adult per night', child: 'Extra child per night' };
  P.saveCosts = (h, r, nights, v) => {
    const lines = Object.keys(v).map((k) => { const o = P.common(nights.map((s) => P.nightCost(r, s)[k])); return [CL[k], o == null ? 'Mixed' : P.money(h, o), P.money(h, v[k])]; });
    nights.forEach((s) => { r.costs[s] = Object.assign({}, r.costs[s], v); });
    P.log(h, r.name, nights, lines); P.save();
  };
  P.useBase = (h, r, nights) => {
    const o = P.common(nights.map((s) => P.nightCost(r, s).room));
    nights.forEach((s) => { r.costs[s] = { reset: true }; });
    P.log(h, r.name, nights, [['Room cost per night', o == null ? 'Mixed' : P.money(h, o), P.money(h, r.cost.room) + ' (base cost)']]); P.save();
  };
  P.saveBase = (h, r, v) => {
    const o = r.cost, L = { room: 'Base cost per night', adult: 'Extra adult per night', child: 'Extra child per night' };
    const lines = Object.keys(v).filter((k) => !o || o[k] !== v[k]).map((k) => [L[k], o ? P.money(h, o[k]) : 'Not set', P.money(h, v[k])]);
    if (!lines.length) return false;
    r.cost = Object.assign({ room: 0, adult: 0, child: 0 }, o, v); P.log(h, r.name, 'all', lines); P.save(); return true;
  };

  /* ---------- log queries ---------- */
  const tabOf = (scope, l) => (scope === 'Hotel details' ? '' : /cost|^Extra/i.test(l) ? 'Costs' : /llotment|^Release|^Sales/.test(l) ? 'Availability' : 'Room types');
  /* Every changed field is one change. Filters and search work on single changes. */
  P.queryLog = (f) => {
    const q = (f.q || '').trim().toLowerCase(), out = [];
    S.db.log.forEach((e) => {
      if (f.hotel && e.hotelId !== f.hotel) return;
      if (f.user && e.user !== f.user) return;
      if (f.nights) { if (e.nights == null) return; if (e.nights !== 'all' && !e.nights.some((s) => s >= f.nights[0] && s <= f.nights[1])) return; }
      if (f.changed) { const d = e.ts.slice(0, 10); if (d < f.changed[0] || d > f.changed[1]) return; }
      e.lines.forEach((l, i) => { if (l.length === 1) return; const x = e.lines[i + 1], note = x && x.length === 1 ? x[0] : ''; if (q && ![e.user, e.hotel, e.scope, note].concat(l).join(' ').toLowerCase().includes(q)) return; out.push({ ts: e.ts, user: e.user, hotelId: e.hotelId, hotel: e.hotel, scope: e.scope, nights: e.nights, sid: e.sid, tab: tabOf(e.scope, l[0]), line: l, note }); });
    });
    return out.sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0));
  };
  /* Session = one user, one hotel, from sign-in to sign-out, on one day. */
  P.sessions = (list) => {
    const m = new Map(); list.forEach((e) => { const k = e.sid + '|' + e.hotelId + '|' + e.ts.slice(0, 10); if (!m.has(k)) m.set(k, { key: k, user: e.user, hotel: e.hotel, day: e.ts.slice(0, 10), items: [] }); m.get(k).items.push(e); });
    return [...m.values()];
  };
})(window.PHM);
