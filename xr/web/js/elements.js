// 주기율표 자리(주기·족)와 "바꿔 넣을 원소" 추천. 원자 직접 편집(치환)에서 쓴다.
export const SYMBOLS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt ' +
  'Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr').split(' ');
const Z = Object.fromEntries(SYMBOLS.map((s, i) => [s, i + 1]));

// 주기·족 (란타넘족·악티늄족은 3족으로 둔다)
export function place(sym) {
  const z = Z[sym]; if (!z) return null;
  const starts = [1, 3, 11, 19, 37, 55, 87, 119];
  const p = starts.findIndex((s, i) => z >= s && z < starts[i + 1]) + 1;
  const k = z - starts[p - 1];                 // 주기 안에서 몇 번째 (0부터)
  let g;
  if (p === 1) g = z === 1 ? 1 : 18;
  else if (p <= 3) g = k < 2 ? k + 1 : k + 11;
  else if (p <= 5) g = k + 1;
  else g = k < 2 ? k + 1 : k < 17 ? 3 : k - 14 + 1;    // 6·7주기: 2개 → f 블록 15개(3족) → 4족부터
  return { p, g };
}
export const isElement = s => !!Z[s];
export const normSym = s => { s = String(s || '').trim(); return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : ''; };

// 자주 쓰는 도핑·치환 (교과서·연구에서 흔한 것 먼저)
const COMMON = {
  Si: ['P', 'B', 'As', 'Al', 'Ge', 'C', 'Ga', 'Sb'], Ge: ['Si', 'P', 'B', 'As', 'Ga', 'Sn'], C: ['N', 'B', 'Si', 'P'],
  Ga: ['Al', 'In', 'Zn', 'Mg', 'Si'], N: ['O', 'P', 'As', 'C'], Zn: ['Mg', 'Cd', 'Al', 'Ga', 'Cu'], O: ['N', 'F', 'S', 'Cl'],
  Ti: ['Nb', 'Zr', 'V', 'Sn', 'Fe', 'Cr'], Sr: ['Ba', 'Ca', 'La'], Ba: ['Sr', 'Ca', 'La'], Fe: ['Co', 'Ni', 'Mn', 'Cr'],
  Cu: ['Ag', 'Au', 'Ni', 'Zn', 'Pd'], Na: ['K', 'Li', 'Ag'], Cl: ['Br', 'F', 'I'], Ca: ['Sr', 'Mg', 'Y'], F: ['Cl', 'O'],
  Mg: ['Zn', 'Ca', 'Al', 'Li'], S: ['Se', 'Te', 'O'], Al: ['Ga', 'Si', 'Mg'],
};
// 추천: 흔한 치환 → 같은 족 위아래 → 같은 주기 좌우 (원래 원소 빼고 n개)
export function suggest(sym, n = 8) {
  const out = [...(COMMON[sym] || [])], P = place(sym);
  if (P) {
    const near = [];
    for (const s of SYMBOLS) {
      const q = place(s); if (!q || s === sym || Z[s] > 86) continue;
      const dg = Math.abs(q.g - P.g), dp = Math.abs(q.p - P.p);
      if ((dg === 0 && dp <= 1) || (dp === 0 && dg <= 1)) near.push([dg + dp, s]);
    }
    near.sort((a, b) => a[0] - b[0]).forEach(([, s]) => out.push(s));
  }
  return [...new Set(out)].filter(s => s !== sym).slice(0, n);
}
