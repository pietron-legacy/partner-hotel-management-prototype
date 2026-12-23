/* Hotels list, New hotel, Details, Room types, Ready check. */
(function (P) {
  'use strict';
  const S = P.S, e = P.esc, UP = '’';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- H1 Hotels ---------- */
  P.pageHotels = () => {
    const u = S.ui, q = (u.hq || '').toLowerCase(), f = u.hf || '';
    const list = S.db.hotels.filter((h) => { const t = P.hotelTag(h)[1]; return (!f || f === t) && (!q || (h.name + ' ' + h.city).toLowerCase().includes(q)); });
    return `<div class="page-head"><h1 class="grow">Hotels</h1>${P.btn('Add hotel', 'newHotel', 'primary')}</div>
    <p class="meta">Partner hotels have no hotel system connection. You load each one’s contract here, and the hotel’s own staff change it day by day.</p>
    <div class="card"><div class="toolbar"><div class="pick">${P.select('hf', 'hotelFilter', 'Show', [['', 'All hotels'], ['green', 'Ready'], ['grey', 'Draft'], ['yellow', 'Needs something']], f, 'sq tall')}</div>${P.search('hq', 'hotelSearch', 'Search by name or city', u.hq)}<div class="pager">${list.length ? '1 – ' + list.length : 0} of ${S.db.hotels.length}</div></div>
    <div class="table-wrap"><table><thead><tr><th>Hotel</th><th>City</th><th>Room types</th><th>Release period</th><th>Currency</th><th>Status</th></tr></thead><tbody>${list.map((h) => `<tr class="click" data-act="openHotel" data-id="${h.id}"><td><a href="#/hotels/${h.id}/details" style="color:inherit;text-decoration:none">${e(h.name)}</a></td><td>${e(h.city) || '–'}</td><td>${h.rooms.length}</td><td>${P.plural(h.release, 'day')}</td><td>${h.cur}</td><td>${P.tag(P.hotelTag(h))}</td></tr>`).join('')}</tbody></table>${list.length ? '' : '<div class="empty">No hotels match. Change the search or show all hotels.</div>'}</div></div>`;
  };

  /* ---------- hotel page frame ---------- */
  P.pageHotel = (h, tab) => {
    const staff = P.isStaff(), T = [['details', 'Details'], ['rooms', 'Room types'], ['costs', 'Costs'], ['availability', 'Availability']];
    const body = { details: staff ? P.tabDetailsStaff : P.tabDetails, rooms: P.tabRooms, costs: P.tabCosts, availability: P.tabAvailability }[tab](h);
    return `<div class="page-head"><div class="grow">${staff ? '' : '<a class="crumb" href="#/hotels">Hotels</a>'}<div class="title-row"><h1>${e(h.name)}</h1>${P.tag(P.hotelTag(h))}</div></div>${!staff && h.status !== 'ready' ? P.btn('Set to Ready', 'hotelReady', 'primary') : ''}</div>
    <nav class="tabs" aria-label="Hotel">${T.map(([k, t]) => `<a href="#/hotels/${h.id}/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${body}`;
  };

  /* ---------- hotel form fields, shared by New hotel and Details ---------- */
  const cur = () => Object.entries(P.CURRENCIES).map(([k, v]) => [k, k + ' · ' + v[1]]), ctry = () => [['', 'Choose a country']].concat(Object.keys(P.COUNTRIES).map((c) => [c, c]));
  const GROUPS = [
    ['Hotel', 'How the hotel is named, here and in its own records.', [['name', 'Name', 'Shown to your team, to the hotel and in booking emails.', 'Required. '], ['pid', 'Provider ID', 'Optional. The hotel’s own reference, shown in its booking emails.']]],
    ['Address', 'Needed to set the hotel to Ready.', [['street', 'Street', 'Street and number.'], ['city', 'City', 'Town or city.'], ['postcode', 'Postcode', 'As the post office writes it.']]],
    ['Country and map', 'Where the hotel is. The country also sets its currency.', [['country', 'Country', 'Picks the currency in section 5.'], ['lat', 'Latitude', 'Decimal degrees; north is positive.', '', '°'], ['lng', 'Longitude', 'Decimal degrees; east is positive.', '', '°']]],
    ['Emails', 'Where the hotel hears from you.', [['res', 'Reservations email', 'Needed for Ready. Every booking, change and cancellation is emailed here.', '', '', 'For example, reservations@hotel.example'], ['fin', 'Finance email', 'Optional. Where bills and payments go. Recorded only: nothing is sent to it.']]],
    ['Contract', 'From the hotel’s contract. The hotel’s own staff can change the release period for single nights in Availability.', [['release', 'Release period', 'Days before arrival when unsold rooms go back to the hotel. 0: rooms sell until the day before arrival.', '', 'days'], ['cur', 'Currency', 'Every cost of this hotel uses it.']]],
  ];
  const control = (k, f, d, er) => {
    const id = 'f-' + k, v = d[k];
    if (k === 'country' || k === 'cur') return `<label class="field sq"><span class="sr">${f[1]}</span><select id="${id}" data-ch="form" data-k="${k}">${(k === 'cur' ? cur() : ctry()).map(([a, t]) => `<option value="${e(a)}"${a === v ? ' selected' : ''}>${e(t)}</option>`).join('')}</select><span class="chev">${P.icon('down', 16)}</span></label>`;
    return `<label class="field sq ${er[k] ? 'err' : ''}"><span class="sr">${f[1]}</span><input id="${id}" data-in="form" data-k="${k}" autocomplete="off" value="${e(v)}" placeholder="${e(f[5] || '')}"${k === 'name' ? ' maxlength="200"' : ''}${er[k] ? ' aria-invalid="true"' : ''}>${f[4] ? `<span class="fix">${k === 'release' && String(v) === '1' ? 'day' : f[4]}</span>` : ''}</label>${er[k] ? P.errMsg(er[k]) : ''}`;
  };
  P.checkHotel = (d) => {
    const er = {};
    if (!d.name.trim()) er.name = 'Enter the hotel’s name.';
    else if (S.db.hotels.some((h) => h.id !== d.id && h.name.toLowerCase() === d.name.trim().toLowerCase())) er.name = 'Another hotel already has this name.';
    if (d.res && !EMAIL.test(d.res.trim())) er.res = 'Enter an email address, such as reservations@hotel.example.';
    if (d.fin && !EMAIL.test(d.fin.trim())) er.fin = 'Enter an email address, such as accounts@hotel.example.';
    if (!/^\d+$/.test(String(d.release).trim()) || +d.release > 365) er.release = 'Enter a whole number of days, 0 or more.';
    const deg = (v, m) => v !== '' && (isNaN(+v) || Math.abs(+v) > m);
    if (deg(d.lat, 90)) er.lat = 'Enter a number from -90 to 90.'; if (deg(d.lng, 180)) er.lng = 'Enter a number from -180 to 180.';
    return er;
  };
  const KEYS = ['name', 'pid', 'street', 'city', 'postcode', 'country', 'lat', 'lng', 'res', 'fin', 'release', 'cur'];
  P.HOTEL_KEYS = KEYS;
  P.hotelDraft = (h) => { const d = { id: h ? h.id : null }; KEYS.forEach((k) => (d[k] = h ? String(h[k]) : k === 'release' ? '7' : k === 'cur' ? 'GBP' : k === 'country' ? 'United Kingdom' : '')); return d; };

  /* ---------- H3 Details ---------- */
  P.tabDetails = (h) => {
    const d = S.ui.form && S.ui.form.id === h.id ? S.ui.form : (S.ui.form = P.hotelDraft(h)), er = S.ui.err || {}, ready = h.status === 'ready';
    const miss = []; if (!P.addressOk(h)) miss.push('a full address'); if (!h.res) miss.push('a reservations email'); if (!h.rooms.some((r) => r.status === 'ready')) miss.push('a Ready room type');
    const at = h.city ? ' in ' + h.city : '', days = P.plural(h.release, 'day');
    const sum = ready ? `Ready. Packages can sell ${h.name}${at}, in ${h.cur}. It takes unsold rooms back ${days} before arrival.` : `Draft. ${h.name}${at} sells in ${h.cur} and takes unsold rooms back ${days} before arrival. ${miss.length ? 'It needs ' + miss.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' before it can be set to Ready.' : 'Everything is in. Set it to Ready so packages can sell it.'}`;
    let n = 0;
    const sect = (t, p, rows) => `<section class="sect"><div class="intro"><h2>${++n} · ${t}</h2><p>${p}</p></div><div class="rows">${rows}</div></section>`;
    let out = P.note(sum) + GROUPS.map(([t, p, fs]) => sect(t, p, fs.map((f) => `<div class="row"><div><b>${f[1]}</b><small>${f[2]}</small></div><div>${control(f[0], f, d, er)}</div></div>`).join('') + (t === 'Hotel' ? `<div class="row"><div><b>Fever ID</b><small>Given when the hotel was created. It can’t be changed.</small></div><label class="field sq ro"><span class="sr">Fever ID</span><input readonly value="${h.fid}"></label></div>` : ''))).join('');
    if (ready) {
      const p = h.packages, sold = p.length > 0;
      out += sect('Back to Draft', 'Takes the hotel out of the Package manager, so no package can add it.', `<div class="row act"><div><b>Set back to Draft</b><small>${sold ? `${P.plural(p.length, 'package')} ${p.length === 1 ? 'sells' : 'sell'} this hotel: ${e(p.join(' and '))}. Take it out of ${p.length === 1 ? 'it' : 'them'} first.` : 'No package sells this hotel, so it can go back to Draft.'}</small></div>${P.btn('Back to Draft', 'hotelDraft', 'secondary', { off: sold })}</div>`);
    }
    out += sect('Delete hotel', 'Packages that sell it keep working but stop selling it, and are marked with an issue. Their bookings are kept.', `<div class="row act"><div><b>Delete this hotel</b><small>Removes it from Partner Hotel Management and from the Package manager’s inventory.</small></div>${P.btn('Delete hotel', 'askDelete', 'danger')}</div>`);
    if (P.formDirty(h)) out += `<div class="savebar"><span>You have unsaved changes</span>${P.btn('Discard', 'formDiscard', 'tertiary')}${P.btn('Save changes', 'formSave', 'primary')}</div>`;
    return out;
  };
  P.formDirty = (h) => !!S.ui.form && S.ui.form.id === h.id && KEYS.some((k) => String(S.ui.form[k]).trim() !== String(h[k]));

  /* ---------- H17a Details, read-only for hotel staff ---------- */
  P.tabDetailsStaff = (h) => {
    const g = [['Hotel', 'How your hotel is named, here and in booking emails.', [['Name', 'Shown in every booking email.', h.name], ['Provider ID', 'Your own reference, shown in booking emails.', h.pid]]], ['Address', 'Where your hotel is.', [['Address', 'Street, city and postcode.', [h.street, h.city, h.postcode].filter(Boolean).join(', ')], ['Country', 'Sets the currency.', h.country]]],
      ['Emails', 'Where you hear from the operator.', [['Reservations email', 'Every booking, change and cancellation is emailed here.', h.res], ['Finance email', 'Where bills and payments go. Recorded only: nothing is sent to it.', h.fin]]], ['Contract', 'From your contract with the operator.', [['Release period', 'Days before arrival when unsold rooms go back to the hotel.', P.plural(h.release, 'day')], ['Currency', 'Every cost of this hotel uses it.', h.cur + ' · ' + P.CURRENCIES[h.cur][1]]]]];
    return P.note('You can see these details but not change them. If something is wrong, tell the operator you have the contract with.') + g.map(([t, p, r]) => `<section class="sect"><div class="intro"><h2>${t}</h2><p>${p}</p></div><div class="rows">${r.map(([a, b, v]) => `<div class="row"><div><b>${a}</b><small>${b}</small></div><div style="overflow-wrap:anywhere">${e(v) || '–'}</div></div>`).join('')}</div></section>`).join('');
  };

  /* ---------- H4 Room types ---------- */
  const span = (a, b) => (b == null ? 'Not set' : a ? (a === b ? String(a) : a + ' to ' + b) : 'Up to ' + b);
  P.tabRooms = (h) => {
    const staff = P.isStaff(), rd = h.rooms.filter((r) => r.status === 'ready').length, dr = h.rooms.length - rd, u = S.ui, q = (u.rq || '').toLowerCase(), f = u.rf || '';
    const count = !h.rooms.length ? 'No room types yet.' : P.plural(h.rooms.length, 'room type') + (dr === 0 ? ', all Ready.' : rd === 0 ? (dr === 1 ? ', a draft.' : ', all drafts.') : `: ${rd} Ready, ${P.plural(dr, 'draft')}.`);
    const list = h.rooms.filter((r) => (!f || P.roomTag(r)[1] === f) && (!q || (r.name + ' ' + r.code).toLowerCase().includes(q)));
    const act = (r) => { if (r.status === 'ready') { const l = P.roomLocked(h, r); return P.btn('Back to Draft', 'roomDraft', 'link', { data: { id: r.id }, off: !!l, tip: l }); } return P.roomMissing(r).length ? P.btn('Edit', 'editRoom', 'link', { data: { id: r.id } }) : P.btn('Set to Ready', 'roomReady', 'link', { data: { id: r.id } }); };
    return P.note(staff ? 'You can see your room types but not change them. If something is wrong, tell the operator you have the contract with.' : count + ' Set a room type to Ready once its code, name, most guests and most adults are in. Costs and allotment are set for each room type, in Costs and Availability.') +
      (staff ? '' : `<div style="text-align:right">${P.btn('Add room type', 'newRoom', 'secondary')}</div>`) +
      `<div class="card"><div class="toolbar"><div class="pick">${P.select('rf', 'roomFilter', 'Status', [['', 'All statuses'], ['green', 'Ready'], ['grey', 'Draft'], ['yellow', 'Needs something']], f, 'sq tall')}</div>${P.search('rq', 'roomSearch', 'Search room types', u.rq)}</div><div class="table-wrap"><table><thead><tr><th>Room type</th><th>Code</th><th>Guests</th><th>Adults</th><th>Children</th><th>Base guests</th><th>Oldest child</th><th>Status</th>${staff ? '' : '<th><span class="sr">Action</span></th>'}</tr></thead><tbody>${list.map((r) => `<tr><td>${staff ? e(r.name) : `<button type="button" style="font-weight:600" data-act="editRoom" data-id="${r.id}">${e(r.name)}</button>`}</td><td>${e(r.code)}</td><td>${span(r.minG, r.maxG)}</td><td>${span(r.minA, r.maxA)}</td><td>${r.maxC ? 'Up to ' + r.maxC : 'None'}</td><td>${r.base}</td><td>${r.age}</td><td>${P.tag(P.roomTag(r))}</td>${staff ? '' : `<td>${act(r)}</td>`}</tr>`).join('')}</tbody></table>${list.length ? '' : `<div class="empty">${h.rooms.length ? 'No room types match. Change the search or show all statuses.' : 'Add the first room type to set its costs and availability.'}</div>`}</div></div>`;
  };

  /* ---------- modals ---------- */
  const modal = (title, body, sm) => `<div class="scrim" data-scrim><div class="modal ${sm ? 'sm' : ''}" role="dialog" aria-modal="true" aria-label="${e(title)}"><header>${e(title)}<button type="button" aria-label="Close" data-act="closeModal">${P.icon('x', 18)}</button></header>${body}</div></div>`;
  const f2 = (k, label, small, inner, er, full) => `<div class="f ${full ? 'full' : ''}"><b>${label}</b><small>${small}</small>${inner}</div>`;
  P.modals = {
    /* H2 */
    hotel() {
      const m = S.ui.modal, d = m.d, er = m.err || {}, wide = ['street', 'country', 'res', 'fin'];
      const head = { 'Country and map': 'The country also sets the hotel’s currency.', Contract: 'From the hotel’s contract. The hotel’s own staff can later change the release period for single nights.' };
      return modal('New hotel', `<div class="in-body"><p class="meta">After saving, the hotel’s page opens, where you add its room types.</p>${GROUPS.map(([t, p, fs], i) => `<div class="grp"><div><h2>${i + 1} · ${t}</h2><p>${head[t] || p}</p></div><div class="fgrid">${fs.map((f) => f2(f[0], f[1], (f[3] || '') + (f[0] === 'cur' ? 'Set from the country. ' : '') + f[2], control(f[0], f, d, er), er, wide.includes(f[0]))).join('')}</div></div>`).join('')}</div><footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Save as draft', 'saveHotel', 'primary', { cls: 'lg' })}</footer><p class="foot">It is saved as a Draft. The Package manager only sees it once you set it to Ready.</p>`);
    },
    /* H5 */
    room() {
      const m = S.ui.modal, d = m.d, er = m.err || {}, r = m.room, locked = r && r.status === 'ready';
      const t = (k, unit) => `<label class="field sq ${er[k] ? 'err' : ''} ${k === 'code' && locked ? 'ro' : ''}"><span class="sr">${k}</span><input id="m-${k}" data-in="roomForm" data-k="${k}" autocomplete="off" ${unit ? 'inputmode="numeric"' : ''} value="${e(d[k])}"${k === 'code' && locked ? ' readonly' : ''}${er[k] ? ' aria-invalid="true"' : ''}>${unit ? `<span class="fix">${String(d[k]) === '1' ? unit[0] : unit[1]}</span>` : ''}</label>${er[k] ? P.errMsg(er[k]) : ''}`;
      const G = ['guest', 'guests'], A = ['adult', 'adults'];
      const grp = (n, h, p, x) => `<div class="grp"><div><h2>${n} · ${h}</h2><p>${p}</p></div><div class="fgrid">${x}</div></div>`;
      return modal(r ? r.name : 'New room type', `<div class="in-body"><p class="meta">Costs and allotment are set for each room type afterwards, in Costs and Availability.</p>
      ${grp(1, 'Room type', 'How the room is named, here and in the hotel’s booking emails.', f2('code', 'Code', locked ? 'Fixed, because the room type is Ready.' : 'Required. Unique in this hotel; fixed once Ready.', t('code')) + f2('name', 'Name', 'Required. Also shown in booking emails.', t('name')))}
      ${grp(2, 'Guest limits', 'How many people can stay in one room, adults and children together.', f2('', 'Most guests', 'Needed for Ready. Adults and children together.', t('maxG', G)) + f2('', 'Most adults', 'Needed for Ready.', t('maxA', A)) + f2('', 'Least guests', 'Optional. Empty: 1.', t('minG', G)) + f2('', 'Least adults', 'Optional. Empty: 1.', t('minA', A)))}
      ${grp(3, 'Children', 'How many children the room takes, and up to what age a guest counts as a child.', f2('', 'Most children', 'Optional. Empty: no children.', t('maxC', ['child', 'children'])) + f2('', 'Oldest child', 'Optional. Children are 0 to this age.', t('age', ['year', 'years'])))}
      ${grp(4, 'What the cost covers', 'The amounts are set in Costs. Here you say how many guests they include.', f2('', 'Base guests', '2 by default. Each guest above this costs extra.', t('base', G)))}</div>
      <footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn(r ? 'Save changes' : 'Save as draft', 'saveRoom', 'primary', { cls: 'lg' })}</footer>${r ? '' : '<p class="foot">It is saved as a Draft. Set it to Ready from its row in Room types.</p>'}`);
    },
    /* H15 */
    ready() {
      const h = P.hotel(S.ui.modal.id), ok = [P.addressOk(h), !!h.res, h.rooms.some((r) => r.status === 'ready')], n = ok.filter((x) => !x).length, all = h.rooms.length;
      const row = (t, s, i, link, act) => `<div class="checkrow"><div><b>${t}</b><small>${e(s)}</small></div>${ok[i] ? '' : P.btn(link, act, 'link')}${P.tag(ok[i] ? ['Done', 'green'] : ['Missing', 'yellow'])}</div>`;
      return modal('Not ready yet', `<div class="in-body" style="gap:4px"><p>${e(h.name)} needs ${P.plural(n, 'more thing')} before packages can sell it.</p>
      ${row('Address', [h.street, h.city, h.postcode].filter(Boolean).join(', ') || 'Street, city, postcode and country.', 0, 'Add address', 'goAddress')}${row('Reservations email', h.res || 'Bookings, changes and cancellations go there.', 1, 'Add email', 'goEmail')}${row('A Ready room type', !all ? 'No room types yet.' : ok[2] ? P.plural(h.rooms.filter((r) => r.status === 'ready').length, 'room type') + ' Ready.' : P.plural(all, 'room type') + (all === 1 ? ', a draft.' : ', all drafts.'), 2, 'Go to Room types', 'goRooms')}</div><footer>${P.btn('Close', 'closeModal', 'primary', { cls: 'lg' })}</footer>`, true);
    },
    del() {
      const h = P.hotel(S.ui.modal.id), p = h.packages;
      return modal('Delete ' + h.name + '?', `<div class="in-body"><p>${p.length ? `${P.plural(p.length, 'package')} ${p.length === 1 ? 'sells' : 'sell'} it: ${e(p.join(' and '))}. ${p.length === 1 ? 'It keeps' : 'They keep'} working without it and ${p.length === 1 ? 'is' : 'are'} marked with an issue. ` : ''}Existing bookings are kept. This can’t be undone.</p></div><footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Delete hotel', 'deleteHotel', 'danger-solid', { cls: 'lg' })}</footer>`, true);
    },
    leave() { return modal('Leave without saving?', `<div class="in-body"><p>Your changes to the hotel’s details aren’t saved yet.</p></div><footer>${P.btn('Stay here', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Leave', 'leaveForm', 'primary', { cls: 'lg' })}</footer>`, true); },
  };
  P.roomDraft = (r) => { const g = (v) => (v == null ? '' : String(v)); return r ? { code: r.code, name: r.name, minG: g(r.minG), maxG: g(r.maxG), minA: g(r.minA), maxA: g(r.maxA), maxC: r.maxC ? g(r.maxC) : '', age: g(r.age), base: g(r.base) } : { code: '', name: '', minG: '', maxG: '', minA: '', maxA: '', maxC: '', age: '17', base: '2' }; };
  P.codeClash = (h, d, room) => h.rooms.find((r) => r !== room && r.code.toLowerCase() === d.code.trim().toLowerCase());
  P.checkRoom = (h, d, room) => {
    const er = {}, n = {};
    const clash = d.code.trim() && P.codeClash(h, d, room);
    if (!d.code.trim()) er.code = 'Enter a code.'; else if (clash) er.code = `${clash.name} already uses ${clash.code}. Use another code.`;
    if (!d.name.trim()) er.name = 'Enter a name.';
    ['minG', 'maxG', 'minA', 'maxA', 'maxC', 'age', 'base'].forEach((k) => { const v = String(d[k]).trim(); if (v === '') { n[k] = null; return; } if (!/^\d+$/.test(v)) { er[k] = 'Enter a whole number.'; return; } n[k] = +v; });
    const min1 = (k) => { if (n[k] === 0) er[k] = 'Enter 1 or more.'; }; ['minG', 'maxG', 'minA', 'maxA', 'base'].forEach(min1);
    if (n.age > 17) er.age = 'Enter an age from 0 to 17.';
    if (n.maxG != null) { if (n.minG > n.maxG) er.minG = `Enter ${n.maxG} or fewer, the most guests.`; if (n.maxA > n.maxG) er.maxA = `Enter ${n.maxG} or fewer, the most guests.`; if (n.maxC >= n.maxG && n.maxC) er.maxC = `Enter ${n.maxG - 1} or fewer, so an adult fits too.`; if (n.base > n.maxG) er.base = `Enter ${n.maxG} or fewer, the most guests.`; }
    if (n.maxA != null && n.minA > n.maxA) er.minA = `Enter ${n.maxA} or fewer, the most adults.`;
    if (room && room.status === 'ready') { if (n.maxG == null && !er.maxG) er.maxG = 'A Ready room type needs this.'; if (n.maxA == null && !er.maxA) er.maxA = 'A Ready room type needs this.'; }
    return { er, n };
  };
})(window.PHM);
