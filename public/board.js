// Shared board definition (used by the server and by the browser).
(function (root) {
  // 24 columns x 17 rows.  '.' street, '#' obstacle, letters = buildings.
  const MAP = [
    'HHHHHH...MMMMMM...LLLLLL',
    'HHHHHH...MMMMMM...LLLLLL',
    'HHHHHH...MMMMMM...LLLLLL',
    'HHHHHH...MMMMMM...LLLLLL',
    'HHHHHH...MMMMMM...LLLLLL',
    '.....#..................',
    '.............#..........',
    'OOOOOO..#XXXXXX...SSSSSS',
    'OOOOOO...XXXXXX...SSSSSS',
    'OOOOOO...XXXXXX...SSSSSS',
    'OOOOOO...XXXXXX.#.SSSSSS',
    '........................',
    '...........##...........',
    'EEEEEEEE........CCCCCCCC',
    'EEEEEEEE.#....#.CCCCCCCC',
    'EEEEEEEE........CCCCCCCC',
    'EEEEEEEE.##..##.CCCCCCCC',
  ];
  const W = 24, H = 17;

  const PLACES = [
    { id: 'hospital', name: 'Hospital', letter: 'H' },
    { id: 'museum', name: 'Museum', letter: 'M' },
    { id: 'library', name: 'Library', letter: 'L' },
    { id: 'hotel', name: 'Hotel', letter: 'O' },
    { id: 'station', name: 'Train Station', letter: 'S' },
    { id: 'theater', name: 'Theater', letter: 'E' },
    { id: 'cinema', name: 'Cinema', letter: 'C' },
  ];
  const SUSPECTS = [
    { id: 'doctor', name: 'Doctor' },
    { id: 'photographer', name: 'Photographer' },
    { id: 'chef', name: 'Chef' },
    { id: 'actor', name: 'Actor' },
    { id: 'journalist', name: 'Journalist' },
    { id: 'pianist', name: 'Pianist' },
  ];
  const WEAPONS = [
    { id: 'candlestick', name: 'Candlestick' },
    { id: 'rope', name: 'Rope' },
    { id: 'wrench', name: 'Wrench' },
    { id: 'dagger', name: 'Dagger' },
    { id: 'revolver', name: 'Revolver' },
    { id: 'trophy', name: 'Trophy' },
  ];

  // Doors: the street cell in front of the door, and the screen direction
  // you walk from that cell to go INTO the building.
  const DOORS = [
    { room: 'hospital', x: 3, y: 5, dir: 'up' },
    { room: 'hospital', x: 6, y: 2, dir: 'left' },
    { room: 'museum', x: 8, y: 3, dir: 'right' },
    { room: 'museum', x: 12, y: 5, dir: 'up' },
    { room: 'library', x: 17, y: 2, dir: 'right' },
    { room: 'library', x: 20, y: 5, dir: 'up' },
    { room: 'hotel', x: 3, y: 6, dir: 'down' },
    { room: 'hotel', x: 6, y: 9, dir: 'left' },
    { room: 'station', x: 17, y: 8, dir: 'right' },
    { room: 'station', x: 20, y: 11, dir: 'up' },
    { room: 'theater', x: 4, y: 12, dir: 'down' },
    { room: 'theater', x: 8, y: 15, dir: 'left' },
    { room: 'cinema', x: 19, y: 12, dir: 'down' },
    { room: 'cinema', x: 15, y: 14, dir: 'right' },
  ];
  const STARTS = [[10, 15], [13, 15], [9, 13], [14, 13], [11, 14], [12, 14]];

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  function cell(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return null;
    return MAP[y][x];
  }
  function isStreet(x, y) { return cell(x, y) === '.'; }
  function roomByLetter(ch) { return PLACES.find(p => p.letter === ch) || null; }
  function roomRect(id) {
    const p = PLACES.find(r => r.id === id);
    let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (MAP[y][x] === p.letter) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // Positions: {room:'hospital'} or {x, y}
  const key = p => (p.room ? 'R:' + p.room : p.x + ',' + p.y);

  // One step from position p in screen direction d.
  // Returns {ok:true, pos, entered?} or {ok:false, reason:'wall'|'edge'|'building'|'obstacle'}
  function step(p, d) {
    if (p.room) {
      const door = DOORS.find(dr => dr.room === p.room && OPP[dr.dir] === d);
      if (!door) return { ok: false, reason: 'wall' };
      return { ok: true, pos: { x: door.x, y: door.y } };
    }
    const [dx, dy] = DIRS[d];
    const nx = p.x + dx, ny = p.y + dy;
    const c = cell(nx, ny);
    if (c === null) return { ok: false, reason: 'edge' };
    if (c === '.') return { ok: true, pos: { x: nx, y: ny } };
    if (c === '#') return { ok: false, reason: 'obstacle' };
    const room = roomByLetter(c);
    if (room) {
      const door = DOORS.find(dr => dr.room === room.id && dr.x === p.x && dr.y === p.y && dr.dir === d);
      if (door) return { ok: true, pos: { room: room.id }, entered: room.id };
      return { ok: false, reason: 'wall', building: room.name };
    }
    return { ok: false, reason: 'wall', building: 'Clock Tower' };
  }

  function neighbors(p) {
    const out = [];
    for (const d of Object.keys(DIRS)) {
      const s = step(p, d);
      if (s.ok) out.push({ d, pos: s.pos });
    }
    return out;
  }

  // Shortest path (list of positions, excluding start) from p to a room.
  // Never walks through other rooms.  firstDir forces the first step.
  function pathToRoom(p, roomId, firstDir) {
    if (p.room === roomId) return { path: [] };
    let startList = [{ pos: p, path: [] }];
    if (firstDir) {
      const s = step(p, firstDir);
      if (!s.ok) return { error: 'firstwall', reason: s.reason };
      if (s.pos.room && s.pos.room !== roomId) return { error: 'firstroom' };
      if (s.pos.room === roomId) return { path: [s.pos] };
      startList = [{ pos: s.pos, path: [s.pos] }];
    }
    const seen = new Set([key(p)]);
    startList.forEach(s => seen.add(key(s.pos)));
    const q = startList.slice();
    while (q.length) {
      const cur = q.shift();
      for (const n of neighbors(cur.pos)) {
        const k = key(n.pos);
        if (seen.has(k)) continue;
        seen.add(k);
        const np = cur.path.concat([n.pos]);
        if (n.pos.room) { if (n.pos.room === roomId) return { path: np }; continue; }
        q.push({ pos: n.pos, path: np });
      }
    }
    return { error: 'nopath' };
  }

  const api = { MAP, W, H, PLACES, SUSPECTS, WEAPONS, DOORS, STARTS, DIRS, OPP, cell, isStreet, roomRect, step, pathToRoom, key };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BOARD = api;
})(this);
