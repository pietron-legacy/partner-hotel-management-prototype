/* The "Prototype guide" drawer. Not part of the design: it switches user and jumps to each flow. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc;
  const as = (u) => { if (S.user !== u) { S.user = u; S.sid = 'live' + Date.now(); } S.ui = {}; };
  const at = (hash) => { P.save(); if (location.hash === hash) P.render(); else { S.ui.keepView = true; location.hash = hash; } window.scrollTo(0, 0); };
  const cal = (id, kind, roomName, o, nights, range, typed) => {
    const h = P.hotel(id), c = P.cal(h, kind), l = h.rooms.filter((x) => [].concat(roomName).includes(x.name)).map((x) => x.id); if (l.length) c.room = l[0]; c.multi = l.length > 1 ? l : null; Object.assign(c, o || {});
    if (nights) P.setNights(h, c, nights, range); if (typed) Object.keys(typed).forEach((k) => { c.d[k] = typed[k]; c.t[k] = true; }); return { h, c };
  };
  const F = (d) => '2027-02-' + String(d).padStart(2, '0'), M = (d) => '2027-03-' + String(d).padStart(2, '0');
  const bur = '#/hotels/alder/', woo = '#/hotels/larchwood/';

  const FAM2 = ['Family room', 'Family suite'], SUP3 = ['Superior double', 'Superior twin', 'Family room'];
  const show = (id, kind, name, o, nights, range, typed) => { const x = cal(id, kind, name, o, nights, range, typed); at('#/hotels/' + id + '/' + kind); return x; };
  const refused = (id, kind, name, nights, typed) => { const { h, c } = cal(id, kind, name, {}, nights, null, typed); c.err = (kind === 'costs' ? P.costPerm : P.allotPerm)(h, c).out; at('#/hotels/' + id + '/' + kind); };
  const session = (user, day) => { const x = P.sessions(P.queryLog(P.logUi())).find((y) => y.user.startsWith(user) && y.day === day); if (x) P.act.logOpen({ key: x.key }); };
  const op = (f) => () => { as('operator'); f(); }, by = (u, f) => () => { as(u); f(); };

  P.FLOWS = [
    ['Hotels and room types', [
      ['Add a partner hotel', 'Search a place, such as Meadow View. H2, H2a', op(() => { S.ui.modal = { t: 'hotel', d: Object.assign(P.hotelDraft(), { place: 'Larchwood park' }) }; S.ui.sug = true; at('#/hotels'); })],
      ['Add a hotel that already exists', 'The warning opens the existing one. H2b', op(() => { const d = P.hotelDraft(); P.takePlace(d, P.PLACES[0]); S.ui.modal = { t: 'hotel', d }; at('#/hotels'); }), 'alder'],
      ['Edit a hotel’s details', 'Change a field, then save. H3', op(() => at(woo + 'details')), 'larchwood'],
      ['Set a hotel to Ready', 'See what is missing and fix it. H15', op(() => { at(woo + 'details'); P.act.hotelReady(); }), 'larchwood'],
      ['Archive a hotel', 'Then set it to Ready again. H15a, H15c, H15d', op(() => { at(bur + 'details'); if (P.hotel('alder').status === 'ready') P.act.askArchive({}); }), 'alder'],
      ['Add a room type with a used code', 'DBL is taken by Double classic. H5', op(() => { const h = P.hotel('larchwood'), d = Object.assign(P.roomDraft(), { code: 'DBL', name: 'Double superior', maxG: '3', maxA: '2', maxC: '1' }); S.ui.modal = { t: 'room', id: h.id, d, err: P.checkRoom(h, d).er }; at(woo + 'rooms'); }), 'larchwood'],
      ['Edit or delete a room type', 'Only a draft can be deleted. H5a', op(() => { at(woo + 'rooms'); const r = P.hotel('larchwood').rooms.find((x) => x.code === 'FAM'); if (r) P.act.editRoom({ id: r.id }); }), 'larchwood'],
      ['Set room types to Ready', 'Add the missing cost, or archive one. H4, H15b', op(() => at(woo + 'rooms')), 'larchwood'],
    ]],
    ['Costs', [
      ['Change the cost of single nights', 'Fri 19 and Sat 20 February. H7', op(() => show('larchwood', 'costs', 'Family suite', {}, [F(19), F(20)], null, { room: '255.00', adult: '12.00', child: '6.00' })), 'larchwood'],
      ['Click two nights, get the range', 'The same as in Availability. H7b', op(() => show('larchwood', 'costs', 'Family suite', {}, [M(8), M(21)])), 'larchwood'],
      ['Change a range, leave some days out', 'Turn weekdays off, or click a night to skip it. H7c', op(() => { const r = P.newRange(M(8), M(21), D.WD.map((_, i) => i !== 4 && i !== 5)); show('larchwood', 'costs', 'Family suite', {}, P.rangeNights(r), r, { room: '180.00' }); }), 'larchwood'],
      ['Change the base cost', 'Nights with their own cost keep it. H7a', op(() => { show('larchwood', 'costs', 'Family suite'); P.act.baseEdit(); }), 'larchwood'],
      ['Change several room types at once', 'Tick them in the list. The fields show the range. H7d', op(() => show('larchwood', 'costs', FAM2, {}, [F(19), F(20)])), 'larchwood'],
      ['Include a room type with no cost yet', 'Twin classic gets its first cost for those nights. H7e', op(() => show('larchwood', 'costs', ['Twin classic'].concat(FAM2), {}, [F(19), F(20)])), 'larchwood'],
      ['Change several base costs at once', 'Leave a field alone to keep each value. H7f', op(() => { show('larchwood', 'costs', ['Twin classic'].concat(FAM2)); P.act.baseEdit(); }), 'larchwood'],
      ['See a whole year of costs', 'Drag for a long range, or click a month’s name to open it. H6a', op(() => show('larchwood', 'costs', 'Family suite', { zoom: 'year' })), 'larchwood'],
    ]],
    ['Availability', [
      ['See the rooms left each night', 'With the allotment beside them. H8', op(() => show('alder', 'availability', 'Classic double')), 'alder'],
      ['See the release period of each night', 'Click the Release period box. H8d', op(() => show('alder', 'availability', 'Classic double', { view: 'release' })), 'alder'],
      ['Change the base allotment', 'Nights with their own allotment keep it. H8c', op(() => { show('alder', 'availability', 'Classic double'); P.act.baseEdit(); }), 'alder'],
      ['Change several base allotments at once', 'Click Set one value. H8e', op(() => { show('alder', 'availability', SUP3); P.act.baseEdit(); }), 'alder'],
      ['Set fewer rooms than are booked', 'A warning, but it can be saved. H9', op(() => show('alder', 'availability', 'Superior double', {}, [F(26), F(27)], null, { a: '6' })), 'alder'],
      ['Change one night’s release period', 'The bar turns days into dates. H9a', op(() => show('alder', 'availability', 'Family room', { view: 'release' }, [M(20)], null, { rel: '3' })), 'alder'],
      ['Click two nights, get the range', 'Hover over the offer to preview it. H9b', op(() => show('alder', 'availability', 'Superior double', {}, [M(5), M(27)])), 'alder'],
      ['Change every Friday and Saturday', 'March to June, in one go. H9c', op(() => { const r = P.newRange('2027-03-01', '2027-06-30', D.WD.map((_, i) => i === 4 || i === 5)); show('alder', 'availability', 'Superior double', {}, P.rangeNights(r), r, { a: '12' }); }), 'alder'],
      ['Change several room types at once', 'Tick them in the list. H9d', op(() => show('alder', 'availability', SUP3, {}, [F(26), F(27)])), 'alder'],
      ['Change nights with different values', 'The range shows until you set one value. H9e', op(() => { const r = P.newRange(M(19), M(28)); show('alder', 'availability', 'Classic double', {}, P.rangeNights(r), r); }), 'alder'],
      ['Stop selling a room type', 'Two nights selected: click Stop selling. H10', op(() => show('alder', 'availability', 'Classic double', {}, [F(27), F(28)])), 'alder'],
      ['Sell stopped nights again', 'Junior suite, 22 to 26 February. H10a', op(() => show('alder', 'availability', 'Junior suite', {}, D.range(F(22), F(26)), P.newRange(F(22), F(26)))), 'alder'],
      ['See a whole year of availability', 'Drag across months for a long range. H8b', op(() => show('alder', 'availability', 'Superior double', { zoom: 'year' })), 'alder'],
    ]],
    ['Hotel staff and permissions', [
      ['What hotel staff see', 'Emma’s view: one hotel, no list, no log. H17', by('emma', () => at(bur + 'availability')), 'alder'],
      ['Read the hotel details', 'Nothing can be changed. H17a', by('emma', () => at(bur + 'details')), 'alder'],
      ['Try to lower the allotment', 'Emma can only raise it. H18', by('emma', () => refused('alder', 'availability', 'Superior double', [F(26), F(27)], { a: '6' })), 'alder'],
      ['Try to lower a cost', 'Emma can only raise costs. H18a', by('emma', () => refused('alder', 'costs', 'Family suite', [F(19), F(20)], { room: '195.00' })), 'alder'],
      ['Try to lower the base cost', 'The same message, in place. H18b', by('emma', () => { const { h, c } = show('alder', 'costs', 'Family suite'); P.act.baseEdit(); c.base.room = '180.00'; c.err = P.basePerm(h, c).out; P.render(); }), 'alder'],
      ['See costs without changing them', 'Daniel’s view. H18c', by('daniel', () => show('alder', 'costs', 'Family suite')), 'alder'],
      ['Change only the allotment', 'Oliver can’t change the release period or sales. H18d', by('oliver', () => show('alder', 'availability', 'Superior double', {}, [F(26), F(27)], null, { a: '12' })), 'alder'],
    ]],
    ['Activity log', [
      ['Changes grouped by session', 'One row for each session. H16', op(() => at('#/log'))],
      ['What changed in a session', 'Two hotels in one session. Open goes to the page. H16c', op(() => { at('#/log'); session('amelia', '2027-01-28'); })],
      ['Costs and availability of one room type', 'Each change says which nights it affects. H16f', op(() => { at('#/log'); session('priya', '2027-01-26'); })],
      ['Values filled in for the first time', 'They show Empty before. H16g', op(() => { at('#/log'); session('amelia', '2027-01-26'); })],
      ['Every change on its own', 'With each user’s email. H16d', op(() => { P.logUi().view = 'every'; at('#/log'); })],
      ['What happened on given nights', '26 to 28 February at Alder Bridge. H16a, H16b', op(() => { Object.assign(P.logUi(), { hotel: 'alder', nights: [F(26), F(28)] }); at('#/log'); })],
      ['Trace a mistake', 'Sofia typed £20 instead of £200. H16e', op(() => { Object.assign(P.logUi(), { hotel: 'alder', nights: [F(26), F(28)] }); at('#/log'); session('sofia', '2027-01-27'); })],
    ]],
  ];
  P.guide = () => {
    return `<aside class="guide" role="dialog" aria-label="Prototype guide"><div class="bar-head"><div><h2>Prototype guide</h2></div><button type="button" class="icon-btn" style="display:grid;place-items:center" aria-label="Close guide" data-act="guide">${P.icon('x', 18)}</button></div>
    <p class="muted">This panel isn’t part of the design. Everything else works, and hotels, places and bookings are made up. Changes are kept in this browser and appear in the Activity log. Today is always ${D.full(P.TODAY)}.</p>
    <div><h3>Signed in as</h3>${Object.entries(P.USERS).map(([k, u]) => `<button type="button" class="opt" data-act="signIn" data-u="${k}" aria-pressed="${k === S.user}"><b>${u.name}</b> · ${u.role}<small>${e(u.note)}</small></button>`).join('')}</div>
    ${P.FLOWS.map(([t, l], i) => `<div><h3>${t}</h3>${l.map(([a, x], j) => `<button type="button" class="opt" data-act="flow" data-i="${i}" data-j="${j}"><b>${a}</b><small>${x}</small></button>`).join('')}</div>`).join('')}
    <div><h3>Sample data</h3>${P.btn('Reset all changes', 'reset', 'danger')}</div></aside>`;
  };
})(window.PHM);
