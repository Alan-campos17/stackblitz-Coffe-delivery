// Copos takeaway em SVG. opts: { cup: 'kraft'|'white', lid: 'black'|'white' } (só bebidas quentes).
window.cupSVG = function (temp, size, color, opts) {
  opts = opts || {};
  const s = { P: .74, M: .86, G: 1, X: 1.08 }[size] || 1;
  const t = `translate(60 196) scale(${s}) translate(-60 -196)`;
  if (temp === 'iced') return `<svg viewBox="0 0 120 210" role="img" aria-label="Copo transparente gelado com tampa bolha e canudo"><g transform="${t}">
  <line x1="66" y1="6" x2="78" y2="62" stroke="#e8553d" stroke-width="5" stroke-linecap="round"/>
  <path d="M26 62 Q60 30 94 62 Z" fill="rgba(255,255,255,.55)" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="22" y="62" width="76" height="7" rx="3" fill="#e2e8f0"/>
  <path d="M26 69 L95 69 L84 186 Q83 192 77 192 L43 192 Q37 192 36 186 Z" fill="rgba(255,255,255,.35)" stroke="#cbd5e1" stroke-width="2"/>
  <path d="M30 96 L91 96 L84 186 Q83 190 77 190 L43 190 Q38 190 37 186 Z" fill="${color}" opacity=".92"/>
  <rect x="42" y="100" width="16" height="16" rx="3" fill="#fff" opacity=".6" transform="rotate(-12 50 108)"/><rect x="62" y="116" width="15" height="15" rx="3" fill="#fff" opacity=".55" transform="rotate(10 70 124)"/>
  <circle cx="60" cy="150" r="13" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/><text x="60" y="154" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">CD</text></g></svg>`;
  const white = opts.cup === 'white', wl = opts.lid === 'white';
  const body = white ? '#fbfaf6' : '#c4915f', edge = white ? '#e3ded3' : '#a87a4c', ink = white ? '#5d3a1a' : '#3e2723', leaf = '#c8761f';
  const lidTop = wl ? '#f6f3ec' : '#1d1613', lidRim = wl ? '#e9e4d8' : '#0f0b09', lidLine = wl ? '#d3cdbf' : '#3a2e29', hole = wl ? '#bdb6a6' : '#000';
  const id = `g${white ? 'w' : 'k'}`;
  return `<svg viewBox="0 0 120 210" role="img" aria-label="Copo de papel ${white ? 'branco' : 'kraft'} com tampa ${wl ? 'branca' : 'preta'} com bico"><defs>
  <linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity=".12"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs><g transform="${t}">
  <path d="M50 28 Q46 16 52 8 M62 30 Q58 18 64 10 M74 28 Q70 16 76 8" stroke="#d4a574" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
  <path d="M27 52 L30 40 Q31 37 35 37 L85 37 Q89 37 90 40 L93 52 Z" fill="${lidTop}" stroke="${lidLine}" stroke-width=".8"/>
  <rect x="73" y="39" width="12" height="3.2" rx="1.6" fill="${hole}" opacity=".8"/>
  <rect x="18" y="51" width="84" height="10" rx="5" fill="${lidRim}" stroke="${lidLine}" stroke-width=".8"/>
  <path d="M25 61 L95 61 L84 192 Q83 196 79 196 L41 196 Q37 196 36 192 Z" fill="${body}" stroke="${edge}" stroke-width="1"/>
  <path d="M25 61 L95 61 L84 192 Q83 196 79 196 L41 196 Q37 196 36 192 Z" fill="url(#${id})"/>
  <path d="M44 109 A17 17 0 1 1 72 121" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="55" cy="109" rx="5.5" ry="8.5" transform="rotate(-28 55 109)" fill="${ink}"/><ellipse cx="66" cy="110" rx="5.5" ry="8.5" transform="rotate(28 66 110)" fill="${ink}"/>
  <path d="M60 94 Q54 86 60 80 Q67 86 60 94Z" fill="${leaf}"/>
  <text x="60" y="141" text-anchor="middle" font-size="12.5" font-weight="800" font-family="Poppins,Arial,sans-serif" fill="${ink}">Coffee</text>
  <text x="60" y="154" text-anchor="middle" font-size="12.5" font-weight="800" font-family="Poppins,Arial,sans-serif" fill="${ink}">Delivery</text>
  <rect x="42" y="158" width="36" height="1.2" fill="${leaf}"/>
  <text x="60" y="166" text-anchor="middle" font-size="3.6" letter-spacing=".5" font-family="Arial,sans-serif" fill="${ink}">CAFÉ · SABOR · NO SEU TEMPO</text></g></svg>`;
};
