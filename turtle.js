// Koelkast's turtle: drawn in code, so its shell can show exactly how many plates you have.
(function () {
  const PLATES = [{"d":"M72.9,185.0L73.0,185.8L73.6,186.5L74.3,186.6L76.2,186.8L78.0,186.8L79.9,186.8L81.7,186.6L83.6,186.4L85.4,186.1L87.3,185.7L89.1,185.3L90.9,184.7L92.7,184.1L94.5,183.4L96.2,182.6L97.9,181.8L99.0,181.1L99.3,180.4L99.2,179.6L98.7,178.8L98.3,178.4L97.6,177.6L97.2,177.1L96.6,176.2L96.2,175.8L95.6,174.9L95.2,174.4L94.6,173.5L94.3,173.0L93.7,172.0L93.4,171.5L92.9,170.5L92.6,170.0L92.1,169.0L91.8,168.5L91.1,166.9L90.4,165.3L89.7,163.6L89.1,163.0L88.3,162.9L75.9,167.7L75.4,168.3Z","c":[84.7,176.3],"r":11.7},{"d":"M47.3,172.0L47.1,172.3L46.9,172.7L46.9,173.1L47.0,173.5L47.2,173.9L47.8,174.5L48.3,175.0L49.3,175.9L49.9,176.3L50.9,177.1L51.5,177.5L52.5,178.3L53.1,178.7L54.1,179.4L54.7,179.8L55.8,180.5L56.4,180.8L57.5,181.5L58.1,181.8L59.2,182.3L59.8,182.6L61.0,183.2L61.6,183.4L62.7,183.9L63.3,184.1L64.5,184.5L65.1,184.7L66.3,185.1L66.9,185.3L68.1,185.6L68.8,185.8L69.1,185.8L69.5,185.8L69.9,185.6L70.2,185.3L70.4,185.0L70.5,184.6L72.9,168.2L72.8,167.7L72.6,167.4L72.3,167.1L61.7,159.6L61.3,159.5L60.9,159.5L60.5,159.6L60.2,159.9Z","c":[61.7,172.9],"r":11.6},{"d":"M32.7,148.4L32.3,148.6L32.0,148.9L31.8,149.2L31.7,149.7L31.8,150.1L31.9,150.2L32.4,151.6L32.7,152.3L33.2,153.7L33.5,154.4L34.2,155.7L34.5,156.4L35.1,157.7L35.5,158.3L36.2,159.6L36.5,160.3L37.3,161.5L37.6,162.1L38.4,163.3L38.8,163.9L39.6,165.1L40.0,165.7L40.9,166.8L41.3,167.4L42.2,168.5L42.6,169.0L43.5,170.1L43.7,170.3L44.1,170.6L44.5,170.7L44.9,170.7L45.3,170.6L45.6,170.3L59.3,157.3L59.5,156.9L59.6,156.5L59.2,152.7L59.1,152.3L58.8,151.9L46.3,144.0L46.0,143.8L45.5,143.8L45.1,143.9Z","c":[45.6,155.9],"r":12.0},{"d":"M72.4,141.4L71.9,141.5L71.5,141.6L71.2,141.9L61.8,151.6L61.7,152.0L61.6,152.4L62.0,156.3L62.1,156.7L62.3,157.1L73.9,165.2L74.3,165.4L74.7,165.5L75.1,165.4L87.4,160.6L87.8,160.3L88.0,160.0L88.2,159.6L88.2,159.2L88.1,158.7L87.9,158.0L87.6,156.9L87.5,156.3L87.2,155.2L87.1,154.6L86.8,153.4L86.7,152.8L86.5,151.6L86.5,151.0L86.3,149.9L86.2,149.2L86.1,148.1L86.0,147.4L85.9,146.3L85.9,145.6L85.8,144.4L85.8,143.9L85.7,143.5L85.5,143.2L85.2,142.9L84.8,142.7Z","c":[75.6,153.1],"r":12.1},{"d":"M28.7,120.8L28.3,120.9L27.9,121.0L27.6,121.3L27.3,121.6L27.2,122.1L27.2,122.5L27.2,124.0L27.2,124.8L27.2,126.3L27.3,127.1L27.3,128.6L27.4,129.4L27.5,130.9L27.6,131.7L27.8,133.2L27.9,134.0L28.1,135.5L28.2,136.3L28.4,137.8L28.6,138.6L28.9,140.1L29.1,140.8L29.4,142.3L29.6,143.0L30.0,144.5L30.2,145.3L30.4,145.6L30.7,145.9L31.1,146.1L31.5,146.2L31.9,146.1L44.2,141.6L44.6,141.4L44.8,141.1L45.0,140.8L48.3,123.5L48.3,123.1L48.1,122.7L47.9,122.4L47.6,122.2L47.2,122.0Z","c":[36.9,132.1],"r":11.6},{"d":"M69.2,140.5L69.3,140.4L69.4,140.3L69.4,140.2L69.5,140.0L69.5,139.9L69.6,139.8L69.6,139.6L69.6,139.5L69.6,139.4L69.6,139.3L69.5,139.1L69.5,139.0L64.5,126.2L64.4,126.1L64.4,126.0L64.3,125.9L64.2,125.8L64.1,125.7L64.0,125.6L63.9,125.5L63.7,125.4L63.6,125.4L63.5,125.4L63.3,125.3L51.9,124.1L51.8,124.1L51.7,124.1L51.5,124.1L51.4,124.1L51.3,124.2L51.1,124.3L51.0,124.3L50.9,124.4L50.8,124.5L50.7,124.6L50.6,124.7L50.6,124.8L50.5,125.0L50.5,125.1L50.4,125.2L47.4,140.8L47.4,140.9L47.4,141.1L47.4,141.2L47.4,141.4L47.5,141.5L47.5,141.6L47.6,141.7L47.6,141.9L47.7,142.0L47.8,142.1L47.9,142.2L48.0,142.2L59.2,149.3L59.3,149.4L59.4,149.4L59.5,149.5L59.7,149.5L59.8,149.5L59.9,149.5L60.1,149.5L60.2,149.5L60.4,149.4L60.5,149.4L60.6,149.3L60.7,149.3L60.8,149.2L60.9,149.1Z","c":[58.1,136.2],"r":11.2},{"d":"M76.1,115.9L75.7,115.9L75.3,115.9L74.9,116.0L74.6,116.3L66.9,124.2L66.7,124.5L66.7,124.9L66.7,125.3L71.8,138.3L72.1,138.7L72.4,138.9L72.8,139.1L84.5,140.3L84.9,140.2L85.2,140.0L85.5,139.8L85.7,139.5L85.9,139.1L85.9,138.4L86.0,137.2L86.0,136.6L86.1,135.4L86.2,134.8L86.4,133.6L86.5,133.0L86.6,131.8L86.7,131.2L87.0,130.0L87.1,129.4L87.3,128.3L87.5,127.7L87.7,126.5L87.9,125.9L88.2,124.8L88.4,124.2L88.7,123.1L88.9,122.5L89.0,122.2L89.0,121.8L88.9,121.4L88.7,121.1L88.4,120.8Z","c":[78.1,128.2],"r":11.1},{"d":"M27.5,116.9L27.5,117.3L27.7,117.7L28.0,118.0L28.3,118.3L28.7,118.4L45.9,119.5L46.3,119.4L46.7,119.2L47.0,118.9L47.2,118.5L49.3,102.6L49.3,102.2L49.2,101.8L49.0,101.5L48.7,101.2L34.8,94.2L34.4,94.1L34.0,94.1L33.6,94.2L33.3,94.5L33.0,94.8L32.9,95.0L32.4,96.4L32.1,97.1L31.6,98.5L31.3,99.2L30.9,100.6L30.6,101.3L30.2,102.8L30.0,103.5L29.6,105.0L29.4,105.7L29.1,107.2L28.9,107.9L28.6,109.4L28.4,110.2L28.2,111.7L28.1,112.5L27.9,114.0L27.8,114.8L27.6,116.3Z","c":[38.4,108.2],"r":11.5},{"d":"M72.1,105.8L72.0,105.6L72.0,105.5L71.9,105.4L71.9,105.2L71.8,105.1L71.7,105.0L71.6,104.9L71.5,104.8L61.1,98.2L60.9,98.1L60.8,98.0L60.7,98.0L60.5,98.0L60.4,98.0L60.3,98.0L60.1,98.0L60.0,98.0L59.9,98.0L59.7,98.1L52.6,101.4L52.4,101.5L52.3,101.5L52.2,101.6L52.1,101.7L52.0,101.8L51.9,102.0L51.9,102.1L51.8,102.2L51.8,102.3L51.8,102.5L49.5,119.8L49.4,120.0L49.4,120.1L49.5,120.2L49.5,120.4L49.5,120.5L49.6,120.6L49.6,120.7L49.7,120.8L49.8,120.9L49.9,121.1L50.0,121.2L50.1,121.3L50.2,121.3L50.3,121.4L50.5,121.5L50.6,121.5L50.7,121.5L50.8,121.6L63.9,123.0L64.1,123.0L64.2,123.0L64.3,123.0L64.5,122.9L64.6,122.9L64.7,122.8L64.9,122.8L65.0,122.7L65.1,122.6L73.1,114.3L73.2,114.2L73.3,114.1L73.4,114.0L73.4,113.9L73.5,113.8L73.5,113.6L73.5,113.5L73.5,113.4L73.5,113.2L73.5,113.1Z","c":[60.8,111.2],"r":11.9},{"d":"M90.3,93.7L89.6,93.2L88.8,93.2L74.9,104.5L74.5,105.2L75.9,112.7L76.3,113.4L89.3,118.5L90.0,118.5L90.7,118.0L91.1,117.1L91.8,115.5L92.1,115.0L92.6,114.0L92.9,113.5L93.4,112.5L93.8,112.0L94.3,111.0L94.7,110.5L95.3,109.6L95.6,109.1L96.2,108.2L96.6,107.8L97.2,106.9L97.6,106.4L98.3,105.6L98.7,105.2L99.4,104.4L99.9,103.6L100.1,102.8L99.7,102.1L99.3,101.8L98.4,101.1L97.8,100.7L96.9,100.0L96.4,99.6L95.6,98.9L95.1,98.5L94.3,97.7L93.8,97.3L93.0,96.5L92.5,96.1L91.8,95.3L91.3,94.8L90.6,94.0Z","c":[86.9,106.2],"r":11.1},{"d":"M82.3,80.2L82.1,79.8L81.8,79.6L81.5,79.4L81.1,79.3L80.6,79.3L64.3,84.0L63.9,84.2L63.7,84.5L63.5,84.9L62.0,95.0L62.0,95.4L62.1,95.8L62.4,96.1L72.1,102.4L72.5,102.6L72.9,102.6L73.3,102.6L73.6,102.4L87.0,91.4L87.3,91.1L87.4,90.7L87.5,90.3L87.3,89.9L87.1,89.4L87.0,89.4L86.7,88.9L86.4,88.5L86.1,88.0L86.1,88.0L85.8,87.5L85.5,87.0L85.3,86.5L85.2,86.5L85.0,86.0L84.7,85.5L84.5,85.0L84.4,85.0L84.2,84.5L83.9,84.0L83.7,83.5L83.7,83.4L83.4,82.9L83.2,82.4L83.0,81.9L83.0,81.9L82.8,81.4L82.6,80.9L82.4,80.3L82.4,80.3Z","c":[74.1,90.5],"r":11.1},{"d":"M35.2,90.1L35.1,90.5L35.1,90.9L35.2,91.3L35.4,91.7L35.7,91.9L50.3,99.3L50.7,99.4L51.1,99.4L58.8,95.9L59.1,95.7L59.4,95.3L59.5,95.0L61.2,84.0L61.2,83.6L61.1,83.3L51.9,71.9L51.6,71.6L51.2,71.4L50.8,71.4L50.4,71.4L50.0,71.6L49.9,71.7L48.9,72.6L48.3,73.0L47.3,73.9L46.8,74.4L45.9,75.4L45.4,75.9L44.4,76.9L44.0,77.4L43.1,78.4L42.6,79.0L41.7,80.0L41.3,80.6L40.4,81.7L40.0,82.3L39.2,83.5L38.8,84.1L38.0,85.3L37.6,85.9L36.9,87.1L36.5,87.8L35.8,89.0L35.5,89.7Z","c":[49.4,86.6],"r":12.1},{"d":"M54.2,68.5L53.7,69.0L53.6,69.7L53.7,70.3L62.6,81.3L63.2,81.6L63.9,81.6L80.4,76.8L80.8,76.3L80.9,75.7L80.8,74.9L80.7,74.3L80.5,73.3L80.4,72.7L80.3,72.1L80.2,71.6L80.1,70.5L80.0,69.9L79.9,69.3L79.9,68.8L79.8,67.7L79.8,67.1L79.8,66.5L79.8,66.0L79.8,64.9L79.8,64.3L79.9,63.7L79.9,63.2L79.9,62.2L79.5,61.6L78.9,61.3L78.0,61.2L76.2,61.2L74.9,61.3L73.1,61.5L71.8,61.7L70.0,62.0L68.7,62.3L66.9,62.7L65.7,63.1L63.9,63.7L62.7,64.1L61.0,64.8L59.8,65.4L58.1,66.2L56.9,66.9L55.3,67.8Z","c":[68.6,71.0],"r":11.1}];
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (c, w, t) => { const a = hex(c), b = hex(w); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const palette = c => [mix(c, '#ffffff', .35), c, mix(c, '#ffffff', .6), mix(c, '#000000', .18)];
  const PAT = [0, 1, 2, 3, 2, 0, 3, 1, 1, 2, 0, 3];
  const G = '#7CC450', GD = '#66AE3D', GH = '#84CC55', INK = '#1E2B1A', MOUTH = '#5A2D2A';
  const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0,3C0,-1 5,-1 5,2.5C5,-1 10,-1 10,3C10,7 5,9.5 5,11C5,9.5 0,7 0,3Z" fill="${c}"/>`;
  const star = (x, y, r, c) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${c}"/>`; };
  const hexagon = (x, y, r, fill, extra = '') => { let d = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${fill}" ${extra}/>`; };
  const eye = (x, y, dy = 0) => `<g class="t-eye"><ellipse cx="${x}" cy="${y}" rx="10" ry="12" fill="#fff"/><ellipse cx="${x + 1.5}" cy="${y + 1 + dy}" rx="7.5" ry="9.5" fill="${INK}"/><circle cx="${x + 4}" cy="${y - 3 + dy}" r="2.9" fill="#fff"/><circle cx="${x - 1.2}" cy="${y + 4.5 + dy}" r="1.3" fill="#fff"/></g>`;
  const closedEye = (x, y) => `<path d="M${x - 8},${y + 2}Q${x},${y - 7} ${x + 8},${y + 2}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
  const sleepyEye = (x, y) => `<path d="M${x - 8},${y + 1}Q${x},${y + 6} ${x + 8},${y + 1}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  const arm = d => `<path d="${d}" fill="none" stroke="${G}" stroke-width="13" stroke-linecap="round"/>`;
  const ARMS = {
    down: ['M100,118Q90,134 95,150', 'M154,117Q167,131 165,148'],
    wave: ['M100,118Q90,134 95,150', 'M155,116Q172,106 175,88'],
    up: ['M101,116Q86,100 84,84', 'M154,114Q172,98 177,80'],
    cross: ['M104,121Q122,136 151,127', 'M156,121Q139,139 109,130'],
    mouth: ['M100,118Q90,134 95,150', 'M155,118Q163,103 147,92'],
    hold: ['M100,118Q90,134 95,150', 'M155,116Q170,104 172,92'],
    limp: ['M102,121Q96,139 100,155', 'M152,121Q160,139 156,155'],
    book: ['M100,120Q101,138 112,141', 'M155,120Q157,138 148,142']
  };
  const MOOD = {
    happy: { arms: 'wave', eyes: 'open', mouth: 'open' },
    party: { arms: 'up', eyes: 'closed', mouth: 'big' },
    sleepy: { arms: 'mouth', eyes: 'sleepy', mouth: 'yawn' },
    grumpy: { arms: 'cross', eyes: 'open', mouth: 'wavy', brows: 'angry' },
    sad: { arms: 'limp', eyes: 'open', mouth: 'frown', brows: 'sad' },
    love: { arms: 'down', eyes: 'closed', mouth: 'smile' },
    proud: { arms: 'hold', eyes: 'open', mouth: 'smile' },
    idle: { arms: 'down', eyes: 'open', mouth: 'smile' },
    read: { arms: 'book', eyes: 'down', mouth: 'smile' }
  };
  const MOUTHS = {
    open: `<path d="M120,83Q132,99 145,83Z" fill="${MOUTH}"/><ellipse cx="133" cy="91" rx="5" ry="2.8" fill="#F27F8C"/>`,
    big: `<path d="M117,81Q132,106 148,81Z" fill="${MOUTH}"/><ellipse cx="133" cy="94" rx="7" ry="4" fill="#F27F8C"/>`,
    smile: `<path d="M121,85Q132,95 143,85" fill="none" stroke="${MOUTH}" stroke-width="3.6" stroke-linecap="round"/>`,
    yawn: `<ellipse cx="134" cy="89" rx="6.5" ry="7.5" fill="${MOUTH}"/>`,
    wavy: `<path d="M121,91Q127,85 132,89Q137,93 143,87" fill="none" stroke="${MOUTH}" stroke-width="3.4" stroke-linecap="round"/>`,
    frown: `<path d="M121,93Q132,84 143,93" fill="none" stroke="${MOUTH}" stroke-width="3.6" stroke-linecap="round"/>`
  };
  // A crack: a zigzag through the plate; a repair step puts a plaster over it.
  const crack = (c, r) => { const [x, y] = c, s = Math.min(r * .7, 8.5); return `<path d="M${x - s},${y - s * .7}L${x - s * .25},${y - s * .1}L${x - s * .55},${y + s * .25}L${x + s * .35},${y + s * .15}L${x + s * .1},${y + s * .5}L${x + s * .9},${y + s * .9}" fill="none" stroke="#4A3B2E" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`; };
  const plaster = (c, rot) => `<g transform="translate(${c[0]} ${c[1]}) rotate(${rot})"><rect x="-11" y="-3.6" width="22" height="7.2" rx="3.6" fill="#F6D7AE" stroke="#D9AE7A" stroke-width="1.2"/><rect x="-3.4" y="-3.6" width="6.8" height="7.2" fill="#EBC28F"/></g>`;

  function svg(o = {}) {
    const mood = MOOD[o.mood] ? o.mood : 'idle', m = MOOD[mood], color = o.color || '#3B6CF6', pal = palette(color);
    const n = Math.max(0, Math.min(13, o.plates | 0)), cracks = Math.max(0, Math.min(13, o.cracks | 0)), repair = o.repair | 0;
    const order = [...Array(n).keys()].reverse().concat([...Array(13 - n).keys()].map(i => i + n));
    const cracked = new Set(order.slice(0, cracks));
    const first = order[0];
    let plates = '', over = '';
    PLATES.forEach((p, i) => {
      const filled = i < n, fill = !filled ? '#E4E8E0' : i === 12 ? '#F5C243' : pal[PAT[i]];
      plates += `<path class="t-plate${i === o.pop ? ' np' : ''}${filled ? ' f' : ''}" d="${p.d}" fill="${fill}"${cracked.has(i) && filled ? ' opacity=".8"' : ''}/>`;
      if (filled && i === 12) over += star(p.c[0], p.c[1], 6.5, '#FFF4C7');
      if (cracked.has(i)) {
        over += crack(p.c, p.r);
        if (i === first && repair >= 1) over += plaster(p.c, -32);
        if (i === first && repair >= 2) over += plaster(p.c, 32);
      }
    });
    const eyes = m.eyes === 'down' ? eye(114, 66, 2.5) + eye(148, 64, 2.5) : m.eyes === 'closed' ? closedEye(114, 66) + closedEye(148, 64) : m.eyes === 'sleepy' ? sleepyEye(114, 67) + sleepyEye(148, 65) : eye(114, 66) + eye(148, 64);
    const brows = m.brows === 'angry' ? `<path d="M103,49L123,56M157,50L138,56" stroke="#3F6E26" stroke-width="4.5" stroke-linecap="round"/>` : m.brows === 'sad' ? `<path d="M104,55L122,48M156,53L139,47" stroke="#3F6E26" stroke-width="4" stroke-linecap="round"/>` : '';
    const blush = `<ellipse cx="101" cy="83" rx="7.5" ry="4.5" fill="#FF8F9C" opacity="${mood === 'love' ? .8 : .45}"/><ellipse cx="161" cy="81" rx="7.5" ry="4.5" fill="#FF8F9C" opacity="${mood === 'love' ? .8 : .45}"/>`;
    let fx = '';
    if (mood === 'party') fx = `<g class="t-fx">${[[26, 46, '#F08C00', 20], [52, 20, color, -30], [170, 18, '#16A766', 15], [190, 50, '#EF4444', -20], [20, 92, '#16A766', 40], [186, 96, color, 10], [96, 10, '#F5C243', -10]].map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="9" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`;
    if (mood === 'sleepy') fx = `<g class="t-fx" fill="#8896A3" font-family="Nunito,system-ui,sans-serif" font-weight="900"><text x="166" y="34" font-size="18">z</text><text x="182" y="18" font-size="12">z</text></g>`;
    if (mood === 'grumpy') fx = `<g class="t-fx" fill="#CBD3DA"><circle cx="178" cy="30" r="8"/><circle cx="189" cy="23" r="6.5"/><circle cx="186" cy="35" r="6"/><circle cx="172" cy="21" r="5"/></g>`;
    if (mood === 'sad') fx = `<g class="t-fx" fill="#5DADE2"><path d="M109,80Q105,88 109,92Q113,88 109,80Z"/><path d="M153,78Q149,86 153,90Q157,86 153,78Z"/><path d="M106,100Q103,106 106,109Q109,106 106,100Z" opacity=".7"/></g>`;
    if (mood === 'love') fx = `<g class="t-fx">${heart(166, 22, 1.6, '#F0506E')}${heart(186, 6, 1.1, '#F0506E')}${heart(150, 4, .9, '#FF8F9C')}</g>`;
    const hold = mood === 'proud' ? `<g class="t-fx"><circle cx="176" cy="78" r="17" fill="#F5C243" opacity=".25"/>${hexagon(176, 78, 11, pal[1], 'stroke="#fff" stroke-width="2"')}${star(158, 58, 4, '#F5C243')}${star(194, 66, 3, '#F5C243')}</g>` : '';
    const [a1, a2] = ARMS[m.arms];
    const crossed = m.arms === 'cross';
    const w = o.size || 120;
    return `<svg class="turtle m-${mood}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 200 210" width="${w}" height="${Math.round(w * 1.05)}" role="img" aria-label="${o.label || ''}">
<ellipse class="t-shadow" cx="110" cy="201" rx="60" ry="6.5" fill="currentColor" opacity=".1"/>
<g class="t-all">
<path d="M34,166Q14,174 22,184Q34,182 40,174Z" fill="${GD}"/>
<g class="t-shell"><ellipse cx="78" cy="124" rx="60" ry="72" fill="#F0E2BA" stroke="#DFC892" stroke-width="2"/><ellipse cx="78" cy="124" rx="54" ry="66" fill="#D9C796"/>${plates}${over}</g>
<g class="t-body">
<rect x="94" y="174" width="30" height="21" rx="10.5" fill="${G}"/><rect x="132" y="174" width="30" height="21" rx="10.5" fill="${G}"/>
<g fill="#F2A03D"><ellipse cx="117" cy="194" rx="3.4" ry="2.6"/><ellipse cx="110" cy="195" rx="3.4" ry="2.6"/><ellipse cx="155" cy="194" rx="3.4" ry="2.6"/><ellipse cx="148" cy="195" rx="3.4" ry="2.6"/></g>
<ellipse cx="126" cy="142" rx="36" ry="46" fill="${G}"/>
<ellipse cx="131" cy="146" rx="25" ry="35" fill="#F6E7B4"/>
<path d="M110.5,126Q131,131 151.5,126M106.5,140Q131,145 155.5,140M106.7,154Q131,159 155.3,154M111.6,168Q131,172 150.4,168M131,112L131,180" fill="none" stroke="#E3CE8E" stroke-width="2" stroke-linecap="round"/>
${mood === 'read' ? `<g transform="translate(130 138) rotate(-5)"><rect x="-24" y="-17" width="48" height="33" rx="3.5" fill="${pal[3]}"/><rect x="-22" y="-15" width="44" height="29" rx="2.5" fill="${pal[1]}"/><path d="M0,-15V14" stroke="${pal[3]}" stroke-width="2"/><path d="M6,-7H16M6,-2H14" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>` : ''}${crossed || mood === 'read' ? '' : arm(a1)}${crossed || mood === 'read' ? arm(a1) + arm(a2) : ''}
</g>
<g class="t-head"><ellipse cx="130" cy="66" rx="46" ry="41" fill="${GH}"/><ellipse cx="108" cy="41" rx="15" ry="8" fill="#A9DE7F" opacity=".8" transform="rotate(-22 108 41)"/>
${blush}${eyes}${brows}${MOUTHS[m.mouth]}</g>
${crossed || mood === 'read' ? '' : arm(a2)}${hold}
</g>${fx}</svg>`;
  }
  window.Turtle = { svg, palette };
})();
