// Midnight in Blackwood — real-time multiplayer server
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const B = require('./public/board.js');
const P = require('./parser.js');

const PORT = process.env.PORT || 3000;
const TURN_MS = (Number(process.env.TURN_SECONDS) || 300) * 1000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'rooms.json');

const COLORS = [
  { hex: '#e5484d', name: 'Red' }, { hex: '#f5c542', name: 'Yellow' }, { hex: '#3dd6f5', name: 'Blue' },
  { hex: '#b48cff', name: 'Purple' }, { hex: '#ff8f3d', name: 'Orange' }, { hex: '#f2f2f2', name: 'White' },
];

const app = express();
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('/health', (req, res) => res.json({ ok: true, rooms: rooms.size }));
const server = http.createServer(app);
const io = new Server(server, { pingInterval: 10000, pingTimeout: 20000 });

/** @type {Map<string, any>} */
const rooms = new Map();
const timers = new Map();

// ------------------------------------------------------------ persistence
function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const r of raw) { r.players.forEach(p => (p.connected = false)); rooms.set(r.code, r); if (r.phase === 'playing') scheduleTurnTimer(r); }
    console.log(`Loaded ${rooms.size} room(s).`);
  } catch (e) { /* first run */ }
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify([...rooms.values()]));
    } catch (e) { console.warn('save failed', e.message); }
  }, 500);
}

// ------------------------------------------------------------ helpers
const rand = n => crypto.randomInt(n);
const pick = arr => arr[rand(arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c; do { c = Array.from({ length: 4 }, () => L[rand(L.length)]).join(''); } while (rooms.has(c));
  return c;
}
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
const placeName = id => P.PLACE_NAMES[id];
const dirPhrase = d => ({ left: 'on the left', right: 'on the right', up: 'above you (up)', down: 'below you (down)' })[d];
const emptyMarks = () => ({ suspects: {}, weapons: {}, places: {} });

function addLog(room, text, type = 'info') {
  room.log.push({ text, type, ts: Date.now() });
  if (room.log.length > 120) room.log.splice(0, room.log.length - 120);
}
function current(room) { return room.turn && room.players.find(p => p.id === room.turn.playerId); }

function stateFor(room, playerId) {
  const me = room.players.find(p => p.id === playerId);
  return {
    code: room.code, phase: room.phase, maxPlayers: room.maxPlayers, hostId: room.hostId, round: room.round,
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, colorName: p.colorName, pos: p.pos, connected: p.connected })),
    order: room.order,
    turn: room.turn ? { ...room.turn } : null,
    log: room.log.slice(-60), chat: room.chat.slice(-100),
    serverNow: Date.now(), turnMs: TURN_MS,
    winner: room.phase === 'won' ? { ...room.winner, solution: room.solution } : null,
    me: me ? { id: me.id, name: me.name, color: me.color, marks: me.marks, notes: me.notes, guesses: me.guesses } : null,
  };
}

function broadcast(room) {
  const ids = io.sockets.adapter.rooms.get(room.code);
  if (ids) for (const sid of ids) {
    const s = io.sockets.sockets.get(sid);
    if (s) s.emit('state', stateFor(room, s.data.playerId));
  }
  save();
}

// ------------------------------------------------------------ turns
function scheduleTurnTimer(room) {
  clearTimeout(timers.get(room.code));
  if (room.phase !== 'playing' || !room.turn) return;
  const ms = Math.max(0, room.turn.endsAt - Date.now());
  const num = room.turn.num;
  timers.set(room.code, setTimeout(() => {
    if (room.phase === 'playing' && room.turn && room.turn.num === num) {
      const p = current(room);
      addLog(room, `Time is up for ${p ? p.name : 'this player'}!`, 'time');
      nextTurn(room);
    }
  }, ms + 50));
}

function startTurn(room, idx) {
  room.turnIndex = idx % room.order.length;
  const p = room.players.find(x => x.id === room.order[room.turnIndex]);
  room.turnNum = (room.turnNum || 0) + 1;
  const offline = !p.connected;
  room.turn = {
    playerId: p.id, num: room.turnNum, endsAt: Date.now() + (offline ? Math.min(TURN_MS, 30000) : TURN_MS),
    rolled: false, dice: null, rollId: 0, movesLeft: 0, enteredRoom: null, guessed: false,
  };
  addLog(room, offline ? `It's ${p.name}'s turn, but ${p.name} is offline. Waiting 30 seconds…` : `It's ${p.name}'s turn.`, 'turn');
  scheduleTurnTimer(room);
}
function nextTurn(room) { startTurn(room, room.turnIndex + 1); broadcast(room); }

function startGame(room) {
  room.solution = { suspect: pick(B.SUSPECTS).id, weapon: pick(B.WEAPONS).id, place: pick(B.PLACES).id };
  room.order = shuffle(room.players.map(p => p.id));
  room.players.forEach((p, i) => {
    const [x, y] = B.STARTS[i]; p.pos = { x, y }; p.marks = emptyMarks(); p.guesses = []; p.notes = p.notes || '';
  });
  room.phase = 'playing'; room.round = (room.round || 0) + 1; room.winner = null;
  room.log = [];
  addLog(room, 'A crime happened in Blackwood tonight… Who did it, where, and with what weapon?', 'story');
  addLog(room, 'Turn order: ' + room.order.map(id => room.players.find(p => p.id === id).name).join(' → '), 'info');
  startTurn(room, 0);
}

// ------------------------------------------------------------ movement
function simulate(room, player, segments) {
  const t = room.turn;
  let pos = player.pos, left = t.movesLeft;
  const path = [];
  let entered = null, partialNote = '';
  const fixed = segments.filter(s => !s.dest && !s.max).reduce((a, s) => a + (s.count || 1), 0);
  const destCounts = segments.filter(s => s.dest && s.count).reduce((a, s) => a + s.count, 0);
  if (fixed + destCounts > left) {
    return { error: `Your English is correct, but you only have ${left} move${left === 1 ? '' : 's'} left. Try again with ${left} or fewer.` };
  }
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (left <= 0) { partialNote = ' You have no moves left for the rest of your plan.'; break; }
    if (seg.dest) {
      if (pos.room === seg.dest) {
        if (!path.length) return { error: `Your English is correct, but you are already in the ${placeName(seg.dest)}. Where else would you like to go?` };
        continue;
      }
      const pr = B.pathToRoom(pos, seg.dest, seg.initDir);
      if (pr.error === 'firstwall') return { error: `Your English is correct, but there's a wall ${dirPhrase(seg.initDir)}. Which way will you go?` };
      if (pr.error === 'firstroom') return { error: `Your English is correct, but the way ${dirPhrase(seg.initDir)} goes into another building. Which way will you go?` };
      if (pr.error) return { error: `Your English is correct, but there is no way to the ${placeName(seg.dest)} from here.` };
      const limit = Math.min(left, seg.count || left);
      const take = pr.path.slice(0, limit);
      path.push(...take); left -= take.length; pos = take.length ? take[take.length - 1] : pos;
      if (pos.room) { entered = pos.room; break; }
      const remaining = pr.path.length - take.length;
      partialNote = ` The ${placeName(seg.dest)} is still ${remaining} space${remaining === 1 ? '' : 's'} away. You stopped on the way.`;
      if (i < segments.length - 1) partialNote += ' (The rest of your plan was not used.)';
      break;
    } else {
      const n = seg.max ? left : (seg.count || 1);
      for (let k = 0; k < n; k++) {
        const s = B.step(pos, seg.dir);
        if (!s.ok) {
          if (seg.max && k > 0) break;
          const moved = path.length;
          const extra = s.building && s.building !== 'Clock Tower' && pos.x !== undefined ? ` The ${s.building} door is not here.` : '';
          if (moved) return { error: `Your English is correct, but after ${moved} space${moved === 1 ? '' : 's'} there's a wall ${dirPhrase(seg.dir)}.${extra} Which way will you go?` };
          return { error: `Your English is correct, but there's a wall ${dirPhrase(seg.dir)}.${extra} Which way will you go?` };
        }
        path.push(s.pos); pos = s.pos; left--;
        if (s.entered) { entered = s.entered; break; }
      }
      if (entered) break;
    }
  }
  return { path, pos, left, entered, partialNote };
}

// ------------------------------------------------------------ sockets
function bind(socket, room, player) {
  socket.join(room.code);
  socket.data.code = room.code; socket.data.playerId = player.id;
  player.connected = true; room.lastActive = Date.now();
}
function getCtx(socket) {
  const room = rooms.get(socket.data.code);
  const player = room && room.players.find(p => p.id === socket.data.playerId);
  return { room, player };
}
function makePlayer(room, name) {
  const used = room.players.map(p => p.color);
  const c = COLORS.find(c => !used.includes(c.hex));
  return { id: crypto.randomUUID(), token: crypto.randomBytes(16).toString('hex'), name, color: c.hex, colorName: c.name, connected: true, pos: null, marks: emptyMarks(), guesses: [], notes: '' };
}

io.on('connection', (socket) => {
  const reply = (ack, data) => { if (typeof ack === 'function') ack(data); };

  socket.on('create', ({ name, maxPlayers } = {}, ack) => {
    name = cleanName(name); maxPlayers = Math.max(2, Math.min(6, Number(maxPlayers) || 2));
    if (!name) return reply(ack, { ok: false, message: 'Please type your name.' });
    const code = newCode();
    const room = { code, maxPlayers, phase: 'lobby', players: [], order: [], turn: null, log: [], chat: [], round: 0, createdAt: Date.now() };
    const p = makePlayer(room, name);
    room.players.push(p); room.hostId = p.id;
    addLog(room, `${name} created the room.`);
    rooms.set(code, room);
    bind(socket, room, p);
    reply(ack, { ok: true, code, token: p.token, playerId: p.id });
    broadcast(room);
  });

  socket.on('peek', ({ code } = {}, ack) => {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room) return reply(ack, { ok: false, message: 'Room not found. Check the link.' });
    reply(ack, { ok: true, phase: room.phase, maxPlayers: room.maxPlayers, players: room.players.map(p => p.name) });
  });

  socket.on('join', ({ code, name } = {}, ack) => {
    const room = rooms.get(String(code || '').toUpperCase());
    name = cleanName(name);
    if (!room) return reply(ack, { ok: false, message: 'Room not found. Check the link.' });
    if (!name) return reply(ack, { ok: false, message: 'Please type your name.' });
    const same = room.players.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (same) {
      if (same.connected && room.phase === 'lobby') return reply(ack, { ok: false, message: 'Someone already has this name. Choose another name.' });
      if (same.connected) return reply(ack, { ok: false, message: `${same.name} is already playing on another screen.` });
      bind(socket, room, same); addLog(room, `${same.name} is back.`);
      reply(ack, { ok: true, code: room.code, token: same.token, playerId: same.id });
      return broadcast(room);
    }
    if (room.phase !== 'lobby') return reply(ack, { ok: false, message: 'This game has already started. To get your pawn back, type the same name you used before.' });
    if (room.players.length >= room.maxPlayers) return reply(ack, { ok: false, message: 'This room is full.' });
    const p = makePlayer(room, name);
    room.players.push(p);
    bind(socket, room, p);
    addLog(room, `${name} joined the room.`);
    reply(ack, { ok: true, code: room.code, token: p.token, playerId: p.id });
    broadcast(room);
  });

  socket.on('resume', ({ code, token, soft } = {}, ack) => {
    const room = rooms.get(String(code || '').toUpperCase());
    const p = room && room.players.find(x => x.token === token);
    if (!p) return reply(ack, { ok: false });
    // "soft" = token found in another tab's storage: only reclaim a seat nobody is using.
    if (soft && p.connected) return reply(ack, { ok: false, busy: true });
    const wasOff = !p.connected;
    bind(socket, room, p);
    if (wasOff && room.phase !== 'lobby') addLog(room, `${p.name} is back.`);
    reply(ack, { ok: true, code: room.code, playerId: p.id, token: p.token });
    broadcast(room);
  });

  socket.on('start', (_, ack) => {
    const { room, player } = getCtx(socket);
    if (!room) return reply(ack, { ok: false });
    if (player.id !== room.hostId) return reply(ack, { ok: false, message: 'Only the host can start the game.' });
    if (room.phase !== 'lobby') return reply(ack, { ok: false, message: 'The game has already started.' });
    if (room.players.length < room.maxPlayers) return reply(ack, { ok: false, message: `Waiting for ${room.maxPlayers - room.players.length} more player(s).` });
    startGame(room);
    reply(ack, { ok: true });
    broadcast(room);
  });

  socket.on('playAgain', (_, ack) => {
    const { room, player } = getCtx(socket);
    if (!room || room.phase !== 'won') return reply(ack, { ok: false });
    if (player.id !== room.hostId) return reply(ack, { ok: false, message: 'Only the host can start a new game.' });
    room.players.forEach(p => { p.notes = ''; });
    startGame(room);
    io.to(room.code).emit('newGame');
    reply(ack, { ok: true });
    broadcast(room);
  });

  function needTurn(ack) {
    const { room, player } = getCtx(socket);
    if (!room || room.phase !== 'playing') { reply(ack, { ok: false, message: 'The game is not running.' }); return {}; }
    if (room.turn.playerId !== player.id) { const c = current(room); reply(ack, { ok: false, message: `It's not your turn. Wait for ${c ? c.name : 'the other player'}.` }); return {}; }
    return { room, player };
  }

  socket.on('roll', (_, ack) => {
    const { room, player } = needTurn(ack); if (!room) return;
    const t = room.turn;
    if (t.rolled) return reply(ack, { ok: false, message: 'You can roll the dice only once per turn.' });
    t.rolled = true; t.dice = 1 + rand(6); t.movesLeft = t.dice; t.rollId = Date.now();
    io.to(room.code).emit('dice', { value: t.dice, playerId: player.id, rollId: t.rollId });
    addLog(room, `${player.name} rolled a ${t.dice}.`, 'dice');
    reply(ack, { ok: true, value: t.dice });
    broadcast(room);
  });

  socket.on('move', ({ text } = {}, ack) => {
    const { room, player } = needTurn(ack); if (!room) return;
    text = String(text || '').slice(0, 200);
    const t = room.turn;
    const r = P.parseMove(text);
    if (!r.ok) return reply(ack, { ok: false, kind: r.kind, message: r.message });
    if (r.stay) return reply(ack, { ok: true, kind: 'stay', message: 'OK, you stay here. Click "End turn" when you are ready.' });
    if (!t.rolled) return reply(ack, { ok: false, kind: 'board', message: 'Your English is correct! But first, roll the dice.' });
    if (t.enteredRoom) return reply(ack, { ok: false, kind: 'board', message: `Your English is correct, but you are inside the ${placeName(t.enteredRoom)} now. Make a guess or click "End turn".` });
    if (t.movesLeft <= 0) return reply(ack, { ok: false, kind: 'board', message: 'Your English is correct, but you have no moves left. Click "End turn".' });
    const sim = simulate(room, player, r.segments);
    if (sim.error) return reply(ack, { ok: false, kind: 'board', message: sim.error });
    const from = player.pos;
    player.pos = sim.pos; t.movesLeft = sim.left;
    let msg = `Great! You moved ${sim.path.length} space${sim.path.length === 1 ? '' : 's'}.`;
    if (sim.entered) {
      t.enteredRoom = sim.entered; t.movesLeft = 0;
      msg = `Great! You walked into the ${placeName(sim.entered)}. Now you can make a guess.`;
    } else msg += sim.partialNote + (t.movesLeft ? ` ${t.movesLeft} move${t.movesLeft === 1 ? '' : 's'} left.` : ' No moves left.');
    io.to(room.code).emit('moved', { playerId: player.id, from, path: sim.path });
    addLog(room, `${player.name}: “${text.trim()}” → ${sim.entered ? 'entered the ' + placeName(sim.entered) : 'moved ' + sim.path.length + ' space' + (sim.path.length === 1 ? '' : 's')}`, 'move');
    reply(ack, { ok: true, message: msg });
    broadcast(room);
  });

  socket.on('guess', ({ text } = {}, ack) => {
    const { room, player } = needTurn(ack); if (!room) return;
    const t = room.turn;
    if (!t.enteredRoom) return reply(ack, { ok: false, message: 'You can make a guess only after you walk into a place.' });
    if (t.guessed) return reply(ack, { ok: false, message: 'You already made a guess this turn.' });
    text = String(text || '').slice(0, 300);
    const r = P.parseGuess(text);
    if (!r.ok) return reply(ack, { ok: false, kind: r.kind, message: r.message });
    if (r.place !== t.enteredRoom) {
      return reply(ack, { ok: false, kind: 'board', message: `Your English is good, but you are in the ${placeName(t.enteredRoom)}, not the ${placeName(r.place)}. Your guess must be about the place where you are. Change the place in your sentence.` });
    }
    const sol = room.solution;
    const res = { suspect: { id: r.suspect, ok: r.suspect === sol.suspect }, weapon: { id: r.weapon, ok: r.weapon === sol.weapon }, place: { id: r.place, ok: r.place === sol.place } };
    player.marks.suspects[r.suspect] = res.suspect.ok ? 'yes' : 'no';
    player.marks.weapons[r.weapon] = res.weapon.ok ? 'yes' : 'no';
    player.marks.places[r.place] = res.place.ok ? 'yes' : 'no';
    player.guesses.push({ text: text.trim(), res, ts: Date.now() });
    t.guessed = true;
    addLog(room, `${player.name} made a guess at the ${placeName(r.place)}.`, 'guess');
    reply(ack, { ok: true, res });
    if (res.suspect.ok && res.weapon.ok && res.place.ok) {
      room.phase = 'won';
      room.winner = { id: player.id, name: player.name, color: player.color };
      clearTimeout(timers.get(room.code));
      addLog(room, `${player.name} solved the mystery!`, 'win');
      io.to(room.code).emit('won', { name: player.name });
      return broadcast(room);
    }
    nextTurn(room);
  });

  socket.on('endTurn', (_, ack) => {
    const { room, player } = needTurn(ack); if (!room) return;
    addLog(room, `${player.name} ended the turn.`);
    reply(ack, { ok: true });
    nextTurn(room);
  });

  socket.on('chat', ({ text } = {}, ack) => {
    const { room, player } = getCtx(socket);
    if (!room) return;
    text = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
    if (!text) return;
    const msg = { name: player.name, color: player.color, text, ts: Date.now() };
    room.chat.push(msg); if (room.chat.length > 200) room.chat.shift();
    io.to(room.code).emit('chat', msg);
    reply(ack, { ok: true });
    save();
  });

  socket.on('notes', ({ text } = {}) => {
    const { room, player } = getCtx(socket);
    if (!room) return;
    player.notes = String(text || '').slice(0, 3000);
    save();
  });

  socket.on('disconnect', () => {
    const { room, player } = getCtx(socket);
    if (!room || !player) return;
    setTimeout(() => {
      const ids = io.sockets.adapter.rooms.get(room.code) || new Set();
      const still = [...ids].some(id => { const s = io.sockets.sockets.get(id); return s && s.data.playerId === player.id; });
      if (!still && player.connected) { player.connected = false; broadcast(room); }
    }, 3000);
  });
});

// Remove rooms idle for more than 2 days.
setInterval(() => {
  const cutoff = Date.now() - 2 * 24 * 3600 * 1000;
  for (const [code, r] of rooms) if ((r.lastActive || r.createdAt) < cutoff) { rooms.delete(code); clearTimeout(timers.get(code)); }
}, 3600 * 1000);

load();
server.listen(PORT, () => console.log(`Midnight in Blackwood running on http://localhost:${PORT}`));
