// Original illustrations for Midnight in Blackwood (all hand-built SVG).
(function () {
  const INK = '#1a1426';
  const GOLD = '#d4a94f';

  // ---------- portraits (viewBox 0 0 100 120)
  function bg(id, c1, c2) {
    return `<defs><radialGradient id="bg-${id}" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>
    <rect width="100" height="120" fill="url(#bg-${id})"/>
    <circle cx="80" cy="18" r="9" fill="#f4e7b8" opacity=".85"/><circle cx="84" cy="15" r="8" fill="${c1}" opacity=".9"/>`;
  }
  function head(skin, opts = {}) {
    const blush = opts.blush !== false ? `<ellipse cx="39" cy="62" rx="4" ry="2.4" fill="#e88a7a" opacity=".45"/><ellipse cx="61" cy="62" rx="4" ry="2.4" fill="#e88a7a" opacity=".45"/>` : '';
    const mouth = opts.mouth || `<path d="M44 66 Q50 70 56 66" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    const eyes = opts.eyes || `<ellipse cx="43" cy="55" rx="2.2" ry="2.8" fill="${INK}"/><ellipse cx="57" cy="55" rx="2.2" ry="2.8" fill="${INK}"/>
      <circle cx="43.8" cy="54" r=".8" fill="#fff"/><circle cx="57.8" cy="54" r=".8" fill="#fff"/>`;
    return `<rect x="44" y="68" width="12" height="12" fill="${skin}"/>
      <ellipse cx="50" cy="55" rx="17" ry="19" fill="${skin}" stroke="${INK}" stroke-width="1.5"/>
      <ellipse cx="33.5" cy="57" rx="3" ry="4.5" fill="${skin}" stroke="${INK}" stroke-width="1.2"/>
      <ellipse cx="66.5" cy="57" rx="3" ry="4.5" fill="${skin}" stroke="${INK}" stroke-width="1.2"/>
      ${eyes}${blush}${mouth}
      <path d="M50 57 Q48 62 50.5 63" stroke="${INK}" stroke-width="1.2" fill="none" opacity=".6"/>`;
  }
  function body(color, extra = '') {
    return `<path d="M14 120 Q16 86 40 80 L60 80 Q84 86 86 120 Z" fill="${color}" stroke="${INK}" stroke-width="1.5"/>${extra}`;
  }

  const SUSPECT_ART = {
    doctor: () => `${bg('doctor', '#2f6f7a', '#0d2430')}
      ${body('#f3f5f7', `<path d="M40 80 L50 100 L60 80" fill="#9fc7e6" stroke="${INK}" stroke-width="1.2"/>
        <path d="M40 80 L46 120 M60 80 L54 120" stroke="#c9d2da" stroke-width="2"/>
        <path d="M38 82 Q30 100 42 104 Q52 106 52 96" stroke="#555d66" stroke-width="2.6" fill="none"/>
        <circle cx="52" cy="95" r="4" fill="#9aa3ad" stroke="${INK}" stroke-width="1.2"/>
        <rect x="64" y="96" width="10" height="3" fill="#e5484d"/><rect x="67.5" y="92.5" width="3" height="10" fill="#e5484d"/>`)}
      ${head('#f1c9a5')}
      <path d="M33 50 Q32 32 50 31 Q68 32 67 50 Q64 40 50 40 Q38 40 33 50Z" fill="#6b4226" stroke="${INK}" stroke-width="1.3"/>
      <path d="M34 44 Q50 36 66 44" stroke="#3d4650" stroke-width="2.5" fill="none"/>
      <circle cx="50" cy="38" r="7" fill="#dfe6ec" stroke="${INK}" stroke-width="1.3"/><circle cx="50" cy="38" r="2.5" fill="#7fb1d6"/>
      <circle cx="43" cy="55" r="5.5" fill="none" stroke="${INK}" stroke-width="1.4"/><circle cx="57" cy="55" r="5.5" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M48.5 55 H51.5" stroke="${INK}" stroke-width="1.4"/>`,

    photographer: () => `${bg('photographer', '#6a3d6b', '#1b0f24')}
      ${body('#3b4a5e', `<path d="M38 80 L44 92 L50 82 L56 92 L62 80" fill="#e8c35a" stroke="${INK}" stroke-width="1.2"/>
        <path d="M36 82 L44 92 M64 82 L56 92" stroke="#c0392b" stroke-width="3"/>
        <rect x="31" y="92" width="38" height="22" rx="4" fill="#26272c" stroke="${INK}" stroke-width="1.5"/>
        <rect x="35" y="88" width="10" height="5" rx="1.5" fill="#3a3b42"/>
        <circle cx="50" cy="103" r="9" fill="#55575f" stroke="${INK}" stroke-width="1.5"/><circle cx="50" cy="103" r="5.5" fill="#1c2a44"/><circle cx="48" cy="101" r="1.8" fill="#9ad0ff"/>
        <rect x="60" y="95" width="6" height="3" rx="1" fill="${GOLD}"/>`)}
      ${head('#c98e65')}
      <path d="M33 52 Q34 40 44 39 L60 39 Q67 42 67 52 Q60 45 50 45 Q40 45 33 52Z" fill="#2a1a12"/>
      <ellipse cx="47" cy="38" rx="21" ry="7.5" fill="#c0392b" stroke="${INK}" stroke-width="1.4" transform="rotate(-8 47 38)"/>
      <circle cx="47" cy="30" r="2" fill="#c0392b" stroke="${INK}" stroke-width="1"/>`,

    chef: () => `${bg('chef', '#7a5a2f', '#24170a')}
      ${body('#fbfbf7', `<circle cx="43" cy="96" r="1.8" fill="#bbb"/><circle cx="57" cy="96" r="1.8" fill="#bbb"/><circle cx="43" cy="106" r="1.8" fill="#bbb"/><circle cx="57" cy="106" r="1.8" fill="#bbb"/>
        <path d="M40 80 Q50 92 60 80 L56 88 Q50 92 44 88Z" fill="#d63b3b" stroke="${INK}" stroke-width="1.2"/>`)}
      ${head('#efc29b', { mouth: `<path d="M41 64 Q46 60 50 63 Q54 60 59 64 Q55 66 50 65 Q45 66 41 64Z" fill="#5a3218" stroke="${INK}" stroke-width="1"/><path d="M46 69 Q50 71 54 69" stroke="${INK}" stroke-width="1.5" fill="none"/>` })}
      <rect x="35" y="30" width="30" height="13" fill="#fff" stroke="${INK}" stroke-width="1.4"/>
      <path d="M34 32 Q26 22 36 16 Q40 6 50 10 Q60 4 65 15 Q75 20 66 32Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>
      <path d="M43 30 V20 M50 30 V17 M57 30 V20" stroke="#ddd" stroke-width="1.4"/>`,

    actor: () => `${bg('actor', '#7a2f3d', '#22080f')}
      ${body('#5b2a86', `<path d="M36 80 L44 88 L40 96 L50 90 L60 96 L56 88 L64 80" fill="#fff" stroke="${INK}" stroke-width="1.2"/>
        <path d="M44 86 L50 90 L56 86 L56 94 L50 90 L44 94Z" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>
        <g transform="translate(62 92) rotate(12)"><path d="M0 0 Q10 -3 20 0 Q20 14 10 18 Q0 14 0 0Z" fill="#f4d58a" stroke="${INK}" stroke-width="1.3"/>
        <path d="M4 5 Q6 3 8 5 M12 5 Q14 3 16 5" stroke="${INK}" stroke-width="1.3" fill="none"/><path d="M5 10 Q10 15 15 10" stroke="${INK}" stroke-width="1.4" fill="none"/>
        <path d="M10 18 L8 26" stroke="#8a5a2b" stroke-width="2"/></g>`)}
      ${head('#f5d0b5', { eyes: `<path d="M40 55 Q43 52 46 55" stroke="${INK}" stroke-width="2" fill="none"/><path d="M54 55 Q57 52 60 55" stroke="${INK}" stroke-width="2" fill="none"/>`, mouth: `<path d="M43 65 Q50 72 57 65 Z" fill="#8b2232" stroke="${INK}" stroke-width="1.3"/>` })}
      <path d="M32 54 Q28 36 40 33 Q44 26 52 30 Q60 26 64 33 Q74 38 68 54 Q66 44 60 42 Q56 46 50 42 Q44 46 40 42 Q34 44 32 54Z" fill="#c9792e" stroke="${INK}" stroke-width="1.3"/>
      <path d="M40 48 L46 47 M54 47 L60 48" stroke="${INK}" stroke-width="1.6"/>`,

    journalist: () => `${bg('journalist', '#3c5a3a', '#0f1b10')}
      ${body('#c6a774', `<path d="M38 80 L50 98 L62 80" fill="#f1f1f1" stroke="${INK}" stroke-width="1.2"/>
        <path d="M47 84 L50 98 L53 84 L50 81Z" fill="#2d4f7c"/>
        <path d="M38 80 L30 104 M62 80 L70 104" stroke="#a78a5a" stroke-width="2.5"/>
        <g transform="translate(20 92) rotate(-10)"><rect width="20" height="24" rx="2" fill="#fffbe9" stroke="${INK}" stroke-width="1.3"/>
        <path d="M3 6 H17 M3 10 H17 M3 14 H14 M3 18 H12" stroke="#8a8a8a" stroke-width="1.2"/>
        <rect x="-2" y="0" width="24" height="3" fill="#8b3a3a"/></g>
        <rect x="72" y="88" width="3.5" height="22" fill="#f0c040" stroke="${INK}" stroke-width="1" transform="rotate(20 74 99)"/>`)}
      ${head('#8d5a3b')}
      <path d="M33 50 Q33 40 50 40 Q67 40 67 50 Q60 46 50 46 Q40 46 33 50Z" fill="#1d1411"/>
      <path d="M24 44 Q50 36 76 44 Q72 47 50 45 Q28 47 24 44Z" fill="#4a3b2d" stroke="${INK}" stroke-width="1.3"/>
      <path d="M33 43 Q34 24 50 24 Q66 24 67 43Z" fill="#5a4836" stroke="${INK}" stroke-width="1.4"/>
      <rect x="34" y="37" width="32" height="5" fill="#2b2119"/>
      <rect x="55" y="29" width="12" height="9" fill="#fff" stroke="${INK}" stroke-width=".8" transform="rotate(8 61 33)"/>
      <text x="61" y="35.6" font-size="4.2" text-anchor="middle" font-family="Arial" font-weight="700" fill="#111" transform="rotate(8 61 33)">PRESS</text>`,

    pianist: () => `${bg('pianist', '#2b3d78', '#0a0f26')}
      ${body('#16161c', `<path d="M40 80 L50 104 L60 80" fill="#fff" stroke="${INK}" stroke-width="1.2"/>
        <path d="M43 83 L50 87 L57 83 L57 90 L50 87 L43 90Z" fill="#111" stroke="#444" stroke-width=".8"/>
        <path d="M40 80 L46 106 M60 80 L54 106" stroke="#2c2c36" stroke-width="2"/>
        <rect x="6" y="108" width="88" height="12" fill="#f8f8f4" stroke="${INK}" stroke-width="1"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<path d="M${6 + i * 8} 108 V120" stroke="#777" stroke-width=".7"/>`).join('')}
        ${[0, 1, 3, 4, 5, 7, 8, 9].map(i => `<rect x="${11 + i * 8}" y="108" width="4" height="7" fill="#111"/>`).join('')}`)}
      ${head('#f3d6c1', { eyes: `<path d="M40 56 Q43 58 46 56" stroke="${INK}" stroke-width="2" fill="none"/><path d="M54 56 Q57 58 60 56" stroke="${INK}" stroke-width="2" fill="none"/>` })}
      <path d="M32 52 Q30 32 50 32 Q72 32 68 52 Q66 42 56 40 Q46 44 36 44 Q33 47 32 52Z" fill="#14121a" stroke="${INK}" stroke-width="1.2"/>
      <path d="M40 38 Q50 34 62 38" stroke="#4b4a66" stroke-width="1.5" fill="none"/>
      <g fill="${GOLD}"><circle cx="14" cy="36" r="3"/><rect x="16.2" y="22" width="1.4" height="14"/><circle cx="84" cy="52" r="2.6"/><rect x="85.8" y="40" width="1.2" height="12"/><path d="M86 40 Q92 42 90 47" stroke="${GOLD}" stroke-width="1.2" fill="none"/></g>`,
  };

  // ---------- weapons (viewBox 0 0 100 100)
  const wbg = (id) => `<defs><radialGradient id="wb-${id}" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#2c3a55"/><stop offset="1" stop-color="#0c1220"/></radialGradient>
    <linearGradient id="gold-${id}" x1="0" x2="1"><stop offset="0" stop-color="#8a6a26"/><stop offset=".45" stop-color="#f3d27a"/><stop offset="1" stop-color="#9a7429"/></linearGradient>
    <linearGradient id="steel-${id}" x1="0" x2="1"><stop offset="0" stop-color="#7d8896"/><stop offset=".5" stop-color="#e6ecf2"/><stop offset="1" stop-color="#7d8896"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#wb-${id})"/>`;

  const WEAPON_ART = {
    candlestick: () => `${wbg('c')}
      <ellipse cx="50" cy="20" rx="10" ry="14" fill="#ffd36b" opacity=".25"/>
      <path d="M50 8 Q56 16 50 24 Q44 16 50 8Z" fill="#ffb347" stroke="#e07b00" stroke-width="1"/><path d="M50 13 Q53 18 50 22 Q47 18 50 13Z" fill="#fff2b0"/>
      <rect x="45" y="24" width="10" height="22" fill="#f5efe0" stroke="${INK}" stroke-width="1.2"/>
      <path d="M38 46 H62 L58 52 H42Z" fill="url(#gold-c)" stroke="${INK}" stroke-width="1.2"/>
      <path d="M47 52 H53 L55 72 H45Z" fill="url(#gold-c)" stroke="${INK}" stroke-width="1.2"/>
      <ellipse cx="50" cy="62" rx="6" ry="3" fill="url(#gold-c)" stroke="${INK}" stroke-width="1"/>
      <path d="M34 88 Q36 76 50 74 Q64 76 66 88Z" fill="url(#gold-c)" stroke="${INK}" stroke-width="1.2"/>
      <rect x="30" y="87" width="40" height="5" rx="2" fill="url(#gold-c)" stroke="${INK}" stroke-width="1.2"/>`,

    rope: () => `${wbg('r')}
      <g fill="none" stroke-linecap="round">
      <ellipse cx="50" cy="62" rx="30" ry="14" stroke="#7a5326" stroke-width="9"/>
      <ellipse cx="50" cy="56" rx="26" ry="12" stroke="#a8763a" stroke-width="9"/>
      <ellipse cx="50" cy="50" rx="22" ry="10" stroke="#c99654" stroke-width="9"/>
      <path d="M68 46 Q86 36 78 20 Q70 8 58 16 Q50 22 60 30" stroke="#c99654" stroke-width="8"/>
      <path d="M60 30 Q66 36 62 40" stroke="#a8763a" stroke-width="8"/></g>
      <g stroke="#5c3b17" stroke-width="1.1" opacity=".6">
      ${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; const x = 50 + Math.cos(a) * 22, y = 50 + Math.sin(a) * 10; return `<path d="M${x - 2} ${y - 3} L${x + 2} ${y + 3}"/>`; }).join('')}</g>`,

    wrench: () => `${wbg('w')}
      <g transform="rotate(-40 50 50)">
      <rect x="44" y="34" width="12" height="56" rx="5" fill="url(#steel-w)" stroke="${INK}" stroke-width="1.4"/>
      <path d="M36 10 Q36 34 44 36 H56 Q64 34 64 10 L58 10 L58 22 Q50 26 42 22 L42 10Z" fill="url(#steel-w)" stroke="${INK}" stroke-width="1.4"/>
      <rect x="46" y="44" width="8" height="10" rx="1.5" fill="#5f6a78"/>
      <path d="M47 46 H53 M47 49 H53 M47 52 H53" stroke="#c9d1da" stroke-width="1"/>
      <circle cx="50" cy="83" r="3" fill="#0c1220" stroke="${INK}" stroke-width="1"/></g>`,

    dagger: () => `${wbg('d')}
      <g transform="rotate(35 50 50)">
      <path d="M50 4 L57 58 L43 58Z" fill="url(#steel-d)" stroke="${INK}" stroke-width="1.4"/>
      <path d="M50 8 L50 56" stroke="#9aa6b4" stroke-width="1.2"/>
      <rect x="32" y="58" width="36" height="7" rx="3.5" fill="url(#gold-d)" stroke="${INK}" stroke-width="1.3"/>
      <rect x="45" y="65" width="10" height="20" rx="2" fill="#5a2a2a" stroke="${INK}" stroke-width="1.3"/>
      <path d="M45 70 H55 M45 75 H55 M45 80 H55" stroke="#2d1212" stroke-width="1.2"/>
      <circle cx="50" cy="90" r="5" fill="url(#gold-d)" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="32" cy="61.5" r="3" fill="#c0392b" stroke="${INK}" stroke-width="1"/><circle cx="68" cy="61.5" r="3" fill="#c0392b" stroke="${INK}" stroke-width="1"/></g>`,

    revolver: () => `${wbg('v')}
      <g transform="translate(4 8)">
      <rect x="10" y="30" width="54" height="10" rx="2" fill="url(#steel-v)" stroke="${INK}" stroke-width="1.4"/>
      <rect x="12" y="26" width="4" height="5" fill="#69737f" stroke="${INK}" stroke-width="1"/>
      <path d="M56 26 H76 Q80 26 80 30 V48 H56Z" fill="#8994a1" stroke="${INK}" stroke-width="1.4"/>
      <rect x="54" y="30" width="16" height="16" rx="4" fill="#5d6772" stroke="${INK}" stroke-width="1.3"/>
      <path d="M58 34 H66 M58 38 H66 M58 42 H66" stroke="#2f3740" stroke-width="1.4"/>
      <path d="M78 26 L84 20 L86 24 L80 30Z" fill="#69737f" stroke="${INK}" stroke-width="1.2"/>
      <path d="M68 48 Q70 60 66 66 Q72 66 76 60 Q80 70 76 84 L94 84 Q94 64 80 48Z" fill="#7a4a24" stroke="${INK}" stroke-width="1.4"/>
      <path d="M82 58 Q86 68 86 78" stroke="#4e2c12" stroke-width="1.3" fill="none"/>
      <path d="M62 48 Q60 58 68 58" stroke="${INK}" stroke-width="2" fill="none"/></g>`,

    trophy: () => `${wbg('t')}
      <path d="M30 20 Q14 20 16 34 Q18 46 34 46" stroke="url(#gold-t)" stroke-width="6" fill="none"/>
      <path d="M70 20 Q86 20 84 34 Q82 46 66 46" stroke="url(#gold-t)" stroke-width="6" fill="none"/>
      <path d="M28 14 H72 Q72 52 50 56 Q28 52 28 14Z" fill="url(#gold-t)" stroke="${INK}" stroke-width="1.5"/>
      <path d="M36 20 Q36 42 46 48" stroke="#fff7d0" stroke-width="3" fill="none" opacity=".7"/>
      <path d="M50 26 L52.5 32 L59 32 L54 36 L56 42 L50 38.5 L44 42 L46 36 L41 32 L47.5 32Z" fill="#fff4c2" stroke="#8a6a26" stroke-width=".8"/>
      <rect x="46" y="56" width="8" height="14" fill="url(#gold-t)" stroke="${INK}" stroke-width="1.3"/>
      <path d="M36 70 H64 L68 80 H32Z" fill="url(#gold-t)" stroke="${INK}" stroke-width="1.3"/>
      <rect x="28" y="80" width="44" height="10" rx="1.5" fill="#3a2414" stroke="${INK}" stroke-width="1.3"/>
      <rect x="40" y="83" width="20" height="4" fill="url(#gold-t)"/>`,
  };

  // ---------- places (viewBox 0 0 120 80), drawn as rooms seen from above/inside
  const PLACE_ART = {
    hospital: () => `<rect width="120" height="80" fill="#cfe3ea"/>
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${i * 20} 0 V80" stroke="#b5ced8" stroke-width=".8"/>`).join('')}${Array.from({ length: 4 }, (_, i) => `<path d="M0 ${i * 20} H120" stroke="#b5ced8" stroke-width=".8"/>`).join('')}
      ${[10, 46, 82].map(x => `<g><rect x="${x}" y="8" width="26" height="40" rx="3" fill="#fff" stroke="#3a4a5a" stroke-width="1.3"/>
        <rect x="${x + 3}" y="11" width="20" height="9" rx="3" fill="#f4f6f8" stroke="#9aa" stroke-width=".8"/>
        <rect x="${x + 1}" y="22" width="24" height="25" rx="2" fill="#5b8fd6" stroke="#2d4f7c" stroke-width="1"/>
        <path d="M${x + 1} 26 H${x + 25}" stroke="#86b0ea" stroke-width="2"/></g>`).join('')}
      <circle cx="60" cy="64" r="12" fill="#fff" stroke="#c0392b" stroke-width="1.5"/>
      <rect x="57" y="55" width="6" height="18" fill="#e5484d"/><rect x="51" y="61" width="18" height="6" fill="#e5484d"/>
      <path d="M100 52 V76 M95 76 H105" stroke="#7d8896" stroke-width="2"/><rect x="96" y="52" width="8" height="10" rx="2" fill="#bfe3ff" stroke="#5b7a95"/>
      <path d="M20 58 h12 v14 h-12z" fill="#8bc34a" opacity=".85"/><circle cx="26" cy="58" r="7" fill="#4caf50"/>`,

    museum: () => `<rect width="120" height="80" fill="#e9e0cf"/>
      ${Array.from({ length: 8 }, (_, i) => Array.from({ length: 6 }, (_, j) => ((i + j) % 2 ? `<rect x="${i * 15}" y="${j * 14}" width="15" height="14" fill="#d8ccb4"/>` : '')).join('')).join('')}
      <rect x="0" y="0" width="120" height="16" fill="#6e5a3e"/>
      <rect x="10" y="3" width="22" height="11" fill="#2d4f7c" stroke="${GOLD}" stroke-width="1.6"/><path d="M12 12 L19 6 L24 10 L28 7 L30 12Z" fill="#7fb36a"/>
      <rect x="88" y="3" width="22" height="11" fill="#7c2d3a" stroke="${GOLD}" stroke-width="1.6"/><circle cx="99" cy="8.5" r="3.5" fill="#f4d58a"/>
      ${[40, 52, 66, 78].map(x => `<rect x="${x}" y="2" width="5" height="14" fill="#f3ecdd" stroke="#8d7b5c" stroke-width=".8"/>`).join('')}
      <path d="M36 2 L60 -4 L84 2Z" fill="#f3ecdd"/>
      <ellipse cx="60" cy="66" rx="16" ry="6" fill="#bfae8a"/>
      <rect x="50" y="46" width="20" height="20" fill="#f6f1e6" stroke="#8d7b5c" stroke-width="1.2"/>
      <path d="M52 46 Q50 34 56 30 Q54 22 60 20 Q66 22 64 30 Q70 34 68 46Z" fill="url(#mgold)" stroke="#6b5220" stroke-width="1"/>
      <defs><linearGradient id="mgold" x1="0" x2="1"><stop offset="0" stop-color="#9a7429"/><stop offset=".5" stop-color="#f3d27a"/><stop offset="1" stop-color="#9a7429"/></linearGradient></defs>
      <path d="M24 40 V70 M96 40 V70" stroke="${GOLD}" stroke-width="2"/><path d="M24 44 Q40 52 50 48 M96 44 Q80 52 70 48" stroke="#9c2b2b" stroke-width="2" fill="none"/>
      <g transform="translate(6 28)" fill="#fff8e7" stroke="#8d7b5c" stroke-width=".9"><path d="M4 10 Q10 0 18 6 Q22 2 24 8 L22 14 L6 14Z"/><circle cx="16" cy="8" r="1.2" fill="#333"/></g>`,

    library: () => `<rect width="120" height="80" fill="#5a3b26"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 8 + 4} H120" stroke="#4a2f1d" stroke-width="3" opacity=".5"/>`).join('')}
      ${[0, 1].map(row => `<rect x="2" y="${2 + row * 15}" width="116" height="14" fill="#3b2314" stroke="#24140b"/>` + Array.from({ length: 26 }, (_, i) => { const cols = ['#b33a3a', '#2d6e5a', '#2d4f7c', '#c9952e', '#6b3f7a', '#8a5a2b', '#3a7a3a']; const h = 9 + ((i * 7 + row * 3) % 4); return `<rect x="${4 + i * 4.4}" y="${2 + row * 15 + 14 - h}" width="3.6" height="${h}" fill="${cols[(i + row * 2) % cols.length]}"/>`; }).join('')).join('')}
      <rect x="30" y="44" width="60" height="26" rx="3" fill="#8b5a2b" stroke="#3b2314" stroke-width="1.5"/>
      <path d="M48 54 L60 52 L72 54 L72 64 L60 62 L48 64Z" fill="#fffbe9" stroke="#6b5a40" stroke-width="1"/><path d="M60 52 V62" stroke="#6b5a40"/>
      <path d="M51 57 H58 M51 60 H57 M62 57 H69 M62 60 H68" stroke="#a09070" stroke-width=".8"/>
      <rect x="36" y="56" width="3" height="10" fill="${GOLD}"/><path d="M30 56 Q37 46 44 56Z" fill="#1e7a4a" stroke="#0e3d24"/>
      <ellipse cx="37" cy="58" rx="10" ry="5" fill="#ffe9a0" opacity=".25"/>
      <circle cx="22" cy="58" r="6" fill="#7a2f2f" stroke="#3b1414"/><circle cx="98" cy="58" r="6" fill="#7a2f2f" stroke="#3b1414"/>`,

    hotel: () => `<rect width="120" height="80" fill="#3a2a4a"/>
      <rect x="50" y="0" width="20" height="80" fill="#9c2b2b"/><path d="M52 0 V80 M68 0 V80" stroke="${GOLD}" stroke-width="1"/>
      <rect x="8" y="8" width="34" height="40" rx="3" fill="#f3e9d2" stroke="#2a1d33" stroke-width="1.3"/>
      <rect x="11" y="10" width="13" height="8" rx="3" fill="#fff"/><rect x="26" y="10" width="13" height="8" rx="3" fill="#fff"/>
      <rect x="8" y="22" width="34" height="26" rx="2" fill="#6b3f7a"/><path d="M8 26 H42" stroke="${GOLD}" stroke-width="2"/>
      <rect x="78" y="8" width="34" height="18" rx="2" fill="#7a4a24" stroke="#2a1d33" stroke-width="1.3"/>
      <ellipse cx="95" cy="13" rx="5" ry="3" fill="${GOLD}"/><circle cx="95" cy="10" r="1.2" fill="${GOLD}"/>
      <rect x="80" y="30" width="30" height="14" fill="#2a1d33" stroke="${GOLD}" stroke-width=".8"/>
      ${[0, 1, 2, 3, 4].map(i => `<circle cx="${84 + i * 5.5}" cy="34" r="1.2" fill="${GOLD}"/><rect x="${83.4 + i * 5.5}" y="35" width="1.2" height="5" fill="${GOLD}"/>`).join('')}
      <rect x="14" y="58" width="14" height="16" rx="2" fill="#c0392b" stroke="#2a1d33"/><path d="M18 58 Q21 53 24 58" stroke="#2a1d33" fill="none" stroke-width="1.4"/>
      <rect x="30" y="62" width="10" height="12" rx="2" fill="#2d6e5a" stroke="#2a1d33"/>
      <rect x="80" y="52" width="32" height="16" rx="3" fill="#1b1226" stroke="${GOLD}"/>
      <text x="96" y="64" font-family="Georgia,serif" font-size="10" font-weight="700" text-anchor="middle" fill="#ffd36b">HOTEL</text>`,

    station: () => `<rect width="120" height="80" fill="#4b4f57"/>
      <rect x="0" y="0" width="120" height="22" fill="#8c8478"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 16} 0 V22" stroke="#7a7266" stroke-width=".8"/>`).join('')}
      <circle cx="60" cy="11" r="8" fill="#fff8e1" stroke="${GOLD}" stroke-width="2"/><path d="M60 11 V6 M60 11 L64 13" stroke="#222" stroke-width="1.2"/>
      <rect x="14" y="12" width="22" height="6" rx="1" fill="#6b4a2a"/><rect x="84" y="12" width="22" height="6" rx="1" fill="#6b4a2a"/>
      ${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 8 + 1}" y="26" width="5" height="50" fill="#6b4a2a"/>`).join('')}
      <path d="M0 36 H120 M0 66 H120" stroke="#c9d1da" stroke-width="3"/>
      <rect x="4" y="30" width="78" height="42" rx="6" fill="#1f5d3a" stroke="#0e2d1c" stroke-width="1.5"/>
      <rect x="8" y="35" width="46" height="10" rx="2" fill="#ffd36b"/><path d="M20 35 V45 M32 35 V45 M44 35 V45" stroke="#1f5d3a" stroke-width="2"/>
      <rect x="58" y="34" width="20" height="34" rx="3" fill="#174a2e"/><circle cx="68" cy="51" r="7" fill="#2b2b2b" stroke="${GOLD}" stroke-width="1.5"/>
      <circle cx="68" cy="51" r="3" fill="#fff3b0"/><path d="M82 51 L120 40 L120 62Z" fill="#fff3b0" opacity=".25"/>
      <path d="M8 56 H54" stroke="${GOLD}" stroke-width="2"/>`,

    theater: () => `<rect width="120" height="80" fill="#2a0f17"/>
      <rect x="10" y="4" width="100" height="40" fill="#5a3b26"/>
      <rect x="10" y="4" width="100" height="8" fill="#b02a3a"/>
      <path d="M10 4 Q20 16 30 6 Q40 16 50 6 Q60 16 70 6 Q80 16 90 6 Q100 16 110 6 V12 H10Z" fill="#d23a4c" stroke="#5a1220" stroke-width=".8"/>
      <path d="M10 4 H32 Q30 26 36 44 H10Z" fill="#c0283b" stroke="#5a1220"/><path d="M110 4 H88 Q90 26 84 44 H110Z" fill="#c0283b" stroke="#5a1220"/>
      <path d="M16 8 Q16 30 22 44 M24 8 Q24 30 30 44 M104 8 Q104 30 98 44 M96 8 Q96 30 90 44" stroke="#8a1626" stroke-width="1.2" fill="none"/>
      <path d="M6 2 H114 V6 H6Z" fill="${GOLD}"/><path d="M6 2 V46 M114 2 V46" stroke="${GOLD}" stroke-width="3"/>
      <ellipse cx="60" cy="38" rx="18" ry="5" fill="#ffe9a0" opacity=".35"/>
      <circle cx="60" cy="30" r="3" fill="#f5d0b5"/><path d="M56 42 Q60 32 64 42Z" fill="#5b2a86"/>
      <rect x="4" y="44" width="112" height="3" fill="#8a5a2b"/>
      ${[52, 60, 68].map((y, r) => Array.from({ length: 9 - r }, (_, i) => `<path d="M${20 + r * 5 + i * 10} ${y + 8} v-6 a4 4 0 0 1 8 0 v6z" fill="#8f1d2c" stroke="#4a0c16" stroke-width=".8"/>`).join('')).join('')}`,

    cinema: () => `<rect width="120" height="80" fill="#0d0f1c"/>
      <path d="M60 78 L14 18 L106 18Z" fill="#9ad0ff" opacity=".12"/>
      <rect x="10" y="4" width="100" height="26" fill="#e9f3ff" stroke="#3a4060" stroke-width="2"/>
      <rect x="12" y="6" width="96" height="22" fill="#b7d8f5"/>
      <path d="M12 28 L36 14 L52 24 L70 10 L108 28Z" fill="#4a6fa5"/><circle cx="90" cy="12" r="4" fill="#fff6c8"/>
      <path d="M6 4 V32 M114 4 V32" stroke="#6b1a2a" stroke-width="5"/>
      ${[38, 49, 60, 71].map((y, r) => Array.from({ length: 10 }, (_, i) => `<rect x="${12 + i * 10}" y="${y}" width="8" height="8" rx="2" fill="#c0283b" stroke="#4a0c16" stroke-width=".8"/><rect x="${12 + i * 10}" y="${y + 6}" width="8" height="2" fill="#7a1222"/>`).join('')).join('')}
      <g transform="translate(100 66)"><path d="M0 0 L10 0 L8 12 L2 12Z" fill="#fff" stroke="#c0283b" stroke-width="1"/><path d="M2 0 V12 M5 0 V12 M8 0 V12" stroke="#e5484d" stroke-width="1"/>
      <circle cx="2" cy="-1" r="2.2" fill="#fff3c0"/><circle cx="5.5" cy="-2" r="2.4" fill="#fff8d8"/><circle cx="8.5" cy="-1" r="2.2" fill="#fff3c0"/></g>`,
  };

  const svg = (vb, inner, cls = '') => `<svg class="${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  window.ART = {
    suspect: id => svg('0 0 100 120', SUSPECT_ART[id]()),
    weapon: id => svg('0 0 100 100', WEAPON_ART[id]()),
    place: id => svg('0 0 120 80', PLACE_ART[id]()),
    placeInner: id => PLACE_ART[id](),
  };
})();
