/* Routing, drawing and every action. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc, $ = (q) => document.querySelector(q);
  const TABS = ['details', 'rooms', 'costs', 'availability'];
  P.load();

  /* ---------- routes ---------- */
  P.route = () => {
    const p = location.hash.replace(/^#\/?/, '').split('/'), own = P.user().hotel;
    if (own) return P.hotel(own) ? { page: 'hotel', h: P.hotel(own), tab: p[0] === 'hotels' && p[1] === own && TABS.includes(p[2]) ? p[2] : 'availability' } : { page: 'gone' };
    if (p[0] === 'log') return { page: 'log' }; if (p[0] === 'settings') return { page: 'settings' };
    if (p[0] === 'hotels' && P.hotel(p[1])) return { page: 'hotel', h: P.hotel(p[1]), tab: TABS.includes(p[2]) ? p[2] : 'details' };
    return { page: 'hotels' };
  };
  const cur = () => { const r = P.route(); return { h: r.h, c: r.h ? P.cal(r.h, r.tab === 'costs' ? 'costs' : 'availability') : null }; };

  /* ---------- drawing: redraw everything, keep focus, caret and scroll ---------- */
  P.render = () => {
    const app = $('#app'), a = document.activeElement, id = a && a.id, keep = {}; let pos = null; try { pos = a && a.selectionStart; } catch (x) { pos = null; }
    const ref = !id && a && a.dataset && a.dataset.act ? `[data-act="${a.dataset.act}"]` + ['id', 'n', 'v', 'd', 'key', 'pop', 'w', 'm', 'i', 'u', 'for', 'k'].map((k) => (a.dataset[k] != null ? `[data-${k}="${CSS.escape(a.dataset[k])}"]` : '')).join('') : '';
    document.querySelectorAll('[data-keep]').forEach((x) => (keep[x.dataset.keep] = x.scrollTop)); const g0 = $('.guide'), gs = g0 && g0.scrollTop, sc = $('.scrim'), ss = sc && sc.scrollTop;
    const r = P.route(), u = P.user(), staff = P.isStaff(), page = r.page;
    const body = page === 'hotels' ? P.pageHotels() : page === 'hotel' ? P.pageHotel(r.h, r.tab) : page === 'log' ? P.pageLog() : page === 'gone' ? '<div class="card empty">This hotel was deleted. Open the prototype guide to sign in as the operator, or to reset the sample data.</div>' : '<div class="page-head"><h1>Settings</h1></div><div class="card empty">Settings isn’t designed yet.</div>';
    const link = (h, ic, t, on) => `<a href="${h}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}>${P.icon(ic, 18)}${t}</a>`;
    app.innerHTML = `<header class="headbar"><button type="button" class="icon-btn" aria-label="Show or hide the menu" data-act="menu">${P.icon('menu', 18)}</button><img src="img/fever-zone.svg" width="133" height="28" alt="Fever Zone"><span class="sep opt-hide"></span><button type="button" class="opt-hide" data-act="outside">Partner Hotel Management ${P.icon('down', 14)}</button><span class="version opt-hide">Prototype</span><span class="grow"></span>${staff ? '' : `<button type="button" class="opt-hide" data-act="outside">${P.icon('bank', 18)}All entities ${P.icon('down', 14)}</button><span class="sep opt-hide"></span>`}<span class="who">${e(u.label)}</span><span style="color:var(--brand)">${P.icon('user', 24)}</span></header>
    <div class="shell"><aside class="side ${S.ui.closed ? 'closed' : ''}"><nav aria-label="Main">${staff ? link('#/hotels/' + u.hotel + '/availability', 'hotel', 'Your hotel', true) : link('#/hotels', 'hotel', 'Hotels', page === 'hotels' || page === 'hotel') + '<div class="group">SETTINGS</div>' + link('#/log', 'history', 'Activity log', page === 'log') + link('#/settings', 'gear', 'Settings', page === 'settings')}</nav></aside><main>${body}</main></div>
    ${S.ui.modal ? P.modals[S.ui.modal.t]() : ''}${S.ui.guide ? P.guide() : `<button type="button" class="guide-btn" data-act="guide">Prototype guide</button>`}`;
    document.title = (page === 'hotel' ? r.h.name : page === 'log' ? 'Activity log' : page === 'settings' ? 'Settings' : 'Hotels') + ' · Partner Hotel Management';
    document.querySelectorAll('[data-keep]').forEach((x) => (x.scrollTop = keep[x.dataset.keep] || 0)); if ($('.guide') && gs) $('.guide').scrollTop = gs; if ($('.scrim') && ss) $('.scrim').scrollTop = ss;
    /* A tall edit bar never hides the calendar: it stays in view up to its first part, the rest is one scroll away. */
    const bar = $('.editbar:not(.idle)'); if (bar) bar.style.bottom = Math.min(0, Math.round(innerHeight * 0.42) - bar.offsetHeight) + 'px';
    const f = id ? document.getElementById(id) : ref ? $(ref) : null; if (f) { f.focus({ preventScroll: true }); if (pos != null && f.setSelectionRange) try { f.setSelectionRange(pos, pos); } catch (x) { /* not a text field */ } }
    tip(null); if (P.afterRender) P.afterRender();
  };
  const focus = (id) => { const x = document.getElementById(id); if (x) { x.focus(); x.scrollIntoView({ block: 'center' }); } };
  const openModal = (m) => { S.ui.sug = false; S.ui.modal = m; P.render(); const x = $('.modal input:not([readonly]), .modal footer button'); if (x) x.focus(); };
  const go = (h) => { if (location.hash === h) P.render(); else location.hash = h; };

  /* ---------- actions: data-act="name" ---------- */
  const A = (P.act = {
    menu() { S.ui.closed = !S.ui.closed; P.render(); },
    outside() { P.toast('Not part of this prototype'); },
    guide() { S.ui.guide = !S.ui.guide; P.render(); },
    signIn(d) { S.user = d.u; S.sid = 'live' + Date.now(); S.ui = {}; P.save(); go(P.isStaff() ? '#/hotels/' + P.user().hotel + '/availability' : '#/hotels'); P.toast('Signed in as ' + P.user().name); },
    flow(d) { const f = P.FLOWS[d.i][1][d.j]; if (f[3] && !P.hotel(f[3])) { P.toast('That hotel was deleted. Reset the sample data to bring it back.'); return; } f[2](); },
    reset() { P.reset(); S.ui = {}; go('#/hotels'); P.toast('Sample data is back to the start'); },
    closeModal() { S.ui.modal = null; S.ui.sug = false; P.render(); },

    openHotel(d, ev) { if (ev && ev.target.closest('a')) return; go('#/hotels/' + d.id + '/details'); },
    newHotel() { openModal({ t: 'hotel', d: P.hotelDraft() }); },
    saveHotel() {
      const m = S.ui.modal, er = P.checkHotel(m.d); if (Object.keys(er).length) { m.err = er; P.render(); focus('f-' + Object.keys(er)[0]); return; }
      const h = { id: P.uid('h'), fid: 'FZH-' + (20430 + S.db.next), status: 'draft', rooms: [] }; P.HOTEL_KEYS.forEach((k) => (h[k] = String(m.d[k]).trim())); h.release = +h.release;
      S.db.hotels.push(h); P.log(h, 'Hotel details', null, [['', '', 'Hotel created']]); P.save(); S.ui.modal = null; go('#/hotels/' + h.id + '/rooms'); P.toast(h.name + ' is saved and set to Draft');
    },
    formDiscard() { S.ui.form = null; S.ui.err = {}; P.render(); },
    formSave() {
      const { h } = cur(), d = S.ui.form, er = P.checkHotel(d);
      if (h.status === 'ready') { [['address', 'address'], ['tz', 'time zone'], ['cur', 'currency'], ['res', 'reservations email']].forEach(([k, t]) => { if (!d[k].trim() && !er[k]) er[k] = `A hotel set to Ready needs its ${t}.`; }); }
      if (Object.keys(er).length) { S.ui.err = er; P.render(); focus('f-' + Object.keys(er)[0]); return; }
      const N = P.HOTEL_LABELS, L = [], old = Object.assign({}, h); let rel = null;
      P.HOTEL_KEYS.forEach((k) => { const v = String(d[k]).trim(); if (v === String(h[k])) return; if (k === 'release') { rel = [N[k], P.plural(h.release, 'day'), P.plural(+v, 'day')]; h.release = +v; } else { L.push([N[k], old[k] || 'Empty', v || 'Empty']); h[k] = v; } });
      if (L.length) P.log(h, 'Hotel details', null, L); if (rel) P.log(h, 'Hotel details', 'all', [rel]); P.save(); S.ui.form = null; S.ui.err = {}; P.render(); P.toast('Details saved');
    },
    leaveForm() { const to = S.ui.modal.to; S.ui.modal = null; S.ui.form = null; S.ui.err = {}; go(to); },
    hotelReady() {
      const { h } = cur(); if (P.formDirty(h) && P.route().tab === 'details') { P.toast('Save or discard your changes first'); return; }
      if (!P.hotelReady(h)) { openModal({ t: 'ready', id: h.id }); return; } P.setStatus(h, null, 'ready'); P.render(); P.toast(h.name + ' is set to Ready');
    },
    askArchive(d) { openModal({ t: 'archive', id: cur().h.id, room: d.id || null }); },
    archive() { const m = S.ui.modal, h = P.hotel(m.id), x = m.room && h.rooms.find((y) => y.id === m.room); S.ui.modal = null; P.setStatus(h, x || null, 'archived'); P.render(); P.toast((x || h).name + ' is archived'); },
    placeClear() { P.takePlace(formData(), null); S.ui.sug = false; P.render(); focus('f-place'); },
    placePick(d) { const f = formData(), er = S.ui.modal ? S.ui.modal.err : S.ui.err; P.takePlace(f, P.PLACES[+d.i]); S.ui.sug = false; if (er) ['place', 'address', 'tz', 'name', 'cur'].forEach((k) => delete er[k]); P.render(); },
    openSame(d) { S.ui.modal = null; S.ui.form = null; S.ui.err = {}; go('#/hotels/' + d.id + '/details'); },
    askDelete() { openModal({ t: 'del', id: cur().h.id }); },
    deleteHotel() { const h = P.hotel(S.ui.modal.id); P.log(h, 'Hotel details', null, [['', '', 'Hotel deleted']]); S.db.hotels = S.db.hotels.filter((x) => x !== h); P.save(); S.ui.modal = null; S.ui.form = null; go('#/hotels'); P.toast(h.name + ' is deleted'); },
    goField(d) { S.ui.modal = null; go('#/hotels/' + cur().h.id + '/details'); setTimeout(() => focus('f-' + d.f), 60); P.render(); },
    addCost(d) { const { h } = cur(), k = P.cal(h, 'costs'); k.room = d.id; k.multi = null; k.base = null; location.hash = '#/hotels/' + h.id + '/costs'; setTimeout(() => A.baseEdit(), 60); },
    goRooms() { S.ui.modal = null; const to = '#/hotels/' + cur().h.id + '/rooms'; if (location.hash === to) P.render(); else location.hash = to; },

    newRoom() { const { h } = cur(); openModal({ t: 'room', id: h.id, d: P.roomDraft() }); },
    editRoom(d) { const { h } = cur(), r = h.rooms.find((x) => x.id === d.id); openModal({ t: 'room', id: h.id, room: r, d: P.roomDraft(r) }); if (!r.maxA) focus('m-maxA'); },
    saveRoom() {
      const m = S.ui.modal, h = P.hotel(m.id), { er, n } = P.checkRoom(h, m.d, m.room); if (Object.keys(er).length) { m.err = er; P.render(); focus('m-' + Object.keys(er)[0]); return; }
      const v = Object.assign({ code: m.d.code.trim(), name: m.d.name.trim() }, n, { maxC: n.maxC || 0, age: n.age == null ? 17 : n.age, base: n.base == null ? 2 : n.base }); if (v.maxG && !v.minG) v.minG = 1; if (v.maxA && !v.minA) v.minA = 1;
      const L = { code: 'Code', name: 'Name', minG: 'Least guests', maxG: 'Most guests', minA: 'Least adults', maxA: 'Most adults', maxC: 'Most children', age: 'Oldest child', base: 'Base guests' };
      if (m.room) { const r = m.room, ch = Object.keys(L).filter((k) => v[k] !== r[k]).map((k) => [L[k], r[k] == null ? 'Not set' : String(r[k]), v[k] == null ? 'Not set' : String(v[k])]); Object.assign(r, v); if (ch.length) P.log(h, r.name, null, ch); P.toast(ch.length ? r.name + ' is saved' : 'Nothing changed'); }
      else { const r = Object.assign({ id: P.uid('r'), status: 'draft', cost: null, costs: {}, av: {}, allot: null }, v); h.rooms.push(r); P.log(h, r.name, null, [['', '', 'Room type created']]); P.toast(r.name + ' is saved and set to Draft'); }
      P.save(); S.ui.modal = null; P.render();
    },
    roomReady(d) { const { h } = cur(), r = h.rooms.find((x) => x.id === d.id); if (P.roomMissing(r).length) return; P.setStatus(h, r, 'ready'); P.render(); P.toast(r.name + ' is set to Ready'); },
    deleteRoom() { const m = S.ui.modal, h = P.hotel(m.id), r = m.room; if (r.status !== 'draft') return; P.log(h, r.name, null, [['', '', 'Room type deleted']]); h.rooms = h.rooms.filter((x) => x.id !== r.id); P.save(); S.ui.modal = null; P.render(); P.toast(r.name + ' is deleted'); },

    /* calendars */
    calRoom(d) { const { h, c } = cur(); if (c.room === d.id && !c.multi) return; c.room = d.id; c.multi = null; c.base = null; c.t = {}; P.setNights(h, c, []); P.render(); },
    calView(d) { cur().c.view = d.v; P.render(); },
    step(d) {
      const i = document.getElementById(d.for); if (!i || i.readOnly) return; const t = i.value.trim(), lo = +d.lo, hi = +d.hi, v = /^\d+$/.test(t) ? Math.min(hi, Math.max(lo, +t + +d.d)) : lo;
      typed[i.dataset.in](String(v), i.dataset.k); if (i.dataset.in !== 'form' && i.dataset.in !== 'roomForm') check(i.dataset.in);
    },
    /* Mixed values become one: it starts from the base allotment or the default release period, the highest when they differ. */
    setOne(d) { const { h, c } = cur(), a = String(Math.max(...P.targets(h, c).map((r) => r.allot || 0))); c.t[d.k] = true; if (c.base) c.base.a = a; else c.d[d.k] = d.k === 'rel' ? String(h.release) : a; P.render(); focus((c.base ? 'b-' : 'a-') + d.k); },
    calZoom(d) { const { c } = cur(); c.zoom = d.v; P.render(); },
    calMove(d) { const { c } = cur(); if (c.zoom === 'year') c.y += +d.d; else { const p = D.parts(D.iso(c.y, c.m + +d.d, 1)); c.y = p.y; c.m = p.m; } P.render(); },
    openMonth(d) { const { c } = cur(); c.zoom = 'months'; c.m = +d.m; if (c.y === 2028 && c.m > 10) c.m = 10; P.render(); },
    night(d) {
      const { h, c } = cur(); if (c.base) return;
      const b = document.querySelector(`[data-n="${d.n}"].n`); if (b && b.classList.contains('past')) return; P.toggleNight(h, c, d.n); P.render();
    },
    weekday(d) { const { h, c } = cur(), l = []; for (let i = 1; i <= D.days(+d.y, +d.m); i++) { const s = D.iso(+d.y, +d.m, i); if (D.dow(s) === +d.w && s > P.TODAY) l.push(s); } const on = l.length && l.every((s) => c.nights.includes(s)); P.setNights(h, c, on ? c.nights.filter((s) => !l.includes(s)) : c.nights.concat(l)); P.render(); },
    selClear() { const { h, c } = cur(); c.t = {}; P.setNights(h, c, []); P.render(); },
    takeRange() { const { h, c } = cur(), r = P.newRange(c.nights[0], c.nights[1]); P.setNights(h, c, P.rangeNights(r), r); P.render(); },
    dow(d) { const { h, c } = cur(), r = Object.assign({}, c.range, { dows: c.range.dows.slice() }); r.dows[+d.w] = !r.dows[+d.w]; const l = P.rangeNights(r); if (!l.length) { P.toast('Keep at least one day of the week'); return; } P.setNights(h, c, l, r); P.render(); },
    useUsual() { const { h, c } = cur(); c.d.rel = String(h.release); c.t.rel = true; P.render(); },
    stopSell() { if (!P.can('stop')) return; const { h, c } = cur(), on = P.onSale(h, c); P.setSales(h, P.targets(h, c), on, true); c.just = 'stopped'; c.t = {}; c.err = {}; P.render(); P.toast(`Stopped selling ${P.plural(on.length, 'night')}`); },
    sellAgain() { const { h, c } = cur(), T = P.targets(h, c), l = c.nights.filter((s) => T.some((r) => P.av(h, r, s).stop)); P.setSales(h, P.targets(h, c), l, false); c.just = null; c.t = {}; P.fill(h, c); P.render(); P.toast(`Selling ${P.plural(l.length, 'night')} again`); },
    availSave() {
      const { h, c } = cur(), p = P.allotPerm(h, c); if (Object.keys(p.out).length) { c.err = p.out; P.render(); focus('a-' + Object.keys(p.out)[0]); return; }
      const q = P.current(h, c), v = {}; if (c.t.a && c.d.a && q.a.some((x) => x !== +c.d.a)) v.a = +c.d.a; if (c.t.rel && c.d.rel && q.rel.some((x) => x !== +c.d.rel)) v.rel = +c.d.rel;
      if (!Object.keys(v).length) { P.toast('Nothing to save: the values are the same'); return; } const l = P.onSale(h, c); P.saveAvailability(h, P.targets(h, c), l, v); c.t = {}; c.err = {}; P.fill(h, c); P.render(); P.toast(`Saved ${P.plural(l.length, 'night')}`);
    },
    costSave() {
      const { h, c } = cur(), p = P.costPerm(h, c); if (Object.keys(p.out).length) { c.err = p.out; P.render(); focus('c-' + Object.keys(p.out)[0]); return; }
      const q = P.current(h, c), v = {}; ['room', 'adult', 'child'].forEach((k) => { if (!c.t[k] || c.d[k] === '' || c.d[k] == null) return; const x = P.num(c.d[k]); if (q[k].some((y) => y !== x)) v[k] = x; });
      if (!Object.keys(v).length) { P.toast('Nothing to save: the costs are the same'); return; }
      P.targets(h, c).forEach((r) => { const w = Object.assign({}, v); if (!P.hasAdult(r)) delete w.adult; if (!P.hasChild(r)) delete w.child; if (Object.keys(w).length && (r.cost || w.room != null)) P.saveCosts(h, r, c.nights, w); });
      c.t = {}; c.err = {}; P.fill(h, c); P.render(); P.toast(`Saved ${P.plural(c.nights.length, 'night')}`);
    },
    useBase() { const { h, c } = cur(), all = new Set(); P.targets(h, c).filter((r) => r.cost).forEach((r) => { const l = c.nights.filter((s) => P.nightCost(r, s).own); if (l.length) P.useBase(h, r, l); l.forEach((s) => all.add(s)); }); c.t = {}; c.err = {}; P.fill(h, c); P.render(); P.toast(`${P.plural(all.size, 'night')} back to the base cost`); },
    baseEdit() {
      const { h, c } = cur(), T = P.targets(h, c), costs = c.kind === 'costs', f = (k, d) => { const l = P.baseVals(h, c, k), x = P.common(l); return x != null ? (costs ? x.toFixed(2) : String(x)) : P.mixed(l) ? '' : d; };
      P.setNights(h, c, []); c.t = {}; c.err = {}; c.base = costs ? { room: f('room', '') } : { a: f('a', '') };
      if (costs) { if (T.some(P.hasAdult)) c.base.adult = f('adult', '0.00'); if (T.some(P.hasChild)) c.base.child = f('child', '0.00'); }
      P.render(); focus(costs ? 'b-room' : 'b-a');
    },
    baseCancel() { const { c } = cur(); c.base = null; c.t = {}; c.err = {}; P.render(); },
    baseSave() {
      const { h, c } = cur(), p = P.basePerm(h, c), costs = c.kind === 'costs', T = P.targets(h, c); if (Object.keys(p.out).length) { c.err = p.out; P.render(); focus('b-' + Object.keys(p.out)[0]); return; }
      let n = 0; T.forEach((r) => {
        if (!costs) { if (String(c.base.a).trim() !== '' && P.saveBaseAllot(h, r, +c.base.a)) n++; return; }
        const v = {}; Object.keys(c.base).forEach((k) => { if (String(c.base[k]).trim() !== '' && P.baseFor(h, c, k).includes(r)) v[k] = P.num(c.base[k]); });
        if ((r.cost || v.room != null) && Object.keys(v).length && P.saveBase(h, r, v)) n++;
      });
      c.base = null; c.t = {}; c.err = {}; P.render(); P.toast(n ? (costs ? 'Base cost saved' : 'Base allotment saved') : `Nothing to save: the ${costs ? 'costs are' : 'allotment is'} the same`);
    },

    /* activity log */
    logView(d) { const f = P.logUi(); f.view = d.v; f.page = 0; P.render(); },
    logOpen(d) { openModal({ t: 'session', key: d.key }); },
    logClear() { Object.assign(P.logUi(), { hotel: '', user: '', nights: null, changed: null, q: '', page: 0 }); S.ui.pop = null; P.render(); },
    logExport() { P.exportLog(); },
    page(d) { P.logUi().page += +d.d; P.render(); window.scrollTo(0, 0); },

    /* range calendar */
    popOpen(d) {
      if (S.ui.pop && S.ui.pop.id === d.pop) { S.ui.pop = null; P.render(); return; }
      const bar = d.pop === 'bar', v = bar ? [cur().c.range.from, cur().c.range.to] : P.logUi()[d.pop], T = P.TODAY, back = d.pop === 'changed', p = D.parts(v ? v[0] : back ? '2027-01-01' : T), sat = D.add(T, (4 - D.dow(T) + 7) % 7);
      S.ui.pop = { id: d.pop, y: p.y, m: p.m, from: v && v[0], to: v && v[1], min: bar ? D.add(T, 1) : null, up: bar, chips: bar ? null : back ? [['Last 7 days', D.add(T, -6), T], ['Last 30 days', D.add(T, -29), T]] : [['This weekend', sat, D.add(sat, 2)], ['Next 7 nights', T, D.add(T, 6)], ['Next 30 nights', T, D.add(T, 29)]] }; P.render();
    },
    popMove(d) { const o = S.ui.pop, p = D.parts(D.iso(o.y, o.m + +d.d, 1)); o.y = p.y; o.m = p.m; P.render(); },
    popDay(d) { const o = S.ui.pop; if (!o.from || o.done || (o.from && o.to && !o.half)) { o.from = d.n; o.to = null; o.half = true; o.done = false; } else { o.to = d.n; if (o.to < o.from) [o.from, o.to] = [o.to, o.from]; o.half = false; o.done = true; } P.render(); },
    popChip(d) { const o = S.ui.pop, c = o.chips[d.i], p = D.parts(c[1]); o.from = c[1]; o.to = c[2]; o.half = false; o.done = true; o.y = p.y; o.m = p.m; P.render(); },
    popClear() { const o = S.ui.pop; if (o.id !== 'bar') { P.logUi()[o.id] = null; P.logUi().page = 0; } S.ui.pop = null; if (o.id === 'bar') { A.selClear(); return; } P.render(); },
    popApply() {
      const o = S.ui.pop, v = o.from ? [o.from, o.to || o.from] : null; S.ui.pop = null;
      if (o.id === 'bar') { const { h, c } = cur(); if (v) { const r = P.newRange(v[0], v[1], c.range.dows); const l = P.rangeNights(r); if (l.length) P.setNights(h, c, l, r); else P.toast('None of the chosen days of the week fall in that range'); } } else { P.logUi()[o.id] = v; P.logUi().page = 0; } P.render();
    },
  });

  /* ---------- typing (data-in) and choosing (data-ch) ---------- */
  const formData = () => (S.ui.modal ? S.ui.modal.d : S.ui.form);
  const typed = {
    place(v) { const d = formData(); d.place = v; S.ui.sug = true; P.render(); },
    hotelSearch(v) { S.ui.hq = v; P.render(); }, roomSearch(v) { S.ui.rq = v; P.render(); }, calSearch(v) { cur().c.q = v; P.render(); }, logSearch(v) { const f = P.logUi(); f.q = v; f.page = 0; P.render(); },
    form(v, k) { const m = S.ui.modal, d = m ? m.d : S.ui.form, er = m ? m.err : S.ui.err; d[k] = v; if (er) delete er[k]; P.render(); },
    roomForm(v, k) { const m = S.ui.modal; m.d[k] = v; if (m.err) delete m.err[k]; P.render(); },
    barIn(v, k) { const { c } = cur(); c.d[k] = v; c.t[k] = true; if (c.err && c.err[k]) { delete c.err[k]; } P.render(); },
    baseIn(v, k) { const { c } = cur(); c.base[k] = v; if (c.err && c.err[k]) { delete c.err[k]; } P.render(); },
  };
  const chosen = {
    /* Ticking keeps the chosen nights, so one change can cover several room types. */
    roomTick(v, t) {
      const { h, c } = cur(), id = t.dataset.id, l = P.targets(h, c).map((r) => r.id), on = l.includes(id); if (on && l.length === 1) { P.toast('Keep at least one room type'); P.render(); return; }
      const n = on ? l.filter((x) => x !== id) : l.concat(id); c.multi = n.length > 1 ? n : null; if (!c.multi) c.room = n[0]; c.base = null; c.err = {}; c.t = {}; c.d = {}; c.just = null; P.fill(h, c); P.render();
    },
    hotelFilter(v) { S.ui.hf = v; P.render(); }, roomFilter(v) { S.ui.rf = v; P.render(); }, logHotel(v) { P.logUi().hotel = v; P.logUi().page = 0; P.render(); }, logUser(v) { P.logUi().user = v; P.logUi().page = 0; P.render(); },
    form(v, t) { const d = S.ui.modal ? S.ui.modal.d : S.ui.form, k = t.dataset.k; d[k] = v; const er = S.ui.modal ? S.ui.modal.err : S.ui.err; if (er) delete er[k]; P.render(); },
  };
  document.addEventListener('input', (ev) => { const t = ev.target, k = t.dataset && t.dataset.in; if (k && typed[k]) typed[k](t.value, t.dataset.k); });
  document.addEventListener('change', (ev) => { const t = ev.target, k = t.dataset && t.dataset.ch; if (k && chosen[k]) chosen[k](t.value, t); });
  const check = (k) => { const { h, c } = cur(); if (!c || (k === 'baseIn' ? !c.base : !c.nights.length)) return; const p = k === 'baseIn' ? P.basePerm(h, c) : c.kind === 'costs' ? P.costPerm(h, c) : P.allotPerm(h, c); if (JSON.stringify(p.out) !== JSON.stringify(c.err || {})) { c.err = p.out; P.render(); } };
  /* A field turns red as soon as you leave it. */
  document.addEventListener('focusout', (ev) => {
    const t = ev.target, k = t.dataset && t.dataset.in; if ((k !== 'barIn' && k !== 'baseIn') || !document.contains(t)) return;
    setTimeout(() => { if (!(document.activeElement && document.activeElement.id === t.id)) check(k); }, 160);
  });

  /* ---------- clicks, and dragging across nights ---------- */
  let drag = null, skip = false;
  const cellAt = (x, y) => { const t = document.elementFromPoint(x, y); const n = t && t.closest('[data-cal] .n'); return n && !n.classList.contains('past') ? n.dataset.n : null; };
  const paint = () => { const [a, b] = [drag.a, drag.b].sort(); document.querySelectorAll('[data-cal] .n').forEach((n) => { const s = n.dataset.n; n.classList.toggle('sel', !n.classList.contains('past') && s >= a && s <= b); }); };
  document.addEventListener('pointerdown', (ev) => {
    skip = false; const n = ev.target.closest('[data-cal] .n'); if (!n || n.classList.contains('past') || ev.button) return; const { c } = cur(); if (!c || c.base) return;
    drag = { a: n.dataset.n, b: n.dataset.n, on: ev.pointerType !== 'touch', moved: false }; if (ev.pointerType === 'touch') { const d = drag; d.x = ev.clientX; d.y = ev.clientY; d.timer = setTimeout(() => { d.on = true; }, 350); }
  });
  document.addEventListener('pointermove', (ev) => { if (!drag) return; if (!drag.on) { if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 10) { clearTimeout(drag.timer); drag = null; } return; } const s = cellAt(ev.clientX, ev.clientY); if (s && s !== drag.b) { drag.b = s; drag.moved = true; paint(); tip(null); } });
  document.addEventListener('touchmove', (ev) => { if (drag && drag.on) ev.preventDefault(); }, { passive: false });
  document.addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; clearTimeout(d.timer); if (!d.moved || d.a === d.b) { if (d.moved) P.render(); return; } skip = true; const [from, to] = [d.a, d.b].sort(), { h, c } = cur(), r = P.newRange(from, to); P.setNights(h, c, P.rangeNights(r), r); P.render(); setTimeout(() => (skip = false), 0); });
  document.addEventListener('pointercancel', () => { if (drag) { clearTimeout(drag.timer); drag = null; P.render(); } });
  document.addEventListener('click', (ev) => {
    if (skip) { skip = false; return; } const t = ev.target.closest('[data-act]');
    if (!t) { if (S.ui.sug && !ev.target.closest('.place')) { S.ui.sug = false; P.render(); return; } if (ev.target.matches('[data-close]')) { A.closeModal(); return; } if (ev.target.matches('[data-scrim]')) return; if (S.ui.pop && !ev.target.closest('.pop')) { S.ui.pop = null; P.render(); } return; }
    if (t.getAttribute('aria-disabled') === 'true') return; const n = t.dataset.act; if (S.ui.pop && !/^pop/.test(n)) S.ui.pop = null; if (S.ui.sug && !/^place/.test(n)) S.ui.sug = false; if (A[n]) A[n](t.dataset, ev);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (S.ui.sug) { S.ui.sug = false; P.render(); } else if (S.ui.modal) A.closeModal(); else if (S.ui.pop) { S.ui.pop = null; P.render(); } else if (S.ui.guide) A.guide(); return; }
    const box = S.ui.modal ? $('.modal') : null; if (ev.key === 'Tab' && box) { const f = [...box.querySelectorAll('button,input,select')].filter((x) => !x.disabled), a = f[0], z = f[f.length - 1]; if (ev.shiftKey && document.activeElement === a) { ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); } }
    const n = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-cal] .n'), k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key]; if (n && k) { const x = document.querySelector(`[data-cal] [data-n="${D.add(n.dataset.n, k)}"]`); if (x) { ev.preventDefault(); x.focus(); } }
    if (ev.key === 'Enter' && ev.target.dataset && /^(barIn|baseIn)$/.test(ev.target.dataset.in || '')) { const { c } = cur(); if (c.base) A.baseSave(); else if (c.kind === 'costs') A.costSave(); else A.availSave(); }
  });

  /* ---------- tooltips, and the range offer's preview ---------- */
  let tp = null;
  function tip(t) { if (tp) { tp.remove(); tp = null; } if (!t || !t.dataset.tip) return; tp = document.createElement('div'); tp.className = 'tip'; tp.textContent = t.dataset.tip; document.body.appendChild(tp); const r = t.getBoundingClientRect(), b = tp.getBoundingClientRect(); let y = r.top - b.height - 6; if (y < 68) y = r.bottom + 6; tp.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) + 'px'; tp.style.top = y + 'px'; }
  const hint = (on) => { const { c } = cur(); if (!c || c.nights.length !== 2) return; document.querySelectorAll('[data-cal] .n').forEach((n) => n.classList.toggle('hint', on && n.dataset.n > c.nights[0] && n.dataset.n < c.nights[1])); };
  document.addEventListener('pointerover', (ev) => { if (drag && drag.moved) return; const t = ev.target.closest && ev.target.closest('[data-tip]'); tip(t); if (ev.target.closest && ev.target.closest('[data-act=takeRange]')) hint(true); });
  document.addEventListener('pointerout', (ev) => { if (ev.target.closest && ev.target.closest('[data-act=takeRange]')) hint(false); });
  document.addEventListener('focusin', (ev) => { const t = ev.target.closest && ev.target.closest('[data-tip]'); if (t && t.matches(':focus-visible')) tip(t); });
  window.addEventListener('scroll', () => tip(null), { passive: true });

  /* ---------- moving between pages ---------- */
  /* Open, in the log: #/hotels/<hotel>/<tab>/<room type>/<nights> opens the tab with both already chosen. */
  const arrive = () => {
    const p = location.hash.replace(/^#\/?/, '').split('/'), r = P.route(); if (p.length < 4 || r.page !== 'hotel') return; const ISO = /^\d{4}-\d{2}-\d{2}$/;
    if (/costs|availability/.test(r.tab) && r.h.rooms.some((x) => x.id === p[3])) {
      const c = P.cal(r.h, r.tab); Object.assign(c, { room: p[3], multi: null, base: null, zoom: 'months', view: 'rooms', t: {}, d: {} });
      const runs = (p[4] || '').split('~').map((x) => x.split('_')).filter((x) => x.length === 2 && x.every((y) => ISO.test(y))), l = runs.reduce((a, [x, y]) => a.concat(D.range(x, y)), []).filter((s) => s > P.TODAY);
      P.setNights(r.h, c, l, runs.length === 1 && l.length > 2 ? P.newRange(l[0], l[l.length - 1]) : null); if (l.length) { const q = D.parts(l[0]); c.y = q.y; c.m = q.y === 2028 && q.m > 10 ? 10 : q.m; }
    }
    history.replaceState(null, '', '#/hotels/' + r.h.id + '/' + r.tab);
  };
  arrive();
  let last = location.hash;
  window.addEventListener('hashchange', () => {
    const f = S.ui.form, h = f && P.hotel(f.id);
    if (h && !P.isStaff() && P.formDirty(h) && location.hash !== '#/hotels/' + h.id + '/details') { const to = location.hash; history.replaceState(null, '', last); openModal({ t: 'leave', to }); return; }
    arrive();
    /* Availability always opens on Rooms, unless the guide or a comment asked for the other view. */
    if (location.hash !== last && !S.ui.keepView) Object.values(S.ui.cals || {}).forEach((c) => (c.view = 'rooms')); S.ui.keepView = false;
    if (location.hash !== last) { S.ui.form = null; S.ui.err = {}; S.ui.pop = null; S.ui.sug = false; } last = location.hash; P.render();
  });
  window.addEventListener('storage', () => { P.load(); P.render(); });
  P.render();
})(window.PHM);
