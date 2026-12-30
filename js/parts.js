/* Small drawing helpers shared by every screen. Screens return HTML strings. */
(function (P) {
  'use strict';
  const esc = (P.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const I = {
    menu: '<path d="M3 5h14M3 10h14M3 15h14"/>', down: '<path d="m4 7 6 6 6-6"/>', left: '<path d="m12 4-6 6 6 6"/>', right: '<path d="m8 4 6 6-6 6"/>', x: '<path d="m5 5 10 10M15 5 5 15"/>',
    user: '<circle cx="10" cy="10" r="8"/><circle cx="10" cy="8" r="2.6"/><path d="M4.8 16c1-2.6 3-3.6 5.2-3.6s4.200 1 5.200 3.600"/>', bank: '<path d="M3 7.500 10 3.500l7 4H3ZM4.500 8v6M8.200 8v6M11.800 8v6M15.500 8v6M3 16.500h14"/>',
    hotel: '<path d="M3 17V3h9v14M12 8h5v9M2 17h16M5.500 6h1M8.500 6h1M5.500 9h1M8.500 9h1M6.500 17v-4h2v4M14.200 11h.6M14.200 14h.6"/>', history: '<path d="M3.500 10a6.500 6.500 0 1 0 2-4.700L3.500 7M3.500 3v4h4M10 6.500V10l2.500 1.500"/>',
    gear: '<circle cx="10" cy="10" r="2.500"/><path d="M10 2.500v2.200M10 15.300v2.200M2.500 10h2.200M15.300 10h2.200M4.700 4.700l1.600 1.600M13.700 13.700l1.600 1.600M4.700 15.300l1.600-1.600M13.700 6.300l1.600-1.600"/>', search: '<circle cx="8.500" cy="8.500" r="5.500"/><path d="m12.700 12.700 4.300 4.300"/>',
    cal: '<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2.500V5M13 2.500V5"/>', minus: '<path d="M4 10h12"/>', plus: '<path d="M4 10h12M10 4v12"/>', arrow: '<path d="M3 10h13.500M11.500 5l5 5-5 5"/>', open: '<path d="M11.500 3H17v5.500M17 3l-8 8M14.500 12v3.500a1.500 1.500 0 0 1-1.500 1.500H4.500A1.500 1.500 0 0 1 3 15.500V7a1.500 1.500 0 0 1 1.500-1.500H8"/>', info: '<circle cx="10" cy="10" r="7.500"/><path d="M10 9.200V14M10 6.300v.4"/>', warn: '<path d="M10 3 2.500 16.500h15L10 3ZM10 8v4M10 14.200v.3"/>',
  };
  P.icon = (n, s) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
  P.tag = ([t, c]) => `<span class="tag ${c}">${esc(t)}</span>`;
  /* data-act names an action in P.act; other data-* are its arguments. */
  P.btn = (label, act, kind, o) => { o = o || {}; const d = Object.entries(o.data || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join(''); return `<button type="button" class="${kind === 'link' ? 'link' : 'btn ' + (kind || 'secondary')}${o.cls ? ' ' + o.cls : ''}" data-act="${act}"${d}${o.off ? ' aria-disabled="true"' : ''}${o.tip ? ` data-tip="${esc(o.tip)}"` : ''}>${esc(label)}</button>`; };
  P.alert = (kind, title, body, act) => `<div class="alert ${kind}" role="${kind === 'bad' ? 'alert' : 'status'}">${P.icon(kind === 'warn' ? 'warn' : 'info', 16)}<div><b>${esc(title)}</b>${esc(body)}${act || ''}</div></div>`;
  P.note = (t) => `<div class="note">${P.icon('info', 16)}<span>${esc(t)}</span></div>`;
  P.errMsg = (t) => `<div class="err-msg"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="6.5" fill="currentColor"/><path d="M7 3.500v4M7 9.900v.2" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/></svg><span>${esc(t)}</span></div>`;
  /* Field with its label inside, unit included. */
  P.field = (o) => `<div><label class="field in ${o.err ? 'err' : ''}${o.ro ? ' ro' : ''}"><span class="lab">${esc(o.label)}</span>${o.pre ? `<span class="fix">${esc(o.pre.trim())}</span>` : ''}<input id="${o.id}" data-in="${o.on}" data-k="${o.k}" inputmode="decimal" autocomplete="off" value="${esc(o.value)}" placeholder="${esc(o.ph || '')}"${o.ro ? ' readonly' : ''}${o.err ? ' aria-invalid="true"' : ''}>${o.unit ? `<span class="fix">${esc(o.unit)}</span>` : ''}</label>${o.err ? P.errMsg(o.err) : `<div class="help">${esc(o.help || '')}</div>`}</div>`;
  /* Whole numbers: minus, the number (it can be typed), plus, and the unit beside it. */
  P.stepper = (o) => {
    const v = String(o.value == null ? '' : o.value).trim(), n = /^\d+$/.test(v) ? +v : null, b = (d, ic, t, off) => `<button type="button" data-act="step" data-for="${o.id}" data-d="${d}" data-lo="${o.min}" data-hi="${o.max}" aria-label="${t}: ${esc(o.label)}"${off || o.ro ? ' disabled' : ''}>${P.icon(ic, 20)}</button>`;
    return `<div class="stepline"><div class="stepper${o.err ? ' err' : ''}${o.ro ? ' off' : ''}">${b(-1, 'minus', 'Less', n != null && n <= o.min)}<input id="${o.id}" data-in="${o.on}" data-k="${o.k}" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${esc(o.label)}" value="${esc(v)}"${o.ro ? ' readonly' : ''}${o.err ? ' aria-invalid="true"' : ''}>${b(1, 'plus', 'More', n != null && n >= o.max)}</div><span>${n === 1 ? o.unit[0] : o.unit[1]}</span></div>`;
  };
  P.search = (id, on, ph, v) => `<label class="field sq search tall">${P.icon('search', 20)}<span class="sr">${ph}</span><input id="${id}" data-in="${on}" placeholder="${ph}" autocomplete="off" value="${esc(v || '')}"></label>`;
  P.select = (id, on, label, opts, v, cls) => `<label class="field in ${cls || ''}"><span class="lab">${esc(label)}</span><select id="${id}" data-ch="${on}">${opts.map(([k, t]) => `<option value="${esc(k)}"${k === (v || '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="chev">${P.icon('down', 16)}</span></label>`;
  P.pager = (page, size, total, what) => { const a = total ? page * size + 1 : 0, b = Math.min(total, (page + 1) * size); return `<div class="pager"><span>${a} – ${b} of ${total}${what ? ' ' + what : ''}</span><button type="button" aria-label="Previous page" data-act="page" data-d="-1"${page ? '' : ' disabled'}>${P.icon('left', 16)}</button><button type="button" aria-label="Next page" data-act="page" data-d="1"${b < total ? '' : ' disabled'}>${P.icon('right', 16)}</button></div>`; };
  P.seg = (act, list, on) => `<div class="seg" role="group">${list.map(([k, t]) => `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${k === on}">${t}</button>`).join('')}</div>`;
  P.num = (s) => { const t = String(s).trim().replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(t) ? +t : NaN; };
  P.toast = (t) => { document.querySelectorAll('.toast').forEach((e) => e.remove()); const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); document.getElementById('live').textContent = t; clearTimeout(P._t); P._t = setTimeout(() => e.remove(), 3200); };

  /* Range calendar used by the log filters and the edit bar. S.ui.pop = {id, y, m, from, to, chips, min, up} */
  P.popover = (o) => {
    const D = P.D, month = (y, m, side) => {
      const first = D.dow(D.iso(y, m, 1)); let c = D.WD.map((w) => `<div class="wd">${w}</div>`).join('') + '<span></span>'.repeat(first);
      for (let d = 1; d <= D.days(y, m); d++) { const s = D.iso(y, m, d), end = s === o.from || s === o.to, mid = o.from && o.to && s > o.from && s < o.to; c += `<button type="button" class="d ${end ? 'end' : mid ? 'mid' : ''}" data-act="popDay" data-n="${s}" aria-label="${D.full(s)}"${o.min && s < o.min ? ' disabled' : ''}>${d}</button>`; }
      return `<div><div class="ph">${side === 0 ? `<button type="button" class="l" aria-label="Previous month" data-act="popMove" data-d="-1">${P.icon('left', 16)}</button>` : `<button type="button" class="r" aria-label="Next month" data-act="popMove" data-d="1">${P.icon('right', 16)}</button>`}${D.MON[m]} ${y}</div><div class="grid7">${c}</div></div>`;
    };
    const n = D.parts(D.iso(o.y, o.m + 1, 1));
    return `<div class="pop ${o.up ? 'up' : ''}" style="${o.right ? 'right:0' : 'left:0'}" role="dialog" aria-label="Choose dates">${o.chips ? `<div class="chips">${o.chips.map(([t], i) => `<button type="button" class="chip" data-act="popChip" data-i="${i}">${t}</button>`).join('')}</div>` : ''}<div class="pm">${month(o.y, o.m, 0)}${month(n.y, n.m, 1)}</div><div class="ft">${P.btn('Clear', 'popClear', 'tertiary')}<button type="button" class="btn dark" data-act="popApply">Apply</button></div></div>`;
  };
})(window.PHM);
