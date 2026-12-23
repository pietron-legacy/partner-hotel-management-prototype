/* The "Prototype guide" drawer. Not part of the design: it switches user and jumps to each flow. */
(function (P) {
  'use strict';
  const S = P.S, D = P.D, e = P.esc;
  const as = (u) => { if (S.user !== u) { S.user = u; S.sid = 'live' + Date.now(); } S.ui = {}; };
  const at = (hash) => { P.save(); if (location.hash === hash) P.render(); else location.hash = hash; window.scrollTo(0, 0); };
  const cal = (id, kind, roomName, o, nights, range, typed) => {
    const h = P.hotel(id), c = P.cal(h, kind), r = h.rooms.find((x) => x.name === roomName); c.room = r ? r.id : 'all'; Object.assign(c, o || {});
    if (nights) P.setNights(h, c, nights, range); if (typed) Object.keys(typed).forEach((k) => { c.d[k] = typed[k]; c.t[k] = true; }); return { h, c };
  };
  const F = (d) => '2027-02-' + String(d).padStart(2, '0'), M = (d) => '2027-03-' + String(d).padStart(2, '0');
  const bur = '#/hotels/alder/', woo = '#/hotels/larchwood/';

  P.FLOWS = [
    ['Hotels and room types', [
      ['Add a partner hotel', 'Only the name is needed to save. H1, H2', () => { as('operator'); S.ui.modal = { t: 'hotel', d: P.hotelDraft() }; at('#/hotels'); }],
      ['Edit a hotel’s details', 'Change a field, then save. H3', () => { as('operator'); at(woo + 'details'); }, 'larchwood'],
      ['Set a hotel to Ready', 'See what is missing and fix it. H15', () => { as('operator'); at(woo + 'details'); P.act.hotelReady(); }, 'larchwood'],
      ['Send a hotel back to Draft', 'Off while packages sell it. H15a', () => { as('operator'); at(bur + 'details'); setTimeout(() => { const b = document.querySelector('[data-act=hotelDraft]'); if (b) b.scrollIntoView({ block: 'center' }); }, 60); }, 'alder'],
      ['Add a room type with a used code', 'DBL is taken by Double classic. H4, H5', () => { as('operator'); const h = P.hotel('larchwood'), d = Object.assign(P.roomDraft(), { code: 'DBL', name: 'Double superior', maxG: '3', maxA: '2', maxC: '1' }); S.ui.modal = { t: 'room', id: h.id, d, err: P.checkRoom(h, d).er }; at(woo + 'rooms'); }, 'larchwood'],
    ]],
    ['Costs', [
      ['Change the cost of single nights', 'Fri 19 and Sat 20 February. H7', () => { as('operator'); cal('larchwood', 'costs', 'Family suite', {}, [F(19), F(20)], null, { room: '255.00', adult: '12.00', child: '6.00' }); at(woo + 'costs'); }, 'larchwood'],
      ['Click two nights, get the range', 'The same as in Availability. H7b', () => { as('operator'); cal('larchwood', 'costs', 'Family suite', {}, [M(8), M(21)]); at(woo + 'costs'); }, 'larchwood'],
      ['Change a range, leave some days out', 'Turn weekdays off, or click a night to skip it. H7c', () => { as('operator'); const r = P.newRange(M(8), M(21), D.WD.map((_, i) => i !== 4 && i !== 5)); cal('larchwood', 'costs', 'Family suite', {}, P.rangeNights(r), r, { room: '180.00' }); at(woo + 'costs'); }, 'larchwood'],
      ['Change the base cost', 'Nights with their own cost keep it. H7a', () => { as('operator'); cal('larchwood', 'costs', 'Family suite', {}); at(woo + 'costs'); P.act.baseEdit(); }, 'larchwood'],
      ['See a whole year of costs', 'Drag for a long range, or click a month’s name to open it. H6a', () => { as('operator'); cal('larchwood', 'costs', 'Family suite', { zoom: 'year' }); at(woo + 'costs'); }, 'larchwood'],
    ]],
    ['Availability', [
      ['Set fewer rooms than are booked', 'A warning, but it can be saved. H9', () => { as('operator'); cal('alder', 'availability', 'Superior double', {}, [F(26), F(27)], null, { a: '6' }); at(bur + 'availability'); }, 'alder'],
      ['Change one night’s release period', 'The bar turns days into dates. H9a', () => { as('operator'); cal('alder', 'availability', 'Family room', { view: 'release' }, [M(20)], null, { rel: '3' }); at(bur + 'availability'); }, 'alder'],
      ['Click two nights, get the range', 'Hover over the offer to preview it. H9b', () => { as('operator'); cal('alder', 'availability', 'Superior double', {}, [M(5), M(27)]); at(bur + 'availability'); }, 'alder'],
      ['Change every Friday and Saturday', 'March to June, in one go. H9c', () => { as('operator'); const r = P.newRange('2027-03-01', '2027-06-30', D.WD.map((_, i) => i === 4 || i === 5)); cal('alder', 'availability', 'Superior double', {}, P.rangeNights(r), r, { a: '12' }); at(bur + 'availability'); }, 'alder'],
      ['Stop selling the whole hotel', 'Two nights selected: click Stop selling. H10', () => { as('operator'); cal('alder', 'availability', null, {}, [F(27), F(28)]); at(bur + 'availability'); }, 'alder'],
      ['Sell stopped nights again', 'Junior suite, 22 to 26 February. H10a', () => { as('operator'); cal('alder', 'availability', 'Junior suite', {}, D.range(F(22), F(26)), P.newRange(F(22), F(26))); at(bur + 'availability'); }, 'alder'],
      ['See a whole year of availability', 'Drag across months for a long range. H8b', () => { as('operator'); cal('alder', 'availability', 'Superior double', { zoom: 'year' }); at(bur + 'availability'); }, 'alder'],
    ]],
    ['Hotel staff', [
      ['What hotel staff see', 'Emma’s view: one hotel, no list, no log. H17', () => { as('emma'); at(bur + 'availability'); }, 'alder'],
      ['Try to take rooms away', 'Emma may only add rooms. H18', () => { as('emma'); const { h, c } = cal('alder', 'availability', 'Superior double', {}, [F(26), F(27)], null, { a: '6' }); const p = P.allotPerm(h, c); c.err = p.out; c.miss = p.miss; at(bur + 'availability'); }, 'alder'],
      ['Try to lower a cost', 'Emma may only raise costs. H18a', () => { as('emma'); const { h, c } = cal('alder', 'costs', 'Family suite', {}, [F(19), F(20)], null, { room: '195.00' }); const p = P.costPerm(h, c); c.err = p.out; c.miss = p.miss; at(bur + 'costs'); }, 'alder'],
    ]],
    ['Activity log', [
      ['Changes grouped by session', 'Open one to see its changes. H16, H16c', () => { as('operator'); at('#/log'); }],
      ['Every change on its own', 'With each user’s email. H16d', () => { as('operator'); P.logUi().view = 'every'; at('#/log'); }],
      ['What happened on given nights', '26 to 28 February at Alder Bridge. H16a, H16b', () => { as('operator'); Object.assign(P.logUi(), { hotel: 'alder', nights: [F(26), F(28)] }); at('#/log'); }, 'alder'],
    ]],
  ];
  P.guide = () => {
    const b = P.hotel('alder');
    return `<aside class="guide" role="dialog" aria-label="Prototype guide"><div class="bar-head"><div><h2>Prototype guide</h2></div><button type="button" class="icon-btn" style="display:grid;place-items:center" aria-label="Close guide" data-act="guide">${P.icon('x', 18)}</button></div>
    <p class="muted">This panel isn’t part of the design. Everything else works: changes are kept in this browser and appear in the Activity log. Today is always ${D.full(P.TODAY)}.</p>
    <div><h3>Signed in as</h3>${Object.entries(P.USERS).map(([k, u]) => `<button type="button" class="opt" data-act="signIn" data-u="${k}" aria-pressed="${k === S.user}"><b>${u.name}</b> · ${u.role}<small>${e(u.note)}</small></button>`).join('')}</div>
    ${P.FLOWS.map(([t, l], i) => `<div><h3>${t}</h3>${l.map(([a, x], j) => `<button type="button" class="opt" data-act="flow" data-i="${i}" data-j="${j}"><b>${a}</b><small>${x}</small></button>`).join('')}</div>`).join('')}
    <div><h3>Sample data</h3>${b ? `<label class="check opt"><input type="checkbox" id="g-pack" data-ch="packages"${b.packages.length ? ' checked' : ''}><span>Two packages sell Alder Bridge Hotel<small>Untick to allow Back to Draft.</small></span></label>` : ''}${P.btn('Reset all changes', 'reset', 'danger')}</div></aside>`;
  };
})(window.PHM);
