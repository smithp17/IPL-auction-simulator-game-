// ── Player images via our server-side proxy ─────────────────────────
// The proxy fetches from ESPN Cricinfo with correct Referer headers
export function playerImg(id: number): string {
  return `/api/player-image?id=${id}`
}

// Professional inline SVG avatar — role-colored, never broken
export function playerAvatar(name: string, role: string): string {
  const colors: Record<string, [string, string]> = {
    BATSMAN:       ['#1E3A8A', '#60A5FA'],
    BOWLER:        ['#7F1D1D', '#FCA5A5'],
    ALL_ROUNDER:   ['#064E3B', '#6EE7B7'],
    WICKET_KEEPER: ['#78350F', '#FCD34D'],
  }
  const [bg, fg] = colors[role] ?? ['#1E2D4E', '#C9A846']
  const initials = name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
  const roleShort: Record<string, string> = { BATSMAN: 'BAT', BOWLER: 'BOWL', ALL_ROUNDER: 'AR', WICKET_KEEPER: 'WK' }
  const rShort = roleShort[role] ?? ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <rect width="160" height="160" fill="${bg}"/>
  <rect width="160" height="160" fill="url(#g)"/>
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${fg}" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="${fg}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <circle cx="80" cy="55" r="30" fill="${fg}" fill-opacity="0.08"/>
  <text x="80" y="72" font-family="Arial Black,Arial" font-weight="900" font-size="38" fill="${fg}" text-anchor="middle">${initials}</text>
  <rect x="0" y="130" width="160" height="30" fill="${fg}" fill-opacity="0.12"/>
  <text x="80" y="151" font-family="Arial" font-weight="700" font-size="13" fill="${fg}" text-anchor="middle" opacity="0.9">${rShort}</text>
  <rect x="0" y="156" width="160" height="4" fill="${fg}" opacity="0.8"/>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// Professional team logo SVG for custom/user teams
export function teamLogoSVG(shortName: string, color: string): string {
  const fontSize = shortName.length > 3 ? 22 : shortName.length === 3 ? 28 : 36
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs>
    <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${color}" stop-opacity="0.75"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" rx="20" fill="url(#tg)"/>
  <rect width="100" height="100" rx="20" fill="rgba(0,0,0,0.18)"/>
  <text x="50" y="${50 + fontSize * 0.4}" font-family="Arial Black,Arial" font-weight="900" font-size="${fontSize}" fill="white" text-anchor="middle">${shortName}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export const ROLE_COLORS: Record<string, string> = {
  BATSMAN:       '1d4ed8',
  BOWLER:        'dc2626',
  ALL_ROUNDER:   '059669',
  WICKET_KEEPER: 'd97706',
}

// Slug → ESPN Cricinfo player ID (comprehensive list)
export const CRICINFO_IDS: Record<string, number> = {
  // Tier 1 — Marquee
  'virat-kohli':          253802,
  'rohit-sharma':          34102,
  'ms-dhoni':              28081,
  'jasprit-bumrah':       625383,
  'kl-rahul':             422108,
  'hardik-pandya':        625371,
  'ravindra-jadeja':      234675,
  'suryakumar-yadav':     446507,
  'rishabh-pant':         931581,
  'shubman-gill':        1082647,
  'yashasvi-jaiswal':    1122456,
  'jos-buttler':          308967,
  'pat-cummins':          303669,
  'mitchell-starc':       311592,
  'rashid-khan':          793463,
  // Tier 2 — Elite
  'shreyas-iyer':         642519,
  'mohammed-siraj':      1174003,
  'kuldeep-yadav':        559235,
  'axar-patel':           554691,
  'yuzvendra-chahal':     448261,
  'arshdeep-singh':      1143504,
  'sanju-samson':         390243,
  'glenn-maxwell':        230213,
  'quinton-de-kock':      346546,
  'kagiso-rabada':        715720,
  'david-warner':         219889,
  'trent-boult':          345142,
  'wanindu-hasaranga':    441798,
  'phil-salt':            920097,
  'liam-livingstone':     440138,
  'heinrich-klaasen':     375768,
  'ben-stokes':           311158,
  'mohammed-shami':       541379,
  'sam-curran':           789171,
  'ruturaj-gaikwad':     1070185,
  'nitish-kumar-reddy':  1175072,
  'mayank-yadav':        1175074,
  'devdutt-padikkal':    1126447,
  // Tier 3 — Standard
  'ishan-kishan':        1100536,
  'deepak-chahar':        662973,
  'shardul-thakur':       634945,
  'shivam-dube':         1141720,
  'abhishek-sharma':     1148209,
  'rinku-singh':         1133576,
  'tilak-varma':         1175005,
  'ravi-bishnoi':        1141821,
  'harshal-patel':        657092,
  'washington-sundar':    931074,
  'sai-sudharsan':       1254568,
  'venkatesh-iyer':      1148048,
  'rahul-tewatia':        681720,
  'deepak-hooda':         664117,
  'avesh-khan':          1127645,
  't-natarajan':         1122169,
  'prasidh-krishna':     1122106,
  'umran-malik':         1254578,
  'lockie-ferguson':      821573,
  'jason-holder':         435720,
  'shimron-hetmyer':      764377,
  'david-miller':         28779,
  'faf-du-plessis':       44828,
  'jonny-bairstow':      297514,
  'marco-jansen':        1289869,
  'moeen-ali':            297516,
  'shashank-singh':      1289870,
  'anrich-nortje':       1122105,
  'alzarri-joseph':       930080,
  'rovman-powell':        794918,
  'prabhsimran-singh':   1289878,
  'jitesh-sharma':       1175008,
  'mujeeb-ur-rahman':     882627,
  'shahbaz-ahmed':       1289876,
  // Tier 4 — Budget
  'dhruv-jurel':         1357186,
  'harshit-rana':        1357187,
  'gerald-coetzee':      1357188,
  'spencer-johnson':     1357189,
  'ramandeep-singh':     1175073,
  'naveen-ul-haq':        847143,
  'khaleel-ahmed':        931053,
  'sandeep-sharma':       595978,
  'harpreet-brar':       1127634,
}

export function getPlayerImageUrl(slug: string): string {
  const id = CRICINFO_IDS[slug]
  return id ? playerImg(id) : ''
}

// Wikimedia Commons official IPL team logos
export const TEAM_LOGOS: Record<string, string> = {
  MI:   'https://upload.wikimedia.org/wikipedia/en/c/cd/Mumbai_Indians_Logo.svg',
  CSK:  'https://upload.wikimedia.org/wikipedia/en/2/2b/Chennai_Super_Kings_Logo.svg',
  RCB:  'https://upload.wikimedia.org/wikipedia/en/2/2a/Royal_Challengers_Bangalore_2020.svg',
  KKR:  'https://upload.wikimedia.org/wikipedia/en/4/4c/Kolkata_Knight_Riders_Logo.svg',
  DC:   'https://upload.wikimedia.org/wikipedia/en/f/f5/Delhi_Capitals_Logo.svg',
  RR:   'https://upload.wikimedia.org/wikipedia/en/6/60/Rajasthan_Royals_Logo.svg',
  SRH:  'https://upload.wikimedia.org/wikipedia/en/8/81/Sunrisers_Hyderabad.svg',
  PBKS: 'https://upload.wikimedia.org/wikipedia/en/d/d4/Punjab_Kings_Logo.svg',
  LSG:  'https://upload.wikimedia.org/wikipedia/en/8/84/Lucknow_Super_Giants_Logo.svg',
}

export const IPL_LOGO = 'https://upload.wikimedia.org/wikipedia/en/8/84/Indian_Premier_League_Official_Logo.svg'

// Unified team logo resolver — returns Wikimedia URL for known teams, SVG for user teams
export function getTeamLogo(shortName: string, color: string): string {
  return TEAM_LOGOS[shortName] ?? teamLogoSVG(shortName, color)
}
