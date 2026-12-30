/* Hotels list, New hotel, Details, Room types, Ready check, Archive. */
(function (P) {
  'use strict';
  const S = P.S, e = P.esc;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- H1 Hotels ---------- */
  P.pageHotels = () => {
    const u = S.ui, q = (u.hq || '').toLowerCase(), f = u.hf || '';
    const list = S.db.hotels.filter((h) => { const t = P.hotelTag(h)[1]; return (!f || f === t) && (!q || (h.name + ' ' + h.city).toLowerCase().includes(q)); });
    return `<div class="page-head"><h1 class="grow">Hotels</h1>${P.btn('Add hotel', 'newHotel', 'primary')}</div>
    <p class="meta">The partner hotels you manage and their status.</p>
    <div class="card"><div class="toolbar"><div class="pick">${P.select('hf', 'hotelFilter', 'Show', [['', 'All hotels'], ['green', 'Ready'], ['grey', 'Draft'], ['yellow', 'Needs something'], ['outline', 'Archived']], f, 'sq tall')}</div>${P.search('hq', 'hotelSearch', 'Search by name or city', u.hq)}<div class="pager">${list.length ? '1 – ' + list.length : 0} of ${S.db.hotels.length}</div></div>
    <div class="table-wrap"><table><thead><tr><th>Hotel</th><th>City</th><th>Room types</th><th>Default release period</th><th>Currency</th><th>Status</th></tr></thead><tbody>${list.map((h) => `<tr class="click" data-act="openHotel" data-id="${h.id}"><td><a href="#/hotels/${h.id}/details" style="color:inherit;text-decoration:none">${e(h.name)}</a></td><td>${e(h.city) || '–'}</td><td>${h.rooms.length}</td><td>${P.plural(h.release, 'day')}</td><td>${h.cur || '–'}</td><td>${P.tag(P.hotelTag(h))}</td></tr>`).join('')}</tbody></table>${list.length ? '' : '<div class="empty">No hotels match. Change the search or show all hotels.</div>'}</div></div>`;
  };

  /* ---------- hotel page frame ---------- */
  P.pageHotel = (h, tab) => {
    const staff = P.isStaff(), T = [['details', 'Details'], ['rooms', 'Room types'], ['costs', 'Costs'], ['availability', 'Availability']];
    const body = { details: staff ? P.tabDetailsStaff : P.tabDetails, rooms: P.tabRooms, costs: P.tabCosts, availability: P.tabAvailability }[tab](h);
    return `<div class="page-head"><div class="grow">${staff ? '' : '<a class="crumb" href="#/hotels">Hotels</a>'}<div class="title-row"><h1>${e(h.name)}</h1>${P.tag(P.hotelTag(h))}</div></div>${staff ? '' : h.status === 'ready' ? P.btn('Archive', 'askArchive', 'secondary') : P.btn('Set to Ready', 'hotelReady', 'primary')}</div>
    <nav class="tabs" aria-label="Hotel">${T.map(([k, t]) => `<a href="#/hotels/${h.id}/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${body}`;
  };

  /* ---------- hotel form fields, shared by New hotel and Details ---------- */
  /* key: [title, description, placeholder, unit] */
  const F = {
    place: ['Search a place', 'Finds the hotel in Google Maps and fills in its address details, time zone and name.'],
    address: ['Address', 'The full address of the hotel.'], city: ['City', 'The city where the hotel is located.'], postcode: ['Postcode', 'The postcode of the hotel.'],
    country: ['Country', 'The country where the hotel is located. It sets the currency.'], gid: ['Google place ID', 'The identifier of the hotel in Google Maps.'],
    lat: ['Latitude', 'The north to south position of the hotel on the map.'], lng: ['Longitude', 'The east to west position of the hotel on the map.'], tz: ['Time zone', 'The local time zone of the hotel.'],
    name: ['Name', 'The name of the hotel, shown in booking emails.', 'Enter a name'], pid: ['Provider ID', 'The hotel’s own reference, shown in booking emails.', 'Enter a reference'], fid: ['Fever ID', 'The identifier of the hotel in Fever Zone.'],
    res: ['Reservations email', 'Receives every booking, change and cancellation. Needed to set the hotel to Ready.', 'Enter an email address'], fin: ['Finance email', 'The contact address for bills and payments.', 'Enter an email address'],
    release: ['Default release period', 'Days before arrival when unsold rooms return to the hotel.'], cur: ['Currency', 'The currency used for every cost of the hotel.'],
  };
  const GROUPS = [
    ['Address', 'The location of the hotel, taken from Google Maps.', ['place', 'address', 'city', 'postcode', 'country', 'gid', 'lat', 'lng', 'tz']],
    ['Hotel', 'The name and references of the hotel.', ['name', 'pid', 'fid']],
    ['Emails', 'The email addresses used to contact the hotel.', ['res', 'fin']],
    ['Contract', 'The conditions agreed in the contract with the hotel.', ['release', 'cur']],
  ];
  const FROM_PLACE = ['address', 'city', 'postcode', 'country', 'gid', 'lat', 'lng'], REQ = '<span class="req" aria-hidden="true"> *</span>';
  const title = (k) => F[k][0] + (k === 'name' ? REQ : '');
  P.sameHotel = (d) => (d.gid ? S.db.hotels.find((h) => h.id !== d.id && h.gid === d.gid) : null);
  P.findPlaces = (q) => { const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean); return w.length ? P.PLACES.filter((p) => w.every((x) => (p.name + ' ' + p.address).toLowerCase().includes(x))).slice(0, 5) : []; };
  /* Choosing a place fills in everything Google Maps knows. Clearing the search empties the address. */
  P.takePlace = (d, p) => { FROM_PLACE.forEach((k) => (d[k] = p ? p[k] : '')); d.place = p ? p.name : ''; if (p) { d.name = p.name; d.tz = p.tz; d.cur = P.COUNTRIES[p.country] || d.cur; } };
  const placeField = (d) => {
    const l = S.ui.sug ? P.findPlaces(d.place) : [], same = P.sameHotel(d);
    return `<div class="place"><label class="field sq">${P.icon('search', 18)}<span class="sr">Search a place</span><input id="f-place" data-in="place" autocomplete="off" value="${e(d.place)}" placeholder="Search a place">${d.place ? `<button type="button" aria-label="Clear the search" data-act="placeClear">${P.icon('x', 16)}</button>` : ''}</label>${S.ui.sug && d.place.trim() ? `<div class="sugs">${l.map((p) => `<button type="button" data-act="placePick" data-i="${P.PLACES.indexOf(p)}">${e(p.name)}<small>${e(p.address)}</small></button>`).join('') || '<p>No places found.</p>'}</div>` : ''}</div>${same ? P.alert('warn', 'This hotel already exists', 'A hotel with this Google place ID is already in Partner Hotel Management.', P.btn('Open hotel', 'openSame', 'plain', { data: { id: same.id } })) : ''}`;
  };
  const control = (k, d, er) => {
    const id = 'f-' + k, f = F[k], v = d[k];
    if (k === 'place') return placeField(d);
    if (FROM_PLACE.includes(k) || k === 'fid') return `<label class="field sq ro"><span class="sr">${f[0]}</span><input id="${id}" readonly value="${e(v)}"></label>${er[k] ? P.errMsg(er[k]) : ''}`;
    if (k === 'tz' || k === 'cur') return `<label class="field sq ${er[k] ? 'err' : ''}${v ? '' : ' unset'}"><span class="sr">${f[0]}</span><select id="${id}" data-ch="form" data-k="${k}">${[['', k === 'tz' ? 'Select a time zone' : 'Select a currency']].concat(k === 'tz' ? P.ZONES.map((z) => [z, z]) : Object.entries(P.CURRENCIES).map(([a, b]) => [a, a + ' · ' + b[1]])).map(([a, t]) => `<option value="${a}"${a === v ? ' selected' : ''}>${t}</option>`).join('')}</select><span class="chev">${P.icon('down', 16)}</span></label>${er[k] ? P.errMsg(er[k]) : ''}`;
    if (k === 'release') return P.stepper({ id, on: 'form', k, label: f[0], value: v, min: 0, max: 365, unit: ['day', 'days'], err: er[k] }) + (er[k] ? P.errMsg(er[k]) : '');
    return `<label class="field sq ${er[k] ? 'err' : ''}"><span class="sr">${f[0]}</span><input id="${id}" data-in="form" data-k="${k}" autocomplete="off" value="${e(v)}" placeholder="${f[2] || ''}"${k === 'name' ? ' maxlength="200" aria-required="true"' : ''}${er[k] ? ' aria-invalid="true"' : ''}></label>${er[k] ? P.errMsg(er[k]) : ''}`;
  };
  P.checkHotel = (d) => {
    const er = {};
    if (P.sameHotel(d)) { er.place = 'exists'; return er; }
    if (!d.name.trim()) er.name = 'Enter the hotel’s name.';
    else if (S.db.hotels.some((h) => h.id !== d.id && h.name.toLowerCase() === d.name.trim().toLowerCase())) er.name = 'Another hotel already has this name.';
    if (d.res && !EMAIL.test(d.res.trim())) er.res = 'Enter a valid email address.';
    if (d.fin && !EMAIL.test(d.fin.trim())) er.fin = 'Enter a valid email address.';
    if (!/^\d+$/.test(String(d.release).trim()) || +d.release > 365) er.release = 'Enter a whole number of days from 0 to 365.';
    return er;
  };
  const KEYS = ['address', 'city', 'postcode', 'country', 'gid', 'lat', 'lng', 'tz', 'name', 'pid', 'res', 'fin', 'release', 'cur'];
  P.HOTEL_KEYS = KEYS; P.HOTEL_LABELS = Object.fromEntries(KEYS.map((k) => [k, F[k][0]]));
  P.hotelDraft = (h) => { const d = { id: h ? h.id : null, fid: h ? h.fid : '', place: h && h.gid ? h.name : '' }; KEYS.forEach((k) => (d[k] = h ? String(h[k]) : k === 'release' ? '7' : '')); return d; };

  /* ---------- H3 Details ---------- */
  P.tabDetails = (h) => {
    const d = S.ui.form && S.ui.form.id === h.id ? S.ui.form : (S.ui.form = P.hotelDraft(h)), er = S.ui.err || {};
    const todo = [['add an address', P.addressOk(h)], ['select a time zone', h.tz], ['select a currency', h.cur], ['add a reservations email', h.res], ['set a room type to Ready', h.rooms.some((r) => r.status === 'ready')]].filter((x) => !x[1]).map((x) => x[0]);
    const sum = h.status === 'ready' ? 'This hotel is set to Ready and can be added to packages.' : h.status === 'archived' ? 'This hotel is archived and is no longer sold.' : todo.length ? `To set this hotel to Ready, ${P.and(todo)}.` : 'This hotel has everything it needs to be set to Ready.';
    let n = 0;
    const sect = (t, p, rows) => `<section class="sect"><div class="intro"><h2>${++n} · ${t}</h2><p>${p}</p></div><div class="rows">${rows}</div></section>`;
    let out = P.note(sum) + GROUPS.map(([t, p, ks]) => sect(t, p, (t === 'Address' ? ['place', 'address', 'city', 'postcode', 'country', 'lat', 'lng', 'gid', 'tz'] : ks).map((k) => `<div class="row"><div><b>${title(k)}</b><small>${F[k][1]}</small></div><div>${control(k, d, er)}</div></div>`).join(''))).join('');
    if (h.status === 'draft') out += sect('Delete hotel', 'Permanently removes a hotel set to Draft.', `<div class="row act"><div><b>Delete this hotel</b><small>Removes the hotel and its room types from Partner Hotel Management.</small></div>${P.btn('Delete hotel', 'askDelete', 'danger')}</div>`);
    if (P.formDirty(h)) out += `<div class="savebar"><span>You have unsaved changes</span>${P.btn('Discard', 'formDiscard', 'tertiary')}${P.btn('Save changes', 'formSave', 'primary')}</div>`;
    return out;
  };
  P.formDirty = (h) => !!S.ui.form && S.ui.form.id === h.id && KEYS.some((k) => String(S.ui.form[k]).trim() !== String(h[k]));

  /* ---------- H17a Details, read-only for hotel staff ---------- */
  P.tabDetailsStaff = (h) => {
    const g = [['Hotel', 'The name and reference of your hotel.', [['Name', 'The name of your hotel, shown in booking emails.', h.name], ['Provider ID', 'The reference you use for your hotel, shown in booking emails.', h.pid]]], ['Address', 'The location of your hotel.', [['Address', 'The full address of your hotel.', h.address], ['Country', 'The country where your hotel is located. It sets the currency.', h.country], ['Time zone', 'The local time zone of your hotel.', h.tz]]],
      ['Emails', 'The email addresses used to contact your hotel.', [['Reservations email', 'Receives every booking, change and cancellation.', h.res], ['Finance email', 'The contact address for bills and payments.', h.fin]]], ['Contract', 'The conditions agreed in the contract with the operator.', [['Default release period', 'Days before arrival when unsold rooms return to the hotel.', P.plural(h.release, 'day')], ['Currency', 'The currency used for every cost of your hotel.', h.cur && h.cur + ' · ' + P.CURRENCIES[h.cur][1]]]]];
    return P.note('You can’t change the hotel details.') + g.map(([t, p, r]) => `<section class="sect"><div class="intro"><h2>${t}</h2><p>${p}</p></div><div class="rows">${r.map(([a, b, v]) => `<div class="row"><div><b>${a}</b><small>${b}</small></div><div style="overflow-wrap:anywhere">${e(v) || '–'}</div></div>`).join('')}</div></section>`).join('');
  };

  /* ---------- H4 Room types ---------- */
  const span = (a, b) => (b == null ? 'Not set' : a ? (a === b ? String(a) : a + ' to ' + b) : 'Up to ' + b);
  P.tabRooms = (h) => {
    const staff = P.isStaff(), u = S.ui, q = (u.rq || '').toLowerCase(), f = u.rf || '';
    const list = h.rooms.filter((r) => (!f || P.roomTag(r)[1] === f) && (!q || (r.name + ' ' + r.code).toLowerCase().includes(q)));
    const act = (r) => { const m = P.roomMissing(r), o = { data: { id: r.id } }; return r.status === 'ready' ? P.btn('Archive', 'askArchive', 'link', o) : !m.length ? P.btn('Set to Ready', 'roomReady', 'link', o) : m[0] === 'a base cost' ? P.btn('Add cost', 'addCost', 'link', o) : P.btn('Edit', 'editRoom', 'link', o); };
    return P.note(staff ? 'You can’t change the room types.' : 'The room types of this hotel and their status.') +
      (staff ? '' : `<div style="text-align:right">${P.btn('Add room type', 'newRoom', 'secondary')}</div>`) +
      `<div class="card"><div class="toolbar"><div class="pick">${P.select('rf', 'roomFilter', 'Status', [['', 'All statuses'], ['green', 'Ready'], ['grey', 'Draft'], ['yellow', 'Needs something'], ['outline', 'Archived']], f, 'sq tall')}</div>${P.search('rq', 'roomSearch', 'Search room types', u.rq)}</div><div class="table-wrap"><table><thead><tr><th>Room type</th><th>Code</th><th>Guests</th><th>Adults</th><th>Children</th><th>Base guests</th><th>Oldest child</th><th>Status</th>${staff ? '' : '<th><span class="sr">Action</span></th>'}</tr></thead><tbody>${list.map((r) => `<tr><td>${staff ? e(r.name) : `<button type="button" style="font-weight:600" data-act="editRoom" data-id="${r.id}">${e(r.name)}</button>`}</td><td>${e(r.code)}</td><td>${span(r.minG, r.maxG)}</td><td>${span(r.minA, r.maxA)}</td><td>${r.maxC ? 'Up to ' + r.maxC : 'None'}</td><td>${r.base}</td><td>${r.age}</td><td>${P.tag(P.roomTag(r))}</td>${staff ? '' : `<td>${act(r)}</td>`}</tr>`).join('')}</tbody></table>${list.length ? '' : `<div class="empty">${h.rooms.length ? 'No room types match. Change the search or show all statuses.' : 'This hotel has no room types yet.'}</div>`}</div></div>`;
  };

  /* ---------- modals ---------- */
  const modal = (title, body, sm) => `<div class="scrim" data-scrim><div class="modal ${sm ? 'sm' : ''}" role="dialog" aria-modal="true" aria-label="${e(title)}"><header>${e(title)}<button type="button" aria-label="Close" data-act="closeModal">${P.icon('x', 18)}</button></header>${body}</div></div>`;
  const f2 = (label, small, inner, full) => `<div class="f ${full ? 'full' : ''}"><b>${label}</b><small>${small}</small>${inner}</div>`;
  P.modals = {
    /* H2 */
    hotel() {
      const m = S.ui.modal, d = m.d, er = m.err || {}, wide = ['place', 'address', 'tz', 'res', 'fin'];
      return modal('New hotel', `<div class="in-body"><p class="meta">This form adds a partner hotel. Fields with * are required.</p>${GROUPS.map(([t, p, ks], i) => `<div class="grp"><div><h2>${i + 1} · ${t}</h2><p>${p}</p></div><div class="fgrid">${ks.filter((k) => k !== 'fid').map((k) => f2(title(k), F[k][1], control(k, d, er), wide.includes(k))).join('')}</div></div>`).join('')}</div><footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Save as Draft', 'saveHotel', 'primary', { cls: 'lg' })}</footer><p class="foot">Saves the hotel and sets it to Draft.</p>`);
    },
    /* H5 */
    room() {
      const m = S.ui.modal, d = m.d, er = m.err || {}, r = m.room, locked = r && r.status !== 'draft';
      const N = { minG: 'Least guests', maxG: 'Most guests', minA: 'Least adults', maxA: 'Most adults', maxC: 'Most children', age: 'Oldest child', base: 'Base guests' };
      const t = (k, unit) => (unit ? P.stepper({ id: 'm-' + k, on: 'roomForm', k, label: N[k], value: d[k], min: k === 'maxC' || k === 'age' ? 0 : 1, max: k === 'age' ? 17 : 99, unit, err: er[k] }) : `<label class="field sq ${er[k] ? 'err' : ''} ${k === 'code' && locked ? 'ro' : ''}"><span class="sr">${k}</span><input id="m-${k}" data-in="roomForm" data-k="${k}" autocomplete="off" value="${e(d[k])}"${k === 'code' && locked ? ' readonly' : ''}${er[k] ? ' aria-invalid="true"' : ''}></label>`) + (er[k] ? P.errMsg(er[k]) : '');
      const G = ['guest', 'guests'], A = ['adult', 'adults'];
      const grp = (n, h, p, x) => `<div class="grp"><div><h2>${n} · ${h}</h2><p>${p}</p></div><div class="fgrid">${x}</div></div>`;
      return modal(r ? 'Edit room type' : 'New room type', `<div class="in-body"><p class="meta">This form ${r ? 'changes a room type of' : 'adds a room type to'} the hotel. Fields with * are required.</p>
      ${grp(1, 'Room type', 'The code and name of the room type.', f2('Code' + REQ, 'Identifies the room type. Locked once the room is set to Ready.', t('code')) + f2('Name' + REQ, 'The name of the room type, shown in booking emails.', t('name')))}
      ${grp(2, 'Guest limits', 'The number of people who can stay in the room.', f2('Most guests' + REQ, 'The maximum number of adults and children together.', t('maxG', G)) + f2('Most adults' + REQ, 'The maximum number of adults.', t('maxA', A)) + f2('Least guests', 'The minimum number of adults and children together.', t('minG', G)) + f2('Least adults', 'The minimum number of adults.', t('minA', A)))}
      ${grp(3, 'Children', 'The number and age of the children who can stay in the room.', f2('Most children', 'The maximum number of children.', t('maxC', ['child', 'children'])) + f2('Oldest child', 'The highest age that counts as a child.', t('age', ['year', 'years'])))}
      ${grp(4, 'What the cost covers', 'The guests included in the cost per night.', f2('Base guests', 'The number of guests included in the room cost. Each guest above it adds an extra cost.', t('base', G)))}</div>
      <footer>${r && !locked ? P.btn('Delete room type', 'deleteRoom', 'danger', { cls: 'lg first' }) : ''}${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn(r ? 'Save room type' : 'Save as Draft', 'saveRoom', 'primary', { cls: 'lg' })}</footer>${r ? (locked ? '' : '<p class="foot">Deleting permanently removes the room type.</p>') : '<p class="foot">Saves the room type and sets it to Draft.</p>'}`);
    },
    /* H15 */
    ready() {
      const h = P.hotel(S.ui.modal.id), all = h.rooms.length, rd = h.rooms.filter((r) => r.status === 'ready').length, n = P.hotelNeeds(h).filter((x) => !x[1]).length;
      const row = (ok, t, s, link, act) => `<div class="checkrow"><div><b>${t}</b><small>${e(s)}</small></div>${ok ? '' : P.btn(link, act[0], 'link', { data: { f: act[1] || '' } })}${P.tag(ok ? ['Done', 'green'] : ['Missing', 'yellow'])}</div>`;
      return modal('Can’t set to Ready yet', `<div class="in-body" style="gap:4px"><p>${e(h.name)} needs ${P.plural(n, 'more thing')} before it can be set to Ready.</p>
      ${row(P.addressOk(h), 'Address', h.address || F.address[1], 'Add address', ['goField', 'place'])}${row(!!h.tz, 'Time zone', h.tz || F.tz[1], 'Select time zone', ['goField', 'tz'])}${row(!!h.cur, 'Default release period and currency', P.plural(h.release, 'day') + (h.cur ? ', ' + h.cur : ''), 'Select currency', ['goField', 'cur'])}${row(!!h.res, 'Reservations email', h.res || 'Receives every booking, change and cancellation.', 'Add email', ['goField', 'res'])}${row(rd > 0, 'A room type set to Ready', !all ? 'No room types yet.' : rd ? P.plural(rd, 'room type') + ' set to Ready.' : P.plural(all, 'room type') + (h.rooms.every((r) => r.status === 'draft') ? (all === 1 ? ', set to Draft.' : ', all set to Draft.') : ', none set to Ready.'), 'Go to Room types', ['goRooms'])}</div><footer>${P.btn('Close', 'closeModal', 'primary', { cls: 'lg' })}</footer>`, true);
    },
    /* H15c, and the same for a room type */
    archive() {
      const what = S.ui.modal.room ? 'room type' : 'hotel';
      return modal(`Archive this ${what}?`, `<div class="in-body"><p>Archiving stops all sales of this ${what}. Its bookings and log are kept. It can be set to Ready again.</p></div><footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Archive ' + what, 'archive', 'primary', { cls: 'lg' })}</footer>`, true);
    },
    del() {
      const h = P.hotel(S.ui.modal.id);
      return modal('Delete this hotel?', `<div class="in-body"><p>Deleting permanently removes ${e(h.name)} and its room types from Partner Hotel Management.</p></div><footer>${P.btn('Cancel', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Delete hotel', 'deleteHotel', 'danger-solid', { cls: 'lg' })}</footer>`, true);
    },
    leave() { return modal('Leave without saving?', `<div class="in-body"><p>Your changes to the hotel’s details aren’t saved yet.</p></div><footer>${P.btn('Stay here', 'closeModal', 'tertiary', { cls: 'lg' })}${P.btn('Leave', 'leaveForm', 'primary', { cls: 'lg' })}</footer>`, true); },
  };
  P.roomDraft = (r) => { const g = (v) => (v == null ? '' : String(v)); return r ? { code: r.code, name: r.name, minG: g(r.minG), maxG: g(r.maxG), minA: g(r.minA), maxA: g(r.maxA), maxC: g(r.maxC), age: g(r.age), base: g(r.base) } : { code: '', name: '', minG: '1', maxG: '2', minA: '1', maxA: '2', maxC: '0', age: '17', base: '2' }; };
  P.codeClash = (h, d, room) => h.rooms.find((r) => r !== room && r.code.toLowerCase() === d.code.trim().toLowerCase());
  P.checkRoom = (h, d, room) => {
    const er = {}, n = {};
    const clash = d.code.trim() && P.codeClash(h, d, room);
    if (!d.code.trim()) er.code = 'Enter a code.'; else if (clash) er.code = `${clash.name} already uses ${clash.code}. Use another code.`;
    if (!d.name.trim()) er.name = 'Enter a name.';
    if (!String(d.maxG).trim()) er.maxG = 'Enter the most guests.'; if (!String(d.maxA).trim()) er.maxA = 'Enter the most adults.';
    ['minG', 'maxG', 'minA', 'maxA', 'maxC', 'age', 'base'].forEach((k) => { const v = String(d[k]).trim(); if (v === '') { n[k] = null; return; } if (!/^\d+$/.test(v)) { er[k] = 'Enter a whole number.'; return; } n[k] = +v; });
    const min1 = (k) => { if (n[k] === 0) er[k] = 'Enter 1 or more.'; }; ['minG', 'maxG', 'minA', 'maxA', 'base'].forEach(min1);
    if (n.age > 17) er.age = 'Enter an age from 0 to 17.';
    if (n.maxG != null) { if (n.minG > n.maxG) er.minG = `Enter ${n.maxG} or fewer, the most guests.`; if (n.maxA > n.maxG) er.maxA = `Enter ${n.maxG} or fewer, the most guests.`; if (n.maxC >= n.maxG && n.maxC) er.maxC = `Enter ${n.maxG - 1} or fewer.`; if (n.base > n.maxG) er.base = `Enter ${n.maxG} or fewer, the most guests.`; }
    if (n.maxA != null && n.minA > n.maxA) er.minA = `Enter ${n.maxA} or fewer, the most adults.`;
    return { er, n };
  };
})(window.PHM);
