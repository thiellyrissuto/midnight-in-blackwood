// English checking for "Midnight in Blackwood".
// parseMove(text)  -> {ok:true, segments:[...]} | {ok:false, kind, message}
// parseGuess(text) -> {ok:true, suspect, weapon, place} | {ok:false, kind, message}

const NUMBERS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12,
};

const PLACE_RE = '(train station|railway station|railroad station|movie theater|movie theatre|hospital|museum|library|hotel|station|theater|theatre|cinema|movies)';
const PLACE_MAP = {
  'train station': 'station', 'railway station': 'station', 'railroad station': 'station', station: 'station',
  'movie theater': 'cinema', 'movie theatre': 'cinema', movies: 'cinema', cinema: 'cinema',
  hospital: 'hospital', museum: 'museum', library: 'library', hotel: 'hotel', theater: 'theater', theatre: 'theater',
};
const PLACE_NAMES = {
  hospital: 'Hospital', museum: 'Museum', library: 'Library', hotel: 'Hotel',
  station: 'Train Station', theater: 'Theater', cinema: 'Cinema',
};

// Portuguese words a Brazilian student is likely to mix in.
const PT_DIRS = ['direita', 'esquerda', 'cima', 'baixo', 'frente', 'tras', 'trás', 'reto', 'acima', 'abaixo'];
const PT_PLACES = ['museu', 'biblioteca', 'teatro', 'estação', 'estacao', 'trem', 'cinema', 'hospital', 'hotel'];
const PT_WORDS = ['pela', 'pelo', 'para', 'pra', 'ir', 'quero', 'vou', 'andar', 'casa', 'casas', 'caminho', 'lado',
  'até', 'ate', 'mover', 'vai', 'eu', 'com', 'na', 'no', 'em', 'do', 'da', 'de', 'um', 'uma', 'dois', 'duas', 'três',
  'tres', 'quatro', 'cinco', 'seis', 'espaços', 'espacos', 'acho', 'foi', 'arma', 'faca', 'corda', 'castiçal',
  'castical', 'chave', 'troféu', 'trofeu', 'revólver', 'médico', 'medico', 'fotógrafo', 'fotografo', 'cozinheiro',
  'ator', 'jornalista', 'pianista', 'assassino', 'sim', 'não', 'nao', 'ou', 'depois', 'então', 'entao', 'pelas', 'pelos'];

// Key words the student might misspell (typo help).
const KEY_WORDS = ['left', 'right', 'down', 'want', 'would', 'like', 'spaces', 'space', 'steps', 'hospital', 'museum',
  'library', 'hotel', 'station', 'train', 'theater', 'theatre', 'cinema', 'doctor', 'photographer', 'chef', 'actor',
  'journalist', 'pianist', 'candlestick', 'rope', 'wrench', 'dagger', 'revolver', 'trophy', 'think', 'murderer',
  'weapon', 'happened', 'through', 'taking', 'path', 'walk', 'move', 'two', 'three', 'four', 'five', 'with'];
const COMMON_OK = new Set(['the', 'to', 'go', 'up', 'i', 'a', 'an', 'it', 'is', 'was', 'and', 'in', 'on', 'at', 'by',
  'my', 'me', 'we', 'us', 'let', 'will', 'one', 'six', 'way', 'then', 'now', 'run', 'head', 'turn', 'get', 'take',
  'with', 'what', 'who', 'that', 'this', 'there', 'here', 'her', 'his', 'him', 'he', 'she', 'did', 'do', 'be',
  'went', 'gone', 'cook', 'gun', 'knife', 'cup', 'candle', 'doc', 'dr', 'killer', 'kill', 'killed', 'murder',
  'murdered', 'crime', 'think', 'thinks', 'guess', 'like', 'liked', 'lift', 'light', 'night', 'might', 'right',
  'rights', 'lefts', 'side', 'sides', 'want', 'wants', 'went', 'want', 'wall', 'walk', 'walks', 'walking', 'talk',
  'move', 'moves', 'moving', 'mover', 'more', 'space', 'spaces', 'step', 'steps', 'stop', 'path', 'paths', 'part',
  'rope', 'hope', 'robe', 'down', 'town', 'dawn', 'own', 'chef', 'chief', 'actor', 'actors', 'actress', 'hotel',
  'hostel', 'motel', 'would', 'could', 'should', 'wood', 'with', 'width', 'within', 'without', 'trophy', 'two',
  'too', 'tow', 'three', 'there', 'free', 'tree', 'four', 'for', 'fours', 'your', 'five', 'fine', 'fire', 'dive',
  'taking', 'making', 'baking', 'through', 'though', 'thought', 'tough', 'weapon', 'weapons', 'happened', 'happen',
  'happens', 'station', 'stations', 'train', 'trains', 'rain', 'library', 'museum', 'hospital', 'theater', 'theatre',
  'cinema', 'doctor', 'doctors', 'pianist', 'piano', 'pianists', 'dagger', 'daggers', 'wrench', 'french', 'revolver',
  'journalist', 'photographer', 'candlestick', 'murderer', 'think', 'thing', 'things', 'thank', 'like', 'lake',
  'bike', 'mike', 'want', 'wand', 'went', 'what', 'just', 'last', 'left', 'loft', 'lift', 'lest', 'leaf', 'right',
  'fight', 'sight', 'tight', 'night', 'bright', 'light', 'might', 'write', 'ride', 'rid', 'up', 'cup', 'pup', 'move',
  'love', 'have', 'hove', 'mode', 'use', 'used', 'using', 'go', 'going', 'goes', 'way', 'ways', 'say', 'stay',
  'may', 'day', 'pay', 'play', 'players', 'player', 'is', 'was', 'were', 'his', 'has', 'as', 'its', "it's",
  'chefs', 'cooks', 'close', 'closer', 'case', 'cases', 'gas', 'room', 'rooms', 'door', 'doors', 'the', 'then',
  'them', 'they', 'these', 'those', 'their', 'there', 'where', 'were', 'here', 'hear', 'near', 'clear', 'year',
  'steps', 'stops', 'step', 'stop', 'shop', 'ship', 'slip', 'also', 'all', 'ball', 'call', 'fall', 'hall',
  'tall', 'small', 'wall', 'walls', 'well', 'will', 'still', 'fill', 'pill', 'hill', 'kill', 'bill']);

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
  }
  return dp[a.length][b.length];
}

function normalize(raw) {
  let s = ' ' + String(raw || '').toLowerCase() + ' ';
  s = s.replace(/[’‘`´]/g, "'").replace(/[“”"]/g, ' ');
  s = s.replace(/[.!?;:()\[\]]+/g, ' ').replace(/,/g, ' , ').replace(/-/g, ' ');
  const contractions = [
    [/\bi'll\b/g, 'i will'], [/\bill\b(?= (go|walk|move|run|head|take|turn|enter|visit|try|step))/g, 'i will'],
    [/\bi'd\b/g, 'i would'], [/\bid\b(?= like)/g, 'i would'], [/\bi'm\b/g, 'i am'], [/\bim\b/g, 'i am'],
    [/\blet's\b/g, 'let us'], [/\blets\b/g, 'let us'], [/\bwe'll\b/g, 'we will'], [/\bi've\b/g, 'i have'],
    [/\bit's\b/g, 'it is'], [/\bthat's\b/g, 'that is'], [/\bthere's\b/g, 'there is'], [/\bwanna\b/g, 'want to'],
    [/\bgonna\b/g, 'going to'], [/\bgotta\b/g, 'have to'], [/\bdon't\b/g, 'do not'], [/\bcan't\b/g, 'cannot'],
    [/\bwe're\b/g, 'we are'], [/\byou're\b/g, 'you are'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'],
    [/\bwasn't\b/g, 'was not'], [/\bisn't\b/g, 'is not'], [/\bi wil\b/g, 'i will'],
  ];
  for (const [re, rep] of contractions) s = s.replace(re, rep);
  s = s.replace(/'s\b/g, ' s').replace(/'/g, '');
  s = s.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, (m) => String(NUMBERS[m]));
  s = s.replace(/\b(a|an|a single) (space|square|step|cell|tile|block|move|house)\b/g, '1 $2');
  s = s.replace(/\bonce\b/g, '1 time').replace(/\btwice\b/g, '2 times');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function fail(kind, message) { return { ok: false, kind, message }; }

// Words that are not English (Portuguese) or are probable typos of key words.
function checkWords(s) {
  const words = s.split(' ').filter(w => w && w !== ',');
  const pt = words.filter(w => PT_WORDS.includes(w) || PT_DIRS.includes(w) || (PT_PLACES.includes(w) && !['cinema', 'hospital', 'hotel'].includes(w)));
  if (pt.length) {
    if (pt.some(w => PT_DIRS.includes(w))) return fail('language', 'Please write the direction in English: left, right, up or down.');
    if (pt.some(w => PT_PLACES.includes(w))) return fail('language', `"${pt.find(w => PT_PLACES.includes(w))}" is Portuguese. How do we say this place in English? Look at the map.`);
    return fail('language', `"${pt[0]}" is not an English word. Can you write that part in English?`);
  }
  for (const w of words) {
    if (/^\d+$/.test(w) || w.length < 4 || COMMON_OK.has(w)) continue;
    for (const k of KEY_WORDS) {
      if (w === k) break;
      const d = levenshtein(w, k);
      if ((d === 1 && k.length >= 4) || (d === 2 && k.length >= 8)) {
        return fail('spelling', `Check your spelling: did you mean "${k}"?`);
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- MOVES
const MOTION = 'go|walk|move|run|head|step|travel|turn|get|come|return|hurry|jump|enter|visit|reach|cross';
const MOTION_ING = 'going|walking|moving|running|heading|stepping|travelling|traveling|turning|getting|coming|returning|hurrying|jumping|entering|visiting|reaching|crossing';
const NO_PREP_VERBS = ['enter', 'visit', 'reach', 'entering', 'visiting', 'reaching'];

const GRAMMAR_HINTS = [
  [new RegExp(`\\b(want|wants|need|needs|wish|decide|choose|plan|try|prefer) (${MOTION})\\b`), m => `What word comes after "${m[1]}" before another verb?`],
  [new RegExp(`\\bwould (like|love|prefer) (${MOTION})\\b`), m => `What word comes after "would ${m[1]}" before another verb?`],
  [new RegExp(`\\b(will|can|could|should|must|let us|might|shall) to (${MOTION})\\b`), m => `After "${m[1]}", we don't use "to". Try: "${m[1] === 'let us' ? "Let's" : 'I ' + m[1]} ${m[2]}..."`],
  [new RegExp(`\\b(to|will|can|let us|would|could|should) (going|walking|moving|running|heading|goes|went|walked|moved|walks|moves|gone)\\b`), m => `After "${m[1] === 'let us' ? "let's" : m[1]}", use the simple form of the verb: "go", not "${m[2]}".`],
  [/\bi (wants|needs|goes|walks|moves|runs|thinks|likes)\b/, m => `With "I", we don't add -s: "I ${m[1].replace(/s$/, '')}".`],
  [new RegExp(`^(?:i|we) (${MOTION_ING})\\b`), m => `Something is missing: "I ___ ${m[1]}..." Which little word goes there?`],
  [new RegExp(`\\b(?:i am|we are) (${MOTION})\\b`), m => `"I am ${m[1]}" is not correct. Try "I am going..." or "I want to ${m[1]}..."`],
  [new RegExp(`\\bgoing (${MOTION})\\b`), m => `What word comes after "going" before another verb? (I am going ___ ${m[1]})`],
  [/\bto the (up|down)\b/, m => `We say "go ${m[1]}", without "to the".`],
  [/\b(to|on|by|from|towards|toward) (left|right)\b/, m => `Which small word is missing? "${m[1]} ___ ${m[2]}"`],
  [/\b(in|at) the (left|right)\b(?! (path|way|road|street|side|route))/, m => `We say "to the ${m[2]}", not "${m[1]} the ${m[2]}".`],
  [/\benter (?:to|in) (?:the )?/, () => `We say "enter the place" without "to" or "in". Example: "I want to enter the library."`],
  [new RegExp(`\\b(to|into|inside|towards|toward) ${PLACE_RE}\\b`), m => `Which small word is missing before "${m[2]}"? (${m[1]} ___ ${m[2]})`],
  [new RegExp(`\\b(${MOTION}) (?:the )${PLACE_RE}\\b`), m => NO_PREP_VERBS.includes(m[1]) ? null : `Which small word is missing? "${m[1]} ___ the ${m[2]}"`],
  [/\b1 (spaces|squares|steps|cells|tiles|blocks|moves|houses)\b/, m => `Only one, so use the singular: "1 ${m[1].replace(/s$/, '')}".`],
  [/\b([2-9]|1\d) (space|square|step|cell|tile|block|move|house|time)\b/, m => `${m[1]} is more than one. Check the word "${m[2]}".`],
  [/\b(north|south|east|west)\b/, () => 'On this map we use the screen directions: up, down, left or right.'],
  [/\b(straight|forward|forwards|ahead|back|backwards|backward)\b/, m => `"${m[1]}" is not clear on this map. Please use up, down, left or right.`],
];

const PREAMBLES = [
  /^i (?:really |just )?(?:want|need|have|decide|choose|plan|wish|would like|would love|would prefer|prefer|am going|am ready|am trying|try) to /,
  /^we (?:want|need|have|would like|are going) to /,
  /^(?:let us|let me) /,
  /^(?:can|could|may) (?:i|we) (?:please )?/,
  /^(?:i|we) (?:will |would |shall |can |could |should |must |might |may |)(?=(?:GO)\b)/,
  /^(?:i|we) (?:am|are) (?=(?:GOING)\b)/,
  /^(?:my move is|my plan is|the plan is) to /,
  /^/,
];

function preambleList() {
  return PREAMBLES.map(re => new RegExp(re.source.replace('GOING', MOTION_ING).replace('GO', MOTION)));
}

const DIR_WORD = { left: 'left', right: 'right', up: 'up', down: 'down', upward: 'up', upwards: 'up', downward: 'down', downwards: 'down', leftward: 'left', leftwards: 'left', rightward: 'right', rightwards: 'right', top: 'up', upper: 'up', bottom: 'down', lower: 'down' };

const COMPONENTS = [
  // filler words
  { re: /^(?:please|now|again|ok|okay|quickly|fast|slowly|carefully|here|there|this time|for me)\b/, f: () => {} },
  // "by taking the path on the right"
  { re: /^(?:by |while |and )?(?:taking|using|following|choosing|going (?:along|through|by)|through|via|along|by|on|take|use|follow) (?:the |my |a )?(?:path|way|road|street|route|corridor|hallway|side|lane|passage) (?:on|to|at|in) (?:the |my )?(left|right|top|bottom)\b/, f: (m, s) => { s.initDir = DIR_WORD[m[1]]; } },
  { re: /^(?:by |while )?(?:taking|using|following|choosing|going (?:along|through|by)|through|via|along|by|on|take|use|follow) (?:the |my )?(left|right|top|bottom|upper|lower)(?: hand)?(?: side| path| way| road| street| route| corridor| lane| passage)?(?: side)?\b/, f: (m, s) => { s.initDir = DIR_WORD[m[1]]; } },
  { re: /^(?:but |and )?(?:by )?(?:first )?(?:going |turning |moving |walking )?(left|right|up|down) first\b/, f: (m, s) => { s.initDir = DIR_WORD[m[1]]; } },
  { re: /^(?:first )?(?:going|turning) (left|right|up|down)\b/, f: (m, s) => { s.initDir = DIR_WORD[m[1]]; } },
  // destination
  { re: new RegExp(`^(?:(all the way to|up to|over to|back to|straight to|directly to|to|into|inside|towards|toward|in|until|till) )?(?:the )${PLACE_RE}\\b`), f: (m, s) => { s.dest = PLACE_MAP[m[2]]; s.prep = m[1] || ''; } },
  // count
  { re: /^(?:for )?(\d+) (?:more )?(?:spaces?|squares?|steps?|cells?|tiles?|moves?|blocks?|times?|houses?)\b/, f: (m, s) => { s.count = (s.count || 0) + Number(m[1]); } },
  { re: /^(\d+)\b/, f: (m, s) => { s.count = (s.count || 0) + Number(m[1]); } },
  { re: /^(?:all the way|as far as (?:i|we) can|as far as possible|as much as (?:i|we) can|until the (?:wall|end))\b/, f: (m, s) => { s.max = true; } },
  { re: /^(?:a few|some|many|several|a lot of|lots of)(?: spaces| squares| steps)?\b/, f: (m, s) => { s.vague = true; } },
  // direction
  { re: /^(?:to the |towards the |toward the |to my |on the |the )?(left|right|leftwards?|rightwards?)(?: side)?\b/, f: (m, s) => { s.dirs.push(DIR_WORD[m[1]]); } },
  { re: /^(up|down|upwards?|downwards?)\b/, f: (m, s) => { s.dirs.push(DIR_WORD[m[1]]); } },
  { re: /^(?:spaces?|squares?|steps?)\b/, f: () => {} },
];

function parseComponents(rest, seg) {
  let r = rest.trim();
  let guard = 0;
  while (r.length && guard++ < 30) {
    let hit = false;
    for (const c of COMPONENTS) {
      const m = r.match(c.re);
      if (m && m[0].length) {
        c.f(m, seg);
        r = r.slice(m[0].length).trim();
        hit = true;
        break;
      }
    }
    if (!hit) return r; // leftover text
  }
  return '';
}

function parseSegment(text, isFirst) {
  const verbRe = new RegExp(`^(${MOTION}|${MOTION_ING})\\b`);
  let best = null;
  for (const pre of preambleList()) {
    const pm = text.match(pre);
    if (!pm) continue;
    let rest = text.slice(pm[0].length).trim();
    const vm = rest.match(verbRe);
    const seg = { dirs: [], verb: null };
    if (vm) { seg.verb = vm[1]; rest = rest.slice(vm[0].length).trim(); }
    else if (pm[0].length && !/(?:am|are) $/.test(pm[0])) {
      // preamble but no verb ("I want to the hospital")
      if (!rest) { best = best || { incompleteVerb: true, pre: pm[0].trim() }; continue; }
      if (!isFirst) { /* allow "then up 2" */ } else { best = best || { missingVerb: true, pre: pm[0].trim(), rest }; continue; }
    } else if (!vm && isFirst) {
      continue;
    }
    if (seg.verb === 'turn') rest = rest.replace(/^around\b/, '').trim();
    if (seg.verb === 'get' || seg.verb === 'getting') rest = rest.replace(/^(?:out|in)\b/, '').trim();
    const leftover = parseComponents(rest, seg);
    if (leftover) { best = best || { leftover, seg }; continue; }
    return { seg };
  }
  if (!isFirst) {
    const seg = { dirs: [], verb: null };
    const leftover = parseComponents(text, seg);
    if (!leftover) return { seg };
  }
  return best || { noVerb: true };
}

function parseMove(raw) {
  const s = normalize(raw).replace(/ , /g, ' ').replace(/,/g, ' ').trim();
  if (!s) return fail('empty', 'Write your move in English. Example: "I want to go left."');
  const w = checkWords(s);
  if (w) return w;
  for (const [re, fn] of GRAMMAR_HINTS) {
    const m = s.match(re);
    if (m) { const msg = fn(m); if (msg) return fail('grammar', msg); }
  }
  if (/^(?:i|we) (?:will |would |shall |can |could |should |might )?(?:stay|wait|stop)\b/.test(s) || /^(?:let us |let me )?(?:stay|wait)\b/.test(s)) {
    return { ok: true, stay: true, segments: [] };
  }
  const parts = s.split(/ (?:and then|and after that|after that|and next|then|and) /);
  const segments = [];
  for (let i = 0; i < parts.length; i++) {
    const r = parseSegment(parts[i].trim(), i === 0);
    if (r.incompleteVerb) return fail('incomplete', `"${cap(r.pre)}"... what? Add a verb, like "go".`);
    if (r.missingVerb) return fail('grammar', `A verb is missing after "${cap(r.pre)}". Which verb do we use for moving? (${cap(r.pre)} ___ ${/^(?:the )/.test(r.rest) ? 'to ' : ''}${r.rest})`);
    if (r.noVerb) {
      if (i === 0) {
        const tmp = { dirs: [] };
        if (!parseComponents(s, tmp) && (tmp.dirs.length || tmp.dest)) return fail('incomplete', 'Please write a complete sentence. For example: "I want to go left."');
        return fail('grammar', "I don't understand this sentence. Try something like \"I want to go up\" or \"I'd like to go to the museum.\"");
      }
      return fail('grammar', `I don't understand this part: "${parts[i]}".`);
    }
    if (r.leftover) {
      return fail('grammar', `I don't understand this part: "${r.leftover}". Check the word order.`);
    }
    const seg = r.seg;
    if (seg.dest && !seg.prep && seg.verb && !NO_PREP_VERBS.includes(seg.verb)) {
      return fail('grammar', `Which small word is missing? "${seg.verb} ___ the ${PLACE_NAMES[seg.dest].toLowerCase()}"`);
    }
    if (seg.dest && seg.verb && NO_PREP_VERBS.includes(seg.verb) && seg.prep && seg.prep !== 'into') {
      return fail('grammar', `We say "${seg.verb} the ${PLACE_NAMES[seg.dest].toLowerCase()}" without "${seg.prep}".`);
    }
    if (seg.dirs.length > 1) {
      const uniq = [...new Set(seg.dirs)];
      if (uniq.length > 1) return fail('incomplete', `You wrote two directions (${uniq.join(' and ')}). Use "and then" between them, or choose one.`);
    }
    if (seg.vague) return fail('incomplete', 'How many spaces exactly? Use a number.');
    if (!seg.dest && seg.initDir && !seg.dirs.length) seg.dirs.push(seg.initDir), seg.initDir = null;
    if (seg.dest && seg.dirs.length && !seg.initDir) seg.initDir = seg.dirs[0];
    if (!seg.dest && !seg.dirs.length) {
      if (seg.count || seg.max) return fail('incomplete', 'Which direction? Left, right, up or down?');
      return fail('incomplete', i === 0 ? 'Where would you like to go?' : 'Where do you want to go after that?');
    }
    if (seg.count === 0) return fail('incomplete', 'Zero spaces? How many spaces do you want to move?');
    segments.push({ dir: seg.dest ? null : seg.dirs[0], count: seg.count || null, max: !!seg.max, dest: seg.dest || null, initDir: seg.initDir || null });
  }
  return { ok: true, segments };
}

function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

// ---------------------------------------------------------------- GUESSES
const SUSPECT_SYN = [
  ['piano player', 'pianist'], ['pianist', 'pianist'], ['photographer', 'photographer'], ['photo guy', 'photographer'],
  ['doctor', 'doctor'], ['doc', 'doctor'], ['dr', 'doctor'], ['chef', 'chef'], ['cook', 'chef'],
  ['actress', 'actor'], ['actor', 'actor'], ['journalist', 'journalist'], ['reporter', 'journalist'],
];
const WEAPON_SYN = [
  ['candle holder', 'candlestick'], ['candlestick', 'candlestick'], ['candle', 'candlestick'],
  ['rope', 'rope'], ['cord', 'rope'], ['wrench', 'wrench'], ['spanner', 'wrench'],
  ['dagger', 'dagger'], ['knife', 'dagger'], ['revolver', 'revolver'], ['gun', 'revolver'], ['pistol', 'revolver'],
  ['trophy', 'trophy'], ['cup', 'trophy'], ['award', 'trophy'],
];
const PLACE_SYN = [
  ['train station', 'station'], ['railway station', 'station'], ['movie theater', 'cinema'], ['movie theatre', 'cinema'],
  ['hospital', 'hospital'], ['museum', 'museum'], ['library', 'library'], ['hotel', 'hotel'], ['station', 'station'],
  ['theater', 'theater'], ['theatre', 'theater'], ['cinema', 'cinema'], ['movies', 'cinema'],
];
const SUSPECT_NAMES = { doctor: 'Doctor', photographer: 'Photographer', chef: 'Chef', actor: 'Actor', journalist: 'Journalist', pianist: 'Pianist' };
const WEAPON_NAMES = { candlestick: 'Candlestick', rope: 'Rope', wrench: 'Wrench', dagger: 'Dagger', revolver: 'Revolver', trophy: 'Trophy' };

function findAll(s, syn) {
  const found = [];
  let t = ' ' + s + ' ';
  for (const [w, id] of syn) {
    const re = new RegExp(`(?<=\\s)${w}s?(?=\\s)`, 'g');
    let m;
    while ((m = re.exec(t))) {
      found.push({ id, word: w, index: m.index });
      t = t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length);
      re.lastIndex = 0;
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

const OPENERS = /^(?:i (?:really )?(?:think|believe|guess|suspect|accuse|bet|suppose|say|know|am sure|am certain|am pretty sure)|my (?:guess|theory|answer|idea) is|in my opinion|maybe|perhaps|probably|it (?:was|is)|the (?:murderer|killer|criminal|culprit|guilty person)|the crime|the weapon|it must (?:have been|be)|i would say)\b/;

function parseGuess(raw) {
  const s = normalize(raw).replace(/ , /g, ' ').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return fail('empty', 'Write your guess. Example: "I think it was the Chef in the Library with the Rope."');
  const w = checkWords(s);
  if (w) return w;
  const susWords = SUSPECT_SYN.map(x => x[0]).join('|');
  if (new RegExp(`\\bmurder (?:is|was|must be|could be) (?:the |a )?(?:${susWords})\\b`).test(s) || /\bthe murder (?:is|was)\b(?! (?:in|at|committed|done|happened))/.test(s) || /\bthe murder did\b/.test(s)) {
    return fail('vocabulary', 'Murder is the crime. What do we call the person?');
  }
  if (/^i (?:think|believe|guess) (?:was|is)\b/.test(s)) return fail('grammar', 'Who or what was? Try: "I think it was..."');
  if (/\bit were\b/.test(s)) return fail('grammar', 'With "it", we say "it was".');
  if (/^i (?:thinks|believes|guesses|suspects)\b/.test(s)) return fail('grammar', 'With "I", we don\'t add -s: "I think".');
  if (!OPENERS.test(s)) return fail('grammar', 'Start your guess with "I think..." Example: "I think it was the Chef in the Library with the Rope."');

  const sus = findAll(s, SUSPECT_SYN), wea = findAll(s, WEAPON_SYN), pla = findAll(s, PLACE_SYN);
  const uniq = arr => [...new Set(arr.map(x => x.id))];
  const us = uniq(sus), uw = uniq(wea), up = uniq(pla);
  if (us.length > 1) return fail('incomplete', `You mentioned ${us.length} suspects (${us.map(x => SUSPECT_NAMES[x]).join(', ')}). Choose only one.`);
  if (uw.length > 1) return fail('incomplete', `You mentioned ${uw.length} weapons (${uw.map(x => WEAPON_NAMES[x]).join(', ')}). Choose only one.`);
  if (up.length > 1) return fail('incomplete', `You mentioned ${up.length} places (${up.map(x => PLACE_NAMES[x]).join(', ')}). Choose only one.`);
  const missing = [];
  if (!us.length) missing.push('WHO (the suspect)');
  if (!up.length) missing.push('WHERE (the place)');
  if (!uw.length) missing.push('WITH WHAT (the weapon)');
  if (missing.length) return fail('incomplete', `A complete guess has 3 parts: who, where and with what. You forgot: ${missing.join(' and ')}.`);

  // Prepositions before place and weapon.
  const before = (idx) => s.slice(0, idx).trim().split(' ').slice(-4).join(' ');
  const wBefore = before(wea[0].index - 1);
  const weaponOk = /\b(?:with|using|used|use)(?: (?:the|a|an|his|her|this|that))?$/.test(wBefore) || /\bweapon (?:was|is|must be|could be)(?: (?:the|a|an))?$/.test(wBefore) || /\b(?:the|a)$/.test(wBefore) && /\b(?:used|using)\b/.test(s);
  if (!weaponOk) return fail('grammar', `How do we connect the weapon to the sentence? Try "... with the ${wea[0].word}."`);
  const pBefore = before(pla[0].index - 1);
  const placeOk = /\b(?:in|at|inside|from|near)(?: (?:the|a))?$/.test(pBefore) || /\b(?:place|location|room|scene) (?:was|is)(?: (?:the|a))?$/.test(pBefore);
  if (!placeOk) return fail('grammar', `Which word comes before the place? Try "... in the ${pla[0].word}."`);
  return { ok: true, suspect: us[0], weapon: uw[0], place: up[0] };
}

module.exports = { parseMove, parseGuess, normalize, PLACE_NAMES, SUSPECT_NAMES, WEAPON_NAMES };
