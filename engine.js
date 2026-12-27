
'use strict';

/* THE HALF-WAY HOUSE OF AETHRON
   Data is a dependency, not a constant. The House reads archive/ over the
   network. If the server is down it falls back to the static manifest,
   then to the hardcoded seed -- the House always has a pulse. */

var SEED = [];
var entries = [];
var source = 'seed';
var cycle = 1;

var EGO_KEY = 'aethronhome_ego_v2';
var claimed = {};
var ego = 100;
try { ego = parseInt(localStorage.getItem(EGO_KEY), 10); } catch (e) { ego = 100; }
if (isNaN(ego) || ego < 0) ego = 100;

var step = 0, busy = false;

function el(id) { return document.getElementById(id); }
function ord(e) {
  var v = e && e.order;
  return (v === undefined || v === null || isNaN(Number(v))) ? 99 : Number(v);
}

function of(t) {
  var list = entries.filter(function (e) { return e.type === t; });
  if (t === 'rite') list.sort(function (a, b) { return ord(a) - ord(b); });
  return list;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/* ---- RENDER --------------------------------------------------------- */

function renderFacilities() {
  var host = el('facs'); if (!host) return;
  var f = of('facility');
  if (!f.length) { host.innerHTML = '<div class="empty">No facilities. The House is dark.</div>'; return; }
  host.innerHTML = f.map(function (x, i) {
    return '<div class="fac' + (claimed[x.id] ? ' claimed' : '') + '" data-fac="' + esc(x.id) + '">' +
      '<span class="mark">' + esc(x.mark || '\u2739') + '</span>' +
      '<div class="name">' + esc(x.title) + '</div>' +
      '<div class="note">' + esc(x.body) + '</div>' +
      '<div class="stamp">CLAIMED</div></div>';
  }).join('');
}

function renderComis() {
  var host = el('comis'); if (!host) return;
  var c = of('comis');
  host.innerHTML = c.map(function (x) {
    return '<div class="comi"><div class="face">' + esc(x.mark || '\u25c8') + '</div>' +
      '<div class="n">' + esc(x.title) + '</div>' +
      '<div class="o">' + esc(x.body) + '</div></div>';
  }).join('');
}

function renderWall() {
  var host = el('wall'); if (!host) return;
  var j = of('joke');
  if (!j.length) { host.innerHTML = '<div class="empty">Nothing yet. Be the inflow.</div>'; return; }
  host.innerHTML = j.map(function (x) {
    return '<div class="wcard"><div class="wmark">' + esc(x.mark || '\u25c8') + '</div>' +
      '<div class="wt">' + esc(x.title) + '</div>' +
      '<div class="wb">' + esc(x.body) + '</div>' +
      '<div class="wc">CYCLE ' + esc(String(x.cycle == null ? 1 : x.cycle)) +
      (x.ingested ? ' \u00b7 ' + esc(x.ingested.replace('T', ' ')) : '') + '</div></div>';
  }).join('');
}

function renderRite() {
  var r = of('rite');
  if (!r.length) return;
  var cur = r[Math.min(step, r.length - 1)];
  var s = el('stage'), f = el('flavor'), g = el('glyphs');
  if (s) s.textContent = cur.title;
  if (f) f.textContent = cur.body;
  if (g) g.textContent = (cur.mark || '') + ' \u2726 ' + (cur.mark || '');
  var go = el('go');
  if (go) {
    go.textContent = step >= r.length - 1 ? 'Return Home' : 'Perform';
    go.disabled = busy;
  }
}

function renderStats() {
  var host = el('stats'); if (!host) return;
  var s = el('statline');
  var j = of('joke').length, c = of('comis').length, fa = of('facility').length;
  if (s) s.textContent = 'PIPE: ' + source.toUpperCase() + ' \u00b7 ' + entries.length +
    ' ENTRIES \u00b7 CYCLE ' + cycle;
  host.innerHTML =
    '<div class="st"><b>' + fa + '</b><span>facilities</span></div>' +
    '<div class="st"><b>' + c + '</b><span>comis</span></div>' +
    '<div class="st"><b>' + j + '</b><span>jokes held</span></div>' +
    '<div class="st"><b>' + of('rite').length + '</b><span>rite stages</span></div>';

  var note = el('pipenotice');
  var live = (source === 'live');
  if (note) {
    if (live) {
      note.innerHTML = 'The House is <b>open</b>. Bring the next one and it will be held.';
    } else if (source === 'static') {
      note.innerHTML = 'The House is a <b>mirror</b> right now. Everything here is real and readable, ' +
        'but the mouth is shut &mdash; this copy has no server behind it. ' +
        'To feed it, run <code>python house_server.py</code> on the machine that holds the archive.';
    } else {
      note.innerHTML = 'The archive could not be reached. Showing the <b>sealed seed</b> &mdash; ' +
        'the original four facilities, six Comis, and the rite, hardcoded as a last resort.';
    }
  }
  var form = el('ingest');
  if (form) {
    var btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = !live;
    var msg = el('ingestmsg');
    if (msg && !live) msg.textContent = 'No server. Nothing can be held here.';
  }
}

function paint() {
  renderFacilities(); renderComis(); renderWall(); renderRite(); renderStats();
  var bar = el('egobar'), val = el('egov');
  if (bar) bar.style.width = Math.max(0, Math.min(100, ego)) + '%';
  if (val) val.textContent = Math.max(0, Math.round(ego)) + '%';
}

/* ---- RITE ----------------------------------------------------------- */

function advance() {
  if (busy) return;
  var r = of('rite'); if (!r.length) return;
  if (step >= r.length - 1) { step = 0; ego = 100; claimed = {}; save(); paint(); return; }
  var cur = r[step];
  busy = true;
  ego = Math.max(0, ego - (Number(cur.ego) || 0));
  save(); step++; paint();
  pushVel = Math.max(pushVel, Number(cur.push) / 30 || 1);
  setTimeout(function () { busy = false; paint(); }, 700);
}

function save() { try { localStorage.setItem(EGO_KEY, String(ego)); } catch (e) {} }

function claim(id) {
  if (claimed[id]) return;
  claimed[id] = true;
  ego = Math.max(0, ego - 6);
  save(); paint(); pushVel = 3.2;
}

/* ---- EVENTS --------------------------------------------------------- */

document.addEventListener('click', function (e) {
  var fac = e.target.closest('.fac');
  if (fac) { claim(fac.dataset.fac); return; }
  var btn = e.target.closest('button');
  if (!btn) return;
  var a = btn.dataset.act;
  if (a === 'advance') advance();
  if (a === 'reset') { step = 0; ego = 100; claimed = {}; save(); paint(); }
});

var ingestForm = el('ingest');
if (ingestForm) {
  ingestForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var out = el('ingestmsg');
    var payload = {
      title: (el('i-title').value || '').trim(),
      body: (el('i-body').value || '').trim(),
      type: el('i-type').value,
      mark: (el('i-mark').value || '\u25c8').trim()
    };
    if (!payload.title || !payload.body) {
      if (out) out.textContent = 'A joke needs both a name and a wound.';
      return;
    }
    fetch('api/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        adopt(d.entries, 'live', d.entry.cycle);
        paint();
        if (out) out.textContent = 'HELD. Cycle ' + d.entry.cycle + '. It is in the archive now.';
        el('ingest').reset();
        pushVel = 4.5;
      } else {
        if (out) out.textContent = 'REFUSED: ' + ((d && d.error) || 'unknown');
      }
    }).catch(function (err) {
      if (out) out.textContent = 'The pipe is closed. Serve the House with house_server.py.';
    });
  });
}

/* ---- VEIL ----------------------------------------------------------- */

var cv = document.getElementById('veil');
var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
var motes = [], W = 0, H = 0, pushVel = 0;

function size() {
  W = window.innerWidth; H = window.innerHeight;
  if (cv) { cv.width = W; cv.height = H; }
}
function seedMotes() {
  motes = [];
  var n = Math.min(90, Math.floor(W / 16));
  for (var i = 0; i < n; i++) {
    motes.push({ x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.6 + 0.3, v: Math.random() * 0.35 + 0.06, d: Math.random() * 0.5 + 0.1 });
  }
}
function frame() {
  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    pushVel *= 0.94;
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.y += m.v + pushVel; m.x += m.d;
      if (m.y > H + 4) { m.y = -4; m.x = Math.random() * W; }
      if (m.x > W + 4) m.x = -4;
      var a = 0.16 + Math.min(0.55, pushVel * 0.18);
      ctx.fillStyle = 'rgba(212,175,55,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.2832); ctx.fill();
    }
  }
  requestAnimationFrame(frame);
}
if (cv) {
  size(); seedMotes(); frame();
  window.addEventListener('resize', function () { size(); seedMotes(); });
}

/* ---- LOAD: the dependency ------------------------------------------- */

function adopt(list, src, cyc) {
  if (!list || !list.length) return;
  entries = list; source = src || 'live';
  var n = Number(cyc);
  cycle = isNaN(n) || n < 1 ? Math.max.apply(null, list.map(function (e) { return Number(e.cycle) || 1; })) : n;
}

fetch('api/archive').then(function (r) {
  if (!r.ok) throw new Error('no api');
  return r.json();
}).then(function (d) {
  adopt(d.entries, 'live', d.cycle);
  paint();
}).catch(function () {
  return fetch('archive/index.json').then(function (r) { return r.json(); })
    .then(function (d) { adopt(d.entries, 'static'); paint(); })
    .catch(function () { paint(); });
});
