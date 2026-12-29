/* =========================================================
   환장 온라인 RPG — jobs.js
   직업 13종 · 전직소 12곳 · 상점/장비/전리품 데이터
   ========================================================= */
(function () {
  'use strict';
  const HJ = window.HJ;
  const C = HJ.CONFIG;

  /* -------------------- 직업 13종 -------------------- */
  HJ.JOBS = {
    baesu: {
      id: 'baesu', name: '백수', tier: 0, subtitle: '초보자', icon: '🛋️', color: '#94a3b8',
      desc: '아직 아무것도 안 해봤다. 하지만 누구보다 의욕만은 넘친다. 맨손으로 때려도 된다.',
      skill: { id: 'punch', name: '분노의 맨손 난타', icon: '👊', cd: 5, desc: '전방에 3연속 맨손 펀치 (공격력 75% × 3)' },
      passive: { name: '무직의 자유', desc: '경험치 획득 +10%' },
      mods: { atk: 1.0, hp: 1.0, spd: 1.0, cd: 1.0, exp: 1.1, crit: 0.05, critMult: 1.7, range: 1.0 },
    },
    kaljaebi: {
      id: 'kaljaebi', name: '칼잽이', tier: 1, subtitle: '무술 도장', icon: '🔪', color: '#ef4444',
      desc: '칼은 없지만 칼잽이다. 빠른 손놀림과 출중한 베기 실력을 자랑한다.',
      skill: { id: 'slash3', name: '연속 베기', icon: '⚡', cd: 5, desc: '전방으로 3연속 칼바람 (공격력 110% × 3)' },
      passive: { name: '칼잽이의 손놀림', desc: '공격력 +18% · 치명타 +10% · 이동속도 +5%' },
      mods: { atk: 1.18, hp: 1.0, spd: 1.05, cd: 1.0, exp: 1.0, crit: 0.15, critMult: 1.8, range: 1.0 },
    },
    helchang: {
      id: 'helchang', name: '헬창', tier: 1, subtitle: '격투 헬스장', icon: '🏋️', color: '#f97316',
      desc: '근육이 곧 무기. 덤벨로도, 이두박근으로도 적을 눕힌다.',
      skill: { id: 'deadlift', name: '3대 500', icon: '💥', cd: 8, desc: '대지를 내려찍어 주변 적에게 공격력 240% + 넉백' },
      passive: { name: '근손실 방지', desc: '최대 HP +45% · 공격력 +10%' },
      mods: { atk: 1.1, hp: 1.45, spd: 0.95, cd: 1.0, exp: 1.0, crit: 0.05, critMult: 1.7, range: 1.05 },
    },
    jjimjil: {
      id: 'jjimjil', name: '찜질방 마법사', tier: 1, subtitle: '화덕 찜질방', icon: '🔥', color: '#fb923c',
      desc: '111도 불가마에서 단련된 뜨끈한 화염 마법사. 수건은 언제나 머리에.',
      skill: { id: 'fireball5', name: '111도 화염구', icon: '☄️', cd: 7, desc: '화염구 5발을 부채꼴로 발사 (명중 시 폭발)' },
      passive: { name: '뜨끈한 가호', desc: '스킬 쿨다운 -28% · 스킬 범위 +10%' },
      mods: { atk: 1.12, hp: 1.05, spd: 1.0, cd: 0.72, exp: 1.0, crit: 0.06, critMult: 1.7, range: 1.1 },
    },
    gukbap: {
      id: 'gukbap', name: '국밥 대장', tier: 1, subtitle: '국밥 본점', icon: '🍲', color: '#f43f5e',
      desc: '뚝배기 하나로 세상을 말아 올린다. 지져분하면 진국이다.',
      skill: { id: 'pot3', name: '뚝배기 폭발', icon: '🍲', cd: 8, desc: '거대 뚝배기를 떨어뜨려 3연속 폭발 (공격력 115% × 3)' },
      passive: { name: '진국의 힘', desc: '최대 HP +30% · 공격력 +20% · 스킬 범위 +25%' },
      mods: { atk: 1.2, hp: 1.3, spd: 1.0, cd: 1.0, exp: 1.0, crit: 0.05, critMult: 1.7, range: 1.25 },
    },
    rider: {
      id: 'rider', name: '배달 기사', tier: 1, subtitle: '배달 라이더소', icon: '🛵', color: '#22c55e',
      desc: '도착 예정 시간보다 빠른 남자. 배달 가방에는 꿈과 치킨이 들어 있다.',
      skill: { id: 'dashdeliver', name: '특급 배달 대시', icon: '💨', cd: 6, desc: '앞으로 돌진하며 경로의 적에게 공격력 200% (돌진 중 무적)' },
      passive: { name: '빠른 배송', desc: '이동속도 +24% · 스킬 쿨다운 -10%' },
      mods: { atk: 1.15, hp: 1.0, spd: 1.24, cd: 0.9, exp: 1.05, crit: 0.05, critMult: 1.7, range: 1.0 },
    },
    batter: {
      id: 'batter', name: '야구 빠따러', tier: 1, subtitle: '야구 연습장', icon: '⚾', color: '#3b82f6',
      desc: '공은 안 보이지만 빠따는 보인다. 일단 휘두르면 뭔가 맞는다.',
      skill: { id: 'homerun', name: '만루 홈런', icon: '🏏', cd: 8, desc: '초대형 스윙! 전방 광범위 적에게 공격력 280% + 강한 넉백' },
      passive: { name: '홈런 타격', desc: '치명타 확률 +32% · 치명타 피해 2.2배 · 공격력 +20%' },
      mods: { atk: 1.2, hp: 1.0, spd: 1.02, cd: 1.0, exp: 1.0, crit: 0.32, critMult: 2.2, range: 1.1 },
    },
    chicken: {
      id: 'chicken', name: '치킨 장인', tier: 1, subtitle: '치킨 연구소', icon: '🍗', color: '#eab308',
      desc: '바삭함은 과학이다. 튀김옷의 두께를 0.1mm 단위로 조절한다.',
      skill: { id: 'chickenraid', name: '치킨 프라이 폭격', icon: '🍗', cd: 8, desc: '하늘에서 치킨이 6번 떨어져 폭발 (공격력 125% × 6)' },
      passive: { name: '바삭한 연구', desc: '경험치 +30% · 스킬 쿨다운 -5%' },
      mods: { atk: 1.14, hp: 1.05, spd: 1.0, cd: 0.95, exp: 1.3, crit: 0.06, critMult: 1.7, range: 1.05 },
    },
    pcgoblin: {
      id: 'pcgoblin', name: 'PC방 고인물', tier: 1, subtitle: 'PC방 지하', icon: '🖥️', color: '#8b5cf6',
      desc: 'PC방 지하 카운터의 주인. 옆자리 누가 앉았는지 귀로 안다.',
      skill: { id: 'clickfrenzy', name: 'F5 광클 폭풍', icon: '🖱️', cd: 7, desc: '주변 적에게 12연타 광클 (공격력 80% × 12)' },
      passive: { name: '고인물의 손가락', desc: '스킬 쿨다운 -32% · 공격력 +18%' },
      mods: { atk: 1.18, hp: 1.05, spd: 1.05, cd: 0.68, exp: 1.05, crit: 0.08, critMult: 1.8, range: 1.0 },
    },
    salary: {
      id: 'salary', name: '월급 루팡', tier: 2, subtitle: '월급루팡 조합', icon: '☕', color: '#14b8a6',
      desc: '월급은 받되 일은 안 한다. 칼퇴의 달인, 커피는 항상 손에.',
      skill: { id: 'slidedash', name: '칼퇴 대시', icon: '🏃', cd: 9, desc: '서류 폭풍으로 주변 공격(220%) + 3초간 이동속도 +60%' },
      passive: { name: '칼퇴 본능', desc: '경험치 +35% · 이동속도 +16% · 공격력 +22%' },
      mods: { atk: 1.22, hp: 1.1, spd: 1.16, cd: 0.92, exp: 1.35, crit: 0.08, critMult: 1.8, range: 1.05 },
    },
    debugg: {
      id: 'debugg', name: '버그 헌터', tier: 2, subtitle: '버그 격리소', icon: '🐞', color: '#06b6d4',
      desc: '재현 안 되는 버그는 없다. 있으면 그건 기능이다. 파리채로 디버깅한다.',
      skill: { id: 'alldebug', name: '전체 디버깅', icon: '⚡', cd: 10, desc: '주변 최대 6마리에게 번개 강타 (공격력 260% + 기절)' },
      passive: { name: '클린 코드', desc: '공격력 +30% · 스킬 쿨다운 -16%' },
      mods: { atk: 1.3, hp: 1.12, spd: 1.05, cd: 0.84, exp: 1.1, crit: 0.1, critMult: 1.9, range: 1.1 },
    },
    hero: {
      id: 'hero', name: '전설의 용사', tier: 2, subtitle: '용사 협회', icon: '⚔️', color: '#facc15',
      desc: '서류 심사를 통과한 진짜 용사. 번호표를 뽑고 3,427번 기다린 끝에 왔다.',
      skill: { id: 'heroslash', name: '용사 소환 베기', icon: '🌟', cd: 12, desc: '황금빛 대회전 베기! 광범위 적에게 공격력 400%' },
      passive: { name: '용사의 긍지', desc: '공격력 +42% · 최대 HP +32% · 스킬 쿨다운 -20%' },
      mods: { atk: 1.42, hp: 1.32, spd: 1.08, cd: 0.8, exp: 1.15, crit: 0.14, critMult: 2.0, range: 1.15 },
    },
    hwanjangwang: {
      id: 'hwanjangwang', name: '환장왕', tier: 2, subtitle: '환장 신전', icon: '👑', color: '#e879f9',
      desc: '환장의 극치. 존재 자체로 세상을 환장하게 만드는 최종 히든 직업.',
      skill: { id: 'hwangcross', name: '환장 크로스', icon: '🌈', cd: 14, desc: '무지개 폭풍 5연타! 초광범위 적에게 공격력 190% × 5' },
      passive: { name: '환장 그 자체', desc: '공격력 +62% · 최대 HP +50% · 속도 +16% · 쿨다운 -30%' },
      mods: { atk: 1.62, hp: 1.5, spd: 1.16, cd: 0.7, exp: 1.25, crit: 0.2, critMult: 2.2, range: 1.25 },
    },
  };
  HJ.JOB_ORDER = ['baesu', 'kaljaebi', 'helchang', 'jjimjil', 'gukbap', 'rider', 'batter', 'chicken', 'pcgoblin', 'salary', 'debugg', 'hero', 'hwanjangwang'];

  /* -------------------- 전직소 12곳 -------------------- */
  HJ.HALLS = [
    {
      id: 'mudo', jobId: 'kaljaebi', name: '무술 도장', npcName: '관장님', npcIcon: '🥋',
      x: 1280, y: 660, hw: 112, art: 'dojo', reqLv: 3,
      quest: { kind: 'kill', target: 'slime', count: 4, title: '슬라임 참교육', desc: '슬라임 들판의 슬라임 4마리 참교육' },
      reward: { exp: 80, coins: 60 },
      lines: {
        hello: ['무술 도장에 발을 들이다니... 네 눈빛, 아직 백수 같구나.', '흠! 여기까지 걸어온 걸 보면 재능은 있군. 관장님께 예를 갖춰라!'],
        accept: '좋아! 슬라임 들판의 슬라임 4마리를 참교육하고 오너라. 그러면 칼잽이의 비급을 전수해 주마. 칼은... 나중에 사라.',
        progress: '슬라임 {n}/{c}마리 참교육이라... 아직 풀숲만 보면 다 슬라임처럼 보이는구나?',
        complete: '오오! 그 눈빛... 합격이다! 오늘부터 너는 칼잽이다. 칼이 없어도 칼잽이는 되는 거다!',
        done: '칼잽이의 기본은 인사다. 안녕하십니까!',
        locked: 'Lv.{lv}는 되어야 제자가 된다. 일단 들판에서 몸부터 만들어 와라.',
        busy: '지금 다른 전직소 의뢰 중이지? 그것부터 끝내고 와라. 한 번에 하나씩!',
      },
      look: { body: '#f8fafc', trim: '#ef4444', pants: '#cbd5e1', hair: '#3f3f46', hat: 'headband', skin: '#ffd9b3' },
    },
    {
      id: 'gym', jobId: 'helchang', name: '격투 헬스장', npcName: '헬스 관장', npcIcon: '💪',
      x: 1670, y: 520, hw: 112, art: 'gym', reqLv: 3,
      quest: { kind: 'kill', target: 'any', count: 4, title: '근손실 방지', desc: '아무 몬스터나 4마리 처치' },
      reward: { exp: 80, coins: 70 },
      lines: {
        hello: ['어서 와! 오늘 운동 안 했지? 근손실 온다!', '삼대 몇이야? ...아, 백수면 0이지 ㅋㅋ'],
        accept: '몬스터 4마리 잡아서 근손실을 막아라! 러닝머신보다 사냥이 근육에 좋다!',
        progress: '몬스터 {n}/{c}마리! 아직 근육이 슬퍼하고 있다!',
        complete: '좋아! 이 근육 봐라! 합격이다! 오늘부터 넌 헬창이다!',
        done: '단백질 챙겨 먹어라. 근육은 거짓말 안 한다.',
        locked: 'Lv.{lv}는 되어야 3대 측정이 가능하지! 일단 근력부터.',
        busy: '지금 다른 데서 의뢰 받았지? 하나만 해라, 세트 사이에 휴식은 필수다.',
      },
      look: { body: '#111827', trim: '#f97316', pants: '#1f2937', hair: '#1f2937', hat: 'none', skin: '#f3c08b', muscle: true },
    },
    {
      id: 'jjim', jobId: 'jjimjil', name: '화덕 찜질방', npcName: '불가마 할매', npcIcon: '🧖',
      x: 2100, y: 510, hw: 112, art: 'jjimjil', reqLv: 3,
      quest: { kind: 'collect', item: 'ember', count: 4, title: '뜨끈한 불씨 모으기', desc: '몬스터가 떨군 뜨끈한 불씨 4개 수집' },
      reward: { exp: 80, coins: 70 },
      lines: {
        hello: ['아이고 허리야... 새끼야, 불 좀 땠니?', '아스팔트 찜질방 한 번 해 볼라꼬?'],
        accept: '몬스터들이 뜨끈한 불씨를 떨군다카이. 4개만 주워 오면 111도 화덕에서 구워 줄게.',
        progress: '뜨끈한 불씨 {n}/{c}개... 아직 화덕이 차갑다 아이고...',
        complete: '고맙다 새끼야! 오늘부터 너는 찜질방 마법사다. 물 한 잔 마시고 가라.',
        done: '찜질은 몸에 좋다. 수건 하나 얹어 가라.',
        locked: 'Lv.{lv}는 되어야 화덕에 들어갈 수 있다. 어린애는 데여.',
        busy: '다른 전직소 의뢰 중이제? 하나 끝내고 오니라.',
      },
      look: { body: '#a855f7', trim: '#f8fafc', pants: '#6b21a8', hair: '#e2e8f0', hat: 'towel', skin: '#f0c39a', glasses: true },
    },
    {
      id: 'gukbap', jobId: 'gukbap', name: '국밥 본점', npcName: '국밥 이모', npcIcon: '🍲',
      x: 2540, y: 700, hw: 112, art: 'gukbap', reqLv: 4,
      quest: { kind: 'kill', target: 'goblin', count: 5, title: '뚝배기 되찾기', desc: '고블린 골목의 뚝배기 고블린 5마리 처치' },
      reward: { exp: 110, coins: 90 },
      lines: {
        hello: ['어서 오이소! 국밥 먹고 갈라예?', '저기 고블린 골목 녀석들... 내 뚝배기를 쓰고 댕긴다카이.'],
        accept: '뚝배기 고블린 5마리 잡아서 내 뚝배기 돌려줘! 진국은 덤으로 끓여 줄게.',
        progress: '뚝배기 고블린 {n}/{c}마리... 아직 뚝배기 찾은 게 그거뿐이가?',
        complete: '오매 고맙다! 이제 너는 국밥 대장이다! 말아 올릴 거 다 말아 올렸다!',
        done: '국밥은 말아야 제맛이다. 사리 추가는 가게로 와라.',
        locked: 'Lv.{lv}는 되어야 뚝배기를 들 수 있다카이.',
        busy: '다른 의뢰 중이면 밥부터 비우고 오이소.',
      },
      look: { body: '#dc2626', trim: '#f8fafc', pants: '#7f1d1d', hair: '#3f3f46', hat: 'bandana', skin: '#ffd9b3' },
    },
    {
      id: 'rider', jobId: 'rider', name: '배달 라이더소', npcName: '배달 소장', npcIcon: '🛵',
      x: 2660, y: 980, hw: 108, art: 'rider', reqLv: 4,
      quest: { kind: 'kill', target: 'any', count: 5, title: '치고 빠지기', desc: '아무 몬스터나 5마리 처치' },
      reward: { exp: 110, coins: 90 },
      lines: {
        hello: ['치킨이 30분 만에 안 오면 환장하지? 그거 우리 일이다.', '배달은 속도다. 몸이 빨라야 앱이 안 깎여.'],
        accept: '몬스터 5마리 치고 빠지기! 딱 5개만. 그 이상은 수수료 더 안 쳐준다.',
        progress: '몬스터 {n}/{c}마리 처리... 도착 예정 시간 초과 직전이다!',
        complete: '배달 완료! 별점 5점 받았다! 오늘부터 넌 배달 기사다!',
        done: '안전 운전! 헬멧은 필수다. 안전모가 제일 빠르다.',
        locked: 'Lv.{lv}는 되어야 오토바이 열쇠를 준다.',
        busy: '다른 배달 중이면 한 건만! 멀티는 금지다.',
      },
      look: { body: '#16a34a', trim: '#fde047', pants: '#1f2937', hair: '#1f2937', hat: 'cap', skin: '#ffd9b3' },
    },
    {
      id: 'batter', jobId: 'batter', name: '야구 연습장', npcName: '타격 코치', npcIcon: '⚾',
      x: 2460, y: 1290, hw: 112, art: 'batter', reqLv: 5,
      quest: { kind: 'kill', target: 'any', count: 5, title: '홈런 5방', desc: '아무 몬스터나 5마리 처치' },
      reward: { exp: 120, coins: 100 },
      lines: {
        hello: ['이봐! 배트 드는 각도가 영 백수 같구나.', '야구는 멘탈이다. 멘탈이 나가면 그냥 빠따러지.'],
        accept: '몬스터 5마리 홈런 날려 봐라! 펜스 넘길 필요 없다, 몬스터만 넘기면 된다.',
        progress: '몬스터 {n}/{c}마리 홈런... 아직 투수 공도 안 보이냐?',
        complete: '빠따에 공이 맞는 소리... 그게 정답이다! 오늘부터 넌 야구 빠따러다!',
        done: '배트는 목적 없이 휘두르는 거다. 아, 그건 스윙이지.',
        locked: 'Lv.{lv}는 되어야 타석에 들어간다.',
        busy: '지금 다른 의뢰 중? 타석에는 한 명만 선다.',
      },
      look: { body: '#2563eb', trim: '#f8fafc', pants: '#e2e8f0', hair: '#1f2937', hat: 'cap', skin: '#f3c08b' },
    },
    {
      id: 'chicken', jobId: 'chicken', name: '치킨 연구소', npcName: '튀김 박사', npcIcon: '🍗',
      x: 1360, y: 1290, hw: 112, art: 'chicken', reqLv: 5,
      quest: { kind: 'collect', item: 'crispy', count: 5, title: '바삭한 재료 확보', desc: '몬스터가 떨군 바삭한 재료 5개 수집' },
      reward: { exp: 120, coins: 100 },
      lines: {
        hello: ['치킨은 과학이다. 바삭함은 데이터로 나온다.', '이 연구소 문을 열려면 바삭한 재료가 필요하지.'],
        accept: '바삭한 재료 5개를 구해 오게. 몬스터들이 떨군다네. 그러면 나와 함께 치킨 장인이 되어 보지 않겠나!',
        progress: '바삭한 재료 {n}/{c}개... 아직 반죽 상태가 좀 무겁군.',
        complete: '터진다! 완벽한 바삭도다! 자네는 이제 치킨 장인이네!',
        done: '황금 올리브 오일은 아껴 쓰게. 치킨에게는 총이 있다네.',
        locked: 'Lv.{lv}는 되어야 튀김 온도를 다룰 수 있다네.',
        busy: '다른 전직소 의뢰 중이군. 실험은 한 번에 하나씩!',
      },
      look: { body: '#f8fafc', trim: '#dc2626', pants: '#e2e8f0', hair: '#6b4226', hat: 'chef', skin: '#ffd9b3', glasses: true },
    },
    {
      id: 'pc', jobId: 'pcgoblin', name: 'PC방 지하', npcName: '카운터 형', npcIcon: '🖥️',
      x: 1150, y: 980, hw: 108, art: 'pc', reqLv: 6,
      quest: { kind: 'kill', target: 'bugslime', count: 6, title: '버그 슬라임 디버깅', desc: '버그 슬라임 6마리 처치' },
      reward: { exp: 140, coins: 120 },
      lines: {
        hello: ['피방 지하에 오면 일단 사장님한테 한 번 혼나야 한다.', '형이 옆자리 누가 앉나 보는 거 보면 고인물이다.'],
        accept: '버그 슬라임 6마리 디버깅 좀 하고 와라. 그거 잡으면 내가 1타 강사... 아니 고인물로 만들어 준다.',
        progress: '버그 슬라임 {n}/{c}마리 처리함... 아직 Ctrl+Alt+Del 누르는 중이냐?',
        complete: '디버깅 완료! 이제 형이 인정한다. 오늘부터 넌 PC방 고인물이다!',
        done: '모니터 끄는 건 Ctrl+Alt+Del 아니다. 다시 배워라.',
        locked: 'Lv.{lv}는 되어야 야간 이용권을 끊어 준다.',
        busy: '다른 의뢰 중이면 자리 비운 거다. 한 건만 해라.',
      },
      look: { body: '#4c1d95', trim: '#22d3ee', pants: '#1e1b4b', hair: '#111827', hat: 'headset', skin: '#f3c08b' },
    },
    {
      id: 'salary', jobId: 'salary', name: '월급루팡 조합', npcName: '김대리', npcIcon: '☕',
      x: 750, y: 580, hw: 112, art: 'salary', reqLv: 8,
      quest: { kind: 'kill', target: 'any', count: 8, title: '칼퇴 준비 운동', desc: '아무 몬스터나 8마리 처치' },
      reward: { exp: 180, coins: 160 },
      lines: {
        hello: ['...조용히 해 주세요. 지금 사장님 근처인 척하는 중입니다.', '월급날엔 커피, 평일엔 노션... 그게 월급루팡이에요.'],
        accept: '몬스터 8마리 처치하고 돌아오세요. 제가 칼퇴하는 법을 알려드리죠. 5시 59분에요.',
        progress: '몬스터 {n}/{c}마리... 아직 퇴근 시각까지 멀었어요.',
        complete: '완벽해요! 이제 당신이 민원... 아니 월급 루팡입니다. 수고하셨습니다.',
        done: '오늘도 평화로운 월급입니다. 다음 주에 뵐게요.',
        locked: 'Lv.{lv}는 되어야 사원증을 발급해 드려요.',
        busy: '다른 전직소 업무 중이죠? 하나만 하세요, 연차는 아껴야죠.',
      },
      look: { body: '#f8fafc', trim: '#0f172a', pants: '#1f2937', hair: '#1f2937', hat: 'tie', skin: '#ffd9b3' },
    },
    {
      id: 'debugg', jobId: 'debugg', name: '버그 격리소', npcName: '시니어 개발자', npcIcon: '🐞',
      x: 3080, y: 600, hw: 112, art: 'debugg', reqLv: 10,
      quest: { kind: 'kill', target: 'any', count: 10, title: '클린 디버깅', desc: '아무 몬스터나 10마리 처치' },
      reward: { exp: 220, coins: 200 },
      lines: {
        hello: ['재현 안 되는 버그는 없다. 재현 안 되는 건 그냥 기능이다.', '로그를 먼저 봐라. 눈으로 디버깅하는 건 남의 코드다.'],
        accept: '몬스터 10마리 처치하고 와라. 그게 이 세상에서 제일 깔끔한 디버깅이다.',
        progress: '몬스터 {n}/{c}마리 처리... 아직 스택 트레이스 읽는 중인가?',
        complete: '커밋 완료. 머지합시다. 오늘부터 넌 버그 헌터다.',
        done: '고객 장애는 곧 업무 시간이다. 알겠나?',
        locked: 'Lv.{lv}는 되어야 격리소 출입 권한이 나온다.',
        busy: '다른 티켓 처리 중이지? 일단 그거부터 닫아라.',
      },
      look: { body: '#0e7490', trim: '#a5f3fc', pants: '#164e63', hair: '#111827', hat: 'none', skin: '#f3c08b', glasses: true },
    },
    {
      id: 'hero', jobId: 'hero', name: '용사 협회', npcName: '왕궁 접수원', npcIcon: '📜',
      x: 1340, y: 300, hw: 118, art: 'hero', reqLv: 12,
      quest: { kind: 'killorboss', count: 12, title: '용사 자격 증빙', desc: '월드 보스 1회 참전 또는 몬스터 12마리 처치' },
      reward: { exp: 300, coins: 260 },
      lines: {
        hello: ['용사 등록하러 오셨나요? 번호표 뽑으세요. 대기 3,427명입니다.', '여기는 서류가 생명입니다. 목적은? 환장왕? 아직 그건 상담 안 받아요.'],
        accept: '환장 보스에게 한 대라도 때리고 오시거나, 몬스터 12마리를 처리하세요. 서류상 그게 용사 증빙입니다.',
        progress: '참전 증빙 {n}/{c}... 아직 도장이 더 필요합니다.',
        complete: '도장 완료! 축하합니다, 오늘부터 당신은 전설의 용사입니다!',
        done: '용사님, 서류 다시 한번 확인해 주세요. 사인이 빠졌습니다.',
        locked: 'Lv.{lv} 이상만 접수 가능합니다. 다음 번호로 가세요.',
        busy: '현재 다른 창구 업무 처리 중이시네요. 그거 먼저 끝내세요.',
      },
      look: { body: '#1d4ed8', trim: '#fbbf24', pants: '#1e3a8a', hair: '#3f3f46', hat: 'visor', skin: '#ffd9b3' },
    },
    {
      id: 'temple', jobId: 'hwanjangwang', name: '환장 신전', npcName: '환장신', npcIcon: '👑',
      x: 2460, y: 300, hw: 118, art: 'temple', reqLv: 15,
      quest: { kind: 'killorboss', count: 15, title: '환장의 시험', desc: '월드 보스 1회 참전 또는 몬스터 15마리 처치' },
      reward: { exp: 400, coins: 350 },
      lines: {
        hello: ['...눈을 감으라. 환장의 기운이 느껴지는가?', '백수에서 여기까지... 참 환장할 일이다.'],
        accept: '환장 보스에게 일격을 가하거나 몬스터 15마리를 베어 오거라. 그러면 그대를 환장왕이라 부르리라.',
        progress: '환장의 업적 {n}/{c}... 아직 그릇이 비었구나.',
        complete: '가득 찼구나! 오늘부터 그대는 환장왕이다! 만천하가 환장하리라!',
        done: '환장왕의 말은 곧 법이다. 그러나 밥은 네가 사라.',
        locked: 'Lv.{lv}... 아직 환장의 그릇이 작구나. 더 수련하라.',
        busy: '다른 시험 중이구나. 하나의 길만 가거라.',
      },
      look: { body: '#e9d5ff', trim: '#fbbf24', pants: '#7e22ce', hair: '#f8fafc', hat: 'god', skin: '#ffe4c4' },
    },
  ];

  /* NPC 좌표 파생 (건물 정문 앞) */
  HJ.NPCS = HJ.HALLS.map(function (h) {
    return {
      id: h.id, type: 'hall', hallId: h.id, name: h.npcName, icon: h.npcIcon,
      x: h.x + 4, y: h.y + h.hw * 0.5 + 48, look: h.look, facing: -1,
    };
  });
  HJ.NPCS.push({
    id: 'salon', type: 'salon', name: HJ.SALON.npcName, icon: '✂️', x: HJ.SALON.x + 2, y: HJ.SALON.y + HJ.SALON.hw * 0.5 + 46, facing: -1,
    look: { body: '#ff7ac0', trim: '#ffffff', pants: '#831843', hair: '#ff7ac0', hat: 'perm', skin: '#ffd9b3' },
  });
  HJ.NPCS.push({
    id: 'angler', type: 'angler', name: HJ.POND.npc.x !== undefined ? HJ.POND.npc.name : '낚시꾼 김씨', icon: '🎣', x: HJ.POND.npc.x, y: HJ.POND.npc.y, facing: 1,
    look: { body: '#3f6212', trim: '#a3e635', pants: '#365314', hair: '#e2e8f0', hat: 'bucket', skin: '#e8b98a', beard: true },
  });
  HJ.NPCS.push({
    id: 'merchant', type: 'shop', name: '만물상 사장', icon: '🏪', x: 1708, y: 986, facing: 1,
    look: { body: '#b45309', trim: '#fde68a', pants: '#78350f', hair: '#3f3f46', hat: 'bucket', skin: '#ffd9b3', mustache: true },
  });
  HJ.NPCS.push({
    id: 'busdriver', type: 'bus', name: '김기사', icon: '🚌', x: 2180, y: 1150, facing: -1,
    look: { body: '#166534', trim: '#fde047', pants: '#14532d', hair: '#1f2937', hat: 'cap', skin: '#ffd9b3', mustache: true },
  });
  /* 📜 시작의 마을 이장 — 플레이어 스폰 바로 옆 (환장 광장) */
  HJ.NPCS.push({
    id: 'chief', type: 'chief', name: '시작의 마을 이장', icon: '📜', x: 1984, y: 1108, facing: -1,
    look: { body: '#facc15', trim: '#7c2d12', pants: '#78350f', hair: '#e5e7eb', hat: 'hat', skin: '#ffd9b3', mustache: true, beard: true },
  });
  HJ.MERCHANT_STALL = { x: 1700, y: 928, hw: 74 };

  /* -------------------- 상점 · 장비 · 소비템 · 전리품 -------------------- */
  HJ.GEAR = {
    weapon: [
      { t: 0, id: 'w0', name: '기본 (장비 없음)', icon: '✊', atk: 0, price: 0, desc: '장비 없음' },
      { t: 1, id: 'w1', name: '나무 목검', icon: '🗡️', atk: 6, price: 400, desc: '공격력 +6' },
      { t: 2, id: 'w2', name: '강철 단검', icon: '🔪', atk: 18, price: 1600, desc: '공격력 +18' },
      { t: 3, id: 'w3', name: '환장 대검', icon: '⚔️', atk: 40, price: 5500, desc: '공격력 +40' },
      { t: 4, id: 'w4', name: '전설의 뚝배기 검', icon: '🍲', atk: 85, price: 15000, desc: '공격력 +85 · 뚝배기로 강철을 벤다' },
    ],
    armor: [
      { t: 0, id: 'a0', name: '평상복', icon: '👕', hp: 0, price: 0, desc: '장비 없음' },
      { t: 1, id: 'a1', name: '무명 천갑옷', icon: '🥋', hp: 40, price: 500, desc: '최대 HP +40' },
      { t: 2, id: 'a2', name: '사슬 갑옷', icon: '🛡️', hp: 120, price: 2000, desc: '최대 HP +120' },
      { t: 3, id: 'a3', name: '환장 판금갑옷', icon: '🏰', hp: 300, price: 6500, desc: '최대 HP +300' },
    ],
    rod: [
      { t: 0, id: 'r0', name: '기본 낚싯대', icon: '🎣', mult: 1.0, price: 0, desc: '평범한 대나무 낚싯대' },
      { t: 1, id: 'r1', name: '루어 낚싯대', icon: '🎣', mult: 1.4, price: 800, desc: '희귀·전설 물고기 확률 +40%' },
      { t: 2, id: 'r2', name: '황금 낚싯대', icon: '🏆', mult: 1.9, price: 2600, desc: '희귀·전설 물고기 확률 +90%' },
      { t: 3, id: 'r3', name: '환장 신화 낚싯대', icon: '🌊', mult: 2.7, price: 7000, desc: '희귀·전설 물고기 확률 +170%' },
    ],
  };

  HJ.CONSUMABLES = {
    potion_red:    { id: 'potion_red',    name: '빨간 포션',        icon: '🧪', price: 120, desc: 'HP 50% 즉시 회복', use: 'heal', power: 0.5, sell: 0 },
    potion_gukbap: { id: 'potion_gukbap', name: '국밥 포션',        icon: '🍲', price: 320, desc: 'HP 100% 즉시 회복', use: 'heal', power: 1.0, sell: 0 },
    scroll_atk:    { id: 'scroll_atk',    name: '공격력 버프 스크롤', icon: '📜', price: 400, desc: '60초간 공격력 +30%', use: 'buff_atk', sell: 0 },
    expdrink:      { id: 'expdrink',      name: '경험치 2배 음료',   icon: '🥤', price: 600, desc: '60초간 경험치 2배', use: 'buff_exp', sell: 0 },
    chip:          { id: 'chip',          name: '강화 칩',          icon: '🔩', price: 900, desc: '사용 시 영구 공격력 +3 (최대 10개)', use: 'chip', sell: 0 },
    luckybox:      { id: 'luckybox',      name: '미스터리 럭키 박스', icon: '🎁', price: 1000, desc: '열면 무언가 나온다! 운에 따라 대박', use: 'lucky', sell: 0 },
  };

  HJ.LOOT = {
    jelly:    { id: 'jelly',    name: '슬라임 젤리', icon: '🟢', sell: 18, desc: '말랑말랑하다' },
    potshard: { id: 'potshard', name: '뚝배기 조각', icon: '🍲', sell: 36, desc: '뚝배기 고블린의 흔적' },
    bugshard: { id: 'bugshard', name: '버그 조각',   icon: '🐛', sell: 42, desc: '디버깅 실패물' },
    ember:    { id: 'ember',    name: '뜨끈한 불씨', icon: '🔥', sell: 25, desc: '찜질방 마법사의 재료' },
    crispy:   { id: 'crispy',   name: '바삭한 재료', icon: '🍗', sell: 25, desc: '치킨 장인의 재료' },
  };

  /* 판매 가능한 모든 아이템 메타 조회 */
  HJ.getItemMeta = function (id) {
    if (HJ.CONSUMABLES[id]) return HJ.CONSUMABLES[id];
    if (HJ.LOOT[id]) return HJ.LOOT[id];
    for (let i = 0; i < HJ.FISH.length; i++) if (HJ.FISH[i].id === id) return HJ.FISH[i];
    return null;
  };

  /* 떠돌이 상인의 한정 특가 풀 */
  HJ.ROAMER_DEALS = [
    { id: 'deal_potsword', kind: 'gear', gear: 'weapon', tier: 4, name: '전설의 뚝배기 검', icon: '🍲', price: 9000, base: 15000, desc: '공격력 +85 · 오늘만 특가!', stock: 1 },
    { id: 'deal_luckybox', kind: 'item', item: 'luckybox', name: '미스터리 럭키 박스', icon: '🎁', price: 650, base: 1000, desc: '뭐가 나올까? 운에 맡겨라', stock: 2 },
    { id: 'deal_expdrink', kind: 'item', item: 'expdrink', name: '경험치 2배 음료', icon: '🥤', price: 350, base: 600, desc: '60초간 경험치 2배', stock: 2 },
    { id: 'deal_chip', kind: 'item', item: 'chip', name: '강화 칩', icon: '🔩', price: 550, base: 900, desc: '영구 공격력 +3 (최대 10개)', stock: 1 },
    { id: 'deal_potions', kind: 'pack', item: 'potion_red', qty: 5, name: '빨간 포션 5개 묶음', icon: '🧪', price: 420, base: 600, desc: 'HP 50% 회복 × 5', stock: 1 },
    { id: 'deal_gukbap', kind: 'pack', item: 'potion_gukbap', qty: 3, name: '국밥 포션 3그릇', icon: '🍲', price: 700, base: 960, desc: 'HP 100% 회복 × 3', stock: 1 },
    { id: 'deal_scrolls', kind: 'pack', item: 'scroll_atk', qty: 3, name: '공격력 스크롤 3장', icon: '📜', price: 850, base: 1200, desc: '60초 공격력 +30% × 3', stock: 1 },
    { id: 'deal_rod', kind: 'gear', gear: 'rod', tier: 2, name: '황금 낚싯대 (특가)', icon: '🏆', price: 1700, base: 2600, desc: '희귀·전설 물고기 확률 +90%', stock: 1 },
    { id: 'deal_armor', kind: 'gear', gear: 'armor', tier: 2, name: '사슬 갑옷 (특가)', icon: '🛡️', price: 1300, base: 2000, desc: '최대 HP +120', stock: 1 },
    { id: 'deal_weapon', kind: 'gear', gear: 'weapon', tier: 3, name: '환장 대검 (특가)', icon: '⚔️', price: 3600, base: 5500, desc: '공격력 +40', stock: 1 },
  ];

  /* 떠돌이 상인 이동 경로 (순환) */
  HJ.ROAMER_PATH = [
    { x: 1620, y: 1170 }, { x: 1560, y: 1330 }, { x: 1500, y: 1440 }, { x: 1680, y: 1500 },
    { x: 1830, y: 1430 }, { x: 2070, y: 1340 }, { x: 1990, y: 1185 },
  ];
  HJ.ROAMER = { name: '수상한 보따리상', icon: '🧳', speed: 36, radius: 30 };

  /* 퀘스트 진행 라벨 */
  HJ.questLabel = function (hall, n) {
    const q = hall.quest;
    if (q.kind === 'kill') {
      const nm = q.target === 'any' ? '몬스터' : HJ.MONSTERS[q.target].name;
      return nm + ' ' + Math.min(n, q.count) + '/' + q.count + ' 처치';
    }
    if (q.kind === 'collect') {
      return HJ.LOOT[q.item].name + ' ' + Math.min(n, q.count) + '/' + q.count + ' 수집';
    }
    return '참전/처치 ' + Math.min(n, q.count) + '/' + q.count;
  };

  /* -------------------- 50×50km 월드맵: 10 클러스터 × 3 마을 = 30 마을 -------------------- */
  HJ.WORLD_KM = 50;
  HJ.CLUSTERS = [
    { id: 'c0',  name: '환장 광장',     km: [0, 0],   tint: 'rgba(255,240,170,0.06)', sat: ['포장마차 골목', '동네 슈퍼 앞'], emoji: '🏙️' },
    { id: 'c1',  name: '슬라임 초원',   km: [6, 2],   tint: 'rgba(140,255,120,0.13)', sat: ['젤리 늪지', '말랑 언덕'], emoji: '🟢' },
    { id: 'c2',  name: '무술 골목',     km: [14, 8],  tint: 'rgba(255,96,64,0.12)',  sat: ['촌동네 도장가', '뻥튀기 골목'], emoji: '🥋' },
    { id: 'c3',  name: '찜질방 마을',   km: [22, 5],  tint: 'rgba(255,150,60,0.15)', sat: ['불가마 언덕', '수건 골목'], emoji: '🧖' },
    { id: 'c4',  name: '국밥 항구',     km: [30, 14], tint: 'rgba(70,160,255,0.13)', sat: ['말아탕 선착장', '진국 창고'], emoji: '🍲' },
    { id: 'c5',  name: '야구 타운',     km: [36, 24], tint: 'rgba(100,170,255,0.12)', sat: ['빈볼 골목', '홈런 언덕'], emoji: '⚾' },
    { id: 'c6',  name: '치킨 시티',     km: [28, 34], tint: 'rgba(255,210,60,0.15)', sat: ['반반 골목', '황금올리브 거리'], emoji: '🍗' },
    { id: 'c7',  name: 'PC방 지하도시', km: [18, 40], tint: 'rgba(165,85,255,0.16)', sat: ['피시방 환기통', '야간 이용권 골목'], emoji: '🖥️' },
    { id: 'c8',  name: '용사 성채',     km: [8, 36],  tint: 'rgba(170,190,230,0.13)', sat: ['번호표 광장', '서류 창고'], emoji: '🏰' },
    { id: 'c9',  name: '환장 신전',     km: [25, 25], tint: 'rgba(230,120,255,0.14)', sat: ['무지개 계단', '환장 제단'], emoji: '👑' },
  ];
  /* 30 마을 전체 목록 (각 클러스터 = 허브 1 + 위성 2) */
  HJ.TOWNS = [];
  HJ.CLUSTERS.forEach(function (c, ci) {
    const offs = [[1.4, 0.9], [-1.5, 1.1]];
    HJ.TOWNS.push({ id: c.id + '_h', cluster: ci, type: 'hub', name: c.name, km: [c.km[0], c.km[1]], emoji: c.emoji, sat: null });
    offs.forEach(function (o, si) {
      const kx = Math.max(0, Math.min(50, +(c.km[0] + o[0]).toFixed(1)));
      const ky = Math.max(0, Math.min(50, +(c.km[1] + o[1] + si * 0.5).toFixed(1)));
      HJ.TOWNS.push({ id: c.id + '_s' + si, cluster: ci, type: 'sat', name: c.sat[si], km: [kx, ky], emoji: '🏘️', sat: si });
    });
  });

  /* 버스 정류장 · 김기사 */
  HJ.BUS_STOP = { x: 2232, y: 1106, r: 74 };
  HJ.BUS_DRIVER = { x: 2180, y: 1150 };
  HJ.BUS_DRIVER_LINES = [
    '어서 타시오! 이 버스는 환장으로 가는 버스요.',
    '요금은 거리비례! 먼 곳일수록 지갑이 아프지요.',
    '다음 정류장에서 내리실 분은 미리 일어서시오. 벨은 고장났소.',
    '환장 순환 버스는 10개 마을을 빙글빙글 돕니다. 목적지가 없어도 탈 수 있소!',
    '기사 김기사요. 안전운전은 기본, 환장은 옵션이오.',
  ];
  HJ.busFare = function (fromIdx, toIdx) {
    if (fromIdx === toIdx) return 0;
    const a = HJ.CLUSTERS[fromIdx].km, b = HJ.CLUSTERS[toIdx].km;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    return HJ.U.clamp(Math.round((180 + d * 48) / 100) * 100, 200, 1500);
  };
  /* 시간 기반 실시간 버스 위치 (10개 정류장 순환, 15초/구간) */
  HJ.busLive = function () {
    const now = Date.now();
    const leg = 15000;
    const idx = Math.floor(now / leg) % 10;
    const k = (now % leg) / leg;
    return { idx: idx, next: (idx + 1) % 10, k: k };
  };

  /* -------------------- 320명 시드 NPC 로스터 (허브 14 + 위성 9 + 9 = 32 × 10 클러스터) -------------------- */
  const NP_SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '전', '홍', '유', '고', '문', '양', '손', '배', '백', '허', '남', '심'];
  const NP_GIVEN = ['철수', '영희', '민수', '지은', '동현', '수진', '태호', '보라', '정우', '하늘', '세리', '광수', '미영', '상현', '유리', '대성', '나연', '병철', '정민', '혜교', '승우', '지석', '은지', '창현', '소라', '재훈', '가영', '동수', '예린', '시우', '하람', '준서', '다혜', '우진', '세영', '민재', '지호', '아린', '태민', '서연'];
  const NP_JOB = ['백수', '프리랜서', '배달원', '편의점 알바', '수험생', '취준생', '동네 순찰대', '헬스 트레이너', '찜질방 VIP', '국밥 감별사', '치킨 리뷰어', 'PC방 단골', '야구 직관러', '용사 지망생', '환장 신도', '도장 청소부', '수제버거 사장', '중고거래 상인', '챌린지 중독자', '폰겜 마스터', '농구부 매니저', '알림 지우는 사람', '택배 기사', '요리 연구가', '고양이 집사', '인강 러너', '새벽 배송원', '헌혈 마스터', '수능 만점 예정자', '마을 소식통', '길거리 화가', '낚시 초보', '한강 러너', '동네 기자', '산악회 회원'];
  const NP_QUIP = [
    '나는 오늘도 환장한다.',
    '월급날까지 D-3... 아직 멀었다.',
    '내 인생은 아직 로딩 중이다.',
    '워라밸? 일단 눕자.',
    '목표는 만렙, 현실은 1렙.',
    '누가 내 치킨을 먹었는가.',
    '오늘의 점심은 국밥이다. 반박 시 뚝배기.',
    '당신의 팬이 되어드립니다. 커피는 본인 부담.',
    '여기서 5분만 자고 갈게요.',
    '이 동네에서 제일 빠르다. 소문은 아님.',
    '저기요, 그거 제 자리인데요... 농담이에요.',
    '어제도 오늘도 내일도 환장이다.',
    '이 마을에선 버스가 제일 부럽다.',
    '나도 언젠가 전직하겠지... 아마도.',
    '내 퇴근 시간은 항상 5시 59분.',
    '사람 사는 데 다 그렇지 뭐.',
    '혹시 여기서 황금 붕어 나온다는 소문 들었어요?',
    '치킨이 인류의 공통 언어다.',
    '잠깐, 내 휴대폰 1% 남았어!',
    '오늘도 무사히 귀가하는 것이 목표.',
    '헬스 등록하고 안 간 지 3년째.',
    '이 근처에 맛집 있으면 알려 줘요.',
    '나는 관종이 아니라 열혈 팬입니다.',
    '제 특기는 환장하기입니다.',
    '여기 NPC들 다 어디로 퇴근하는 걸까.',
    '그래도 살아 있으면 이기는 거지.',
    '아, 오늘 로또 샀어야 했는데.',
    '당신의 기운이 느껴져요. 환장의 기운.',
    '저기 저분은 어제도 저 자리에 있었다.',
    '버스 요금이 밥값이야...',
    '이 동네에선 낭만도 배달해야 받는다.',
    '만렙 찍고 은퇴하는 게 꿈이에요.',
    '혹시 몬스터 잡을 때 이렇게... 아니에요.',
    '오늘도 평화롭게 월급 루팡.',
    '내 치킨은 반반으로 부탁한다.',
    '사실 나 10년 전엔 용사였어.',
    '저기, 국밥 한 그릇 이벤트는 없나요?',
    '나는 환장의 아이돌.',
    '어디 가세요? 저도 그쪽에 가고 싶네요.',
    '이 말을 하는 데 3시간 걸렸다.',
    '잠 안 자면 키 안 큰다며요.',
    '당신도 환장 당하고 싶어서 왔소?',
    '오늘의 날씨는 환장 맑음.',
    '같이 사진 찍어요? 구경만 하고요.',
    '난 아직 유아독존 환장력.',
    '그 버스 어디로 가는지 아는 사람?',
    '커피 한 잔에 인생이 바뀐다.',
    '눈물 버튼 누르고 갈게요.',
    '여기 물 맛이 이상하다... 하고 싶었을 뿐.',
    '나는 1일 1환장 실천 중이다.',
  ];
  const NP_PALETTE = [
    ['#ef4444', '#fde68a', '#7f1d1d'], ['#3b82f6', '#e2e8f0', '#1e3a8a'], ['#22c55e', '#fef3c7', '#14532d'],
    ['#f59e0b', '#fff7ed', '#78350f'], ['#8b5cf6', '#ede9fe', '#4c1d95'], ['#ec4899', '#ffe4f1', '#831843'],
    ['#14b8a6', '#ccfbf1', '#134e4a'], ['#64748b', '#f1f5f9', '#1e293b'], ['#f97316', '#ffedd5', '#7c2d12'], ['#a855f7', '#f3e8ff', '#581c87'],
  ];
  HJ.TOWN_NPC_COUNT = { hub: 14, sat: 9 };

  /*
   * 클러스터 로스터: 32명 (허브 14 + 위성A 9 + 위성B 9)
   * validator(x, y) → Boolean (false면 다시 시도)
   */
  HJ.buildTownNpcs = function (clusterIdx, validator) {
    const rnd = HJ.U.mulberry(4242 + clusterIdx * 7919);
    const P = HJ.PLAZA;
    const list = [];
    const used = [];
    let n = 0;
    const groups = [
      { town: 1, count: 14, arcs: [[0, 6.2832]], rMin: 1.26, rMax: 1.86 },
      { town: 2, count: 9, arcs: [[2.05, 3.75]], rMin: 1.35, rMax: 2.02 },
      { town: 3, count: 9, arcs: [[-0.55, 1.05]], rMin: 1.35, rMax: 2.02 },
    ];
    groups.forEach(function (grp, gi) {
      const townMeta = HJ.TOWNS[clusterIdx * 3 + grp.town];
      for (let i = 0; i < grp.count; i++) {
        let x = 0, y = 0, ok = false;
        for (let tries = 0; tries < 40 && !ok; tries++) {
          const arc = grp.arcs[0];
          const a = arc[0] + rnd() * (arc[1] - arc[0]);
          const rr = grp.rMin + rnd() * (grp.rMax - grp.rMin);
          x = P.x + Math.cos(a) * P.rx * rr;
          y = P.y + Math.sin(a) * P.ry * rr;
          ok = (!validator || validator(x, y)) && x > 140 && x < HJ.WORLD.w - 140 && y > 220 && y < HJ.WORLD.h - 160;
          if (ok) {
            for (let k = 0; k < used.length; k++) {
              if (Math.hypot(used[k].x - x, used[k].y - y) < 46) { ok = false; break; }
            }
          }
        }
        if (!ok) { x = P.x + Math.cos(gi + i) * (P.rx * 1.5); y = P.y + Math.sin(gi + i) * (P.ry * 1.5); }
        used.push({ x: x, y: y });
        const pal = NP_PALETTE[Math.floor(rnd() * NP_PALETTE.length)];
        const npc = {
          id: 'tn' + clusterIdx + '_' + (n++),
          name: NP_SUR[Math.floor(rnd() * NP_SUR.length)] + NP_GIVEN[Math.floor(rnd() * NP_GIVEN.length)],
          job: NP_JOB[Math.floor(rnd() * NP_JOB.length)],
          quip: NP_QUIP[Math.floor(rnd() * NP_QUIP.length)],
          quip2: NP_QUIP[Math.floor(rnd() * NP_QUIP.length)],
          x: Math.round(x), y: Math.round(y),
          facing: rnd() < 0.5 ? 1 : -1,
          seed: Math.floor(rnd() * 1000),
          town: townMeta.name,
          townType: gi === 0 ? 'hub' : 'sat',
          townId: townMeta.id,
          look: {
            body: pal[0], trim: pal[1], pants: pal[2], hair: ['#2b2233', '#3f3f46', '#6b4226', '#a16207', '#7c2d12'][Math.floor(rnd() * 5)],
            skin: ['#ffd9b3', '#f3c08b', '#e8b98a', '#ffcfa8'][Math.floor(rnd() * 4)],
            hat: ['none', 'cap', 'bandana', 'bucket', 'headband', 'visor'][Math.floor(rnd() * 6)],
            glasses: rnd() < 0.2, mustache: rnd() < 0.12, beard: rnd() < 0.12,
          },
        };
        list.push(npc);
      }
    });
    return list;
  };

  /* 떠돌이 상인 오늘의 한정 특가 (분 단위 시드 — 모든 접속자가 같은 재고) */
  HJ.roamerOffers = function () {
    const minute = Math.floor(Date.now() / 60000);
    const rnd = HJ.U.mulberry(minute * 2654435761 % 4294967296);
    const pool = HJ.ROAMER_DEALS.slice();
    // 셔플
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    const pick = pool.slice(0, 5);
    const secLeft = 60 - Math.floor((Date.now() % 60000) / 1000);
    return { minute: minute, offers: pick.map(function (d) { return { deal: d, stock: d.stock }; }), secLeft: secLeft };
  };

  /* 직업 아이콘 (UI용) */
  HJ.jobOf = function (id) { return HJ.JOBS[id] || HJ.JOBS.baesu; };
  HJ.hallOf = function (id) {
    for (let i = 0; i < HJ.HALLS.length; i++) if (HJ.HALLS[i].id === id) return HJ.HALLS[i];
    return null;
  };
  HJ.hallByJob = function (jobId) {
    for (let i = 0; i < HJ.HALLS.length; i++) if (HJ.HALLS[i].jobId === jobId) return HJ.HALLS[i];
    return null;
  };
})();
