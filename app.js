/* Elections in Bangladesh — site script */
(() => {
'use strict';

// ---- settings you can change -------------------------------------------
const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61586055096259';   // Elections in Bangladesh Facebook page
const AUTHOR_PHOTO = 'author.jpg';                     // put a photo named author.jpg in this folder to show it on the Author page
const SITE_URL = '';                                   // your site's address once it is live, e.g. 'https://electioninbangladesh.netlify.app'
// Contact links on the Author page. Delete a line to hide it.
const CONTACTS = [
  ['Email', 'mailto:syedaj@akane.waseda.jp'],
  ['LinkedIn', 'https://www.linkedin.com/in/syed-ahlan-jadid-60606a230/'],
  ['Facebook', 'https://www.facebook.com/syedahlan.jadid'],
];
// -------------------------------------------------------------------------

const FEB = 1995.9;   // 15 February 1996 (6th Sangsad); 1996 means the June election (7th)
const YEARS = [1991, FEB, 1996, 2001, 2008, 2014, 2018, 2024, 2026];
const YL = y => y === FEB ? 'Feb 1996' : y === 1996 ? 'Jun 1996' : String(y);   // label
const YH = y => y === FEB ? 'feb1996' : String(y);   // in links
const YP = v => v === 'feb1996' ? FEB : +v;
const NEWB = y => y >= 2008;   // 2008 delimitation (later elections are drawn on the same map)
const NEWY = YEARS.filter(NEWB);
const PARTIAL = y => y >= 2014 || y === FEB;   // sources give only winners' / leading candidates' votes
const PREV = y => y === 2008 || y === 1991 ? null : y === FEB || y === 1996 ? 1991 : YEARS[YEARS.indexOf(y) - 1];
const POLL = { 1991:'1991-02-27', 1996:'1996-06-12', 2001:'2001-10-01', 2008:'2008-12-29', 2014:'2014-01-05', 2018:'2018-12-30', 2024:'2024-01-07', 2026:'2026-02-12' };
const AFF_YEARS = [2026, 2024, 2018, 2014];
const BACKSLIDE = new Set([2014, 2018, 2024]);
const BS_TIP = 'Held during a period of democratic backsliding: see About.';
const bsTag = () => el('a', { class:'bs-tag', href:'#about', title:BS_TIP, onclick:e => { e.stopPropagation(); e.preventDefault(); location.hash = '#about'; setTimeout(() => { const t = document.getElementById('s-backsliding'); if (t) t.scrollIntoView({ behavior:'smooth', block:'start' }); }, 60); } }, 'Democratic backsliding');
const SRC = y => y === 2026 ? 'The Daily Star' : y === FEB ? 'the Parliament\'s list of members' : 'votebd.org (Shujan)';
const OLD = [1991, FEB, 1996, 2001];
const OLD3 = [1991, 1996, 2001];   // same 300 boundaries (1984/1995 delimitation)
const era = y => y >= 2008 ? 'b' : 'a';
const P = {
  BNP:['BNP','#1f4e9c'], AL:['Awami League','#1b7f3b'], JP:['Jatiya Party (Ershad)','#d4a017'], JI:['Jamaat-e-Islami','#8a9a2b'],
  IOJ:['Islami Oikya Jote','#5fa39a'], BAKSAL:['BAKSAL','#7fbf8f'], CPB:['Communist Party','#c0392b'], WP:['Workers Party','#e06666'],
  JSD:['JSD (all factions)','#e69138'], NAP:['NAP (both factions)','#a64d79'], GP:['Gonotantri Party','#8e7cc3'], NDP:['National Democratic Party','#45818e'],
  BJPNF:['Bangladesh Jatiya Party (BJP)','#6f8fc9'], JPM:['Jatiya Party (Manju)','#e8c95a'], KSJL:['Krishak Sramik Janata League','#b45f06'],
  ZP:['Zaker Party','#9a9a6a'], FP:['Freedom Party','#5b5b8f'], GF:['Gono Forum','#3d85c6'], BKA:['Khelafat Andolon','#6b8e23'],
  IAB:['Islami Andolan Bangladesh','#2e6b5e'], BDB:['Bikalpa Dhara','#c27ba0'], LDP:['Liberal Democratic Party','#7d5fa3'], BSD:['BSD (Khalekuzzaman)','#cc4125'],
  NCP:['National Citizen Party','#c2185b'], GOP:['Gono Odhikar Parishad','#5c6bc0'], BKM:['Bangladesh Khelafat Majlis','#6d4c41'], KM:['Khelafat Majlis','#a1887f'], GSA:['Ganosanhati Andolan','#ef6c00'], ABP:['AB Party','#00838f'],
  IND:['Independent','#8c8c8c'], OTH:['Other parties','#b5b5b5']
};
const pl = k => (P[k] || [k])[0];
const pc = k => (P[k] || [0, '#b5b5b5'])[1];
const fmt = d3.format(',');
const f1 = d3.format('.1f');
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v); } for (const c of kids) if (c != null) e.append(c); return e; };
const titleCase = s => s.toLowerCase().replace(/(^|[\s\-(&'])(\w)/g, (m, a, b) => a + b.toUpperCase());

const S = { year:2026, mode:'winner', party:'BNP', party2:'BNP', seat:null, person:null };
let D, X;

async function load() {
  const bin = Uint8Array.from(atob(window.__EIB), c => c.charCodeAt(0));
  const txt = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  return JSON.parse(txt);
}

function index(D) {
  const rows = D.rows.map((r, i) => ({ i, year:YEARS[r[0]], seat:r[1], pid:r[2], name:D.names[r[3]], key:r[4], party:D.labels[r[5]], votes:r[6], rank:r[7], won:r[8], flagged:r[9] }));
  const seatName = (no, y) => y >= 2008 ? D.seats08[no - 1][0] : titleCase(D.seats[no - 1][0]);
  const seatDist = (no, y) => y >= 2008 ? D.seats08[no - 1][1] : titleCase(D.seats[no - 1][1]);
  const bySY = d3.group(rows, r => r.year + '|' + r.seat);
  const byP = d3.group(rows, r => r.pid);
  const res = new Map();
  for (const [k, v] of bySY) {
    v.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
    const nowin = !v.some(r => r.won), w = v.find(r => r.won) || v[0], partial = PARTIAL(v[0].year);
    const tot = d3.sum(v, r => r.votes || 0);
    for (const r of v) r.pct = !partial && r.votes != null && tot ? r.votes / tot * 100 : null;
    const second = v.filter(r => r !== w && r.votes != null).sort((a, b) => b.votes - a.votes)[0];
    res.set(k, { w, nowin, partial, list:v, tot, share:w.pct, lead: w.votes != null && second ? w.votes - second.votes : null, margin: !partial && w.votes != null && second ? (w.votes - second.votes) / tot * 100 : null });
  }
  for (const v of byP.values()) v.sort((a, b) => a.year - b.year || a.seat - b.seat);
  const people = Array.from(byP, ([pid, rs]) => {
    const keys = new Set(rs.map(r => r.key));
    const years = new Set(rs.map(r => r.year));
    const multi = d3.rollups(rs, v => v.length, r => r.year).some(([, n]) => n > 1);
    return { pid, name:D.names[D.persons[pid]], rs, won:rs.filter(r => r.won).length, years, keys, switched:keys.size > 1, multi, last:rs[rs.length - 1] };
  }).sort((a, b) => a.name.localeCompare(b.name));
  const tot = d3.rollup(rows, v => d3.sum(v, r => r.votes || 0), r => r.year);
  const summary = d3.rollups(rows, v => ({ seats:d3.sum(v, r => r.won), cands:v.length, votes:d3.sum(v, r => r.votes || 0) }), r => r.year, r => r.key)
    .flatMap(([year, m]) => m.map(([key, x]) => PARTIAL(year) ? ({ year, key, ...x, votes:null, share:null }) : ({ year, key, ...x, share:x.votes / tot.get(year) * 100 })));
  const partyOrder = Array.from(d3.rollup(rows, v => v.length, r => r.key)).sort((a, b) => b[1] - a[1]).map(d => d[0]);
  return { rows, seatName, seatDist, res, byP, people, peopleById:new Map(people.map(p => [p.pid, p])), summary, partyOrder };
}

// ---------------- MAP ----------------
let proj, path;
function drawMap() {
  const svg = d3.select('#map');
  const W = $('#mapbox').clientWidth || 600, H = Math.round(W * 1.22);
  const g = geoFor(S.year);
  proj = (g.grid ? d3.geoIdentity() : d3.geoMercator()).fitSize([W, H], g);
  path = d3.geoPath(proj);
  $('#map-note').textContent = S.year === FEB
    ? 'The February 1996 election was boycotted by all the major opposition parties. Only the winners are known, from the Parliament\'s list of members of the 6th Sangsad; no candidate lists or vote counts were published. 18 seats (hatched) were left vacant. Boundaries are those of 1991–2001.'
    : S.year === 2026
    ? 'Results as published by The Daily Star. It gives votes only for the leading candidates, so vote shares and margins are not shown. Seats are drawn on the 2008 boundary map; a few constituencies were redrawn between 2013 and 2025, so some edges are approximate.'
    : PARTIAL(S.year)
    ? 'This election was held during a period of democratic backsliding (see About). Results from votebd.org (Shujan), which gives the winner of each seat' + (S.year === 2014 ? ' but no vote counts' : ' and the winner\'s votes only') + ', so vote shares and margins are not shown. Seats are drawn on the 2008 boundary map; a few constituencies were redrawn in 2013 and 2023, so some edges are approximate.'
    : S.year === 2008
    ? (g.grid ? 'The 2008 boundary map is being added. Until then each square is one constituency, in the Election Commission\'s order from north-west (Panchagarh) to south-east (Bandarban).' : 'Seats in 2008 follow the new 2008 delimitation, so they cannot be compared one-to-one with earlier elections.')
    : 'Seat boundaries follow the delimitation used in 1991, 1996 and 2001, rebuilt from union and upazila maps, so edges are approximate.';
  svg.attr('viewBox', `0 0 ${W} ${H}`);
  let defs = svg.select('defs');
  if (defs.empty()) {
    defs = svg.append('defs');
    defs.append('pattern').attr('id', 'hatch').attr('width', 5).attr('height', 5).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)')
      .append('rect').attr('width', 2).attr('height', 5).style('fill', 'var(--hatch)');
  }
  const tip = $('#tip');
  svg.selectAll('path.seat').data(g.features, f => era(S.year) + f.properties.s).join(enter => enter.append('path').attr('class', 'seat')
      .on('mousemove', (ev, f) => {
        const [x, y] = d3.pointer(ev, $('#mapbox'));
        tip.replaceChildren(...tipLines(f.properties.s));
        tip.hidden = false;
        tip.style.left = Math.min(x + 14, $('#mapbox').clientWidth - tip.offsetWidth - 4) + 'px';
        tip.style.top = (y + 14) + 'px';
      })
      .on('mouseleave', () => { tip.hidden = true; })
      .on('click', (ev, f) => { S.seat = f.properties.s; colorMap(); seatPanel(); $('#tip').hidden = true; if (window.innerWidth < 760) $('#seat-panel').scrollIntoView({ behavior:'smooth', block:'start' }); }))
    .attr('d', path);
  colorMap();
}
let GRID;
function geoFor(y) {
  if (y < 2008) return D.geo;
  if (D.geo08) return D.geo08;
  if (!GRID) {
    const C = 15, sz = 10;
    GRID = { type:'FeatureCollection', grid:true, features:d3.range(300).map(k => { const x = (k % C) * sz, y0 = Math.floor(k / C) * sz, q = sz * 0.9;
      return { type:'Feature', properties:{ s:k + 1 }, geometry:{ type:'Polygon', coordinates:[[[x, y0], [x + q, y0], [x + q, y0 + q], [x, y0 + q], [x, y0]]] } }; }) };
  }
  return GRID;
}
function fillFor(no) {
  const r = X.res.get(S.year + '|' + no); if (!r || r.nowin) return null;
  if (r.partial && S.mode !== 'winner' && S.mode !== 'flip') return null;
  if (S.mode === 'winner') return pc(r.w.key);
  if (S.mode === 'flip') {
    if (S.year === 1991 || S.year === 2008) return pc(r.w.key);
    const prev = X.res.get(PREV(S.year) + '|' + no);
    return prev && !prev.nowin && prev.w.key === r.w.key ? 'var(--line)' : pc(r.w.key);
  }
  if (S.mode === 'share') return r.share == null ? null : d3.interpolateRgb('#e3eaf5', '#1b3566')(clamp((r.share - 25) / 50));
  if (S.mode === 'margin') return r.margin == null ? null : d3.interpolateRgb('#f4eee4', '#7a4b0c')(clamp(r.margin / 50));
  const c = r.list.find(x => x.key === S.party);
  if (!c) return 'var(--panel)';
  if (c.pct == null) return null;
  return d3.interpolateRgb('#f2f2ef', pc(S.party))(clamp(c.pct / 60));
}
const clamp = v => Math.max(0, Math.min(1, v));
function colorMap() {
  d3.select('#map').selectAll('path.seat')
    .style('fill', f => fillFor(f.properties.s) || 'url(#hatch)')
    .classed('sel', f => f.properties.s === S.seat)
    .filter(f => f.properties.s === S.seat).raise();
  $('#map-title').replaceChildren('Seats by ' + ({ winner:'winning party', flip:'change since the previous election', share:"winner's vote share", margin:'winning margin', party:pl(S.party) + ' vote share' })[S.mode] + ', ' + YL(S.year), ...(BACKSLIDE.has(S.year) ? [' ', bsTag()] : []));
  legend();
}
function tipLines(no) {
  const r = X.res.get(S.year + '|' + no);
  const out = [el('b', {}, X.seatName(no, S.year) + ' (' + no + ')')];
  if (!r) return out;
  if (r.nowin) { out.push(el('div', {}, YL(S.year) + ': no result declared')); return out; }
  out.push(el('div', {}, YL(S.year) + ': ' + r.w.name));
  out.push(el('div', {}, pl(r.w.key) + (r.share != null ? ' · ' + f1(r.share) + '% · margin ' + f1(r.margin) + ' pts' : r.lead != null ? ' · won by ' + fmt(r.lead) + ' votes' : '')));
  if (S.mode === 'party') { const c = r.list.find(x => x.key === S.party); out.push(el('div', {}, pl(S.party) + ': ' + (c ? (c.pct != null ? f1(c.pct) + '%' : 'votes not legible') : 'no candidate'))); }
  return out;
}
function legend() {
  const L = $('#legend'); L.replaceChildren();
  const add = (color, label, cls) => L.append(el('span', {}, el('i', { class:'sw ' + (cls || ''), style: color ? 'background:' + color : '' }), label));
  if (S.mode === 'winner' || S.mode === 'flip') {
    const yr = Array.from(X.res).filter(([k]) => +k.split('|')[0] === S.year);
    const c = d3.rollups(yr.filter(([, r]) => !r.nowin), v => v.length, ([, r]) => r.w.key).sort((a, b) => b[1] - a[1]);
    c.forEach(([k, n]) => add(pc(k), pl(k) + ' ' + n));
    const nw = yr.filter(([, r]) => r.nowin).length; if (nw) add(null, 'No result declared ' + nw, 'hatch');
    if (S.mode === 'flip') add('var(--line)', S.year === 1991 ? '1991 is the first election shown' : S.year === 2008 ? 'Boundaries were redrawn in 2008, so seats can\'t be compared with 2001' : PREV(S.year) ? 'Kept by the same party as in ' + YL(PREV(S.year)) : 'Kept by the same party');
    return;
  }
  if (S.year === FEB && (S.mode === 'winner' || S.mode === 'flip')) add('var(--line)', 'Vacant: no election held (18 seats)');
  if (PARTIAL(S.year)) { add(null, 'Not available for ' + YL(S.year) + ': ' + SRC(S.year) + ' does not publish every candidate\'s votes', 'hatch'); return; }
  const ramp = (a, b, lo, hi) => { const r = el('span', { class:'ramp' }); for (let k = 0; k <= 6; k++) r.append(el('i', { style:'background:' + d3.interpolateRgb(a, b)(k / 6) })); L.append(el('span', {}, lo, r, hi)); };
  if (S.mode === 'share') ramp('#e3eaf5', '#1b3566', '25% or less', '75% or more');
  if (S.mode === 'margin') ramp('#f4eee4', '#7a4b0c', '0 points', '50 points or more');
  if (S.mode === 'party') { ramp('#f2f2ef', pc(S.party), '0%', '60% or more'); add('var(--panel)', 'No candidate'); }
  if (S.year === 1991) add(null, 'Votes not legible in the 1991 report', 'hatch');
}

// ---------------- panels ----------------
function resultTable(rows, cols, onRow) {
  const t = el('table', { class:'tbl' });
  t.append(el('thead', {}, el('tr', {}, ...cols.map(([lab, , n]) => el('th', { class:n ? 'n' : null }, lab)))));
  const tb = el('tbody');
  for (const r of rows) {
    const tr = el('tr', { class:r.won ? 'win' : null });
    for (const [, f] of cols) {
      if (f === 'name') tr.append(el('td', {}, el('button', { class:'lnk', onclick:() => onRow(r) }, r.name), r.won ? el('span', { class:'pill won' }, 'won') : null));
      if (f === 'party') tr.append(el('td', {}, el('i', { class:'sw', style:'background:' + pc(r.key) }), r.party));
      if (f === 'votes') tr.append(el('td', { class:'n', title:r.flagged ? 'This seat\'s 1991 figures are not fully legible in the scanned report' : null }, r.votes == null ? '—' : fmt(r.votes) + (r.flagged ? '*' : '')));
      if (f === 'pct') tr.append(el('td', { class:'n' }, r.pct == null ? '—' : f1(r.pct) + '%'));
      if (f === 'year') tr.append(el('td', {}, YL(r.year)));
      if (f === 'seat') tr.append(el('td', {}, el('button', { class:'lnk', onclick:() => goSeat(r.seat, r.year) }, X.seatName(r.seat, r.year))));
    }
    tb.append(tr);
  }
  t.append(tb);
  return t;
}
function areaBlock(no, y) {
  const A = D.areas, wrap = el('div', { class:'areas' });
  const links = (list, yr, pctOf) => { const f = document.createDocumentFragment(); list.forEach(([s, p], j) => { if (j) f.append(j === list.length - 1 ? ' and ' : ', '); f.append(el('button', { class:'lnk', onclick:() => goSeat(s, yr) }, X.seatName(s, yr)), ' (' + p + '%' + (pctOf ? ' ' + pctOf : '') + ')'); }); return f; };
  if (y < 2008) {
    wrap.append(el('p', {}, el('b', {}, 'Area, 1991–2001: '), A.old[no] + '.'));
    const to = (A.to[no] || []).filter(([, p]) => p >= 10);
    if (to.length) {
      const one = to.length === 1 && to[0][1] >= 85, same = one && A.status[to[0][0]] === 'same';
      wrap.append(el('p', {}, el('b', {}, 'In 2008: '),
        same ? 'kept much the same area as ' : one ? 'most of it went into ' : 'split between ', links(to, 2008, one ? '' : 'of this seat'),
        same ? (X.seatName(to[0][0], 2008) === X.seatName(no, 2001) ? '.' : ', under a new name or number.') : '.'));
    }
  } else {
    wrap.append(el('p', {}, el('b', {}, y > 2008 ? 'Area (2008 boundaries): ' : 'Area, 2008: '), (A.new[no] || '—') + '.'));
    const fr = (A.from[no] || []).filter(([, p]) => p >= 5), st = A.status[no];
    if (fr.length && y === 2008) wrap.append(el('p', {}, el('b', {}, 'What changed in 2008: '),
      ...(st === 'same' ? ['Little change. It covers much the same area as ', links(fr.slice(0, 1), 2001), ' did in 1991–2001.']
      : st === 'part' ? ['Carved out of ', links(fr.slice(0, 1), 2001), ', which lost other areas to neighbouring seats.']
      : ['Redrawn from parts of ', links(fr, 2001, 'of this seat'), '.'])));
  }
  wrap.append(el('p', { class:'fine' }, y >= 2008 ? 'Upazilas and the comparison with earlier seats are worked out from the boundary maps, so they are approximate.' : 'From the 1995 delimitation gazette. Comparison with 2008 is worked out from the boundary maps, so it is approximate.'));
  return wrap;
}
function seatPanel() {
  const box = $('#seat-panel'); box.replaceChildren();
  if (S.seat == null) {
    box.append(el('h2', { class:'card-title' }, 'Click a constituency'), el('p', { class:'empty' }, NEWB(S.year) ? 'Its results from 2008 to 2026 appear here. Click any candidate to see their whole record, including earlier elections.' : 'Its results in 1991, February and June 1996, and 2001 appear here. Click any candidate to see their whole record.'));
    return;
  }
  box.append(el('h2', { class:'card-title' }, X.seatName(S.seat, S.year)), el('p', { class:'fine' }, 'Constituency ' + S.seat + ' · ' + X.seatDist(S.seat, S.year) + ' district' + (S.year >= 2008 ? ' · 2008 boundaries' : '')));
  box.append(areaBlock(S.seat, S.year));
  for (const y of NEWB(S.year) ? [S.year, ...NEWY.filter(y => y !== S.year).reverse()] : [S.year, ...OLD.filter(y => y !== S.year)]) {
    const r = X.res.get(y + '|' + S.seat);
    if (!r) { if (y === FEB) box.append(el('h3', {}, 'Feb 1996 · seat left vacant'), el('p', { class:'fine' }, 'No election was held in this seat in February 1996.')); continue; }
    if (r.nowin) { box.append(el('h3', {}, YL(y) + ' · ' + r.list.length + ' candidates · no result declared'), el('p', { class:'fine' }, 'Polling was cancelled or the result is withheld by court order.')); }
    else box.append(el('h3', {}, YL(y) + ' · ' + (y === FEB ? 'winner only' : r.list.length + ' candidates') + (r.margin != null ? ' · margin ' + f1(r.margin) + ' pts' : r.lead != null ? ' · won by ' + fmt(r.lead) + ' votes' : '')));
    const si = D.si && D.si[y + '|' + S.seat]; if (si && si[0]) box.append(el('p', { class:'fine' }, fmt(si[0]) + ' registered voters' + (si[1] ? ' · ' + fmt(si[1]) + ' votes cast (' + f1(si[1] / si[0] * 100) + '% turnout)' : '')));
    const rows = y === S.year ? r.list : r.list.slice(0, 3);
    box.append(resultTable(rows, [['Candidate', 'name'], ['Party', 'party'], ['Votes', 'votes', 1], ['%', 'pct', 1]], row => { S.person = row.pid; personPanel('#person-panel'); }));
    if (rows.length < r.list.length) box.append(el('p', { class:'fine' }, el('button', { class:'lnk', onclick:() => setYear(y) }, 'Show all ' + r.list.length + ' candidates for ' + YL(y))));
    if (r.partial && y === S.year) box.append(el('p', { class:'fine' }, y === FEB ? 'Boycotted by the opposition. Only the winner is known (Parliament\'s list of members); no candidate list or vote counts were published.' : y === 2026 ? 'Results as published by The Daily Star, which gives votes only for the leading candidates (— = not published).' : y === 2014 ? 'From votebd.org (Shujan), which gives no vote counts for 2014. Many seats were won unopposed.' : 'From votebd.org (Shujan), which gives the winner\'s votes only (— = not published).'));
    if (r.list.some(x => x.flagged)) box.append(el('p', { class:'fine' }, r.list.some(x => x.votes == null) ? 'The 1991 report\'s scan cuts off these vote counts; only the winner is known.' : '* Some digits in the 1991 report are hard to read; votes here differ slightly from the printed total.'));
  }
}
function personPanel(sel) {
  const box = $(sel); box.replaceChildren();
  const p = X.peopleById.get(S.person);
  if (!p) {
    box.append(el('h2', { class:'card-title' }, 'Candidate record'), el('p', { class:'empty' }, 'Pick a candidate from a constituency, or search by name.'));
    return;
  }
  box.append(el('h2', { class:'card-title' }, p.name));
  const byYear = d3.groups(p.rs, r => r.year);
  box.append(el('div', { class:'facts' },
    el('div', { class:'fact' }, el('b', {}, String(byYear.length)), el('span', {}, 'of ' + YEARS.length + ' elections')),
    el('div', { class:'fact' }, el('b', {}, String(p.rs.length)), el('span', {}, p.rs.length === 1 ? 'seat contested' : 'seats contested')),
    el('div', { class:'fact' }, el('b', {}, String(p.won)), el('span', {}, p.won === 1 ? 'seat won' : 'seats won'))));
  box.append(el('p', { class:'fine' }, byYear.map(([y, v]) => YL(y) + ': ' + Array.from(new Set(v.map(r => pl(r.key)))).join(' / ')).join(' · '), p.switched ? el('span', { class:'pill sw' }, 'changed party') : null));
  box.append(resultTable(p.rs, [['Year', 'year'], ['Constituency', 'seat'], ['Party', 'party'], ['Votes', 'votes', 1], ['%', 'pct', 1]], () => {}));
  const affs = p.rs.filter(r => AFF.has(r.i)).sort((a, b) => b.year - a.year);
  if (affs.length) box.append(el('div', { class:'p26' }, el('span', { class:'kicker' }, 'Affidavits'), el('div', { class:'aff-chips' }, ...affs.map(r => { const a = affRow(r); return el('button', { class:'chip', onclick:() => showAff(a) }, el('span', { class:'i-btn' }, 'i'), ' ' + YL(r.year) + ' · ' + a.seatName); })), el('span', { class:'fine' }, 'Income, assets, debts and court cases as declared when nominated.')));
  const spell = Array.from(new Set(p.rs.map(r => r.name)));
  if (spell.length > 1) box.append(el('p', { class:'fine' }, 'Spelled in the reports as: ' + spell.join(' · ')));
}
function setYear(y) {
  if (era(y) !== era(S.year)) S.seat = null;
  const redraw = era(y) !== era(S.year) && !$('#page-map').hidden;
  S.year = y;
  if (redraw) { drawMap(); seatPanel(); document.querySelectorAll('[data-year]').forEach(b => b.setAttribute('aria-pressed', YP(b.dataset.year) === y ? 'true' : 'false')); return; }
  document.querySelectorAll('[data-year]').forEach(b => b.setAttribute('aria-pressed', YP(b.dataset.year) === y ? 'true' : 'false'));
  colorMap(); seatPanel();
}
function goSeat(no, y) {
  if (y) setYear(y); S.seat = no;
  if (!location.hash.startsWith('#map')) location.hash = '#map';
  colorMap(); seatPanel();
  (window.innerWidth < 760 ? $('#seat-panel') : $('#mapbox')).scrollIntoView({ behavior:'smooth', block:'start' });
}

// ---------------- PARTIES ----------------
function partyPage() {
  const top = YEARS.filter(y => y !== FEB).map(y => X.summary.filter(r => r.year === y).sort((a, b) => b.seats - a.seats)[0]);
  $('#party-lede').replaceChildren('Power changed hands at every election: ', ...top.flatMap((r, k) => [el('b', {}, pl(r.key)), ' won ' + r.seats + ' seats in ' + YL(r.year) + (k < top.length - 1 ? ', ' : '.')]));
  seatsChart(); shareChart(); partyProfile(); flow('#flow1', 1991, 1996); flow('#flow2', 1996, 2001); flow('#flow3', 2008, 2026);
}
function seatsChart() {
  const box = $('#seats-chart'); box.replaceChildren();
  const keys = Array.from(new Set(X.summary.filter(r => r.seats > 0).map(r => r.key)));
  const tot = k => d3.sum(X.summary.filter(r => r.key === k), r => r.seats);
  keys.sort((a, b) => tot(b) - tot(a));
  const W = Math.max(320, box.clientWidth), rh = 13, gap = 12, ml = 140, mr = 70, NY = YEARS.length, H = keys.length * (rh * NY + gap) + 4;
  const x = d3.scaleLinear().domain([0, d3.max(X.summary, r => r.seats)]).range([ml, W - mr]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Seats won by each party, ' + YEARS.map(YL).join(', '));
  keys.forEach((k, j) => {
    const y0 = j * (rh * NY + gap);
    svg.append('text').attr('x', 0).attr('y', y0 + rh * NY / 2 + 4).text(pl(k).length > 20 ? pl(k).slice(0, 19) + '…' : pl(k)).style('fill', 'var(--ink)');
    YEARS.forEach((yr, q) => {
      const s = (X.summary.find(r => r.key === k && r.year === yr) || { seats:0 }).seats;
      svg.append('rect').attr('x', ml).attr('y', y0 + q * rh + 2).attr('height', rh - 5).attr('width', Math.max(1, x(s) - ml)).attr('rx', 2).style('fill', pc(k)).style('opacity', 0.28 + 0.72 * q / (NY - 1));
      svg.append('text').attr('x', x(s) + 5).attr('y', y0 + q * rh + rh - 6).text(s + '  (' + yr + ')');
    });
  });
}
function shareChart() {
  const box = $('#share-chart'); box.replaceChildren();
  const keys = ['BNP', 'AL', 'JP', 'JI', 'IND'];
  const W = Math.max(320, box.clientWidth), H = 300, m = { l:40, r:150, t:12, b:28 };
  const VY = YEARS.filter(y => !PARTIAL(y));
  const x = d3.scalePoint().domain(VY).range([m.l, W - m.r]).padding(0.25);
  const y = d3.scaleLinear().domain([0, 50]).range([H - m.b, m.t]);
  const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Share of the national vote by party, 1991 to 2008');
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0)).call(g => { g.select('.domain').style('stroke', 'var(--line)'); g.selectAll('text').attr('dy', '1.2em'); });
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v => v + '%').tickSize(-(W - m.l - m.r))).call(g => { g.select('.domain').remove(); g.selectAll('line').style('stroke', 'var(--line)'); });
  const ends = [];
  for (const k of keys) {
    const pts = VY.map(yr => ({ yr, v:(X.summary.find(r => r.key === k && r.year === yr) || { share:null }).share })).filter(p => p.v != null);
    svg.append('path').attr('d', d3.line().x(p => x(p.yr)).y(p => y(p.v))(pts)).style('fill', 'none').style('stroke', pc(k)).style('stroke-width', 2.5);
    pts.forEach(p => { svg.append('circle').attr('cx', x(p.yr)).attr('cy', y(p.v)).attr('r', 4).style('fill', pc(k)); });
        const last = pts[pts.length - 1]; ends.push({ k, y:y(last.v), v:last.v, yr:last.yr });
  }
  ends.sort((a, b) => a.y - b.y); for (let j = 1; j < ends.length; j++) if (ends[j].y - ends[j - 1].y < 14) ends[j].y = ends[j - 1].y + 14;
  for (const e of ends) svg.append('text').attr('x', x(VY[VY.length - 1]) + 9).attr('y', e.y + 4).text(pl(e.k).replace(' (Ershad)', '') + ' ' + f1(e.v) + '%').style('fill', pc(e.k)).style('font-weight', 600);
}
function partyProfile() {
  const box = $('#party-profile'); box.replaceChildren();
  const k = S.party2;
  const rows = YEARS.map(y => X.summary.find(r => r.year === y && r.key === k)).filter(Boolean);
  const t = el('table', { class:'tbl' },
    el('thead', {}, el('tr', {}, el('th', {}, 'Election'), el('th', { class:'n' }, 'Seats won'), el('th', { class:'n' }, 'Candidates'), el('th', { class:'n' }, 'Votes'), el('th', { class:'n' }, 'Share of national vote'), el('th', { class:'n' }, 'Win rate'))),
    el('tbody', {}, ...rows.map(r => el('tr', {}, el('td', {}, YL(r.year)), el('td', { class:'n' }, String(r.seats)), el('td', { class:'n' }, String(r.cands)), el('td', { class:'n' }, r.votes == null ? '—' : fmt(r.votes)), el('td', { class:'n' }, r.share == null ? '—' : f1(r.share) + '%'), el('td', { class:'n' }, f1(r.seats / r.cands * 100) + '%')))));
  box.append(el('div', { class:'scroll' }, t));
  if (k === 'JP') box.append(el('p', { class:'fine' }, 'In 2001 Jatiya Party (Ershad) contested as the Islami Jatiya Oikya Front; in 2008 it ran in the Awami League-led grand alliance. Jatiya Party (Manju) and the Bangladesh Jatiya Party (BJP, Naziur–Firoz and later Partha) are shown separately.'));
  if (rows.some(r => PARTIAL(r.year))) box.append(el('p', { class:'fine' }, 'Votes for February 1996 and 2014–2026 are not complete (the sources publish only winners\' or leading candidates\' votes), so vote totals and shares are left out for those years.'));
  if (k === 'BJPNF') box.append(el('p', { class:'fine' }, 'The Jatiya Party (Naziur–Firoz) faction of 2001 is shown together with the Bangladesh Jatiya Party (BJP) that contested 2008.'));
  const won = y => new Set(Array.from(X.res).filter(([key, r]) => +key.split('|')[0] === y && r.w.key === k).map(([key]) => +key.split('|')[1]));
  const w = OLD3.map(won);
  const all3 = Array.from(w[0]).filter(s => w[1].has(s) && w[2].has(s)).sort((a, b) => a - b);
  box.append(el('h3', {}, 'Won in all three elections of 1991–2001: ' + all3.length + (all3.length === 1 ? ' seat' : ' seats')));
  const p = el('p', { class:'fine' });
  if (!all3.length) p.append('None.');
  all3.forEach((s, j) => { p.append(el('button', { class:'lnk', onclick:() => goSeat(s, 2001) }, X.seatName(s, 2001))); if (j < all3.length - 1) p.append(', '); });
  box.append(p);
  const top = X.people.map(pp => ({ pp, n:pp.rs.filter(r => r.won && r.key === k).length })).filter(d => d.n).sort((a, b) => b.n - a.n || a.pp.name.localeCompare(b.pp.name)).slice(0, 15);
  if (top.length) {
    box.append(el('h3', {}, 'Most seats won for this party'));
    const q = el('p', { class:'fine' });
    top.forEach(({ pp, n }, j) => { q.append(el('button', { class:'lnk', onclick:() => { S.person = pp.pid; location.hash = '#candidates'; personPanel('#person-panel-2'); } }, pp.name + ' (' + n + ')')); if (j < top.length - 1) q.append(', '); });
    box.append(q);
  }
}
function flow(sel, a, b) {
  const box = $(sel); box.replaceChildren();
  const m = new Map();
  for (let s = 1; s <= 300; s++) { const ra = X.res.get(a + '|' + s), rb = X.res.get(b + '|' + s); if (!ra || !rb || ra.nowin || rb.nowin) continue; const k = ra.w.key + '>' + rb.w.key; m.set(k, (m.get(k) || 0) + 1); }
  const rows = Array.from(m, ([k, n]) => { const [f, t] = k.split('>'); return { f, t, n }; });
  const order = key => Array.from(d3.rollup(rows, v => d3.sum(v, r => r.n), r => r[key])).sort((x, y) => y[1] - x[1]).map(d => d[0]);
  const from = order('f'), to = order('t');
  const t = el('table', { class:'tbl flow' });
  t.append(el('thead', {}, el('tr', {}, el('th', {}, a + ' ↓  ' + b + ' →'), ...to.map(k => el('th', { class:'c' }, pl(k).split(' (')[0])), el('th', { class:'c' }, 'Total'))));
  const tb = el('tbody');
  for (const f of from) {
    const tr = el('tr', {}, el('td', {}, el('i', { class:'sw', style:'background:' + pc(f) }), pl(f).split(' (')[0]));
    for (const k of to) { const r = rows.find(z => z.f === f && z.t === k); tr.append(el('td', { class:'c' + (f === k ? ' same' : '') }, r ? String(r.n) : '')); }
    tr.append(el('td', { class:'c' }, String(d3.sum(rows.filter(r => r.f === f), r => r.n))));
    tb.append(tr);
  }
  t.append(tb);
  box.append(t);
}

// ---------------- CANDIDATES ----------------
let cPage = 0;
const PAGE = 40;
function candidatesPage() {
  const q = $('#c-q').value.trim().toLowerCase(), party = $('#c-party').value, yr = $('#c-year').value, f = $('#c-filter').value;
  let list = X.people.filter(p =>
    (!q || p.name.toLowerCase().includes(q) || p.rs.some(r => r.name.toLowerCase().includes(q))) &&
    (!party || p.keys.has(party)) &&
    (!yr || (yr === 'all4' ? [...OLD3, 2008].every(y => p.years.has(y)) : yr === 'six' ? p.years.size >= 6 : yr === 'all3' ? OLD3.every(y => p.years.has(y)) : p.years.has(YP(yr)))) &&
    (!f || (f === 'won' ? p.won > 0 : f === 'switch' ? p.switched : p.multi)));
  if (!q) list = list.slice().sort((a, b) => b.won - a.won || b.rs.length - a.rs.length || a.name.localeCompare(b.name));
  $('#c-count').textContent = fmt(list.length) + (list.length === 1 ? ' person' : ' people') + (q || party || yr || f ? ' match' : '') + '.';
  const pages = Math.max(1, Math.ceil(list.length / PAGE)); cPage = Math.min(cPage, pages - 1);
  const slice = list.slice(cPage * PAGE, cPage * PAGE + PAGE);
  const t = $('#c-table'); t.replaceChildren();
  t.append(el('thead', {}, el('tr', {}, el('th', {}, 'Name'), el('th', {}, 'Elections'), el('th', {}, 'Party'), el('th', { class:'n' }, 'Won'))));
  const tb = el('tbody');
  for (const p of slice) {
    tb.append(el('tr', { class:'click' + (p.pid === S.person ? ' on' : ''), onclick:() => { S.person = p.pid; personPanel('#person-panel-2'); candidatesPage(); } },
      el('td', {}, p.name, p.switched ? el('span', { class:'pill sw' }, 'switched') : null),
      el('td', {}, Array.from(p.years).map(YL).join(', ')),
      el('td', {}, ...Array.from(p.keys).map(k => el('span', { style:'white-space:nowrap;margin-right:8px' }, el('i', { class:'sw', style:'background:' + pc(k) }), pl(k).split(' (')[0]))),
      el('td', { class:'n' }, p.won ? String(p.won) : '–')));
  }
  t.append(tb);
  const pg = $('#c-pager'); pg.replaceChildren(
    el('button', { onclick:() => { cPage--; candidatesPage(); } }, '← Previous'),
    el('span', {}, 'Page ' + (cPage + 1) + ' of ' + pages),
    el('button', { onclick:() => { cPage++; candidatesPage(); } }, 'Next →'));
  pg.children[0].disabled = cPage === 0; pg.children[2].disabled = cPage >= pages - 1;
}


// ---------------- AFFIDAVITS (2014–2026) ----------------
let AFF, Y26, y26Page = 0, y26Year = 2026;
const Y26PAGE = 20;
function indexAff() {
  const F = D.aff.fields, m = new Map();
  for (const a of D.aff.rows) { const o = {}; F.forEach((f, k) => o[f] = a[k]); m.set(o.row, o); }
  return m;
}
function affRow(r) {
  const a = AFF.get(r.i), o = { ...(a || {}), noaff:a ? 0 : 1, i:r.i, year:r.year, seat:r.seat, name:r.name, key:r.key, partyLabel:r.party, pid:r.pid, votes:r.votes, won:r.won,
    seatName:X.seatName(r.seat, r.year), dist:X.seatDist(r.seat, r.year) };
  o.nores = !!(X.res.get(r.year + '|' + r.seat) || {}).nowin;
  return o;
}
function yearRows(y) { return X.rows.filter(r => r.year === y).map(affRow); }
const tk = v => v == null ? '—' : v === 0 ? 'Tk 0' : v >= 1e7 ? 'Tk ' + d3.format(',.2f')(v / 1e7) + ' crore' : v >= 1e5 ? 'Tk ' + d3.format(',.1f')(v / 1e5) + ' lakh' : 'Tk ' + fmt(Math.round(v));
const ageOf = (dob, y) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || ''); if (!m || +m[1] < 1910 || +m[1] > 2005) return null; const b = new Date(+m[1], +m[2] - 1, +m[3]), e = new Date(POLL[y] || POLL[2026]); let a = e.getFullYear() - b.getFullYear(); if (e < new Date(e.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const others = r => { const p = r.pid != null ? X.peopleById.get(r.pid) : null; return p ? Array.from(p.years).filter(y => y !== r.year) : []; };
function iBtn(r) { if (r.noaff) return el('span', { class:'i-btn off', title:'No affidavit in the dataset for this candidate' }, 'i'); return el('button', { class:'i-btn', title:'Affidavit details', 'aria-label':'Affidavit details for ' + r.name, onclick:e => { e.stopPropagation(); showAff(r); } }, 'i'); }
function showAff(r) {
  const oth = others(r), p = X.peopleById.get(r.pid), age = ageOf(r.dob, r.year), vb = r.year < 2026;
  const sum3 = (a, b, c) => [a, b, c].every(v => v == null) ? null : (a || 0) + (b || 0) + (c || 0);
  const row = (lab, s, sp, c) => el('tr', {}, el('td', {}, lab), el('td', { class:'n' }, tk(s)), el('td', { class:'n' }, tk(sp)), el('td', { class:'n' }, tk(c)), el('td', { class:'n tot' }, tk(sum3(s, sp, c))));
  const has = (...v) => v.some(x => x != null);
  const facts = [['Gender', r.g || '—'], ['Age on polling day', age != null ? age + (r.dob ? ' (born ' + r.dob + ')' : '') : (r.dob || '—')], ['Education', r.edu || '—'], ['Profession', r.job || '—'],
    ['Yearly income (self)', tk(r.inc)]];
  if (r.inc_c != null) facts.push(['Yearly income (dependents)', tk(r.inc_c)]);
  if (r.father) facts.push(['Father / husband', r.father]);
  if (r.liab != null) facts.push(['Liabilities (loans, debts)', tk(r.liab)]);
  if (r.cp != null || r.cpast != null) facts.push(['Criminal cases', (r.cp ?? '—') + ' pending · ' + (r.cpast ?? '—') + ' in the past']);
  const trs = [row('Movable property', r.mv_s, r.mv_sp, r.mv_c), row('Immovable property', r.im_s, r.im_sp, r.im_c)];
  if (has(r.tri_s, r.tri_sp, r.tri_c)) trs.push(row('Income in tax return', r.tri_s, r.tri_sp, r.tri_c));
  if (has(r.tra_s, r.tra_sp, r.tra_c)) trs.push(row('Assets in tax return', r.tra_s, r.tra_sp, r.tra_c));
  if (has(r.tax_s, r.tax_sp, r.tax_c)) trs.push(row('Income tax paid', r.tax_s, r.tax_sp, r.tax_c));
  $('#aff-body').replaceChildren(...[
    el('p', { class:'kicker' }, 'Affidavit · ' + r.year),
    el('h2', { class:'aff-name' }, r.name),
    el('p', { class:'aff-sub' }, el('i', { class:'sw', style:'background:' + pc(r.key) }), r.partyLabel, ' · ', r.seatName, r.won ? el('span', { class:'pill won' }, 'won') : null, r.votes != null ? ' · ' + fmt(r.votes) + ' votes' : ''),
    el('div', { class:'aff-facts' }, ...facts.map(([k, v]) => el('div', {}, el('span', {}, k), el('b', {}, v)))),
    el('h3', {}, 'Assets, as declared'),
    el('div', { class:'scroll' }, el('table', { class:'tbl aff-tbl' },
      el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', { class:'n' }, 'Self'), el('th', { class:'n' }, 'Spouse'), el('th', { class:'n' }, 'Dependents'), el('th', { class:'n' }, 'Total'))),
      el('tbody', {}, ...trs))),
    oth.length ? el('div', { class:'aff-prev' }, el('b', {}, 'Also ran in: '), oth.map(YL).join(', ') + ' · ' + Array.from(p.keys).map(pl).join(' / ') + (p.won ? ' · won ' + p.won + (p.won === 1 ? ' seat' : ' seats') : ''), ' ',
      el('button', { class:'lnk', onclick:() => { $('#aff').close(); openRecord26(r.pid); } }, 'See full record')) : null,
    el('p', { class:'fine' }, vb ? 'As declared in the nomination affidavit, as compiled by Shujan (Citizens for Good Governance) on votebd.org. Figures are shown as declared and have not been checked.' : 'As declared in the nomination affidavit, from Tabassum & Khan (2026), Mendeley Data, doi:10.17632/kt6rndj2xs.1. Figures are shown as declared and have not been checked.')].filter(Boolean));
  $('#aff').showModal();
}
function openRecord26(pid) {
  S.person = pid;
  if (!location.hash.startsWith('#y2026')) location.hash = '#y2026';
  personPanel('#y26-detail');
  if (window.innerWidth < 1200) $('#y26-detail').scrollIntoView({ behavior:'smooth', block:'start' });
}
const SRC_LINE = {
  2026:'Candidate details: Tabassum, M. M. & Khan, M. A. (2026). Candidate Dataset of 13th Bangladesh National Parliament Election 2026 (Version 1) [Data set]. Mendeley Data. doi:10.17632/kt6rndj2xs.1 · CC BY 4.0. Results: The Daily Star, National Election 2026 results, which gives votes only for the leading candidates.',
  other:'Candidates, affidavits and winners: Shujan (Citizens for Good Governance), votebd.org, compiled from the Election Commission\'s nomination papers and results. votebd.org gives only the winner\'s votes (none for 2014).' };
function y26SetYear(y) {
  y26Year = y; y26Page = 0; Y26 = { rows:yearRows(y) };
  document.querySelectorAll('[data-ayear]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ayear === y ? 'true' : 'false'));
  const E = ELECTIONS.find(e => e.year === y);
  $('#y26-kicker').replaceChildren(E.title + ' · ' + E.date, ...(BACKSLIDE.has(y) ? [' ', bsTag()] : [])); $('#y26-h1').textContent = y + ': who ran, who won';
  $('#y26-src').textContent = y === 2026 ? SRC_LINE[2026] : SRC_LINE.other;
  const dsel = $('#y26-dist'), dv = dsel.value; dsel.replaceChildren(new Option('All districts', ''), ...Array.from(new Set(Y26.rows.map(r => r.dist))).sort().map(d => new Option(d, d))); dsel.value = dv;
  const keys = Array.from(d3.rollup(Y26.rows, v => v.length, r => r.key)).sort((a, b) => b[1] - a[1]).map(d => d[0]);
  const psel = $('#y26-party'), pv = psel.value; psel.replaceChildren(new Option('Any party', ''), ...keys.map(k => new Option(pl(k) + ' (' + Y26.rows.filter(r => r.key === k).length + ')', k))); psel.value = keys.includes(pv) ? pv : '';
  const fo = $('#y26-show').options[3]; fo.hidden = fo.disabled = !Y26.rows.some(r => r.g); if (fo.disabled && $('#y26-show').value === 'f') $('#y26-show').value = '';
  const linked = Y26.rows.filter(r => others(r).length).length, women = Y26.rows.filter(r => r.g === 'Female').length, withAff = Y26.rows.filter(r => !r.noaff).length;
  $('#y26-lede').replaceChildren(...[el('b', {}, fmt(Y26.rows.length)), ' candidates across all 300 constituencies, with each seat\'s winner and what ', el('b', {}, fmt(withAff)), ' of them declared in their nomination affidavit. ', el('b', {}, fmt(linked)), ' also ran in another election between 1991 and 2026' + (women ? ', and ' : '.'), women ? el('b', {}, String(women)) : null, women ? ' are women.' : null].filter(Boolean));
  y26Render();
}
function y26Init() {
  let deb; $('#y26-q').addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { y26Page = 0; y26Render(); }, 150); });
  for (const id of ['#y26-dist', '#y26-party', '#y26-show']) $(id).addEventListener('change', () => { y26Page = 0; y26Render(); });
  document.querySelectorAll('[data-ayear]').forEach(b => b.addEventListener('click', () => y26SetYear(+b.dataset.ayear)));
  y26SetYear(2026);
}
function y26Render() {
  const q = $('#y26-q').value.trim().toLowerCase(), dist = $('#y26-dist').value, party = $('#y26-party').value, show = $('#y26-show').value;
  const list = Y26.rows.filter(r => (!q || r.name.toLowerCase().includes(q) || r.seatName.toLowerCase().includes(q)) && (!dist || r.dist === dist) && (!party || r.key === party) &&
    (!show || (show === 'prev' ? others(r).length : show === 'new' ? !others(r).length : r.g === 'Female')));
  const seats = d3.groups(list, r => r.seat);
  $('#y26-count').textContent = fmt(list.length) + (list.length === 1 ? ' candidate' : ' candidates') + ' in ' + seats.length + (seats.length === 1 ? ' constituency' : ' constituencies') + '.';
  const pages = Math.max(1, Math.ceil(seats.length / Y26PAGE)); y26Page = Math.min(y26Page, pages - 1);
  const box = $('#y26-list'); box.replaceChildren();
  for (const [seat, rs] of seats.slice(y26Page * Y26PAGE, y26Page * Y26PAGE + Y26PAGE)) {
    const card = el('div', { class:'seat-card' }, el('div', { class:'seat-head' }, el('b', {}, rs[0].seatName), el('span', {}, rs[0].dist + ' district · ' + Y26.rows.filter(r => r.seat === seat).length + ' candidates' + (rs[0].nores ? ' · no result declared' : ''))));
    const ul = el('ul', { class:'c26' });
    for (const r of rs) {
      const oth = others(r);
      ul.append(el('li', {},
        el('span', { class:'c26-bar', style:'background:' + pc(r.key) }),
        el('div', { class:'c26-main' }, el('div', { class:'c26-name' }, el('span', {}, r.name), iBtn(r), r.won ? el('span', { class:'pill won' }, 'won') : null), el('div', { class:'c26-party' }, r.partyLabel)),
        el('div', { class:'c26-votes' }, r.votes != null ? fmt(r.votes) : '—'),
        oth.length ? el('button', { class:'pill prev', title:'Also ran in ' + oth.map(YL).join(', '), onclick:() => openRecord26(r.pid) }, 'Also ' + oth.map(YL).join(', ')) : null));
    }
    card.append(ul); box.append(card);
  }
  if (!seats.length) box.append(el('p', { class:'empty' }, 'No candidates match.'));
  const pg = $('#y26-pager'); pg.replaceChildren(
    el('button', { onclick:() => { y26Page--; y26Render(); $('#y26-list').scrollIntoView({ block:'start' }); } }, '← Previous'),
    el('span', {}, 'Page ' + (y26Page + 1) + ' of ' + pages),
    el('button', { onclick:() => { y26Page++; y26Render(); $('#y26-list').scrollIntoView({ block:'start' }); } }, 'Next →'));
  pg.children[0].disabled = y26Page === 0; pg.children[2].disabled = y26Page >= pages - 1;
}

// ---------------- HOME ----------------
const ELECTIONS = [
  { year:1991, title:'5th Jatiya Sangsad', date:'27 February 1991', note:'First election under a neutral caretaker government after the fall of Ershad.' },
  { year:FEB, title:'6th Jatiya Sangsad', date:'15 February 1996', note:'Held under the BNP government and boycotted by all the major opposition parties; the BNP took every seat that was filled, 18 were left vacant, and the parliament sat for less than two weeks. Winners only.' },
  { year:1996, title:'7th Jatiya Sangsad', date:'12 June 1996', note:'Held after the short-lived 6th parliament was dissolved; first election under the constitutional caretaker system.' },
  { year:2001, title:'8th Jatiya Sangsad', date:'1 October 2001', note:'BNP-led four-party alliance won a two-thirds majority.' },
  { year:2008, title:'9th Jatiya Sangsad', date:'29 December 2008', note:'Held after two years of emergency rule, on newly redrawn constituencies; the Awami League-led grand alliance won a landslide.' },
  { year:2014, title:'10th Jatiya Sangsad', date:'5 January 2014', note:'First election after the Fifteenth Amendment (2011) abolished the caretaker system; boycotted by the BNP-led alliance; 153 of the 300 seats were won unopposed. Results from votebd.org.' },
  { year:2018, title:'11th Jatiya Sangsad', date:'30 December 2018', note:'The BNP took part in an alliance; the Awami League-led alliance won almost every seat amid widespread reports of irregularities. Results from votebd.org.' },
  { year:2024, title:'12th Jatiya Sangsad', date:'7 January 2024', note:'Boycotted by the BNP; many Awami League figures ran as independents. Results from votebd.org.' },
  { year:2026, title:'13th Jatiya Sangsad', date:'12 February 2026', note:'First election after the 2024 uprising, held alongside a referendum; the BNP won a two-thirds majority. Results as published by The Daily Star.' },
];
function hemicycle(svgEl, sm) {
  // 300 seats on 8 concentric arcs, coloured left to right by party (largest first)
  const W = 300, H = 160, R = 148, r0 = 58, rows = 8, cx = W / 2, cy = H - 6;
  const radii = d3.range(rows).map(i => r0 + (R - r0) * i / (rows - 1));
  const tot = d3.sum(radii);
  let counts = radii.map(r => Math.round(300 * r / tot)); counts[rows - 1] += 300 - d3.sum(counts);
  const pts = [];
  radii.forEach((r, i) => { const n = counts[i]; for (let k = 0; k < n; k++) { const a = Math.PI * (1 - k / (n - 1)); pts.push({ x:cx + r * Math.cos(a), y:cy - r * Math.sin(a), a }); } });
  pts.sort((p, q) => q.a - p.a);
  const cols = sm.filter(r => r.seats).flatMap(r => Array(r.seats).fill(pc(r.key)));
  const svg = d3.select(svgEl).attr('viewBox', `0 0 ${W} ${H}`);
  svg.selectAll('circle').data(pts).join('circle').attr('cx', d => d.x).attr('cy', d => d.y).attr('r', 3.6).style('fill', (d, i) => cols[i] || 'var(--line)');
}
function homePage() {
  const box = $('#election-cards'); box.replaceChildren();
  for (const e of ELECTIONS) {
    const sm = X.summary.filter(r => r.year === e.year).sort((a, b) => b.seats - a.seats);
    const cands = d3.sum(sm, r => r.cands), won = sm.filter(r => r.seats > 0);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'hemi'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Seats won: ' + won.map(r => pl(r.key) + ' ' + r.seats).join(', '));
    hemicycle(svg, sm);
    box.append(el('a', { class:'tl-item' + (BACKSLIDE.has(e.year) ? ' bs' : '') + (e.year === FEB ? ' feb' : ''), href:'#map/' + YH(e.year) },
      el('span', { class:'tl-dot' }),
      el('div', { class:'tl-when' }, el('span', { class:'tl-year' }, e.year === FEB ? 'Feb 1996' : e.year === 1996 ? 'Jun 1996' : String(e.year)), el('span', { class:'tl-date' }, e.date)),
      el('b', { class:'tl-title' }, e.title),
      BACKSLIDE.has(e.year) ? el('div', {}, bsTag()) : null,
      svg,
      el('div', { class:'tl-winner' }, el('i', { class:'sw', style:'background:' + pc(sm[0].key) }), el('b', {}, pl(sm[0].key)), ' ' + sm[0].seats + ' seats'),
      el('div', { class:'tl-parties' }, ...won.slice(1, 4).map(r => el('span', {}, el('i', { class:'sw', style:'background:' + pc(r.key) }), pl(r.key).split(' (')[0] + ' ' + r.seats))),
      el('p', { class:'tl-note' }, e.note),
      el('div', { class:'tl-foot' }, e.year === FEB ? el('span', {}, 'Winners only') : el('span', {}, el('b', {}, fmt(cands)), ' candidates'), el('span', { class:'tl-go' }, 'Open map →'))));
  }
  // stats band
  const people = X.people.length, cand = X.rows.length, multi = X.people.filter(p => p.years.size > 1).length, sw = X.people.filter(p => p.switched).length;
  $('#home-stats').replaceChildren(...[[String(YEARS.length), 'national elections'], ['300', 'constituencies'], [fmt(people), 'candidates'], [fmt(cand), 'results'], [fmt(multi), 'ran more than once'], [fmt(sw), 'changed party']]
    .map(([n, l]) => el('div', { class:'stat' }, el('b', {}, n), el('span', {}, l))));
  // hero map + floating chips
  const hy = 2026, hg = D.geo08;
  const draw = (sel, y, g, W, H) => {
    const s = d3.select(sel), pr = d3.geoMercator().fitSize([W, H], g), pa = d3.geoPath(pr);
    s.attr('viewBox', `0 0 ${W} ${H}`).selectAll('path').data(g.features, f => y + '|' + f.properties.s).join('path').attr('d', pa)
      .style('fill', f => { const r = X.res.get(y + '|' + f.properties.s); return r ? pc(r.w.key) : 'var(--line)'; }).style('stroke', '#fff').style('stroke-width', 0.4);
  };
  draw('#hero-map', hy, hg, 360, 440);
  draw('#bento-map', 1996, D.geo, 260, 320);
  const top = X.summary.filter(r => r.year === hy).sort((a, b) => b.seats - a.seats);
  $('#hero-chip-1').replaceChildren(el('span', { class:'fc-k' }, hy + ' result'), ...top.slice(0, 3).map(r => el('div', { class:'fc-row' }, el('i', { class:'sw', style:'background:' + pc(r.key) }), pl(r.key).split(' (')[0], el('b', {}, String(r.seats)))));
  const mps = X.rows.filter(r => r.year === 2026 && r.won), fresh = mps.filter(r => { const p = X.peopleById.get(r.pid); return p && !Array.from(p.years).some(y => y < 2026); }).length;
  $('#hero-chip-2').replaceChildren(el('span', { class:'fc-k' }, 'New faces in 2026'), el('div', { class:'fc-big' }, fresh + ' of ' + mps.length), el('span', { class:'fc-sub' }, 'winners who never ran in 1991–2024'));
  // sparkline of the two big parties' seats
  const sp = d3.select('#bento-spark'), W = 260, H = 90, x = d3.scalePoint().domain(YEARS).range([8, W - 8]), y = d3.scaleLinear().domain([0, 240]).range([H - 8, 8]);
  sp.attr('viewBox', `0 0 ${W} ${H}`).selectAll('*').remove();
  for (const k of ['AL', 'BNP']) {
    const pts = YEARS.map(yr => [x(yr), y((X.summary.find(r => r.key === k && r.year === yr) || { seats:0 }).seats)]);
    sp.append('path').attr('d', d3.line().curve(d3.curveMonotoneX)(pts)).style('fill', 'none').style('stroke', pc(k)).style('stroke-width', 3).style('stroke-linecap', 'round');
    pts.forEach(p => sp.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', 3.5).style('fill', '#fff').style('stroke', pc(k)).style('stroke-width', 2));
  }
}
// ---------------- routing & setup ----------------
// Page switching never depends on the data: the tabs work even if the results fail to load.
function route() {
  const raw = (location.hash || '#home').slice(1).split('/');
  const page = raw[0];
  const known = ['home', 'map', 'parties', 'candidates', 'y2026', 'about', 'author'];
  const p = known.includes(page) ? page : 'home';
  document.querySelectorAll('.page').forEach(s => s.hidden = s.dataset.page !== p);
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.scrollTo(0, 0);
  if (!X) return;                       // data still loading (or failed): the page shows its own message
  if (p === 'map' && raw[1] && YEARS.includes(YP(raw[1]))) {
    if (era(YP(raw[1])) !== era(S.year)) S.seat = null;
    S.year = YP(raw[1]);
    document.querySelectorAll('[data-year]').forEach(b => b.setAttribute('aria-pressed', YP(b.dataset.year) === S.year ? 'true' : 'false'));
  }
  try {
    if (p === 'home') homePage();
    if (p === 'map') { drawMap(); seatPanel(); }
    if (p === 'parties') partyPage();
    if (p === 'candidates') { candidatesPage(); personPanel('#person-panel-2'); }
    if (p === 'y2026') { if (raw[1] && AFF_YEARS.includes(+raw[1]) && +raw[1] !== y26Year) y26SetYear(+raw[1]); else y26Render(); if (!$('#y26-detail').childElementCount) $('#y26-detail').append(el('h2', { class:'card-title' }, 'Candidate record'), el('p', { class:'empty' }, 'Click "Also …" beside a name to see that person\'s results in every election, or the i button for their affidavit.')); }
  } catch (e) { showError('Something went wrong drawing this page (' + e.message + ').'); console.error(e); }
}

function showError(msg) {
  let b = $('#site-error');
  if (!b) { b = el('div', { id:'site-error', class:'site-error', role:'alert' }); document.querySelector('main').prepend(b); }
  b.textContent = msg;
  const l = $('#lede'); if (l) l.textContent = msg;
}

function safe(fn) { try { fn(); } catch (e) { console.error(e); } }

async function start() {
  // 1. navigation first, so every link works no matter what happens next
  window.addEventListener('hashchange', route);
  route();
  safe(() => document.querySelectorAll('.toc a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.to).scrollIntoView({ behavior:'smooth', block:'start' }); })));
  // 2. settings that don't need data
  safe(() => { for (const a of document.querySelectorAll('#fb-link,#fb-link-foot,#fb-link-home')) a.href = FACEBOOK_URL; });
  safe(() => { $('#yr').textContent = new Date().getFullYear(); $('#cite-year').textContent = new Date().getFullYear(); $('#cite-url').textContent = SITE_URL || location.origin + location.pathname; });
  safe(() => { const im = new Image(); im.onload = () => document.querySelectorAll('.avatar').forEach(a => { a.style.backgroundImage = 'url(' + AUTHOR_PHOTO + ')'; a.textContent = ''; }); im.src = AUTHOR_PHOTO; });
  safe(() => $('#contact-list').replaceChildren(...CONTACTS.filter(([, u]) => u).map(([lab, u]) => el('li', {}, el('a', { class:'contact-btn', href:u, target:u.startsWith('mailto:') ? null : '_blank', rel:'noopener' }, el('span', { class:'c-lab' }, lab), el('span', { class:'c-val' }, u.startsWith('mailto:') ? u.slice(7) : '@' + u.replace(/\/$/, '').split('/').pop().replace(/-\d+[a-z0-9]*$/, '')))))));
  // 3. data
  if (!window.d3) return showError('The chart library (d3.min.js) did not load. Make sure d3.min.js was uploaded in the same folder as index.html.');
  if (!window.__EIB) return showError('The results file (data.js) is missing. Upload the whole folder, with data.js next to index.html.');
  if (!('DecompressionStream' in window)) return showError('This browser is too old to open the results. Please use a recent Chrome, Edge, Firefox or Safari.');
  try { D = await load(); X = index(D); AFF = indexAff(); }
  catch (e) { console.error(e); return showError('Sorry, the results could not be loaded (' + e.message + ').'); }

  const top = YEARS.map(y => X.summary.filter(r => r.year === y).sort((a, b) => b.seats - a.seats)[0]);
  $('#lede').replaceChildren(...top.flatMap((r, k) => [el('b', {}, pl(r.key)), ' won ' + r.seats + ' of 300 seats in ' + YL(r.year) + (k < top.length - 2 ? ', ' : k === top.length - 2 ? ' and ' : '. ')]), 'Click a constituency to see every candidate who ran there, then click a name for that person\'s full record.');
  const opts = X.partyOrder.map(k => new Option(pl(k), k));
  $('#party').replaceChildren(...opts.map(o => o.cloneNode(true))); $('#party').value = S.party;
  $('#party2').replaceChildren(...opts.map(o => o.cloneNode(true))); $('#party2').value = S.party2;
  $('#c-party').append(...opts.map(o => o.cloneNode(true)));
  const dl = $('#find-list');
  for (let s = 1; s <= 300; s++) dl.append(new Option('Seat ' + s + ' (1991–2001): ' + X.seatName(s, 2001)));
  for (let s = 1; s <= 300; s++) dl.append(new Option('Seat ' + s + ' (2008–2026): ' + X.seatName(s, 2008)));
  for (const p of X.people) dl.append(new Option(p.name + ' — ' + Array.from(p.years).map(YL).join(', ') + ' #' + p.pid));

  document.querySelectorAll('[data-year]').forEach(b => b.addEventListener('click', () => setYear(YP(b.dataset.year))));
  $('#mode').addEventListener('change', e => { S.mode = e.target.value; $('#party-ctl').hidden = S.mode !== 'party'; colorMap(); });
  $('#party').addEventListener('change', e => { S.party = e.target.value; colorMap(); });
  $('#party2').addEventListener('change', e => { S.party2 = e.target.value; partyProfile(); });
  $('#find').addEventListener('change', e => {
    const v = e.target.value.trim(), mp = v.match(/#(\d+)$/), ms = v.match(/^Seat (\d+) \((1991–2001|2008–2026)\):/);
    if (mp) { const p = X.peopleById.get(+mp[1]); if (!p) return; S.person = p.pid; personPanel('#person-panel'); goSeat(p.last.seat, p.last.year); }
    else if (ms) goSeat(+ms[1], ms[2] === '2008–2026' ? (NEWB(S.year) ? S.year : 2026) : (NEWB(S.year) ? 2001 : S.year));
    else return;
    e.target.value = '';
  });
  let deb; $('#c-q').addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { cPage = 0; candidatesPage(); }, 150); });
  for (const id of ['#c-party', '#c-year', '#c-filter']) $(id).addEventListener('change', () => { cPage = 0; candidatesPage(); });
  $('#home-search').addEventListener('submit', e => { e.preventDefault(); $('#c-q').value = $('#home-q').value; cPage = 0; location.hash = '#candidates'; });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const p = (location.hash || '#home').slice(1).split('/')[0]; if (p === 'map') drawMap(); if (p === 'home' || p === '') homePage(); if (p === 'parties') { seatsChart(); shareChart(); } }, 150); });
  y26Init();
  if (window.innerWidth < 760) document.querySelectorAll('.key-box').forEach(d => d.open = false);
  personPanel('#person-panel');
  route();                              // draw whichever page is open, now that data is here
}
start();
})();
