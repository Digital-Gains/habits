// Koelkast's turtle: seen from behind at a slight angle, shell tilted so you see its edge, looking back over its shoulder.
// Drawn in code, so the shell can show exactly how many of its 13 plates you have.
(function () {
  const PLATES = [{"d":"M71.6,184.6L71.5,185.3L71.8,186.0L72.3,186.5L73.3,187.0L74.3,187.4L75.7,188.0L76.7,188.4L78.1,188.9L79.1,189.3L80.5,189.7L81.5,190.0L83.0,190.3L84.0,190.5L85.5,190.8L86.5,190.9L88.0,191.1L89.0,191.2L90.5,191.3L91.5,191.3L93.0,191.3L94.0,191.3L95.5,191.2L96.5,191.1L98.0,190.9L99.0,190.7L100.5,190.4L101.5,190.2L103.0,189.8L103.9,189.6L105.4,189.1L106.4,188.8L107.8,188.2L108.8,187.8L110.2,187.2L111.1,186.7L111.9,186.3L112.4,185.7L112.5,185.1L106.9,168.6L106.5,168.0L105.8,167.7L78.2,167.7L77.5,168.0L77.1,168.6Z","c":[92.0,179.4],"r":15.9},{"d":"M47.9,155.2L47.3,155.3L46.8,155.6L46.5,156.1L46.4,156.7L46.5,157.3L46.8,157.9L47.3,159.0L47.8,160.1L48.3,161.1L48.8,162.2L49.4,163.2L50.0,164.3L50.5,165.3L51.1,166.3L51.8,167.3L52.4,168.2L53.0,169.2L53.7,170.1L54.4,171.0L55.1,171.9L55.8,172.8L56.5,173.7L57.2,174.5L58.0,175.4L58.7,176.2L59.5,177.0L60.3,177.8L61.1,178.5L61.9,179.3L62.7,180.0L63.6,180.7L64.4,181.4L65.3,182.0L66.1,182.7L67.0,183.3L67.9,183.9L68.6,184.3L69.2,184.4L69.8,184.2L70.2,183.9L70.5,183.4L76.1,167.1L75.9,166.5L71.6,155.8L71.1,155.4L70.6,155.2Z","c":[63.0,166.7],"r":13.2},{"d":"M113.6,155.2L113.0,155.3L112.5,155.6L112.2,156.1L108.0,166.9L108.0,167.5L113.7,183.8L114.1,184.2L114.7,184.4L115.3,184.3L115.7,184.1L116.6,183.6L117.5,183.0L118.3,182.3L119.2,181.7L120.0,181.0L120.9,180.3L121.7,179.6L122.5,178.9L123.3,178.1L124.1,177.4L124.9,176.6L125.7,175.8L126.4,174.9L127.1,174.1L127.9,173.2L128.6,172.4L129.3,171.5L130.0,170.6L130.6,169.6L131.3,168.7L131.9,167.7L132.6,166.7L133.2,165.8L133.8,164.8L134.3,163.7L134.9,162.7L135.4,161.7L136.0,160.6L136.5,159.5L137.0,158.4L137.5,157.3L137.6,156.9L137.5,156.3L137.3,155.8L136.8,155.4L136.2,155.2Z","c":[121.0,166.7],"r":13.2},{"d":"M107.0,142.7L106.9,142.5L106.8,142.4L106.7,142.3L106.6,142.2L106.5,142.1L106.4,142.0L106.3,141.9L106.1,141.8L106.0,141.8L105.9,141.7L105.7,141.7L105.6,141.7L78.4,141.7L78.3,141.7L78.1,141.7L78.0,141.8L77.9,141.8L77.7,141.9L77.6,142.0L77.5,142.1L77.4,142.2L77.3,142.3L77.2,142.4L77.1,142.5L77.0,142.7L72.9,153.9L72.8,154.1L72.8,154.3L72.8,154.4L72.8,154.6L72.8,154.7L72.8,154.9L72.9,155.0L77.0,165.4L77.1,165.5L77.1,165.6L77.2,165.7L77.3,165.9L77.4,166.0L77.5,166.0L77.7,166.1L77.8,166.2L77.9,166.2L78.1,166.3L78.2,166.3L78.4,166.3L105.6,166.3L105.8,166.3L105.9,166.3L106.1,166.2L106.2,166.2L106.3,166.1L106.5,166.0L106.6,166.0L106.7,165.9L106.8,165.7L106.9,165.6L106.9,165.5L107.0,165.4L111.1,155.0L111.2,154.9L111.2,154.7L111.2,154.6L111.2,154.4L111.2,154.3L111.2,154.1L111.1,153.9Z","c":[92.0,154.0],"r":16.3},{"d":"M113.4,128.7L113.0,128.8L112.6,129.0L112.3,129.3L112.0,129.7L107.9,140.8L107.9,141.2L112.2,152.8L112.4,153.2L112.8,153.5L113.2,153.7L113.6,153.8L138.1,153.8L138.5,153.6L138.8,153.4L139.1,153.0L139.4,152.3L139.6,151.7L139.9,150.5L140.1,149.9L140.5,148.8L140.6,148.2L140.9,147.0L141.1,146.4L141.4,145.2L141.5,144.6L141.8,143.4L141.9,142.8L142.1,141.6L142.2,141.0L142.4,139.8L142.5,139.1L142.7,137.9L142.7,137.3L142.9,136.1L142.9,135.4L143.1,134.2L143.1,133.6L143.2,132.4L143.2,131.7L143.3,130.5L143.3,130.1L143.2,129.7L142.9,129.3L142.6,129.0L142.2,128.8L141.8,128.7Z","c":[126.0,140.9],"r":15.9},{"d":"M42.2,128.7L41.8,128.8L41.4,129.0L41.1,129.3L40.8,129.7L40.7,130.1L40.7,130.5L40.8,131.7L40.8,132.4L40.9,133.6L40.9,134.2L41.1,135.4L41.1,136.1L41.3,137.3L41.3,137.9L41.5,139.1L41.6,139.8L41.8,141.0L41.9,141.6L42.1,142.8L42.2,143.4L42.5,144.6L42.6,145.2L42.9,146.4L43.1,147.0L43.4,148.2L43.5,148.8L43.9,149.9L44.1,150.5L44.4,151.7L44.6,152.3L44.9,153.0L45.2,153.4L45.5,153.6L45.9,153.8L70.4,153.8L70.8,153.7L71.2,153.5L71.6,153.2L71.8,152.8L76.1,141.2L76.1,140.8L72.0,129.7L71.7,129.3L71.4,129.0L71.0,128.8L70.6,128.7Z","c":[58.0,140.9],"r":15.9},{"d":"M78.4,115.7L78.3,115.7L78.1,115.7L78.0,115.8L77.9,115.8L77.7,115.9L77.6,116.0L77.5,116.1L77.4,116.2L77.3,116.3L77.2,116.4L77.1,116.5L77.0,116.7L73.0,127.5L73.0,127.6L72.9,127.8L72.9,127.9L72.9,128.1L72.9,128.2L73.0,128.4L73.0,128.5L77.0,139.3L77.1,139.5L77.2,139.6L77.3,139.7L77.4,139.8L77.5,139.9L77.6,140.0L77.7,140.1L77.9,140.2L78.0,140.2L78.1,140.3L78.3,140.3L78.4,140.3L105.6,140.3L105.7,140.3L105.9,140.3L106.0,140.2L106.1,140.2L106.3,140.1L106.4,140.0L106.5,139.9L106.6,139.8L106.7,139.7L106.8,139.6L106.9,139.5L107.0,139.3L111.0,128.5L111.0,128.4L111.1,128.2L111.1,128.1L111.1,127.9L111.1,127.8L111.0,127.6L111.0,127.5L107.0,116.7L106.9,116.5L106.8,116.4L106.7,116.3L106.6,116.2L106.5,116.1L106.4,116.0L106.3,115.9L106.1,115.8L106.0,115.8L105.9,115.7L105.7,115.7L105.6,115.7Z","c":[92.0,128.0],"r":16.3},{"d":"M40.7,125.8L40.8,126.2L41.0,126.6L41.3,126.9L41.6,127.2L42.1,127.3L70.7,127.3L71.1,127.2L71.5,126.9L71.8,126.6L76.0,115.5L76.1,115.1L76.0,114.6L71.7,103.0L71.5,102.7L71.1,102.4L70.7,102.2L46.2,102.2L45.8,102.3L45.4,102.4L45.1,102.7L44.9,103.1L44.6,103.7L44.2,104.9L44.1,105.5L43.7,106.6L43.5,107.2L43.2,108.4L43.1,109.0L42.8,110.2L42.6,110.8L42.4,112.0L42.2,112.6L42.0,113.8L41.9,114.4L41.7,115.6L41.6,116.2L41.4,117.5L41.3,118.1L41.2,119.3L41.1,119.9L41.0,121.2L40.9,121.8L40.9,123.0L40.8,123.7L40.8,124.9L40.7,125.5Z","c":[58.0,115.1],"r":15.9},{"d":"M113.6,102.2L113.2,102.3L112.8,102.5L112.4,102.8L112.2,103.2L107.9,114.8L107.9,115.2L112.0,126.3L112.3,126.7L112.6,127.0L113.0,127.2L113.4,127.3L142.1,127.3L142.5,127.1L142.8,126.8L143.1,126.5L143.2,126.1L143.3,125.5L143.2,124.9L143.2,123.7L143.1,123.0L143.1,121.8L143.0,121.2L142.9,119.9L142.8,119.3L142.7,118.1L142.6,117.5L142.4,116.2L142.3,115.6L142.1,114.4L142.0,113.8L141.8,112.6L141.6,112.0L141.4,110.8L141.2,110.2L140.9,109.0L140.8,108.4L140.5,107.2L140.3,106.6L139.9,105.5L139.8,104.9L139.4,103.7L139.1,103.1L138.9,102.7L138.6,102.4L138.2,102.3L137.8,102.2Z","c":[126.0,115.1],"r":15.9},{"d":"M107.0,90.6L106.9,90.5L106.9,90.4L106.8,90.3L106.7,90.1L106.6,90.0L106.5,90.0L106.3,89.9L106.2,89.8L106.1,89.8L105.9,89.7L105.8,89.7L105.6,89.7L78.4,89.7L78.2,89.7L78.1,89.7L77.9,89.8L77.8,89.8L77.7,89.9L77.5,90.0L77.4,90.0L77.3,90.1L77.2,90.3L77.1,90.4L77.1,90.5L77.0,90.6L72.9,101.0L72.8,101.1L72.8,101.3L72.8,101.4L72.8,101.6L72.8,101.7L72.8,101.9L72.9,102.1L77.0,113.3L77.1,113.5L77.2,113.6L77.3,113.7L77.4,113.8L77.5,113.9L77.6,114.0L77.7,114.1L77.9,114.2L78.0,114.2L78.1,114.3L78.3,114.3L78.4,114.3L105.6,114.3L105.7,114.3L105.9,114.3L106.0,114.2L106.1,114.2L106.3,114.1L106.4,114.0L106.5,113.9L106.6,113.8L106.7,113.7L106.8,113.6L106.9,113.5L107.0,113.3L111.1,102.1L111.2,101.9L111.2,101.7L111.2,101.6L111.2,101.4L111.2,101.3L111.2,101.1L111.1,101.0Z","c":[92.0,102.0],"r":16.3},{"d":"M108.0,88.5L108.0,89.1L112.2,99.9L112.5,100.4L113.0,100.7L113.6,100.8L136.5,100.7L137.0,100.5L137.4,100.0L137.6,99.4L137.5,98.9L137.2,98.1L136.7,97.0L136.2,95.9L135.7,94.9L135.2,93.8L134.6,92.8L134.1,91.8L133.5,90.7L132.9,89.7L132.3,88.8L131.6,87.8L131.0,86.8L130.3,85.9L129.6,85.0L128.9,84.1L128.2,83.2L127.5,82.3L126.8,81.5L126.0,80.6L125.3,79.8L124.5,79.0L123.7,78.2L122.9,77.5L122.1,76.7L121.3,76.0L120.5,75.3L119.6,74.7L118.8,74.0L117.9,73.4L117.0,72.7L116.1,72.1L115.5,71.8L115.0,71.6L114.4,71.7L113.9,72.0L113.5,72.5Z","c":[121.0,89.3],"r":13.2},{"d":"M46.5,98.7L46.4,99.3L46.5,99.9L46.8,100.4L47.3,100.7L47.9,100.8L70.9,100.7L71.4,100.5L71.7,100.0L76.0,89.2L76.0,88.6L70.4,72.4L70.0,71.9L69.5,71.7L68.9,71.6L68.3,71.8L67.4,72.4L66.6,73.0L65.7,73.7L64.8,74.3L64.0,75.0L63.1,75.7L62.3,76.4L61.5,77.1L60.7,77.9L59.9,78.6L59.1,79.4L58.4,80.2L57.6,81.0L56.9,81.9L56.1,82.7L55.4,83.6L54.7,84.5L54.0,85.4L53.4,86.4L52.7,87.3L52.1,88.3L51.4,89.2L50.8,90.2L50.2,91.2L49.7,92.3L49.1,93.3L48.6,94.3L48.0,95.4L47.5,96.5L47.0,97.6L46.5,98.7Z","c":[63.0,89.3],"r":13.2},{"d":"M72.3,69.5L71.8,70.0L71.5,70.7L71.6,71.4L77.3,87.8L77.9,88.2L105.5,88.3L106.2,88.1L106.8,87.7L112.4,71.2L112.4,70.5L112.1,69.9L111.6,69.5L110.6,69.0L109.2,68.4L108.3,68.0L106.9,67.4L105.9,67.1L104.4,66.6L103.4,66.3L102.0,65.9L101.0,65.7L99.5,65.4L98.5,65.2L97.0,65.0L96.0,64.9L94.5,64.8L93.5,64.7L92.0,64.7L91.0,64.7L89.5,64.8L88.5,64.8L87.0,65.0L86.0,65.1L84.5,65.4L83.5,65.6L82.0,65.9L81.0,66.2L79.6,66.6L78.6,66.9L77.2,67.4L76.2,67.8L74.8,68.4L73.8,68.8L72.4,69.5Z","c":[92.0,76.6],"r":15.9}];
  const RIM = 'M144.2,134.4L149.7,135.0M141.5,149.6L146.6,151.5M135.8,163.5L140.4,166.6M127.6,175.4L131.4,179.4M117.4,184.5L120.0,189.3M105.6,190.3L107.1,195.6M93.1,192.5L93.2,198.0M80.5,190.9L79.3,196.3M68.6,185.7L66.1,190.6M58.0,177.2L54.5,181.4M49.4,165.7L45.0,169.0M43.3,152.1L38.2,154.2M40.0,137.1L34.6,137.9M39.8,121.6L34.3,121.0M42.5,106.4L37.4,104.5M48.2,92.5L43.6,89.4M56.4,80.6L52.6,76.6M66.6,71.5L64.0,66.7M78.4,65.7L76.9,60.4M90.9,63.5L90.8,58.0M103.5,65.1L104.7,59.7M115.4,70.3L117.9,65.4M126.0,78.8L129.5,74.6M134.6,90.3L139.0,87.0M140.7,103.9L145.8,101.8M144.0,118.9L149.4,118.1', BAND = 'M136.4,83.0l9,4M144.1,97.3l9,4M148.7,113.4l9,4M150.0,130.4l9,4M147.8,147.3l9,4M142.2,163.0l9,4M133.7,176.6l9,4M122.7,187.4l9,4M109.9,194.6l9,4M96.0,197.8l9,4M81.9,196.9l9,4M68.4,191.9l9,4M56.3,183.2l9,4M46.3,171.1l9,4';
  const TILT = 'rotate(16 92 128)';
  let uid = 0;
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (c, w, t) => { const a = hex(c), b = hex(w); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const palette = c => [mix(c, '#ffffff', .35), c, mix(c, '#ffffff', .6), mix(c, '#000000', .18)];
  const PAT = [1, 0, 2, 3, 2, 1, 0, 3, 1, 2, 0, 3];
  const G = '#6FC93F', GD = '#5BB52E', GH = '#7AD148', INK = '#1E2B1A', MOUTH = '#5A2D2A';
  const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0,3C0,-1 5,-1 5,2.5C5,-1 10,-1 10,3C10,7 5,9.5 5,11C5,9.5 0,7 0,3Z" fill="${c}"/>`;
  const star = (x, y, r, c) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${c}"/>`; };
  const hexagon = (x, y, r, fill, extra = '') => { let d = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${fill}" ${extra}/>`; };
  // The face is drawn on a head centred at (130,66) and then placed above the shoulder.
  const eye = (x, y, dx = 0, dy = 0) => `<g class="t-eye"><ellipse cx="${x}" cy="${y}" rx="10" ry="12" fill="#fff"/><ellipse cx="${x + 1.5 + dx}" cy="${y + 1 + dy}" rx="7.5" ry="9.5" fill="${INK}"/><circle cx="${x + 4 + dx}" cy="${y - 3 + dy}" r="2.9" fill="#fff"/><circle cx="${x - 1.2 + dx}" cy="${y + 4.5 + dy}" r="1.3" fill="#fff"/></g>`;
  const closedEye = (x, y) => `<path d="M${x - 8},${y + 2}Q${x},${y - 7} ${x + 8},${y + 2}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
  const sleepyEye = (x, y) => `<path d="M${x - 8},${y + 1}Q${x},${y + 6} ${x + 8},${y + 1}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
  const limb = (d, w = 13) => `<path d="${d}" fill="none" stroke="${G}" stroke-width="${w}" stroke-linecap="round"/>`;
  // Arms, in the shell's own (untilted) coordinates: they come out from under its sides and tilt along with it.
  const L_DOWN = 'M40,120Q24,136 27,158', R_DOWN = 'M144,118Q160,134 158,156';
  const ARMS = {
    down: [L_DOWN, R_DOWN],
    wave: [L_DOWN, 'M144,110Q168,98 166,72'],
    up: ['M40,112Q20,96 18,76', 'M144,108Q166,92 160,66'],
    hips: ['M40,114Q14,124 32,146', 'M144,112Q170,124 152,146'],
    mouth: [L_DOWN, 'M144,110Q176,84 141,52'],
    hold: ['M40,112Q20,100 16,82', R_DOWN],
    limp: ['M40,122Q30,140 32,160', 'M144,120Q154,138 152,158'],
    book: ['M40,116Q20,122 20,137', R_DOWN]
  };
  const MOOD = {
    happy: { arms: 'wave', eyes: 'open', mouth: 'open' },
    party: { arms: 'up', eyes: 'closed', mouth: 'big' },
    sleepy: { arms: 'mouth', eyes: 'sleepy', mouth: 'yawn', front: true },
    grumpy: { arms: 'hips', eyes: 'open', mouth: 'wavy', brows: 'angry' },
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
  const crack = (c, r) => { const [x, y] = c, s = Math.min(r * .7, 10); return `<path d="M${x - s},${y - s * .7}L${x - s * .25},${y - s * .1}L${x - s * .55},${y + s * .25}L${x + s * .35},${y + s * .15}L${x + s * .1},${y + s * .5}L${x + s * .9},${y + s * .9}" fill="none" stroke="#4A3B2E" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`; };
  const plaster = (c, rot) => `<g transform="translate(${c[0]} ${c[1]}) rotate(${rot})"><rect x="-13" y="-4" width="26" height="8" rx="4" fill="#F6D7AE" stroke="#D9AE7A" stroke-width="1.2"/><rect x="-4" y="-4" width="8" height="8" fill="#EBC28F"/></g>`;

  function svg(o = {}) {
    const mood = MOOD[o.mood] ? o.mood : 'idle', m = MOOD[mood], color = o.color || '#3B6CF6', pal = palette(color), id = 'tg' + (++uid);
    const n = Math.max(0, Math.min(13, o.plates | 0)), cracks = Math.max(0, Math.min(13, o.cracks | 0)), repair = o.repair | 0;
    const order = [...Array(n).keys()].reverse().concat([...Array(13 - n).keys()].map(i => i + n));
    const cracked = new Set(order.slice(0, cracks)), first = order[0];
    let plates = '', over = '';
    PLATES.forEach((p, i) => {
      const filled = i < n, fill = !filled ? '#ECEDE6' : i === 12 ? '#F5C243' : pal[PAT[i]];
      plates += `<path class="t-plate${i === o.pop ? ' np' : ''}${filled ? ' f' : ''}" d="${p.d}" fill="${fill}"${cracked.has(i) && filled ? ' opacity=".8"' : ''}/>`;
      if (filled && i === 12) over += star(p.c[0], p.c[1], 8, '#FFF4C7');
      if (cracked.has(i)) {
        over += crack(p.c, p.r);
        if (i === first && repair >= 1) over += plaster(p.c, -32);
        if (i === first && repair >= 2) over += plaster(p.c, 32);
      }
    });
    const eyes = m.eyes === 'down' ? eye(114, 66, -2, 3) + eye(148, 64, -2, 3) : m.eyes === 'closed' ? closedEye(114, 66) + closedEye(148, 64) : m.eyes === 'sleepy' ? sleepyEye(114, 67) + sleepyEye(148, 65) : eye(114, 66) + eye(148, 64);
    const brows = m.brows === 'angry' ? `<path d="M103,49L123,56M157,50L138,56" stroke="#3F6E26" stroke-width="4.5" stroke-linecap="round"/>` : m.brows === 'sad' ? `<path d="M104,55L122,48M156,53L139,47" stroke="#3F6E26" stroke-width="4" stroke-linecap="round"/>` : '';
    const bl = mood === 'love' ? .8 : .5;
    const blush = `<ellipse cx="101" cy="84" rx="8" ry="5" fill="#FF8F9C" opacity="${bl}"/><ellipse cx="161" cy="82" rx="8" ry="5" fill="#FF8F9C" opacity="${bl}"/>`;
    let fx = '', side = '';
    if (mood === 'sleepy') side = `<g class="t-fx" fill="#8896A3" font-family="Nunito,system-ui,sans-serif" font-weight="900"><text x="90" y="36" font-size="22">z</text><text x="106" y="17" font-size="15">z</text></g>`;
    if (mood === 'grumpy') side = `<g class="t-fx" fill="#CBD3DA"><circle cx="106" cy="19" r="8.5"/><circle cx="94" cy="13" r="6.5"/><circle cx="96" cy="26" r="6"/><circle cx="112" cy="8" r="5"/></g>`;
    if (mood === 'sad') fx = `<g class="t-fx" fill="#5DADE2"><path d="M109,80Q105,88 109,92Q113,88 109,80Z"/><path d="M153,78Q149,86 153,90Q157,86 153,78Z"/><path d="M106,100Q103,106 106,109Q109,106 106,100Z" opacity=".7"/></g>`;
    if (mood === 'love') side = `<g class="t-fx">${heart(88, 18, 1.8, '#F0506E')}${heart(72, 6, 1.2, '#F0506E')}${heart(104, 1, 1, '#FF8F9C')}</g>`;
    const confetti = mood === 'party' ? `<g class="t-fx">${[[26, 40, '#F08C00', 20], [54, 18, color, -30], [96, 10, '#16A766', 15], [192, 118, '#EF4444', -20], [10, 120, '#16A766', 40], [188, 158, color, 10], [74, 34, '#F5C243', -10]].map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="9" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>` : '';
    const inHand = mood === 'proud' ? `<g class="t-fx"><circle cx="13" cy="76" r="17" fill="#F5C243" opacity=".25"/>${hexagon(13, 76, 11, pal[1], 'stroke="#fff" stroke-width="2"')}${star(34, 58, 4, '#F5C243')}${star(2, 54, 3, '#F5C243')}</g>`
      : mood === 'read' ? `<g transform="translate(16 140) rotate(-14)"><rect x="-13" y="-17" width="26" height="34" rx="3" fill="${pal[3]}"/><rect x="-11" y="-15" width="22" height="30" rx="2" fill="${pal[1]}"/><path d="M-4,-15V15" stroke="${pal[3]}" stroke-width="2"/><path d="M1,-7H7M1,-2H6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>` : '';
    const [a1, a2] = ARMS[m.arms];
    const w = o.size || 120;
    const head = `<g class="t-head" transform="translate(156 41) scale(.8) translate(-130 -66)"><ellipse cx="130" cy="66" rx="46" ry="41" fill="${GH}"/><ellipse cx="110" cy="40" rx="17" ry="8.5" fill="#A6E27B" opacity=".75" transform="rotate(-18 110 40)"/>${blush}${eyes}${brows}${MOUTHS[m.mouth]}${fx}</g>`;
    return `<svg class="turtle m-${mood}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 200 210" width="${w}" height="${Math.round(w * 1.05)}" role="img" aria-label="${o.label || ''}">
<defs><radialGradient id="${id}" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5C4A22" stop-opacity=".22"/></radialGradient></defs>
<ellipse class="t-shadow" cx="96" cy="202" rx="62" ry="7" fill="currentColor" opacity=".12"/>
<g class="t-all">
${limb('M104,168Q108,182 114,190', 22)}<ellipse cx="116" cy="194" rx="17" ry="11" fill="${G}"/><ellipse cx="68" cy="196" rx="17" ry="11" fill="${GD}"/>
${limb('M118,96Q130,72 150,58', 23)}
<g transform="${TILT}">${limb(a1)}${m.front ? '' : limb(a2)}</g>
<g class="t-shell"><g transform="${TILT}">
<ellipse cx="101" cy="132" rx="58" ry="70" fill="#E3C98F"/><path d="${BAND}" stroke="#CFB273" stroke-width="1.6" stroke-linecap="round"/>
<ellipse cx="92" cy="128" rx="58" ry="70" fill="#F4E6C2" stroke="#E2CB94" stroke-width="1.6"/><path d="${RIM}" stroke="#E2CB94" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="92" cy="128" rx="52.5" ry="64.5" fill="#DDC99A"/>${plates}
<ellipse cx="92" cy="128" rx="52.5" ry="64.5" fill="url(#${id})" pointer-events="none"/>${over}${inHand}
</g></g>
${head}${m.front ? `<g transform="${TILT}">${limb(a2)}</g>` : ''}${side}
</g>${confetti}</svg>`;
  }
  window.Turtle = { svg, palette };
})();
