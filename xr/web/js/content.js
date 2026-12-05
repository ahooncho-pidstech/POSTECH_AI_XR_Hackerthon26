// 수업 시나리오·예시 질문·연구 도구 목록. 화면 문구를 바꾸려면 여기만 고치면 된다.
// lesson.open: 서버 없이 바로 적용되는 화면 상태 (key = presets.json의 key)

export const SUBTITLE = 'AI와 함께 원자 구조를 손으로 — 수업에서 연구까지';

export const LESSONS = [
  { id: 'fcc-bcc', tag: '소재구조론 · X선 회절', title: 'FCC와 BCC의 소멸 규칙',
    line: '구리(FCC)의 XRD에 (100)이 없는 이유를 면과 구조인자로 확인',
    open: { key: 'Cu', view: { plane: [1, 1, 1], xrd: true, cell: true, bonds: false } },
    ask: 'FCC 구리와 BCC 철의 XRD 소멸 규칙을 비교해줘' },
  { id: 'si-200', tag: '소재구조론 · 구조인자', title: '다이아몬드 구조의 금지 반사 (200)',
    line: 'FCC인데도 Si (200) 피크가 사라지는 이유: basis가 만드는 상쇄',
    open: { key: 'Si', view: { plane: [2, 0, 0], xrd: true, bonds: true } },
    ask: '실리콘 (200) 피크가 왜 안 나와?' },
  { id: 'symmetry', tag: '소재구조론 · 점군', title: '반전 중심이 있을 때와 없을 때',
    line: 'Si(m-3m)와 ZnS(-43m)를 번갈아 보며 거울면·회전축 비교',
    open: { key: 'ZnS', view: { axes: true, mirrors: true, plane: [0, 0, 0], spin: true } },
    ask: 'ZnS와 Si의 점군 차이를 설명해줘' },
  { id: 'packing', tag: '소재구조론 · 조밀충진', title: '조밀면 쌓임: ABC와 AB',
    line: 'FCC (111)과 HCP (0001)을 2×2×2로 펼쳐서 쌓임 순서 보기',
    open: { key: 'Cu', view: { supercell: true, plane: [1, 1, 1], bonds: false } },
    ask: 'FCC와 HCP의 조밀면 쌓임 차이를 알려줘' },
  { id: 'moire', tag: '고체물리 · 2D 소재', title: '꼬인 이중층 그래핀과 매직각',
    line: '각도를 줄이면 모아레 주기가 커진다. 1.08°에서 무슨 일이?',
    open: { key: '모아레', view: { twist: 1.1 } },
    ask: '매직각 그래핀이 왜 중요해?' },
];

export const EXAMPLES = {
  class: ['루타일 TiO₂ 알려줘', '실리콘 (220) 피크는 어느 면이야?', '이 구조 거울면 보여줘', '페로브스카이트 구조 보여줘'],
  research: ['Si에 P 하나 도핑해줘', 'TiO₂에 산소 공공 만들어줘', 'Pt(111) 표면에 CO 올려줘', '꼬인 이중층 그래핀 매직각으로'],
};

// 연구 모드 '만들기': 누르면 입력창에 문장을 채운다 (원소·면은 고쳐서 보내기)
export const BUILD_ACTIONS = [
  { icon: 'atom', label: '치환 도핑', text: '지금 구조에 P 하나 치환 도핑해줘' },
  { icon: 'circle-dashed', label: '공공 만들기', text: '지금 구조에 산소 공공 하나 만들어줘' },
  { icon: 'layers-2', label: '표면 슬랩', text: '(111) 표면 슬랩 만들고 CO 올려줘' },
  { icon: 'grid-3x3', label: '초격자', text: '2×2×2 초격자 만들어줘' },
  { icon: 'chart-column', label: 'XRD 계산', text: '이 구조 XRD 보여줘' },
  { icon: 'blend', label: '모아레', text: '꼬인 이중층 그래핀 5도로 보여줘' },
];

export const WELCOME = {
  class: '물질 이름을 말하거나 입력해 보세요. ‘구조’에 있는 수업 시나리오를 눌러도 됩니다.',
  research: '구조 파일(CIF·POSCAR·XYZ)을 올리거나, "Si에 P 도핑해줘"처럼 말하면 결함·표면 모델을 만들어 줍니다.',
};
