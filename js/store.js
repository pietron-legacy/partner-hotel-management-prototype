/* State, rules and everything that changes data. No drawing here. */
(function (P) {
  'use strict';
  const D = P.D, KEY = 'phm-prototype-v2';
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

  P.log = (h, scope, nights, lines) => {
    const t = new Date(), p = (n) => String(n).padStart(2, '0');
    S.db.log.unshift({ id: P.uid('l'), ts: P.TODAY + 'T' + p(t.getHours()) + ':' + p(t.getMinutes()), user: P.user().email, hotelId: h.id, hotel: h.name, scope, nights, lines, sid: S.sid });
  };

  /* ---------- Draft and Ready ---------- */
  P.addressOk = (h) => !!(h.street && h.city && h.postcode && h.country);
  P.roomMissing = (r) => { const m = []; if (!r.code) m.push('code'); if (!r.name) m.push('name'); if (!r.maxG) m.push('most guests'); if (!r.maxA) m.push('most adults'); return m; };
  P.roomTag = (r) => { if (r.status === 'ready') return ['Ready', 'green']; const m = P.roomMissing(r); return m.length ? ['Needs ' + m[0], 'yellow'] : ['Draft', 'grey']; };
  P.hotelTag = (h) => {
    if (h.status === 'ready') return ['Ready', 'green'];
    if (!P.addressOk(h)) return ['Needs an address', 'yellow'];
    if (!h.res) return ['Needs an email', 'yellow'];
    if (!h.rooms.some((r) => r.status === 'ready')) return ['Needs a Ready room type', 'yellow'];
    return ['Draft', 'grey'];
  };
  P.hotelReady = (h) => P.addressOk(h) && !!h.res && h.rooms.some((r) => r.status === 'ready');
  /* Why a Ready room type can't go back to Draft, or '' when it can. */
  P.roomLocked = (h, r) => {
    if (h.status === 'ready' && h.rooms.filter((x) => x.status === 'ready').length === 1) return 'The hotel needs one Ready room type';
    if (r.packages && r.packages.length) return (r.packages.length === 1 ? 'A package sells it: ' : 'Packages sell it: ') + r.packages.join(' and ');
    return '';
  };

  /* ---------- costs ---------- */
  P.hasAdult = (r) => r.maxG > r.base && (r.maxA == null || r.maxA > r.base);
  P.hasChild = (r) => r.maxG > r.base && r.maxC > 0;
  P.nightCost = (r, s) => {
    if (!r.cost) return null;
    const o = r.costs[s] || {}, sd = o.reset ? null : P.seedCost(r, s);
    return { room: o.room != null ? o.room : sd != null ? sd : r.cost.room, adult: o.adult != null ? o.adult : r.cost.adult, child: o.child != null ? o.child : r.cost.child, own: o.room != null || o.adult != null || o.child != null || sd != null };
  };
  P.ownNights = (r, y) => { let n = 0; for (let s = D.iso(y, 0, 1); s <= D.iso(y, 11, 31); s = D.add(s, 1)) if (r.cost && P.nightCost(r, s).own) n++; return n; };
  P.costLevel = (v, b) => { const x = v / b - 1; return x < 0 ? 'below' : x === 0 ? 'base' : x <= 0.2 ? 'up1' : x <= 0.3 ? 'up2' : x <= 0.4 ? 'up3' : 'up4'; };

  /* ---------- availability ---------- */
  P.av = (h, r, s) => {
    const o = r.av[s] || {}, a = o.a != null ? o.a : P.seedAllot(r, s), b = h.status === 'ready' ? P.seedBooked(r, s) : 0;
    const rel = o.rel != null ? o.rel : h.release, past = s <= P.TODAY;
    return { a, b, rel, own: rel !== h.release, stop: !!o.stop, past, closed: past || D.diff(s, P.TODAY) <= rel, left: a == null ? 0 : Math.max(0, a - b) };
  };
  const share = (a, b) => (b / a > 0.7 ? 'high' : b / a > 0.4 ? 'medium' : 'low');
  /* One calendar cell for a room type (list of one) or the whole hotel. */
  P.night = (h, rooms, s, view) => {
    const q = rooms.map((r) => P.av(h, r, s)), live = q.filter((x) => !x.stop && !x.closed);
    const same = (k) => q.every((x) => x[k] === q[0][k]);
    const c = { past: q[0] && q[0].past, a: q.reduce((t, x) => t + (x.a || 0), 0), b: q.reduce((t, x) => t + x.b, 0), left: live.reduce((t, x) => t + x.left, 0), rel: same('rel') ? q[0].rel : null, own: !q.every((x) => !x.own), stops: q.filter((x) => x.stop).length, unset: q.every((x) => x.a == null) };
    c.booked = live.reduce((t, x) => t + x.b, 0); c.cap = live.reduce((t, x) => t + (x.a || 0), 0);
    c.stop = q.length > 0 && c.stops === q.length;
    c.open = live.length > 0;
    if (c.past) { c.lv = 'closed'; c.v = '–'; return c; }
    if (c.stop) { c.lv = 'stopped'; c.v = '×'; return c; }
    if (!c.open) { c.lv = 'closed'; c.v = '–'; return c; }
    if (view === 'allotment') { c.v = String(c.a); c.lv = 'base'; return c; }
    if (view === 'release') { c.v = c.rel == null ? 'Mixed' : P.plural(c.rel, 'day'); c.lv = c.own ? 'up2' : 'base'; return c; }
    c.v = String(c.left); c.lv = c.unset ? 'base' : c.left === 0 ? 'sold' : share(c.cap, c.booked);
    return c;
  };

  /* Common value of a list, or null when they differ. */
  P.common = (l) => (l.length && l.every((x) => x === l[0]) ? l[0] : null);

  P.targets = (h, id) => (id === 'all' ? h.rooms : h.rooms.filter((r) => r.id === id));
  P.scope = (h, id) => (id === 'all' ? 'Whole hotel' : (h.rooms.find((r) => r.id === id) || {}).name);

  P.saveAvailability = (h, id, nights, v) => {
    const T = P.targets(h, id), lines = [], old = (k) => { const l = []; T.forEach((r) => nights.forEach((s) => l.push(P.av(h, r, s)[k]))); return P.common(l); };
    if (v.a != null) {
      const o = old('a'), over = []; T.forEach((r) => nights.forEach((s) => { const b = P.av(h, r, s).b; if (b > v.a) over.push(b); }));
      lines.push(['Allotment', o == null ? 'Mixed' : P.plural(o, 'room'), P.plural(v.a, 'room')]);
      if (over.length) { const c = P.common(over); lines.push([c != null ? P.plural(c, 'room') + ' already booked' : 'Below the rooms already booked']); }
    }
    if (v.rel != null) { const o = old('rel'); lines.push(['Release period', o == null ? 'Mixed' : P.plural(o, 'day'), P.plural(v.rel, 'day')]); }
    T.forEach((r) => nights.forEach((s) => {
      const o = (r.av[s] = r.av[s] || {}); if (v.a != null) o.a = v.a;
      if (v.rel != null) { if (v.rel === h.release) delete o.rel; else o.rel = v.rel; }
    }));
    P.log(h, P.scope(h, id), nights, lines); P.save();
  };
  P.setSales = (h, id, nights, stop) => {
    P.targets(h, id).forEach((r) => nights.forEach((s) => { const o = (r.av[s] = r.av[s] || {}); if (stop) o.stop = true; else delete o.stop; }));
    P.log(h, P.scope(h, id), nights, [stop ? ['Sales', 'On sale', 'Stopped'] : ['Sales', 'Stopped', 'On sale']]); P.save();
  };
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
  P.queryLog = (f) => {
    const q = (f.q || '').trim().toLowerCase();
    return S.db.log.filter((e) => {
      if (f.hotel && e.hotelId !== f.hotel) return false;
      if (f.user && e.user !== f.user) return false;
      if (f.nights) { if (e.nights == null) return false; if (e.nights !== 'all' && !e.nights.some((s) => s >= f.nights[0] && s <= f.nights[1])) return false; }
      if (f.changed) { const d = e.ts.slice(0, 10); if (d < f.changed[0] || d > f.changed[1]) return false; }
      return !q || [e.user, e.hotel, e.scope].concat(...e.lines).join(' ').toLowerCase().includes(q);
    }).sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0));
  };
  /* Session = one user, one hotel, from sign-in to sign-out, on one day. */
  P.sessions = (list) => {
    const m = new Map(); list.forEach((e) => { const k = e.sid + '|' + e.hotelId + '|' + e.ts.slice(0, 10); if (!m.has(k)) m.set(k, { key: k, user: e.user, hotel: e.hotel, day: e.ts.slice(0, 10), items: [] }); m.get(k).items.push(e); });
    return [...m.values()];
  };
})(window.PHM);
