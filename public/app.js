/* Midnight in Blackwood — client */
(() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const C = 40;
  const NS = 'http://www.w3.org/2000/svg';
  const socket = io({ transports: ['websocket', 'polling'] });

  let S = null;            // latest state
  let myId = null, roomCode = null;
  let clockOffset = 0;
  let boardBuilt = false;
  const animating = new Set();
  const shownPos = {};     // playerId -> {px, py}
  let diceAnimating = false;
  let lastTurnNum = null, shownWinRound = null, chatList = [], notesLoaded = false;

  // ----------------------------------------------------------- session
  const sessKey = c => 'bw-s-' + c, localKey = c => 'bw-l-' + c;
  function saveToken(code, token) { try { sessionStorage.setItem(sessKey(code), token); localStorage.setItem(localKey(code), token); } catch (e) { } }
  function getTokens(code) { try { return { sess: sessionStorage.getItem(sessKey(code)), local: localStorage.getItem(localKey(code)) }; } catch (e) { return {}; } }

  function urlRoom() { const m = location.search.match(/[?&]room=([A-Za-z]{4})/); return m ? m[1].toUpperCase() : null; }
  const inviteUrl = code => `${location.origin}${location.pathname.replace(/index\.html$/, '')}?room=${code}`;

  // ----------------------------------------------------------- sound
  let actx = null, soundOn = (localStorage.getItem('bw-sound') ?? '1') === '1';
  function ac() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
  document.addEventListener('pointerdown', ac, { once: true });
  document.addEventListener('keydown', ac, { once: true });
  function tone(f, dur, type = 'sine', vol = .2, when = 0, slideTo) {
    const a = ac(); if (!a || !soundOn) return;
    const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, freq, vol = .25, when = 0) {
    const a = ac(); if (!a || !soundOn) return;
    const t = a.currentTime + when, len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.2; g.gain.value = vol;
    src.buffer = buf; src.connect(bp).connect(g).connect(a.destination); src.start(t);
  }
  const SFX = {
    dice() { let t = 0; for (let i = 0; i < 9; i++) { noise(.05, 1800 + Math.random() * 1500, .35, t); t += .07 + Math.random() * .05; } noise(.12, 700, .6, t + .05); tone(140, .15, 'triangle', .3, t + .05); },
    step() { tone(520, .07, 'triangle', .12, 0, 300); },
    ok() { tone(660, .12, 'sine', .15); tone(990, .2, 'sine', .15, .1); },
    err() { tone(240, .14, 'square', .06); tone(180, .2, 'square', .06, .13); },
    turn() { [880, 1320, 1760].forEach((f, i) => tone(f, 1.1 - i * .2, 'sine', .12 / (i + 1))); },
    guess() { [523, 659, 784].forEach((f, i) => tone(f, .3, 'triangle', .12, i * .08)); },
    enter() { tone(392, .15, 'triangle', .15); tone(523, .25, 'triangle', .15, .12); },
    win() {
      tone(98, .5, 'sine', .4); noise(.4, 200, .4);
      [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .7, 'triangle', .14, .15 + i * .11));
      [523, 659, 784].forEach(f => tone(f, 1.6, 'sine', .1, .95));
      for (let i = 0; i < 12; i++) tone(2000 + Math.random() * 2500, .25, 'sine', .04, 1 + i * .08);
    },
  };
  function setSoundBtn() { $('#soundBtn').textContent = soundOn ? '🔊 Sound' : '🔇 Muted'; }
  $('#soundBtn').onclick = () => { soundOn = !soundOn; localStorage.setItem('bw-sound', soundOn ? '1' : '0'); setSoundBtn(); if (soundOn) SFX.ok(); };
  setSoundBtn();

  // ----------------------------------------------------------- toast
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

  function copyInvite() {
    const url = inviteUrl(roomCode);
    const done = () => toast('Invite link copied! Send it to your friend.');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
    function fallback() { const i = $('#inviteLink'); i.value = url; i.select(); try { document.execCommand('copy'); done(); } catch (e) { toast(url); } }
  }
  document.querySelectorAll('.copy-invite').forEach(b => (b.onclick = copyInvite));

  // ----------------------------------------------------------- screens
  function show(id) { ['home', 'lobby', 'game'].forEach(s => $('#' + s).classList.toggle('hidden', s !== id)); }
  const homeMsg = m => ($('#homeMsg').textContent = m || '');

  function afterJoin(res) {
    if (!res || !res.ok) return homeMsg(res && res.message ? res.message : 'Something went wrong. Try again.');
    myId = res.playerId; roomCode = res.code; saveToken(res.code, res.token);
    if (urlRoom() !== res.code) history.replaceState(null, '', '?room=' + res.code);
  }
  $('#createBtn').onclick = () => { ac(); socket.emit('create', { name: $('#createName').value, maxPlayers: $('#createCount').value }, afterJoin); };
  $('#joinBtn').onclick = () => { ac(); socket.emit('join', { code: $('#joinCode').value.trim(), name: $('#joinName').value }, afterJoin); };
  $('#inviteBtn').onclick = () => { ac(); socket.emit('join', { code: urlRoom(), name: $('#inviteName').value }, afterJoin); };
  [['#createName', '#createBtn'], ['#joinName', '#joinBtn'], ['#joinCode', '#joinBtn'], ['#inviteName', '#inviteBtn']].forEach(([i, b]) =>
    $(i).addEventListener('keydown', e => { if (e.key === 'Enter') $(b).click(); }));
  $('#startBtn').onclick = () => socket.emit('start', null, r => { if (r && !r.ok) $('#lobbyMsg').textContent = r.message; });

  function tryResume() {
    const code = urlRoom();
    if (!code) { show('home'); return; }
    const tk = getTokens(code);
    const fallbackInvite = () => {
      socket.emit('peek', { code }, r => {
        show('home');
        $('#homeChoices').classList.add('hidden'); $('#inviteJoin').classList.remove('hidden');
        $('#inviteCode').textContent = code;
        if (!r || !r.ok) { $('#inviteInfo').textContent = 'This room was not found. Ask for a new link.'; $('#inviteBtn').disabled = true; return; }
        $('#inviteInfo').textContent = r.phase === 'lobby'
          ? `${r.players.length} of ${r.maxPlayers} players are here: ${r.players.join(', ')}.`
          : `The game has started. If you were playing, type the same name to get your pawn back.`;
        setTimeout(() => $('#inviteName').focus(), 50);
      });
    };
    const attempt = (token, next, soft) => token ? socket.emit('resume', { code, token, soft }, r => { if (r && r.ok) afterJoin({ ...r, token }); else next(); }) : next();
    attempt(tk.sess, () => attempt(tk.local && tk.local !== tk.sess ? tk.local : null, fallbackInvite, true));
  }
  let connectedOnce = false;
  socket.on('connect', () => {
    if (!connectedOnce) { connectedOnce = true; tryResume(); return; }
    if (roomCode) { const tk = getTokens(roomCode); socket.emit('resume', { code: roomCode, token: tk.sess || tk.local }, () => { }); }
  });
  socket.on('disconnect', () => toast('Connection lost… reconnecting'));

  // ----------------------------------------------------------- board
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  function buildBoard() {
    const svg = $('#board');
    svg.setAttribute('viewBox', `0 0 ${BOARD.W * C} ${BOARD.H * C}`);
    svg.innerHTML = `<defs>
      <radialGradient id="lampG"><stop offset="0" stop-color="#ffd36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
      <linearGradient id="ground" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e2a22"/><stop offset="1" stop-color="#0a1f2e"/></linearGradient>
      <pattern id="cobble" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#ffffff08"/><circle cx="8" cy="7" r="1" fill="#ffffff06"/></pattern>
      </defs>`;
    el('rect', { width: BOARD.W * C, height: BOARD.H * C, rx: 14, fill: 'url(#ground)' }, svg);
    const tiles = el('g', {}, svg);
    const doorCells = new Set(BOARD.DOORS.map(d => d.x + ',' + d.y));
    for (let y = 0; y < BOARD.H; y++) for (let x = 0; x < BOARD.W; x++) {
      const ch = BOARD.MAP[y][x];
      if (ch === '.') {
        const cls = 'tile' + (doorCells.has(x + ',' + y) ? ' door' : ((x + y) % 2 ? ' alt' : ''));
        el('rect', { x: x * C + 2, y: y * C + 2, width: C - 4, height: C - 4, rx: 6, class: cls }, tiles);
        el('rect', { x: x * C + 2, y: y * C + 2, width: C - 4, height: C - 4, rx: 6, fill: 'url(#cobble)' }, tiles);
      } else if (ch === '#') {
        const g = el('g', {}, tiles);
        el('rect', { x: x * C + 1, y: y * C + 1, width: C - 2, height: C - 2, rx: 9, fill: '#123d24', stroke: '#071a0f', 'stroke-width': 2 }, g);
        [[12, 14, 10], [26, 13, 9], [19, 26, 11], [29, 27, 7]].forEach(([cx, cy, r]) => el('circle', { cx: x * C + cx, cy: y * C + cy, r, fill: '#1d5c34' }, g));
        el('circle', { cx: x * C + 15, cy: y * C + 12, r: 3, fill: '#2f8a4c' }, g);
      }
    }
    // Town square / clock tower
    const xr = { x: 9, y: 7, w: 6, h: 4 };
    const sq = el('g', {}, svg);
    el('rect', { x: xr.x * C + 3, y: xr.y * C + 3, width: xr.w * C - 6, height: xr.h * C - 6, rx: 14, fill: '#0d2232', stroke: '#d4a94f', 'stroke-width': 2, 'stroke-dasharray': '6 5' }, sq);
    const cx = (xr.x + xr.w / 2) * C, cy = (xr.y + xr.h / 2) * C;
    el('circle', { cx, cy, r: 40, fill: '#10324a', stroke: '#2b5a7a', 'stroke-width': 3 }, sq);
    el('circle', { cx, cy, r: 28, fill: '#f4e7b8', stroke: '#d4a94f', 'stroke-width': 4 }, sq);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; el('line', { x1: cx + Math.cos(a) * 21, y1: cy + Math.sin(a) * 21, x2: cx + Math.cos(a) * 25, y2: cy + Math.sin(a) * 25, stroke: '#3a2a12', 'stroke-width': i % 3 ? 1.5 : 3 }, sq); }
    el('line', { x1: cx, y1: cy, x2: cx, y2: cy - 20, stroke: '#1a1426', 'stroke-width': 3, 'stroke-linecap': 'round' }, sq);
    el('line', { x1: cx, y1: cy, x2: cx + 4, y2: cy - 13, stroke: '#1a1426', 'stroke-width': 4, 'stroke-linecap': 'round' }, sq);
    el('circle', { cx, cy, r: 3, fill: '#d4a94f' }, sq);
    // direction guide: always the screen directions
    const lab = (x, y, txt, anchor = 'middle') => { const t = el('text', { x, y, 'text-anchor': anchor, 'font-family': 'Nunito, sans-serif', 'font-size': 15, 'font-weight': 900, fill: '#f3d27a' }, sq); t.textContent = txt; };
    lab(cx, cy - 50, '↑ UP'); lab(cx, cy + 64, '↓ DOWN'); lab(cx - 34, cy + 5, '← LEFT', 'end'); lab(cx + 34, cy + 5, 'RIGHT →', 'start');
    // envelope on square
    const ev = el('g', { transform: `translate(${xr.x * C + 12} ${xr.y * C + 10})` }, sq);
    el('rect', { width: 34, height: 24, rx: 3, fill: '#e2c58f', stroke: '#7a5a1e' }, ev);
    el('path', { d: 'M0 0 L17 13 L34 0', fill: 'none', stroke: '#7a5a1e', 'stroke-width': 1.5 }, ev);
    const qm = el('text', { x: 17, y: 21, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 900, fill: '#7a2f2f' }, ev); qm.textContent = '?';

    // buildings
    const bld = el('g', {}, svg);
    for (const p of BOARD.PLACES) {
      const r = BOARD.roomRect(p.id);
      const g = el('g', { id: 'room-' + p.id }, bld);
      const X = r.x * C, Y = r.y * C, W = r.w * C, H = r.h * C;
      el('rect', { x: X + 3, y: Y + 3, width: W - 6, height: H - 6, rx: 6, fill: '#1a1426' }, g);
      const inner = el('svg', { x: X + 8, y: Y + 8, width: W - 16, height: H - 16, viewBox: '0 0 120 80', preserveAspectRatio: 'xMidYMid slice' }, g);
      inner.innerHTML = ART.placeInner(p.id);
      el('rect', { x: X + 5, y: Y + 5, width: W - 10, height: H - 10, rx: 6, fill: 'none', stroke: '#2b2133', 'stroke-width': 7, class: 'wall' }, g);
      el('rect', { x: X + 2, y: Y + 2, width: W - 4, height: H - 4, rx: 8, fill: 'none', stroke: '#d4a94f', 'stroke-width': 2, class: 'room-border', id: 'border-' + p.id }, g);
      // lit windows on the wall
      for (let i = 0; i < r.w; i++) if (i % 2) el('rect', { x: X + i * C + 16, y: Y + 3, width: 8, height: 4, fill: '#ffd36b', class: 'window-light', opacity: .9 }, g);
      // label plaque
      const lw = Math.min(W - 24, p.name.length * 13 + 26), lx = X + W / 2 - lw / 2, ly = Y + H / 2 - 17;
      el('rect', { x: lx, y: ly, width: lw, height: 34, rx: 8, fill: 'rgba(7,16,31,.86)', stroke: '#d4a94f', 'stroke-width': 2 }, g);
      const t = el('text', { x: X + W / 2, y: ly + 24, 'text-anchor': 'middle', 'font-family': 'Cinzel, Georgia, serif', 'font-size': 20, 'font-weight': 700, fill: '#fff3cf' }, g); t.textContent = p.name;
    }
    // doors
    const dg = el('g', {}, svg);
    for (const d of BOARD.DOORS) {
      const [dx, dy] = BOARD.DIRS[d.dir];
      const mx = (d.x + .5 + dx * .5) * C, my = (d.y + .5 + dy * .5) * C;
      const horiz = dy !== 0;
      el('rect', { x: mx - (horiz ? 15 : 5), y: my - (horiz ? 5 : 15), width: horiz ? 30 : 10, height: horiz ? 10 : 30, rx: 3, fill: '#8a5a2b', stroke: '#f3d27a', 'stroke-width': 2 }, dg);
      const ax = (d.x + .5) * C, ay = (d.y + .5) * C, ang = { up: -90, down: 90, left: 180, right: 0 }[d.dir];
      el('path', { d: 'M-8 -7 L6 0 L-8 7 Z', fill: '#f3d27a', transform: `translate(${ax} ${ay}) rotate(${ang})`, opacity: .9 }, dg);
    }
    // lamp posts
    const lamps = el('g', {}, svg);
    [[5, 6], [8, 5], [15, 6], [18, 5], [6, 11], [17, 11], [0, 12], [23, 12], [11, 13], [12, 16], [8, 13], [15, 13]].forEach(([x, y]) => {
      el('circle', { cx: x * C + (x < 12 ? 36 : 4), cy: y * C + 4, r: 26, fill: 'url(#lampG)', class: 'lamp-glow' }, lamps);
      el('circle', { cx: x * C + (x < 12 ? 36 : 4), cy: y * C + 4, r: 3.5, fill: '#ffe9a0' }, lamps);
    });
    el('g', { id: 'pawns' }, svg);
    boardBuilt = true;
  }

  function pixelFor(pos, playerId) {
    if (!pos) return { px: -100, py: -100 };
    const peers = S.players.filter(p => p.pos && BOARD.key(p.pos) === BOARD.key(pos));
    const idx = Math.max(0, peers.findIndex(p => p.id === playerId)), n = peers.length;
    if (pos.room) {
      const r = BOARD.roomRect(pos.room);
      const spacing = 32, total = (n - 1) * spacing;
      return { px: (r.x + r.w / 2) * C - total / 2 + idx * spacing, py: (r.y + r.h) * C - 26 };
    }
    const off = n > 1 ? [[-7, -7], [7, 7], [7, -7], [-7, 7], [0, -9], [0, 9]][idx] : [0, 0];
    return { px: (pos.x + .5) * C + off[0], py: (pos.y + .5) * C + off[1] };
  }

  function ensurePawn(p) {
    let g = document.getElementById('pawn-' + p.id);
    if (!g) {
      g = el('g', { id: 'pawn-' + p.id, class: 'pawn' }, $('#pawns'));
      const gid = 'pg-' + p.id;
      g.innerHTML = `<defs><radialGradient id="${gid}" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${p.color}"/><stop offset="1" stop-color="${p.color}" stop-opacity=".75"/></radialGradient></defs>
        <ellipse cx="0" cy="13" rx="12" ry="4" fill="#000" opacity=".45"/>
        <circle class="ring" r="18" stroke="${p.color}"/>
        <path d="M-11 12 Q-12 -2 0 -3 Q12 -2 11 12 Z" fill="url(#${gid})" stroke="#0b0b12" stroke-width="2"/>
        <circle cy="-9" r="8" fill="url(#${gid})" stroke="#0b0b12" stroke-width="2"/>
        <text y="9" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="11" fill="#0b0b12">${esc(p.name[0].toUpperCase())}</text>`;
    }
    return g;
  }
  function placePawn(id, px, py, scale = 1) {
    const g = document.getElementById('pawn-' + id); if (!g) return;
    shownPos[id] = { px, py };
    g.setAttribute('transform', `translate(${px} ${py}) scale(${scale})`);
  }
  function renderPawns() {
    if (!boardBuilt) return;
    const ids = new Set(S.players.map(p => p.id));
    document.querySelectorAll('#pawns .pawn').forEach(g => { if (!ids.has(g.id.slice(5))) g.remove(); });
    for (const p of S.players) {
      const g = ensurePawn(p);
      g.classList.toggle('active', !!(S.turn && S.turn.playerId === p.id && S.phase === 'playing'));
      g.style.opacity = p.connected ? 1 : .55;
      if (!animating.has(p.id)) { const t = pixelFor(p.pos, p.id); placePawn(p.id, t.px, t.py); }
    }
    // keep the active pawn on top
    if (S.turn) { const a = document.getElementById('pawn-' + S.turn.playerId); if (a) a.parentNode.appendChild(a); }
    document.querySelectorAll('.room-border').forEach(b => b.classList.remove('room-hi'));
    const me = S.players.find(p => p.id === myId);
    if (me && me.pos && me.pos.room) { const b = document.getElementById('border-' + me.pos.room); if (b) b.classList.add('room-hi'); }
  }

  const moveQueue = [];
  function animateMove(ev) {
    moveQueue.push(ev); if (moveQueue.length === 1) runQueue();
  }
  function runQueue() {
    const ev = moveQueue[0]; if (!ev) return;
    animating.add(ev.playerId);
    const steps = ev.path.slice();
    const startPx = shownPos[ev.playerId] || pixelFor(ev.from, ev.playerId);
    let cur = startPx;
    const next = () => {
      if (!steps.length) {
        animating.delete(ev.playerId); moveQueue.shift(); if (S) renderPawns();
        if (ev.path.length && ev.path[ev.path.length - 1].room) SFX.enter();
        runQueue(); return;
      }
      const pos = steps.shift();
      const target = pos.room ? (() => { const r = BOARD.roomRect(pos.room); return { px: (r.x + r.w / 2) * C, py: (r.y + r.h) * C - 26 }; })() : { px: (pos.x + .5) * C, py: (pos.y + .5) * C };
      const from = cur, t0 = performance.now(), dur = 230;
      SFX.step();
      const frame = now => {
        const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        placePawn(ev.playerId, from.px + (target.px - from.px) * e, from.py + (target.py - from.py) * e - Math.sin(k * Math.PI) * 10, 1 + Math.sin(k * Math.PI) * .12);
        if (k < 1) requestAnimationFrame(frame); else { cur = target; setTimeout(next, 40); }
      };
      requestAnimationFrame(frame);
    };
    next();
  }
  socket.on('moved', ev => { if (S && boardBuilt) animateMove(ev); });

  // ----------------------------------------------------------- dice
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function drawDie(n) { $('#die').innerHTML = Array.from({ length: 9 }, (_, i) => PIPS[n].includes(i) ? '<i></i>' : '<span></span>').join(''); }
  let diceHideT;
  socket.on('dice', ({ value }) => {
    diceAnimating = true; renderControls();
    const stage = $('#diceStage'), die = $('#die');
    stage.classList.remove('hidden'); die.className = 'die rolling';
    clearTimeout(diceHideT);
    SFX.dice();
    let n = 0; const iv = setInterval(() => { drawDie(1 + Math.floor(Math.random() * 6)); if (++n > 10) { clearInterval(iv); drawDie(value); die.className = 'die landed'; diceAnimating = false; renderControls(); diceHideT = setTimeout(() => stage.classList.add('hidden'), 1600); } }, 85);
  });

  // ----------------------------------------------------------- galleries
  function buildGalleries() {
    $('#suspectGallery').innerHTML = BOARD.SUSPECTS.map(s => `<div class="card" id="card-s-${s.id}">${ART.suspect(s.id)}<div class="name">${s.name}</div><div class="badge"></div></div>`).join('');
    $('#weaponGallery').innerHTML = BOARD.WEAPONS.map(w => `<div class="card" id="card-w-${w.id}">${ART.weapon(w.id)}<div class="name">${w.name}</div><div class="badge"></div></div>`).join('');
    $('#placeSheet').innerHTML = BOARD.PLACES.map(p => `<div class="place-row" id="row-p-${p.id}">${ART.place(p.id)}<span>${p.name}</span><div class="badge"></div></div>`).join('');
  }
  function applyMark(node, v) {
    node.classList.toggle('yes', v === 'yes'); node.classList.toggle('no', v === 'no');
    node.querySelector('.badge').textContent = v === 'yes' ? '✓' : v === 'no' ? '✗' : '';
  }
  function renderMarks() {
    const m = (S.me && S.me.marks) || { suspects: {}, weapons: {}, places: {} };
    BOARD.SUSPECTS.forEach(s => applyMark($('#card-s-' + s.id), m.suspects[s.id]));
    BOARD.WEAPONS.forEach(w => applyMark($('#card-w-' + w.id), m.weapons[w.id]));
    const me = S.players.find(p => p.id === myId);
    BOARD.PLACES.forEach(p => { const r = $('#row-p-' + p.id); applyMark(r, m.places[p.id]); r.classList.toggle('here', !!(me && me.pos && me.pos.room === p.id)); });
    const gs = (S.me && S.me.guesses) || [];
    $('#myGuesses').innerHTML = gs.length ? '<h3>My guesses</h3>' + gs.slice().reverse().map(g => `<div class="g"><q>${esc(g.text)}</q>${resHtml(g.res)}</div>`).join('') : '';
  }
  const nameOf = (type, id) => (type === 'suspect' ? BOARD.SUSPECTS : type === 'weapon' ? BOARD.WEAPONS : BOARD.PLACES).find(x => x.id === id).name;
  function resHtml(res) {
    return `<span class="res">${['suspect', 'place', 'weapon'].map(k => `<span class="${res[k].ok ? 'y' : 'n'}">${nameOf(k, res[k].id)} ${res[k].ok ? '✓' : '✗'}</span>`).join('')}</span>`;
  }

  // ----------------------------------------------------------- controls
  function setFeedback(type, html) { const f = $('#feedback'); f.className = 'feedback ' + type; f.innerHTML = html; }
  function shake(node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }
  const isMyTurn = () => S && S.phase === 'playing' && S.turn && S.turn.playerId === myId;

  function renderControls() {
    if (!S || S.phase === 'lobby') return;
    const mine = isMyTurn(), t = S.turn || {};
    $('#rollBtn').disabled = !mine || t.rolled;
    $('#moveInput').disabled = !mine; $('#moveBtn').disabled = !mine;
    $('#guessBtn').disabled = !(mine && t.enteredRoom && !t.guessed);
    $('#endBtn').disabled = !mine;
    $('#moveInput').placeholder = mine ? 'Example: I want to go up.' : 'Wait for your turn…';
    let ml;
    const cur = S.players.find(p => p.id === t.playerId);
    if (S.phase !== 'playing') ml = '—';
    else if (diceAnimating) ml = 'Rolling…';
    else if (!t.rolled) ml = mine ? 'Roll first!' : 'Not rolled';
    else if (t.enteredRoom) ml = 'In the ' + nameOf('place', t.enteredRoom);
    else ml = `${t.movesLeft} move${t.movesLeft === 1 ? '' : 's'} left`;
    $('#movesLeft').textContent = (!mine && cur && S.phase === 'playing' ? cur.name + ': ' : '') + ml;
    if (!mine || !t.enteredRoom || t.guessed) $('#guessForm').classList.add('hidden');
  }

  $('#rollBtn').onclick = () => socket.emit('roll', null, r => { if (r && !r.ok) { setFeedback('hint', esc(r.message)); SFX.err(); } else setFeedback('info', 'Now write your move in English.'); setTimeout(() => $('#moveInput').focus(), 1100); });
  $('#moveForm').onsubmit = e => {
    e.preventDefault();
    const inp = $('#moveInput'), text = inp.value.trim();
    if (!text) { setFeedback('hint', 'Write your move in English first. Example: "I want to go left."'); return; }
    socket.emit('move', { text }, r => {
      if (!r) return;
      if (r.ok) { setFeedback('good', '✅ ' + esc(r.message)); inp.value = ''; SFX.ok(); }
      else { const ico = r.kind === 'board' ? '🧱 ' : '🤔 '; setFeedback(r.kind === 'board' ? 'board' : 'hint', ico + esc(r.message)); shake(inp); SFX.err(); inp.focus(); }
    });
  };
  $('#guessBtn').onclick = () => { $('#guessForm').classList.remove('hidden'); $('#guessInput').focus(); setFeedback('info', `🔎 You are in the ${nameOf('place', S.turn.enteredRoom)}. Who did it, and with what weapon?`); };
  $('#guessForm').onsubmit = e => {
    e.preventDefault();
    const inp = $('#guessInput'), text = inp.value.trim();
    if (!text) return;
    socket.emit('guess', { text }, r => {
      if (!r) return;
      if (r.ok) {
        inp.value = ''; $('#guessForm').classList.add('hidden');
        const all = r.res.suspect.ok && r.res.weapon.ok && r.res.place.ok;
        setFeedback(all ? 'good' : 'board', (all ? '🎉 ' : '🔎 Only you can see this: ') + resHtml(r.res) + (all ? '' : ' — Your turn is over.'));
        SFX.guess();
      } else { setFeedback(r.kind === 'board' ? 'board' : 'hint', '🤔 ' + esc(r.message)); shake(inp); SFX.err(); inp.focus(); }
    });
  };
  $('#endBtn').onclick = () => socket.emit('endTurn', null, () => { });

  $('#chatForm').onsubmit = e => { e.preventDefault(); const i = $('#chatInput'); const text = i.value.trim(); if (!text) return; socket.emit('chat', { text }); i.value = ''; };
  socket.on('chat', m => { chatList.push(m); renderChat(); if (m.name !== (S && S.me && S.me.name)) tone(1200, .08, 'sine', .05); });
  function renderChat() {
    const c = $('#chat');
    c.innerHTML = chatList.map(m => `<div class="m"><b style="color:${esc(m.color)}">${esc(m.name)}:</b>${esc(m.text)}</div>`).join('') || '<div class="muted">Say hello! 👋</div>';
    c.scrollTop = c.scrollHeight;
  }
  let notesT;
  $('#notes').addEventListener('input', () => { clearTimeout(notesT); notesT = setTimeout(() => socket.emit('notes', { text: $('#notes').value }), 500); });

  // ----------------------------------------------------------- timer
  setInterval(() => {
    if (!S || !S.turn || S.phase !== 'playing') { $('#timer').textContent = S && S.phase === 'won' ? 'SOLVED' : '05:00'; $('#timer').classList.remove('low'); return; }
    const ms = Math.max(0, S.turn.endsAt - (Date.now() + clockOffset));
    const s = Math.ceil(ms / 1000);
    $('#timer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    $('#timer').classList.toggle('low', s <= 30);
  }, 250);

  // ----------------------------------------------------------- victory
  function showVictory() {
    const w = S.winner, sol = w.solution;
    $('#vTitle').textContent = `${w.name.toUpperCase()} WINS!`;
    $('#vTitle').style.color = w.color;
    $('#vCards').innerHTML = `<div class="card">${ART.suspect(sol.suspect)}<div class="name">${nameOf('suspect', sol.suspect)}</div></div>
      <div class="card placecard">${ART.place(sol.place)}<div class="name">${nameOf('place', sol.place)}</div></div>
      <div class="card">${ART.weapon(sol.weapon)}<div class="name">${nameOf('weapon', sol.weapon)}</div></div>`;
    // restart the CSS animations
    const env = document.querySelector('.envelope'); const clone = env.cloneNode(true); env.parentNode.replaceChild(clone, env);
    $('#vText').textContent = `Case closed! It was the ${nameOf('suspect', sol.suspect)} in the ${nameOf('place', sol.place)} with the ${nameOf('weapon', sol.weapon)}.`;
    const host = S.hostId === myId;
    $('#againBtn').classList.toggle('hidden', !host);
    $('#vWait').textContent = host ? '' : 'Waiting for the host to start a new game…';
    $('#victory').classList.remove('hidden');
    $('#board').classList.add('win-lights');
    SFX.win();
    for (let i = 0; i < 70; i++) setTimeout(() => {
      const s = document.createElement('div'); s.className = 'spark';
      s.style.left = (50 + (Math.random() - .5) * 20) + 'vw'; s.style.top = '45vh';
      s.style.background = ['#f3d27a', '#ffd36b', '#fff3cf', w.color][i % 4];
      s.style.setProperty('--dx', (Math.random() - .5) * 900 + 'px'); s.style.setProperty('--dy', (Math.random() - .7) * 600 + 'px');
      document.body.appendChild(s); setTimeout(() => s.remove(), 1900);
    }, i * 25);
  }
  $('#againBtn').onclick = () => socket.emit('playAgain', null, () => { });
  $('#vClose').onclick = () => $('#victory').classList.add('hidden');
  socket.on('newGame', () => { $('#victory').classList.add('hidden'); $('#board').classList.remove('win-lights'); setFeedback('info', 'New mystery! A new crime happened tonight…'); $('#notes').value = ''; });

  // ----------------------------------------------------------- render
  function renderLobby() {
    show('lobby');
    $('#lobbyCode').textContent = S.code;
    $('#inviteLink').value = inviteUrl(S.code);
    $('#lobbyCount').textContent = `${S.players.length} of ${S.maxPlayers} players`;
    const slots = [];
    for (let i = 0; i < S.maxPlayers; i++) {
      const p = S.players[i];
      slots.push(p ? `<li><span class="pawn-dot" style="background:${esc(p.color)};color:${esc(p.color)}"></span>${esc(p.name)}${p.id === myId ? ' (you)' : ''}${p.id === S.hostId ? '<span class="host-tag">host</span>' : ''}</li>` : `<li class="empty"><span class="pawn-dot" style="background:#223"></span>Waiting for a player…</li>`);
    }
    $('#lobbyPlayers').innerHTML = slots.join('');
    const host = S.hostId === myId, full = S.players.length >= S.maxPlayers;
    $('#startBtn').classList.toggle('hidden', !host);
    $('#startBtn').disabled = !full;
    $('#lobbyMsg').textContent = host ? (full ? 'Everybody is here. Start the game!' : 'Copy the invite link and send it to your friends.') : 'Waiting for the host to start the game…';
    $('#lobbyMsg').style.color = '#ffe39a';
  }

  function renderGame() {
    show('game');
    if (!boardBuilt) { buildBoard(); buildGalleries(); }
    $('#gameCode').textContent = S.code;
    const t = S.turn, cur = t && S.players.find(p => p.id === t.playerId);
    const tb = $('#turnBanner');
    if (S.phase === 'won') { tb.innerHTML = `🏆 ${esc(S.winner.name)} solved the case!`; tb.classList.remove('mine'); }
    else if (cur) {
      const mine = cur.id === myId;
      tb.innerHTML = `<span class="pawn-dot" style="background:${esc(cur.color)};color:${esc(cur.color)}"></span>${mine ? "It's YOUR turn!" : `It's ${esc(cur.name)}'s turn`}`;
      tb.style.borderColor = cur.color; tb.style.setProperty('--turn-color', cur.color); tb.classList.toggle('mine', mine);
    }
    if (t && t.num !== lastTurnNum) {
      if (lastTurnNum !== null && t.playerId === myId && S.phase === 'playing') { SFX.turn(); toast("It's your turn! Roll the dice."); setFeedback('info', '🎲 Your turn! Click "Roll the dice".'); }
      else if (lastTurnNum !== null && S.phase === 'playing' && !$('#feedback').classList.contains('board')) setFeedback('info', `⏳ ${esc(cur.name)} is playing now. You can use the chat.`);
      lastTurnNum = t.num; $('#guessForm').classList.add('hidden');
    }
    renderPawns(); renderMarks(); renderControls();
    $('#log').innerHTML = S.log.map(l => `<div class="${esc(l.type)}">${esc(l.text)}</div>`).join('');
    $('#log').scrollTop = $('#log').scrollHeight;
    if (JSON.stringify(chatList) !== JSON.stringify(S.chat)) { chatList = S.chat.slice(); renderChat(); }
    if (!notesLoaded && S.me) { $('#notes').value = S.me.notes || ''; notesLoaded = true; }
    if (S.phase === 'won' && shownWinRound !== S.round) { shownWinRound = S.round; showVictory(); }
    if (S.phase === 'playing') { $('#victory').classList.add('hidden'); $('#board').classList.remove('win-lights'); }
  }

  socket.on('state', st => {
    S = st; clockOffset = st.serverNow - Date.now();
    if (st.me) { myId = st.me.id; roomCode = st.code; }
    if (st.phase === 'lobby') renderLobby(); else renderGame();
  });
  socket.on('won', () => { });

  // expose for automated tests
  window.__bw = { get state() { return S; } };
})();
