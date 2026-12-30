/* Sample data and date helpers. "Today" is fixed so every screen always looks the same. */
window.PHM = {};
(function (P) {
  'use strict';
  P.TODAY = '2027-02-02';

  /* ---------- dates (ISO strings, handled in UTC so clocks never shift a night) ---------- */
  const D = {};
  D.WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  D.WDL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  D.MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const pad = (n) => String(n).padStart(2, '0');
  D.iso = (y, m, d) => { const t = new Date(Date.UTC(y, m, d)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
  D.parts = (s) => ({ y: +s.slice(0, 4), m: +s.slice(5, 7) - 1, d: +s.slice(8, 10) });
  D.add = (s, n) => { const p = D.parts(s); return D.iso(p.y, p.m, p.d + n); };
  D.diff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
  D.dow = (s) => (new Date(Date.parse(s)).getUTCDay() + 6) % 7; // 0 = Monday
  D.days = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  D.range = (a, b) => { if (a > b) [a, b] = [b, a]; const r = []; for (let s = a; s <= b; s = D.add(s, 1)) r.push(s); return r; };
  D.short = (s) => { const p = D.parts(s); return p.d + ' ' + D.MON[p.m].slice(0, 3); };
  D.wd = (s) => D.WD[D.dow(s)] + ' ' + D.parts(s).d;
  D.full = (s) => { const p = D.parts(s); return D.wd(s) + ' ' + D.MON[p.m] + ' ' + p.y; };
  D.contig = (l) => l.length > 0 && D.diff(l[l.length - 1], l[0]) === l.length - 1;
  /* "Fri 19 and Sat 20 February 2027", "Mon 22 to Fri 26 February 2027" */
  D.pair = (a, b, w) => {
    const p = D.parts(a), q = D.parts(b);
    if (p.y !== q.y) return D.full(a) + ' ' + w + ' ' + D.full(b);
    if (p.m !== q.m) return D.wd(a) + ' ' + D.MON[p.m] + ' ' + w + ' ' + D.full(b);
    return D.wd(a) + ' ' + w + ' ' + D.full(b);
  };
  /* "Nights 27–28 Feb 2027" */
  D.nights = (l) => {
    if (!l.length) return '';
    const a = l[0], b = l[l.length - 1], p = D.parts(a), q = D.parts(b);
    if (l.length === 1) return 'Night of ' + D.short(a) + ' ' + p.y;
    const span = p.y !== q.y ? D.short(a) + ' ' + p.y + ' – ' + D.short(b) + ' ' + q.y : p.m !== q.m ? D.short(a) + ' – ' + D.short(b) + ' ' + q.y : p.d + '–' + D.short(b) + ' ' + q.y;
    if (D.contig(l)) return 'Nights ' + span;
    if (l.length === 2) return 'Nights ' + (p.m === q.m && p.y === q.y ? p.d + ' and ' + D.short(b) : D.short(a) + ' and ' + D.short(b)) + ' ' + q.y;
    return l.length + ' nights, ' + span;
  };
  P.D = D;

  /* ---------- people ---------- */
  const all = ['addHotels', 'setup', 'raiseAllot', 'lowerAllot', 'raiseCosts', 'lowerCosts', 'baseCosts', 'release', 'stop', 'log'];
  P.USERS = {
    operator: { name: 'Amelia Reed', label: 'Administrator', email: 'amelia.reed@operator.example', role: 'Operator', can: all, note: 'Sees every hotel and can change everything.' },
    emma: { name: 'Emma Clarke', label: 'emma.clarke@alderbridge.example', email: 'emma.clarke@alderbridge.example', role: 'Alder Bridge Hotel', hotel: 'alder', can: ['raiseAllot', 'raiseCosts', 'baseCosts', 'release', 'stop'], note: 'May raise allotment and costs, not lower them.' },
    daniel: { name: 'Daniel Moss', label: 'daniel.moss@alderbridge.example', email: 'daniel.moss@alderbridge.example', role: 'Alder Bridge Hotel', hotel: 'alder', can: ['raiseAllot', 'lowerAllot', 'release', 'stop'], note: 'Allotment, release periods and sales. No costs.' },
    sofia: { name: 'Sofia Grant', label: 'sofia.grant@alderbridge.example', email: 'sofia.grant@alderbridge.example', role: 'Alder Bridge Hotel', hotel: 'alder', can: ['raiseCosts', 'lowerCosts', 'baseCosts'], note: 'Costs only.' },
    oliver: { name: 'Oliver Shaw', label: 'oliver.shaw@alderbridge.example', email: 'oliver.shaw@alderbridge.example', role: 'Alder Bridge Hotel', hotel: 'alder', can: ['raiseAllot', 'lowerAllot'], note: 'Allotment only.' },
  };

  P.COUNTRIES = { 'United Kingdom': 'GBP', Ireland: 'EUR', France: 'EUR', Germany: 'EUR', Netherlands: 'EUR', Belgium: 'EUR', Spain: 'EUR', Italy: 'EUR', Denmark: 'DKK', 'United States': 'USD' };
  P.ZONES = ['Europe/London', 'Europe/Dublin', 'Europe/Paris', 'Europe/Berlin', 'Europe/Amsterdam', 'Europe/Brussels', 'Europe/Madrid', 'Europe/Rome', 'Europe/Copenhagen', 'America/New_York'];
  P.CURRENCIES = { GBP: ['£', 'Pound sterling'], EUR: ['€', 'Euro'], DKK: ['kr ', 'Danish krone'], USD: ['$', 'US dollar'] };

  /* ---------- made-up places, standing in for the Google Maps search ---------- */
  const place = (name, address, city, postcode, country, tz, lat, lng, gid) => ({ name, address, city, postcode, country, tz, lat, lng, gid });
  const UK = 'United Kingdom', LON = 'Europe/London';
  P.PLACES = [
    place('Alder Bridge Hotel', 'Bridge Road, Alderton ZZ1 1AA, UK', 'Alderton', 'ZZ1 1AA', UK, LON, '52.1000', '-1.1000', 'SAMPLE-PLACE-ALDER-01'),
    place('Quayside Hotel', 'Quay Street, Kingsmere ZZ2 1AA, UK', 'Kingsmere', 'ZZ2 1AA', UK, LON, '52.2000', '-1.2000', 'SAMPLE-PLACE-QUAYS-02'),
    place('Northcourt House', 'North Road, Fernwick ZZ3 1AA, UK', 'Fernwick', 'ZZ3 1AA', UK, LON, '52.3000', '-1.3000', 'SAMPLE-PLACE-NORTH-03'),
    place('Larchwood Park Hotel', 'Larchwood Lane, Larchwood ZZ4 1AB, UK', 'Larchwood', 'ZZ4 1AB', UK, LON, '52.4000', '-1.4000', 'SAMPLE-PLACE-LARCH-04'),
    place('Larchwood Park', 'Park Road, Kingsmere ZZ2 4AA, UK', 'Kingsmere', 'ZZ2 4AA', UK, LON, '52.2100', '-1.2100', 'SAMPLE-PLACE-LPARK-05'),
    place('Larchwood Park Nature Reserve', 'Mill Lane, Fernwick ZZ3 7AA, UK', 'Fernwick', 'ZZ3 7AA', UK, LON, '52.3100', '-1.3100', 'SAMPLE-PLACE-LRESV-06'),
    place('Riverside Lodge', 'Mill Road, Eastmere ZZ5 1AA, UK', 'Eastmere', 'ZZ5 1AA', UK, LON, '52.5000', '-1.5000', 'SAMPLE-PLACE-RIVER-07'),
    place('Stonefield Hall', 'Hall Road, Stonely ZZ6 1AA, UK', 'Stonely', 'ZZ6 1AA', UK, LON, '52.6000', '-1.6000', 'SAMPLE-PLACE-STONE-08'),
    place('Meadow View Hotel', 'Meadow Road, Alderton ZZ1 5AA, UK', 'Alderton', 'ZZ1 5AA', UK, LON, '52.1100', '-1.1100', 'SAMPLE-PLACE-MEADO-09'),
    place('Harbour Light Hotel', 'Havnevej 1, 0001 Strandby Sample, Denmark', 'Strandby Sample', '0001', 'Denmark', 'Europe/Copenhagen', '56.0000', '11.0000', 'SAMPLE-PLACE-HARBO-10'),
    place('Lindenhof Sample Hotel', 'Lindenweg 1, 00001 Musterstadt, Germany', 'Musterstadt', '00001', 'Germany', 'Europe/Berlin', '51.0000', '10.0000', 'SAMPLE-PLACE-LINDE-11'),
  ];

  /* ---------- seasonal patterns behind the calendars ---------- */
  function suite(m, d, we) {
    if (m === 0 && d > 3 && d < 30 && !we) return 170;
    if ((m === 2 && d > 25) || (m === 3 && d < 11)) return we ? 255 : 235;
    if ((m === 6 && d > 20) || m === 7) return we ? 275 : 255;
    if (m === 9 && d > 22) return we ? 255 : 235;
    if (m === 11 && d > 18) return 275;
    return we ? 215 : 190;
  }
  const weekend = (s) => { const w = D.dow(s); return w === 4 || w === 5; };
  /* A night's own cost, or null when it follows the base cost. */
  P.seedCost = (room, s) => {
    if (!room.seedBase) return null;
    const p = D.parts(s), v = suite(p.m, p.d, weekend(s));
    if (v === 190) return null;
    const c = Math.round((v / 190) * room.seedBase / 5) * 5;
    return c === room.seedBase ? null : c;
  };
  const AVR = [[10, 0], [8, -0.1], [10, 0.05], [10, -0.15], [8, 0.1], [4, 0.15], [2, -0.1], [3, 0]];
  P.seedBooked = (room, s) => {
    if (room.seed == null || room.allot == null) return 0;
    const r = room.seed, a = AVR[r][0], k = AVR[r][1], { m, d } = D.parts(s), we = weekend(s);
    let x, j = 0;
    if (m === 0) x = we ? 0.3 : 0.1;
    else if (m === 1) { x = we ? 0.7 : 0.3; if (d >= 12 && d <= 20) x = we ? 0.95 : 0.8; }
    else if (m === 2) x = d >= 26 ? (we ? 0.95 : 0.8) : we ? 0.6 : 0.25;
    else {
      const pk = (m === 3 && d <= 11) || (m === 6 && d >= 21) || m === 7 || (m === 9 && d >= 22) || (m === 11 && d >= 18);
      x = pk ? (we ? 0.95 : 0.72) : we ? 0.55 : 0.2; j = m;
    }
    return Math.max(0, Math.min(a, Math.round(a * (x + k + (((r * 3 + d * 5 + j) % 4) - 1.5) * 0.05))));
  };

  /* ---------- hotels ---------- */
  let n = 0;
  const room = (name, code, g, a, c, age, o) => Object.assign({ id: 'r' + ++n, name, code, minG: g[0], maxG: g[1], minA: a ? a[0] : null, maxA: a ? a[1] : null, maxC: c, age, base: 2, status: 'draft', cost: null, costs: {}, av: {}, allot: null }, o || {});
  const cost = (r, a, c) => ({ cost: { room: r, adult: a || 0, child: c || 0 }, seedBase: r });
  const nights = (a, b, v) => Object.fromEntries(D.range(a, b).map((s) => [s, Object.assign({}, v)]));

  /* A hotel whose address comes from its place. */
  const at = (i, o) => { const p = P.PLACES[i]; return Object.assign({ name: p.name, address: p.address, city: p.city, postcode: p.postcode, country: p.country, tz: p.tz, lat: p.lat, lng: p.lng, gid: p.gid, cur: P.COUNTRIES[p.country] }, o); };
  P.seedHotels = () => {
    n = 0;
    const R = { status: 'ready' };
    const generic = (list, seeds) => list.map((x, i) => room(x[0], x[1], [1, x[2]], [1, Math.min(2, x[2])], x[3] || 0, 17, Object.assign({}, R, cost(x[4], 0, x[3] ? 5 : 0), { seed: seeds[i % seeds.length], allot: AVR[seeds[i % seeds.length]][0] })));
    return [
      at(0, { id: 'alder', pid: 'ABH', fid: 'FZH-20391', res: 'reservations@alderbridge.example', fin: 'accounts@alderbridge.example', release: 7, cur: 'GBP', status: 'ready',
        rooms: [
          room('Classic double', 'CDB', [1, 2], [1, 2], 0, 17, Object.assign({}, R, cost(130), { seed: 0, allot: 10, av: Object.assign(nights('2027-03-20', '2027-03-21', { a: 12 }), nights('2027-03-26', '2027-03-29', { rel: 14 })) })),
          room('Classic twin', 'CTW', [1, 2], [1, 2], 0, 17, Object.assign({}, R, cost(130), { seed: 1, allot: 8 })),
          room('Superior double', 'SDB', [1, 2], [1, 2], 0, 17, Object.assign({}, R, cost(140), { seed: 2, allot: 10 })),
          room('Superior twin', 'STW', [1, 2], [1, 2], 0, 17, Object.assign({}, R, cost(140), { seed: 3, allot: 10 })),
          room('Family room', 'FAM', [2, 4], [1, 2], 2, 11, Object.assign({}, R, cost(150, 0, 5), { seed: 4, allot: 8, av: { '2027-03-13': { rel: 3 } } })),
          room('Family suite', 'FSU', [2, 5], [1, 3], 3, 11, Object.assign({}, R, cost(190, 12, 5), { seed: 5, allot: 4, costs: { '2027-02-27': { room: 200 } } })),
          room('Accessible double', 'ACC', [1, 2], [1, 2], 0, 17, Object.assign({}, R, cost(130), { seed: 6, allot: 2 })),
          room('Junior suite', 'JSU', [1, 3], [1, 3], 0, 17, Object.assign({}, R, cost(175, 10, 0), { seed: 7, allot: 3, av: nights('2027-02-22', '2027-02-26', { stop: true }) })),
        ] }),
      at(1, { id: 'quayside', pid: 'QSH', fid: 'FZH-20397', res: 'reservations@quayside.example', fin: '', release: 5, cur: 'GBP', status: 'ready',
        rooms: generic([['Classic double', 'CLD', 2, 0, 145], ['Superior double', 'SUD', 2, 0, 165], ['Superior twin', 'SUT', 2, 0, 165], ['Deluxe double', 'DLX', 2, 0, 185], ['Family room', 'FAM', 4, 2, 195], ['Loft suite', 'LOF', 3, 1, 240]], [2, 1, 3, 4, 5, 7]) }),
      at(2, { id: 'northcourt', pid: 'NCH', fid: 'FZH-20402', res: 'bookings@northcourt.example', fin: 'finance@northcourt.example', release: 14, cur: 'GBP', status: 'archived',
        rooms: generic([['Standard double', 'STD', 2, 0, 150], ['Standard twin', 'STW', 2, 0, 150], ['Garden double', 'GDB', 2, 0, 170], ['Garden twin', 'GTW', 2, 0, 170], ['River double', 'RDB', 2, 0, 190], ['River twin', 'RTW', 2, 0, 190], ['Family room', 'FAM', 4, 2, 205], ['Tower room', 'MAN', 2, 0, 230], ['Tower suite', 'MSU', 3, 1, 290], ['Accessible double', 'ACC', 2, 0, 150]], [0, 1, 2, 3, 2, 1, 4, 5, 7, 6]) }),
      at(3, { id: 'larchwood', pid: 'LPH', fid: 'FZH-20418', res: '', fin: 'accounts@larchwoodpark.example', release: 7, cur: 'GBP', status: 'draft',
        rooms: [
          room('Double classic', 'DBL', [1, 2], [1, 2], 0, 17, Object.assign({}, cost(130), { allot: 10 })),
          room('Twin classic', 'TWN', [1, 2], [1, 2], 0, 17, { allot: 8 }),
          room('Family room', 'FAM', [2, 4], [1, 2], 2, 11, Object.assign({}, cost(150, 0, 5), { allot: 6 })),
          room('Family suite', 'FSU', [null, 5], null, 3, 11, Object.assign({}, cost(190, 10, 5), { allot: 3 })),
        ] }),
      { id: 'riverside', name: 'Riverside Lodge', pid: 'RSL', fid: 'FZH-20421', address: '', city: 'Eastmere', postcode: '', country: '', lat: '', lng: '', gid: '', tz: '', res: 'stay@riverside.example', fin: '', release: 7, cur: 'GBP', status: 'draft',
        rooms: generic([['Classic double', 'CDB', 2, 0, 135], ['Classic twin', 'CTW', 2, 0, 135], ['River double', 'RDB', 2, 0, 160], ['Family room', 'FAM', 4, 2, 175], ['Studio', 'STU', 3, 1, 190]], [0]).map((r) => (delete r.seed, r)) },
      at(7, { id: 'stonefield', pid: 'SFH', fid: 'FZH-20425', res: 'reservations@stonefield.example', fin: 'accounts@stonefield.example', release: 7, cur: 'GBP', status: 'draft',
        rooms: generic([['Classic double', 'CDB', 2, 0, 160], ['Classic twin', 'CTW', 2, 0, 160], ['Pavilion double', 'PAV', 2, 0, 195]], [2]).map((r) => (delete r.seed, r)).concat(
          room('Junior suite', 'JSU', [1, 3], [1, 3], 0, 17, Object.assign({}, R, { cost: { room: 240, adult: 10, child: 0 }, allot: 4, av: Object.assign(nights('2027-03-05', '2027-03-07', { a: 6 }), nights('2027-03-19', '2027-03-21', { a: 6 })), costs: Object.assign(nights('2027-03-08', '2027-03-21', { room: 215 }), nights('2027-03-12', '2027-03-13', {}), nights('2027-03-19', '2027-03-20', {}), nights('2027-03-05', '2027-03-07', { room: 255 })) }))) }),
    ];
  };

  /* ---------- activity log ---------- */
  P.seedLog = () => {
    const L = [], F = P.USERS.emma.email, DM = P.USERS.daniel.email, SG = P.USERS.sofia.email, A = P.USERS.operator.email, PS = 'priya.shah@operator.example';
    const N = { alder: 'Alder Bridge Hotel', larchwood: 'Larchwood Park Hotel', stonefield: 'Stonefield Hall', quayside: 'Quayside Hotel', northcourt: 'Northcourt House', riverside: 'Riverside Lodge' };
    let sid = 0;
    const S = (day, user, hotel, list, same) => { if (!same) sid++; list.forEach(([time, scope, nt, lines]) => L.push({ id: 'l' + (L.length + 1), ts: day + 'T' + time, user, hotelId: hotel, hotel: N[hotel], scope, nights: nt, lines, sid: 's' + sid })); };
    const R = D.range, ALL = 'all', NO = null;
    S('2027-02-01', DM, 'alder', [['10:22', 'Superior double', R('2027-02-26', '2027-02-27'), [['Allotment', '6 rooms', '10 rooms']]], ['10:20', 'Classic double', R('2027-02-27', '2027-02-28'), [['Sales', 'Stopped', 'On sale']]]]);
    S('2027-01-28', DM, 'alder', [['16:05', 'Classic double', R('2027-02-27', '2027-02-28'), [['Sales', 'On sale', 'Stopped']]], ['15:41', 'Superior double', R('2027-02-26', '2027-02-27'), [['Allotment', '10 rooms', '6 rooms'], ['7 rooms already booked']]]]);
    S('2027-01-28', A, 'larchwood', [['11:20', 'Hotel details', ALL, [['Default release period', '5 days', '7 days']]], ['11:14', 'Hotel details', NO, [['Finance email', 'finance@larchwoodpark.example', 'accounts@larchwoodpark.example']]],
      ['11:09', 'Hotel details', NO, [['Address', 'Larchwood Park, Larchwood ZZ4 1AA, UK', 'Larchwood Lane, Larchwood ZZ4 1AB, UK'], ['Postcode', 'ZZ4 1AA', 'ZZ4 1AB']]], ['11:02', 'Family suite', ALL, [['Base cost per night', '£185.00', '£190.00']]]]);
    S('2027-01-28', A, 'stonefield', [['10:48', 'Junior suite', R('2027-03-05', '2027-03-07'), [['Allotment', '4 rooms', '6 rooms']]], ['10:41', 'Junior suite', R('2027-03-05', '2027-03-07'), [['Release period', '14 days', '7 days']]]], true);
    S('2027-01-28', F, 'alder', [['09:12', 'Family room', ['2027-03-13'], [['Release period', '7 days', '3 days']]]]);
    S('2027-01-27', SG, 'alder', [['17:48', 'Family suite', ['2027-02-27'], [['Room cost per night', '£20.00', '£200.00']]], ['17:34', 'Family suite', ['2027-02-27'], [['Room cost per night', '£200.00', '£20.00']]]]);
    S('2027-01-27', A, 'stonefield', [
      ['10:02', 'Junior suite', NO, [['Most adults', '2', '3']]], ['10:00', 'Pavilion double', ALL, [['Base cost per night', '£185.00', '£195.00']]], ['09:58', 'Pavilion double', R('2027-07-24', '2027-08-31'), [['Allotment', '4 rooms', '6 rooms']]],
      ['09:55', 'Pavilion double', R('2027-04-01', '2027-07-23'), [['Allotment', '4 rooms', '8 rooms']]], ['09:52', 'Pavilion double', NO, [['', '', 'Room type created']]], ['09:49', 'Classic twin', R('2027-07-24', '2027-08-31'), [['Allotment', '8 rooms', '10 rooms']]],
      ['09:47', 'Classic twin', R('2027-04-01', '2027-07-23'), [['Allotment', '6 rooms', '8 rooms']]], ['09:45', 'Classic twin', ALL, [['Base cost per night', '£155.00', '£160.00']]], ['09:42', 'Classic twin', NO, [['', '', 'Room type created']]],
      ['09:40', 'Classic double', R('2027-07-24', '2027-08-31'), [['Allotment', '10 rooms', '12 rooms']]], ['09:38', 'Classic double', R('2027-04-01', '2027-07-23'), [['Allotment', '8 rooms', '10 rooms']]], ['09:36', 'Classic double', R('2027-03-01', '2027-03-31'), [['Allotment', '8 rooms', '6 rooms']]],
      ['09:34', 'Classic double', ALL, [['Base cost per night', '£155.00', '£160.00']]], ['09:31', 'Classic double', NO, [['', '', 'Room type created']]]]);
    const ten = R('2027-03-08', '2027-03-21').filter((x) => !weekend(x));
    S('2027-01-26', PS, 'stonefield', [['14:52', 'Junior suite', R('2027-03-05', '2027-03-07'), [['Room cost per night', '£240.00', '£255.00']]], ['14:47', 'Junior suite', ten, [['Room cost per night', '£240.00', '£215.00']]], ['14:41', 'Junior suite', ALL, [['Base cost per night', '£235.00', '£240.00']]],
      ['14:25', 'Junior suite', R('2027-03-19', '2027-03-21'), [['Allotment', '4 rooms', '6 rooms'], ['Release period', '14 days', '7 days']]], ['14:10', 'Junior suite', ALL, [['Base allotment', '5 rooms', '4 rooms']]]]);
    S('2027-01-26', A, 'larchwood', [['09:20', 'Hotel details', NO, [['Finance email', 'Empty', 'finance@larchwoodpark.example']]], ['09:05', 'Family suite', ALL, [['Base cost per night', 'Empty', '£185.00']]]]);
    S('2027-01-20', DM, 'alder', [['09:50', 'Superior twin', R('2027-02-26', '2027-03-04'), [['Allotment', '8 rooms', '10 rooms']]]]);
    S('2027-01-18', DM, 'alder', [['12:15', 'Junior suite', R('2027-02-22', '2027-02-26'), [['Sales', 'On sale', 'Stopped']]]]);
    S('2027-01-12', SG, 'alder', [['10:26', 'Family suite', ALL, [['Base cost per night', '£185.00', '£190.00'], ['Extra adult per night', '£10.00', '£12.00']]]]);
    /* Older, generated history so search, filters and paging have something to work on. */
    const who = [['alder', DM], ['northcourt', 'grace.hill@northcourt.example'], ['quayside', 'leo.martin@quayside.example'], ['northcourt', PS], ['alder', SG], ['quayside', A]];
    const rooms = { alder: ['Classic double', 'Superior twin', 'Family room'], northcourt: ['Garden double', 'River twin', 'Tower suite'], quayside: ['Classic double', 'Deluxe double', 'Loft suite'] };
    for (let i = 0; i < 48; i++) {
      const day = D.add('2027-01-11', -Math.floor(i * 0.9)), [h, u] = who[i % who.length], c = 1 + ((i * 7) % 5), list = [];
      for (let k = c - 1; k >= 0; k--) {
        const mm = 10 + ((i * 13) % 20) + k * 7, time = pad(9 + (i % 8)) + ':' + pad(mm % 60), rm = rooms[h][(i + k) % 3], from = D.add('2027-04-05', ((i * 11 + k * 6) % 120)), nt = R(from, D.add(from, (i + k) % 4)), costs = h === 'alder' ? u === SG : (i + k) % 2 === 0;
        const v = 130 + ((i * 5 + k * 10) % 90), a = 4 + ((i + k) % 6);
        list.push([time, rm, nt, [costs ? ['Room cost per night', '£' + v + '.00', '£' + (v + 15) + '.00'] : (i + k) % 5 === 4 ? ['Release period', '7 days', '4 days'] : ['Allotment', a + ' rooms', (a + 2) + ' rooms']]]);
      }
      S(day, u, h, list.sort((x, y) => (x[0] < y[0] ? 1 : -1)));
    }
    return L;
  };
})(window.PHM);
