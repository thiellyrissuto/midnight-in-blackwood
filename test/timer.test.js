const { spawn } = require('child_process');
const { io } = require('socket.io-client');
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: 3124, TURN_SECONDS: 3, DATA_FILE: '/tmp/bw-timer.json' } });
const emit = (s, ev, d) => new Promise(r => s.emit(ev, d, r));
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await wait(800);
  const a = io('http://localhost:3124'), b = io('http://localhost:3124');
  let sa; a.on('state', s => (sa = s));
  const c = await emit(a, 'create', { name: 'Thi', maxPlayers: 2 });
  await emit(b, 'join', { code: c.code, name: 'Gui' });
  await emit(a, 'start');
  await wait(300);
  const first = sa.turn.playerId, num = sa.turn.num;
  const firstSock = first === sa.me.id ? a : b;
  await emit(firstSock, 'roll');
  // Starting cell (10,15) / (13,15): "go down" hits the bottom wall (16 is a hedge row / edge)
  const r = await emit(firstSock, 'move', { text: 'I want to go down three spaces' });
  console.log('wall/limit check:', r.message);
  await wait(3600);
  console.log(sa.turn.num === num + 1 && sa.turn.playerId !== first ? 'PASS timer reached zero and passed the turn automatically' : 'FAIL timer');
  console.log(sa.log.slice(-2).map(l => l.text).join(' | '));
  a.close(); b.close(); srv.kill(); process.exit(0);
})();
