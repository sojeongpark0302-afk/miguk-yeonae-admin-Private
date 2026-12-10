/* Question bank: 155 questions + importance matrix + 10 post-date questions.
   Fields: id, sec, type, ko, en, opts[{k,ko,en}], sl (scale labels), req, cond, v (visibility default: pr=private, mt=matched only, pu=public),
   use (none|score|filter|both), sens (sensitive, optional), cons (extra consent needed: sens|fin), g (latent key for synthetic data),
   rev (reverse scored), trait, prop (options proposed by the builder because the spec omitted them). */
(function (g) {
  const SEC = {
    S01: { en: 'BASIC INFORMATION', ko: '기본 정보', stage: 'about' },
    S02: { en: 'CULTURAL IDENTITY', ko: '문화·이민 배경', stage: 'about' },
    S03: { en: 'EDUCATION & CAREER', ko: '학력과 커리어', stage: 'about' },
    S04: { en: 'FINANCIAL PROFILE', ko: '재정 프로필', stage: 'about' },
    S05: { en: 'FAMILY BACKGROUND', ko: '가족 배경', stage: 'about' },
    S06: { en: 'LIFESTYLE & INTERESTS', ko: '라이프스타일과 관심사', stage: 'about' },
    S07: { en: 'PERSONALITY ASSESSMENT', ko: '성격 평가', stage: 'discover' },
    S08: { en: 'CORE VALUES', ko: '핵심 가치관', stage: 'discover' },
    S09: { en: 'RELATIONSHIP STYLE', ko: '관계 스타일', stage: 'love' },
    S10: { en: 'COMMUNICATION & CONFLICT', ko: '소통과 갈등', stage: 'love' },
    S11: { en: 'MARRIAGE & LIFE VISION', ko: '결혼과 삶의 비전', stage: 'love' },
    S12: { en: 'PARTNER PREFERENCES', ko: '상대방 선호', stage: 'person' },
    S13: { en: 'SELF-INTRODUCTION', ko: '자기소개', stage: 'about' },
    S14: { en: 'DATING AVAILABILITY', ko: '데이트 가능 시간', stage: 'extra' },
    S15: { en: 'SAFETY & PRIVACY', ko: '안전과 개인정보', stage: 'start' }
  };
  const STAGES = [
    { k: 'start', en: 'Start', ko: '시작' },
    { k: 'about', en: 'About Me', ko: '나에 대해' },
    { k: 'discover', en: 'Discover Yourself', ko: '나를 발견하기' },
    { k: 'love', en: 'How You Love', ko: '사랑하는 방식' },
    { k: 'person', en: 'Your Person', ko: '나의 사람' },
    { k: 'dna', en: 'Your Relationship DNA', ko: '나의 관계 DNA' },
    { k: 'match', en: 'Meet Your Match', ko: '인연 만나기' }
  ];
  const P = s => s.split(';').map(x => { const i = x.indexOf(':'); const k = x.slice(0, i); const [ko, en] = x.slice(i + 1).split('|'); return { k, ko, en: en || ko }; });
  const LIK = '전혀 아니다|Strongly disagree;아닌 편이다|Disagree somewhat;보통이다|Neutral;그런 편이다|Agree somewhat;매우 그렇다|Strongly agree';
  const SLP = s => s.split(';').map(x => { const [ko, en] = x.split('|'); return { ko, en: en || ko }; });
  const QS = [];
  function Q(id, sec, type, ko, en, o) {
    o = o || {};
    const q = { id, sec, type, ko, en, req: !!o.req, v: o.v || 'mt', use: o.use || 'none', sens: !!o.sens, cons: o.cons || null, cond: o.cond || null, g: o.g || null, rev: !!o.rev, trait: o.trait || null, prop: !!o.prop, max: o.max, min: o.min, vopt: !!o.vopt, note: o.note || null, verify: o.verify || null, area: o.area || null, mb: o.mb || null, hint: o.hint || null, flip: !!o.flip };
    if (o.o) q.opts = P(o.o);
    if (type === 's5') q.sl = SLP(o.sl || LIK);
    QS.push(q);
  }
  const HOBBY = 'read:독서|Reading;movie:영화|Movies;art:미술관·전시|Museums & exhibitions;music:음악·공연|Music & concerts;cook:요리|Cooking;food:맛집 탐방|Food exploring;travel:여행|Travel;run:러닝|Running;gym:헬스|Gym;swim:수영|Swimming;yoga:요가·필라테스|Yoga & Pilates;golf:골프|Golf;tennis:테니스|Tennis;hike:하이킹|Hiking;camp:캠핑|Camping;game:게임|Gaming;photo:사진|Photography;fashion:패션|Fashion;invest:투자·재테크|Investing;growth:자기계발|Self-improvement;volunteer:봉사활동|Volunteering;relig:종교활동|Religious activities;startup:나만의 일을 만드는 삶|Building something of my own;lang:외국어 공부|Language study;other:기타|Other';
  const IND = 'tech:IT·테크|Tech;fin:금융|Finance;health:의료·보건|Healthcare;legal:법률|Legal;edu:교육|Education;eng:제조·엔지니어링|Engineering & manufacturing;creative:미디어·예술·디자인|Media, arts & design;fashion:패션·뷰티|Fashion & beauty;service:서비스·요식|Service & hospitality;realestate:부동산·건설|Real estate & construction;public:공공·비영리|Public sector & nonprofit;self:자영업·창업|Self-employed & startups;student:학생|Student;other:기타|Other';
  const INC = 'i0:$100,000 미만|Under $100,000;i1:$100,000 - $199,999|$100,000 - $199,999;i2:$200,000 - $299,999|$200,000 - $299,999;i3:$300,000 이상|$300,000 or more';
  const INC_MIN = 'i1:$100,000 이상|$100,000 or more;i2:$200,000 이상|$200,000 or more;i3:$300,000 이상|$300,000 or more';
  const EDU = 'hs:고등학교 졸업|High school;assoc:전문학사|Associate degree;bach:학사|Bachelor’s degree;mast:석사|Master’s degree;doc:박사|Doctorate;prof:전문학위 (JD·MD 등)|Professional degree (JD, MD, etc.)';
  const TRAITS = 'warm:다정함|Warmth;affect:애정 표현|Affectionate;empathy:공감|Empathy;care:배려|Considerate;homey:가정적|Family-oriented;devote:헌신|Devoted;respect:존중|Respectful;romantic:로맨틱|Romantic;calm:차분함|Calm;extro:외향적|Outgoing;intro:내향적|Introverted;humor:유머|Humorous;smart:지적|Intellectual;frank:솔직함|Frank;flex:유연함|Flexible;express:감정 표현|Emotionally expressive;diligent:성실함|Diligent;resp:책임감|Responsible;growth:성장 지향|Growth-oriented;ambit:야망|Ambitious;money:경제관념|Money-savvy;indep:독립성|Independent;plan:계획성|Organized;balance:균형|Balanced';
  const VALS = 'love:사랑|Love;family:가족|Family;diligence:성실함|Diligence;trust:신뢰|Trust;growth:성장|Growth;security:경제적 안정|Financial security;career:커리어|Career;faith:신앙|Faith;freedom:자유|Freedom;health:건강|Health;intellect:지적 탐구|Intellectual curiosity;novelty:새로운 경험|New experiences;peace:평온함|Peace of mind;social:사회적 기여|Contributing to society;honesty:정직함|Honesty;resp:책임감|Responsibility;kind:다정함|Kindness;achieve:성취|Achievement;indep:독립성|Independence;respect:상호 존중|Mutual respect';
  const YN = 'yes:예|Yes;no:아니오|No';
  const FREQ4 = 'rare:거의 없음|Rarely;few:몇 년에 한 번|Every few years;yearly:1년에 한 번|Once a year;often:1년에 여러 번|Several times a year';

  /* 01 Basic */
  Q(1, 'S01', 'text', '영문 이름', 'Legal name (English)', { v: 'pr', req: 1, note: 'verify' });
  Q(2, 'S01', 'text', '한글 이름', 'Korean name', { v: 'pr', req: 1 });
  Q(3, 'S01', 'text', '프로필에 사용할 이름', 'Name to show on your profile', { v: 'pu', max: 20, cond: [1, 'in', ['__auto']] });
  Q(4, 'S01', 'date', '생년월일', 'Date of birth', { req: 1, v: 'pu', use: 'filter', note: 'age' });
  Q(5, 'S01', 'single', '성별', 'Gender', { req: 1, use: 'filter', o: 'f:여성|Woman;m:남성|Man;nb:논바이너리|Non-binary', prop: 1 });
  Q(6, 'S01', 'multi', '만나고 싶은 상대방의 성별 (복수 선택)', 'Gender(s) of the people you want to meet (select all that apply)', { req: 1, v: 'pr', use: 'filter', o: 'f:여성|Women;m:남성|Men;nb:논바이너리|Non-binary people', prop: 1 });
  Q(7, 'S01', 'single', '법적 혼인 상태', 'Legal marital status', { req: 1, use: 'filter', o: 'single:미혼|Never married;divorced:이혼|Divorced;widowed:사별|Widowed;other:기타|Other' });
  Q(8, 'S01', 'height', '키', 'Height', { use: 'filter' });
  Q(9, 'S01', 'single', '체형 (선택 응답)', 'Body type (optional)', { v: 'pr', o: 'slim:마른 편|Slim;avg:보통|Average;ath:탄탄한 편|Athletic;full:통통한 편|Fuller;large:체격이 큰 편|Larger build;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(10, 'S01', 'single', '현재 거주하는 주 (State)', 'State you currently live in', { req: 1, cond: [1, 'in', ['__auto']], v: 'pu', use: 'filter', o: 'AL:앨라배마|Alabama;AK:알래스카|Alaska;AZ:애리조나|Arizona;AR:아칸소|Arkansas;CA:캘리포니아|California;CO:콜로라도|Colorado;CT:코네티컷|Connecticut;DE:델라웨어|Delaware;DC:워싱턴 DC|Washington DC;FL:플로리다|Florida;GA:조지아|Georgia;HI:하와이|Hawaii;ID:아이다호|Idaho;IL:일리노이|Illinois;IN:인디애나|Indiana;IA:아이오와|Iowa;KS:캔자스|Kansas;KY:켄터키|Kentucky;LA:루이지애나|Louisiana;ME:메인|Maine;MD:메릴랜드|Maryland;MA:매사추세츠|Massachusetts;MI:미시간|Michigan;MN:미네소타|Minnesota;MS:미시시피|Mississippi;MO:미주리|Missouri;MT:몬태나|Montana;NE:네브래스카|Nebraska;NV:네바다|Nevada;NH:뉴햄프셔|New Hampshire;NJ:뉴저지|New Jersey;NM:뉴멕시코|New Mexico;NY:뉴욕|New York;NC:노스캐롤라이나|North Carolina;ND:노스다코타|North Dakota;OH:오하이오|Ohio;OK:오클라호마|Oklahoma;OR:오리건|Oregon;PA:펜실베이니아|Pennsylvania;RI:로드아일랜드|Rhode Island;SC:사우스캐롤라이나|South Carolina;SD:사우스다코타|South Dakota;TN:테네시|Tennessee;TX:텍사스|Texas;UT:유타|Utah;VT:버몬트|Vermont;VA:버지니아|Virginia;WA:워싱턴주|Washington State;WV:웨스트버지니아|West Virginia;WI:위스콘신|Wisconsin;WY:와이오밍|Wyoming;OT:기타 (미국 외 지역 등)|Other (outside the US, etc.)', prop: 1 });
  Q('10a', 'S01', 'single', '현재 어느 지역에 거주하시나요?', 'Which part of the US do you live in?', { req: 1, use: 'filter', o: 'east:동부 (뉴욕·뉴저지·보스턴·워싱턴 DC 등)|East (New York, New Jersey, Boston, Washington DC, etc.);south:남부 (조지아·플로리다·텍사스 등)|South (Georgia, Florida, Texas, etc.);central:중부 (일리노이·미시간·오하이오 등)|Central / Midwest (Illinois, Michigan, Ohio, etc.);west:서부 (캘리포니아·워싱턴·콜로라도 등)|West (California, Washington, Colorado, etc.);other:미국 외 지역|Outside the US', prop: 1 });
  Q('10e', 'S01', 'single', '현재 거주하는 주 (State)', 'State you currently live in', { req: 1, cond: ['10a', 'in', ['east']], use: 'filter', o: 'NY:뉴욕|New York;NJ:뉴저지|New Jersey;CT:코네티컷|Connecticut;MA:매사추세츠|Massachusetts;PA:펜실베이니아|Pennsylvania;DC:워싱턴 DC|Washington DC;MD:메릴랜드|Maryland;VA:버지니아|Virginia;DE:델라웨어|Delaware;RI:로드아일랜드|Rhode Island;NH:뉴햄프셔|New Hampshire;VT:버몬트|Vermont;ME:메인|Maine;WV:웨스트버지니아|West Virginia', prop: 1 });
  Q('10s', 'S01', 'single', '현재 거주하는 주 (State)', 'State you currently live in', { req: 1, cond: ['10a', 'in', ['south']], use: 'filter', o: 'GA:조지아|Georgia;FL:플로리다|Florida;TX:텍사스|Texas;NC:노스캐롤라이나|North Carolina;SC:사우스캐롤라이나|South Carolina;TN:테네시|Tennessee;AL:앨라배마|Alabama;MS:미시시피|Mississippi;KY:켄터키|Kentucky;LA:루이지애나|Louisiana;AR:아칸소|Arkansas;OK:오클라호마|Oklahoma', prop: 1 });
  Q('10c', 'S01', 'single', '현재 거주하는 주 (State)', 'State you currently live in', { req: 1, cond: ['10a', 'in', ['central']], use: 'filter', o: 'IL:일리노이|Illinois;MI:미시간|Michigan;OH:오하이오|Ohio;IN:인디애나|Indiana;WI:위스콘신|Wisconsin;MN:미네소타|Minnesota;MO:미주리|Missouri;IA:아이오와|Iowa;KS:캔자스|Kansas;NE:네브래스카|Nebraska;SD:사우스다코타|South Dakota;ND:노스다코타|North Dakota', prop: 1 });
  Q('10w', 'S01', 'single', '현재 거주하는 주 (State)', 'State you currently live in', { req: 1, cond: ['10a', 'in', ['west']], use: 'filter', o: 'CA:캘리포니아|California;WA:워싱턴주|Washington State;OR:오리건|Oregon;NV:네바다|Nevada;AZ:애리조나|Arizona;CO:콜로라도|Colorado;UT:유타|Utah;NM:뉴멕시코|New Mexico;ID:아이다호|Idaho;MT:몬태나|Montana;WY:와이오밍|Wyoming;HI:하와이|Hawaii;AK:알래스카|Alaska', prop: 1 });
  Q(11, 'S01', 'text', '현재 거주하는 도시 (City)', 'City you currently live in', { v: 'pu' });
  Q(12, 'S01', 'text', 'ZIP Code (비공개)', 'ZIP code (private)', { v: 'pr' });
  Q(13, 'S01', 'text', '전화번호', 'Phone number', { v: 'pr', verify: 'phone', hint: '매칭 시 연락 드릴 때 이용됩니다. 상대에게는 매칭 수락 시 공개됩니다.|Used to contact you about a match. Shared with your match only after you accept the match.' });
  Q(14, 'S01', 'text', '이메일', 'Email', { v: 'pr', verify: 'email', hint: '매칭 시 연락 드릴 때 이용됩니다. 상대에게는 매칭 수락 시 공개됩니다.|Used to contact you about a match. Shared with your match only after you accept the match.' });
  /* 02 Cultural */
  Q(16, 'S02', 'multi', '본인의 문화적 배경을 어떻게 설명하시겠어요?', 'How would you describe your cultural background?', { req: 1, v: 'pr', sens: 1, o: 'kam:한국계 미국인|Korean American;kr1:한국 출생 이민자|Korean-born immigrant;gen15:1.5세|1.5 generation;krn:한국 국적|Korean national;multi:다문화 배경|Multicultural background;oth:기타|Other', prop: 1 });
  Q(17, 'S02', 'single', '태어난 국가는 어디인가요?', 'Where were you born?', { req: 1, o: 'us:미국|United States;kr:한국|Korea;oth:기타|Other', prop: 1 });
  Q(18, 'S02', 'multi', '주로 성장한 국가는 어디인가요? (복수 선택)', 'Countries where you mainly grew up (select all that apply)', { req: 1, o: 'us:미국|United States;kr:한국|Korea;oth:기타|Other', prop: 1 });
  Q(19, 'S02', 'num', '미국에 처음 거주하기 시작한 연도는?', 'Year you started living in the U.S.', { min: 1950, max: 2026, cond: [1, 'in', ['__auto']] });
  Q(20, 'S02', 'single', '현재 미국 체류 신분은 무엇인가요?', 'U.S. residency status', { v: 'pr', sens: 1, cond: [17, 'ne', ['us']], o: 'citizen:시민권자|U.S. citizen;lpr:영주권자|Permanent resident;work:취업 비자|Work visa;student:학생 비자|Student visa;other:기타|Other;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(21, 'S02', 's5', '한국어 구사 수준', 'Korean language level', { req: 1, flip: 1, use: 'filter', sl: '거의 못함|Very little;기초|Basic;일상 대화|Conversational;능숙|Fluent;원어민 수준|Native-level' });
  Q(22, 'S02', 's5', '영어 구사 수준', 'English language level', { req: 1, flip: 1, use: 'filter', sl: '거의 못함|Very little;기초|Basic;일상 대화|Conversational;능숙|Fluent;원어민 수준|Native-level' });
  Q(23, 'S02', 'single', '연인과 선호하는 대화 언어', 'Preferred language with a partner', { req: 1, use: 'score', area: 'prac', o: 'ko:한국어|Korean;en:영어|English;both:둘 다|Both' });
  Q(24, 'S02', 'single', '한국 방문 빈도', 'How often you visit Korea', { cond: [1, 'in', ['__auto']], use: 'score', area: 'life', o: FREQ4, prop: 1 });
  Q(25, 'S02', 'cult', '어떤 문화가 더 익숙하신가요?', 'Which culture feels more familiar to you?', { req: 1, use: 'both', area: 'prac' });
  /* 03 Education & Career */
  Q(26, 'S03', 'single', '최종 학력', 'Highest education', { req: 1, use: 'filter', o: EDU });
  Q(27, 'S03', 'text', '졸업 학교', 'School', { cond: [26, 'in', ['__auto']] });
  Q(28, 'S03', 'text', '전공', 'Major', { req: 1 });
  Q(29, 'S03', 'single', '재학 또는 졸업 상태', 'Enrollment or graduation status', { req: 1, o: 'enrolled:재학 중|Currently enrolled;grad:졸업|Graduated;leave:휴학|On leave;left:수료·중퇴|Completed coursework / left without degree', prop: 1 });
  Q('29y', 'S03', 'num', '졸업 예정 연도', 'Expected graduation year', { min: 2026, max: 2040, cond: [29, 'in', ['enrolled']], v: 'pr' });
  Q('29c', 'S03', 'long', '이전 경력 등 (선택)', 'Previous career and other background (optional)', { cond: [29, 'in', ['enrolled']], v: 'pr', hint: '학업 전에 일하신 경력, 졸업 후 계획 등을 자유롭게 적어 주세요. 건너뛰어도 괜찮아요.|Feel free to describe any work experience before school or your plans after graduating. It is fine to skip.' });
  Q(30, 'S03', 'single', '현재 종사하는 직업 및 종사 분야', 'Your current occupation and field', { req: 1, use: 'filter', o: IND, prop: 1 });
  Q(31, 'S03', 'text', '직무', 'Job function', { cond: [33, 'ne', ['student']] });
  Q(32, 'S03', 'text', '회사명', 'Company name', { v: 'pr' });
  Q(33, 'S03', 'single', '고용 형태', 'Employment type', { req: 1, o: 'full:정규직|Full-time;contract:계약직|Contract;self:자영업|Self-employed;student:학생|Student;train:수련·레지던트·펠로우 등|Residency, fellowship or other training;other:기타|Other' });
  Q(34, 'S03', 'single', '근무 형태', 'Work arrangement', { req: 1, o: 'onsite:출근|On-site;remote:재택|Remote;hybrid:하이브리드|Hybrid;shift:교대|Shift work;travel:잦은 출장|Frequent travel;other:기타|Other' });
  Q('29a', 'S03', 'single', '이전 경력: 가장 최근 업계', 'Previous career: most recent industry', { cond: [1, 'in', ['__auto']], hint: '학업·수련 전에 일하셨거나 졸업 후 입사가 예정된 분야를 골라 주세요. 해당 없으면 넘어가셔도 돼요.|The field you worked in before school or training, or will join after you finish. Skip if it does not apply.', o: IND.replace('student:학생|Student;','') });
  Q('29b', 'S03', 'text', '이전 경력: 회사·기관과 직무', 'Previous career: employer and role', { cond: [1, 'in', ['__auto']], v: 'pr' });
  /* 04 Financial */
  Q(36, 'S04', 'single', '세전 연 소득 범위 (USD)', 'Annual pre-tax income range (USD)', { hint: '학업·수련 중이시라면 현재 소득 기준으로 선택하세요. 이전·예정 직장 정보는 학력·커리어 섹션에서 따로 받아요.|If you are in school or training, answer with your current income. Your earlier or upcoming employer is asked in the Education & Career section.', v: 'pr', sens: 1, cons: 'fin', use: 'filter', o: INC + ';na:응답 안 함|Prefer not to say' });
  Q(37, 'S04', 'single', '순자산 범위 (선택)', 'Net worth range (optional)', { v: 'pr', sens: 1, cons: 'fin', o: 'neg:마이너스|Negative;n1:$25,000 미만|Under $25,000;n2:$25,000 - $99,999|$25,000 - $99,999;n3:$100,000 - $249,999|$100,000 - $249,999;n4:$250,000 - $499,999|$250,000 - $499,999;n5:$500,000 - $999,999|$500,000 - $999,999;n6:$1,000,000 이상|$1,000,000 or more;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(38, 'S04', 'single', '부채 규모 범위', 'Debt range', { v: 'pr', sens: 1, cons: 'fin', o: 'd0:없음|None;d1:$25,000 미만|Under $25,000;d2:$25,000 - $99,999|$25,000 - $99,999;d3:$100,000 이상|$100,000 or more;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(39, 'S04', 'single', '주거 형태', 'Housing', { cond: [1, 'in', ['__auto']], o: 'own:자가|Own;rent:렌트|Rent;family:가족과 거주|Living with family;other:기타|Other' });
  Q(40, 'S04', 's5', '저축 및 투자 적극성', 'How actively you save and invest', { hint: '재테크(저축·투자)에 얼마나 관심이 많고, 실제로 꾸준히 잘 실천하고 계신가요?|How interested are you in managing money (saving and investing), and how well do you follow through?', req: 1, use: 'score', area: 'prac', g: 'fin', sl: '거의 안 함|Hardly at all;소극적|Not very actively;보통|Moderately;적극적|Fairly actively;매우 적극적|Very actively' });
  Q(41, 'S04', 's5', '소비와 저축 중 우선순위', 'Priority between spending and saving', { req: 1, use: 'score', area: 'prac', g: 'fin', sl: '소비 우선|Spending first;소비 쪽에 가까움|Leaning to spending;균형|Balanced;저축 쪽에 가까움|Leaning to saving;저축 우선|Saving first' });
  Q(42, 'S04', 'single', '경제적으로 부양하는 가족 유무 (선택)', 'Do you financially support family? (optional)', { v: 'pr', sens: 1, o: 'yes:있음|Yes;no:없음|No;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(43, 'S04', 'long', '현재 자신의 경제적 상황을 어떻게 바라보고 있으며, 앞으로 어떤 경제적 삶을 만들어 가고 싶으신가요?', 'How do you see your current financial situation, and what kind of financial life do you want to build ahead?', { v: 'pr', hint: '돈에 대한 가치관, 현재의 경제적 만족도, 소비와 저축에 대한 태도, 미래의 경제적 목표 등을 자유롭게 이야기해 주세요. 매칭에 도움이 됩니다.|Feel free to share your values about money, your current financial satisfaction, your attitude toward spending and saving, and your future financial goals. It helps with matching.' });
  /* 05 Family */
  Q(44, 'S05', 'multi', '가족 구성', 'Family composition', { o: 'both:양부모|Both parents;single:한부모|Single parent;sib:형제자매 있음|Has siblings;only:외동|Only child;ext:조부모·친척과 가까움|Close to grandparents or relatives;other:기타|Other', prop: 1 });
  Q(45, 'S05', 'single', '부모님 거주 국가', 'Where your parents live', { o: 'us:미국|United States;kr:한국|Korea;both:두 나라에 나뉘어 거주|Split between both;other:기타|Other;na:해당 없음|Not applicable', prop: 1 });
  Q(46, 'S05', 'multi', '현재 동거인', 'Who you live with now', { use: 'filter', o: 'alone:혼자|Alone;room:룸메이트|Roommates;parents:부모님|Parents;sib:형제자매|Siblings;children:자녀|Children;other:기타|Other', prop: 1 });
  Q(47, 'S05', 'single', '가족 연락 빈도', 'How often you contact family', { hint: '가족과 얼마나 자주 연락하시나요?|How often are you in touch with your family?', use: 'score', area: 'prac', o: 'daily:거의 매일|Almost daily;weekly:주 몇 회|A few times a week;monthly:월 몇 회|A few times a month;rare:연 몇 회|A few times a year', prop: 1 });
  Q(48, 'S05', 's5', '가족 관계', 'Family relationships', { v: 'pr', hint: '가족과 심리적으로 얼마나 가깝다고 느끼시나요?|How emotionally close do you feel to your family?', sl: '거리감이 큰 편이에요|Quite distant;다소 거리감이 있어요|Somewhat distant;보통이에요|Neutral;가까운 편이에요|Fairly close;매우 가까워요|Very close' });
  Q('48a', 'S05', 's5', '어릴 때부터 부모님의 지원을 풍족하게 받았다고 느끼시나요? (선택)', 'Did you feel your parents supported you generously while growing up? (optional)', { v: 'pr', sens: 1, cons: 'fin', hint: '가족의 경제력을 평가하려는 게 아니라, 어떤 환경에서 자랐는지 이해하기 위한 질문이에요. 편하지 않으면 건너뛰어도 괜찮아요.|This is not about judging your family’s wealth; it helps us understand the environment you grew up in. It is fine to skip.', sl: '전혀 풍족하지 않았어요|Not at all generous;넉넉하지 않은 편이었어요|Not very generous;보통이었어요|About average;비교적 풍족한 편이었어요|Fairly generous;매우 풍족했어요|Very generous' });
  Q('48b', 'S05', 'multi', '우리 집을 가장 잘 표현하는 것 2개를 골라 주세요. (선택)', 'Pick the 2 phrases that best describe your family. (optional)', { v: 'pr', max: 2, hint: '가족의 경제력이나 사회적 지위가 아니라, 가족 문화와 관계의 분위기를 기준으로 골라 주세요.|Choose by family culture and atmosphere, not by wealth or social status.', o: 'warm:화목하고 대화가 많은 가정|A warm family that talks a lot;close:가족 간 유대가 깊은 가정|A close-knit family;indep:서로의 독립을 존중하는 가정|A family that respects each other’s independence;balanced:가깝지만 적당한 거리를 두는 가정|Close but with healthy distance;trad:전통과 예절을 중시하는 가정|A family that values tradition and etiquette;open:자유롭고 개방적인 분위기의 가정|A free and open-minded family;busy:각자 바쁘지만 필요할 때 서로 챙기는 가정|Everyone is busy, but we look out for each other when needed' });
  Q(49, 'S05', 's5', '가족이 결혼 결정에 미치는 영향', 'How much family influences marriage decisions', { cond: [1, 'in', ['__auto']], use: 'both', area: 'prac', g: 'fam', sl: '거의 없음|None at all;적음|A little;보통|Moderate;큼|Quite a lot;매우 큼|A great deal' });
  Q(50, 'S05', 'single', '결혼 후 양가 가족과 원하는 교류 빈도', 'Desired contact with both families after marriage', { use: 'score', area: 'prac', o: 'daily:거의 매일|Almost daily;weekly:주 1회 정도|About weekly;monthly:월 1~2회|1–2 times a month;events:명절·행사 위주|Mainly holidays and events;min:최소한으로|As little as possible', prop: 1 });
  Q(51, 'S05', 'long', '가족이란 나에게 어떤 의미인가요? (서술)', 'What does family mean to you? (short answer)', { cond: [1, 'in', ['__auto']] });
  /* 06 Lifestyle */
  Q(52, 'S06', 'single', '흡연', 'Smoking', { req: 1, use: 'both', area: 'life', o: 'none:비흡연|Non-smoker;occ:가끔|Occasionally;vape:전자담배|E-cigarettes;smoker:흡연|Smoker' });
  Q(53, 'S06', 'single', '음주', 'Drinking', { req: 1, use: 'both', area: 'life', o: 'none:안 함|Never;occ:가끔|Occasionally;wk12:주 1~2회|1–2 times a week;wk3:주 3회 이상|3+ times a week' });
  Q(54, 'S06', 'single', '기호용 대마 등 사용 여부', 'Recreational cannabis use', { req: 1, v: 'pr', sens: 1, o: 'none:사용 안 함|Don’t use;occ:가끔|Occasionally;reg:자주|Regularly', prop: 1 });
  Q(55, 'S06', 'single', '운동', 'Exercise per week', { req: 1, use: 'score', area: 'life', o: 'e0:주 0회|0 times;e1:주 1~2회|1–2 times;e2:주 3~4회|3–4 times;e3:주 5회 이상|5+ times' });
  Q(56, 'S06', 'single', '생활 패턴', 'Daily rhythm', { req: 1, use: 'score', area: 'life', o: 'morning:아침형|Morning person;evening:저녁형|Evening person;flex:유동적|Flexible' });
  Q(57, 'S06', 'multi', '평소 주말 활동 (복수)', 'Typical weekend activities (select all that apply)', { use: 'score', area: 'life', o: 'rest:집에서 휴식|Resting at home;out:야외 활동|Outdoor activities;culture:문화생활|Culture (museums, shows);friends:친구 만남|Seeing friends;family:가족 시간|Family time;food:맛집·카페|Food and cafés;self:자기계발|Self-improvement;trip:근교 나들이·여행|Day trips and travel', prop: 1 });
  Q(58, 'S06', 'tags', '취미 (최대 8개)', 'Hobbies (up to 8)', { req: 1, max: 8, use: 'score', area: 'life', o: HOBBY });
  Q(59, 'S06', 'single', '여행 빈도', 'Travel frequency', { req: 1, cond: [1, 'in', ['__auto']], use: 'score', area: 'life', o: 'rare:거의 안 함|Rarely;y1:1년에 1번|Once a year;y2:1년에 2~3번|2–3 times a year;often:1년에 4번 이상|4+ times a year', prop: 1 });
  Q(60, 'S06', 'single', '반려동물 유무 및 계획', 'Pets, now or planned', { req: 1, cond: [1, 'in', ['__auto']], use: 'score', area: 'life', o: 'have:키우고 있음|Have pets;plan:키울 계획 있음|Plan to have pets;no:원하지 않음|Prefer no pets;any:상관없음|No preference;unsure:모름|Not sure', prop: 1 });
  Q(61, 'S06', 'multi', '식습관 및 식이 선호 (복수)', 'Eating habits and dietary preferences (select all that apply)', { o: 'any:제한 없음|No restrictions;veg:채식|Vegetarian;vegan:비건|Vegan;halal:할랄|Halal;allergy:알레르기 있음|Has allergies;healthy:건강식 위주|Mostly healthy food;spicy:매운 음식을 즐김|Enjoys spicy food;other:기타|Other', prop: 1 });
  Q('62a', 'S06', 'single', '종교가 있다면 무엇인가요?', 'If you have one, what is your religion?', { v: 'pr', sens: 1, cons: 'sens', o: 'none:종교 없음|No religion;christian:기독교(개신교)|Protestant Christian;catholic:천주교|Catholic;buddhist:불교|Buddhist;other:기타|Other;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(62, 'S06', 'single', '종교 및 신앙생활은 삶에서 얼마나 중요한가요?', 'Importance of religion and faith practice', { v: 'pr', sens: 1, cons: 'sens', use: 'both', o: 'r1:전혀 중요하지 않음|Not at all important;r2:별로 중요하지 않음|Not very important;r3:보통|Somewhat important;r4:중요함|Important;r5:매우 중요함|Very important;na:응답 안 함|Prefer not to say', prop: 1 });
  Q('63a', 'S06', 'single', '정치 성향은 어느 쪽에 가깝나요?', 'Where would you place your political leaning?', { v: 'pr', sens: 1, cons: 'sens', o: 'prog:진보적|Progressive;mod:중도|Moderate;cons:보수적|Conservative;none:정치에 관심 없음|Not interested in politics;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(63, 'S06', 'single', '정치적 견해가 다른 연인과 교제할 수 있나요?', 'Open to dating someone with different political views?', { v: 'pr', sens: 1, cons: 'sens', o: 'ok:가능|Yes;some:어느 정도 가능|Somewhat;hard:어려움|Difficult;na:응답 안 함|Prefer not to say', prop: 1 });
  /* 07 Personality (self-made items, Big Five-inspired; not a validated test) */
  const PQ = [
    [64, 'O', 0, '새로운 경험이나 낯선 환경을 탐색하는 것을 좋아한다.', 'I like exploring new experiences and unfamiliar environments.'],
    [65, 'ES', 1, '중요한 일 앞에서는 긴장이나 불안이 커져 평소만큼 해내기 어렵다.', 'Under pressure, tension or anxiety makes it hard to perform as I usually do.'],
    [66, 'O', 0, '예술, 문화, 철학 또는 새로운 지식을 탐구하는 것을 좋아한다.', 'I enjoy exploring art, culture, philosophy or new knowledge.'],
    [67, 'O', 0, '익숙한 방식보다 새로운 방식을 시도하는 편이다.', 'I tend to try new ways rather than familiar ones.'],
    [68, 'C', 0, '중요한 일은 미리 계획하고 준비하는 편이다.', 'I plan and prepare ahead for important things.'],
    [69, 'C', 0, '스스로 정한 목표를 꾸준히 실천한다.', 'I steadily follow through on goals I set for myself.'],
    [70, 'C', 1, '약속한 일을 종종 미루거나 잊어버리는 편이다.', 'I often put off or forget things I have promised to do.'],
    [71, 'C', 0, '나는 일정한 생활 리듬과 루틴을 지키는 편이다.', 'I tend to keep a steady daily rhythm and routine.'],
    [72, 'E', 0, '새로운 사람을 만나면 에너지를 얻는다.', 'Meeting new people gives me energy.'],
    [73, 'E', 0, '처음 만난 사람과도 금방 편해지는 편이다.', 'I get comfortable quickly with people I have just met.'],
    [74, 'E', 1, '사교적인 활동보다 혼자만의 시간이 더 편안하다.', 'I am more comfortable with time alone than with social activities.'],
    [75, 'C', 0, '여행이나 약속은 즉흥적으로 정하기보다 미리 계획해 두는 편이 편하다.', 'I am more comfortable planning trips and meetups ahead than deciding on the spot.'],
    [76, 'A', 0, '다른 사람의 필요를 먼저 알아차리고 챙기는 편이다.', 'I tend to notice other people’s needs first and look after them.'],
    [77, 'A', 0, '상대가 실수해도 너그럽게 넘어가 주는 편이다.', 'I tend to be forgiving when someone makes a mistake.'],
    [78, 'A', 1, '내 의견이 옳다고 생각하면 상대방의 입장을 고려하기 어렵다.', 'When I think I am right, it is hard to consider the other person’s position.'],
    [79, 'A', 0, '다른 사람의 필요를 알아차리고 도움을 주는 편이다.', 'I notice other people’s needs and tend to help.'],
    [80, 'ES', 0, '예상하지 못한 상황에서도 비교적 침착함을 유지한다.', 'I stay relatively calm even in unexpected situations.'],
    [81, 'ES', 1, '사소한 일에도 걱정을 하는 편이다.', 'I tend to worry even about small things.'],
    [83, 'ES', 0, '불확실한 상황에서도 감정을 비교적 잘 조절한다.', 'I can regulate my emotions fairly well in uncertain situations.']
  ];
  const PQ_HIDE = [65, 79, 83, 67, 69, 71, 73, 75, 77];   // 성격 평가: 특성(O·C·E·A·ES)당 2문항(총 10개)만 묻고 나머지는 화면에서만 숨김
  PQ.forEach(([id, t, r, ko, en]) => Q(id, 'S07', 's5', ko, en, Object.assign(PQ_HIDE.includes(id) ? { cond: [1, 'in', ['__auto']] } : {}, { req: 1, flip: 1, use: 'score', area: 'pers', trait: t, rev: r, g: t, sl: '전혀 아니다|Strongly disagree;아닌 편이다|Disagree somewhat;보통이다|Neutral;그런 편이다|Agree somewhat;매우 그렇다|Strongly agree' })));
  Q(82, 'S07', 'multi', '스트레스를 받을 때 주로 어떻게 푸시나요? (최대 3개)', 'How do you usually relieve stress? (up to 3)', { req: 1, max: 3, o: 'exercise:운동하기|Exercising;alone:혼자 조용히 쉬기|Resting quietly alone;talk:가까운 사람과 이야기하기|Talking with someone close;food:맛있는 음식 먹기|Eating something good;hobby:영화·음악·게임 등 취미 즐기기|Enjoying hobbies such as movies, music or games;nature:산책이나 자연 속에서 시간 보내기|Walking or spending time in nature;sleep:잠자기|Sleeping;work:일이나 할 일에 몰두하기|Focusing on work or tasks;other:기타|Other' });
  Q('139s', 'S07', 'tags', '나를 가장 잘 나타내는 성격 특성을 골라 주세요 (최대 5개)', 'Choose the personality traits that describe you best (up to 5)', { req: 1, max: 5, note: 'text', use: 'score', area: 'prac', o: TRAITS, hint: '상대방이 원하는 성격 특성과 함께 매칭에 사용돼요.|Used in matching alongside the traits other members look for.' });
  /* 08 Core values */
  Q(84, 'S08', 'rank', '삶에서 가장 중요한 가치 5개를 순서대로 골라 주세요.', 'Pick the 5 values most important in your life, in order.', { req: 1, max: 5, use: 'score', area: 'values', o: VALS });
  Q(35, 'S08', 'tags', '앞으로 어떤 삶을 살고 싶나요? 인생에서 가장 중요하게 생각하는 방향을 골라 주세요 (최대 2개 + 서술 추가 가능)', 'What kind of life do you want to build? Choose the directions that matter most to you (up to 2, optional write-in)', { req: 1, max: 2, use: 'score', area: 'values', o: 'stable:안정적이고 평온한 삶|A stable, peaceful life;expert:전문성을 키우며 성장하는 삶|A life of growing expertise;income:경제적 여유와 성취|Financial comfort and achievement;startup:나만의 일을 만드는 삶|Building something of my own;balance:일과 삶의 균형|Balance between work and life;family:가정과 관계 중심|Family and relationships first;challenge:새로운 도전과 경험|New challenges and experiences;explore:아직 찾는 중|Still figuring it out', note: 'text' });
  Q(85, 'S08', 'long', '당신에게 성공적인 삶이란? (선택)', 'What does a successful life mean to you? (optional)', {});
  Q(86, 'S08', 's5', '안정적인 삶 vs 도전적인 삶', 'A stable life vs a challenging life', { req: 1, use: 'score', area: 'values', g: 'chal', sl: '매우 안정적인 삶|Strongly prefer stability;안정 쪽에 가까움|Lean stable;균형|Balanced;도전 쪽에 가까움|Lean challenging;매우 도전적인 삶|Strongly prefer challenge' });
  Q(87, 'S08', 's5', '커리어 vs 가정생활 우선순위', 'Career vs home life priority', { req: 1, use: 'score', area: 'values', g: 'fam', sl: '커리어 우선|Career first;커리어 쪽에 가까움|Lean career;균형|Balanced;가정 쪽에 가까움|Lean home life;가정 우선|Home life first' });
  Q(88, 'S08', 's5', '평생 배움과 성장의 중요성', 'Importance of lifelong learning and growth', { use: 'score', area: 'values', g: 'growth', sl: '중요하지 않음|Not important;별로 중요하지 않음|Slightly important;보통|Moderately important;중요함|Important;매우 중요함|Very important' });
  Q(89, 'S08', 's5', '개인의 자유와 관계 책임의 균형', 'Balance between personal freedom and relationship responsibility', { use: 'score', area: 'values', g: 'resp', sl: '개인의 자유 우선|Personal freedom first;자유 쪽에 가까움|Lean freedom;균형|Balanced;책임 쪽에 가까움|Lean responsibility;관계의 책임 우선|Relationship responsibility first' });
  Q(90, 'S08', 'single', '배우자와 종교적 가치관 공유의 중요성 (선택)', 'Importance of sharing religious values with a spouse (optional)', { v: 'pr', sens: 1, cons: 'sens', use: 'score', area: 'values', o: 'r1:전혀 중요하지 않음|Not at all important;r2:별로 중요하지 않음|Not very important;r3:보통|Somewhat important;r4:중요함|Important;r5:매우 중요함|Very important;na:응답 안 함|Prefer not to say', prop: 1 });
  Q(91, 'S08', 's5', '경제적 풍요 vs 여유로운 일상', 'Financial abundance vs a relaxed daily life', { use: 'score', area: 'values', g: 'relax', sl: '경제적 풍요 우선|Abundance first;풍요 쪽에 가까움|Lean abundance;균형|Balanced;여유 쪽에 가까움|Lean relaxed;여유로운 일상 우선|Relaxed life first' });
  Q(92, 'S08', 's5', '다른 가치관에 대한 타협 가능성', 'Willingness to compromise on differing values', { use: 'score', area: 'values', g: 'compr', sl: '거의 어렵다|Very hard;어려운 편이다|Rather hard;보통|Moderate;열려 있는 편이다|Fairly open;매우 열려 있다|Very open' });
  Q(93, 'S08', 'long', '연인과 함께 이루고 싶은 가치 (서술)', 'A value you want to build with a partner (short answer)', {});
  /* 09 Relationship style */
  Q(94, 'S09', 'single', '힘든 하루를 보낸 날, 연인에게 가장 원하는 것은?', 'After a hard day, what do you most want from your partner?', { req: 1, use: 'score', area: 'emo', o: 'listen:내 이야기를 충분히 들어주는 것|Listening to me fully;solve:현실적인 해결책을 제시하는 것|Offering practical solutions;presence:함께 시간을 보내는 것|Spending time together;alone:혼자 정리할 시간을 주는 것|Giving me time to sort it out alone' });
  Q(95, 'S09', 'rank', '주로 애정을 표현하는 방식을 자주 쓰는 순서대로 골라 주세요.', 'How do you mainly show affection?', { req: 1, max: 5, use: 'score', area: 'emo', o: 'words:말과 칭찬|Words and compliments;time:함께하는 시간|Quality time;acts:배려와 행동|Considerate acts;touch:스킨십|Physical touch;gifts:선물과 이벤트|Gifts and surprises' });
  Q(96, 'S09', 'single', '가장 사랑받는다고 느끼는 순간은?', 'When do you feel most loved?', { use: 'score', area: 'emo', o: 'words:따뜻한 말|Warm words;time:함께하는 시간|Time together;acts:챙겨주는 행동|Being looked after;touch:스킨십|Physical touch;gifts:선물|Gifts' });
  Q(97, 'S09', 'single', '이상적인 연락 빈도는?', 'Ideal contact frequency?', { req: 1, use: 'score', area: 'emo', g: 'tog', o: 'constant:하루 종일|Throughout the day;many:하루 여러 번|Several times a day;few:하루 한두 번|Once or twice a day;free:자유롭게|Freely, no set pattern' });
  Q(98, 'S09', 'single', '이상적인 만남 빈도는?', 'Ideal frequency of meeting?', { use: 'score', area: 'emo', g: 'tog', o: 'daily:거의 매일|Almost every day;mid:주 3~4회|3–4 times a week;low:주 1~2회|1–2 times a week;flex:유동적|Flexible' });
  Q(99, 'S09', 'single', '혼자만의 시간은?', 'How much time alone do you want?', { use: 'score', area: 'emo', g: 'tog', o: 'together:대부분 함께|Mostly together;balance:균형|Balanced;plenty:충분한 개인 시간|Plenty of personal time;depends:상황에 따라|Depends' });
  Q(100, 'S09', 'single', '연인이 친구들과 여행할 때 중요한 것은?', 'When your partner travels with friends, what matters most?', { use: 'score', area: 'emo', g: 'tog', o: 'share:일정 공유|Sharing the itinerary;contact:적절한 연락|Reasonable contact;bound:합의한 경계|Agreed boundaries;auto:자율성|Autonomy' });
  Q(101, 'S09', 'single', '연인이 커리어 목표로 바빠진다면?', 'If your partner gets busy with career goals?', { use: 'score', area: 'emo', o: 'cheer:응원하고 기다림|Cheer them on and wait;min:최소 함께하는 시간 설정|Set a minimum of time together;express:서운함 표현|Say I feel hurt;adjust:일정과 기대 조율|Adjust schedules and expectations' });
  Q(102, 'S09', 'rank', '관계에서 가장 중요하게 생각하는 것을 순서대로 골라 주세요.', 'What matters most in a relationship?', { req: 1, max: 5, use: 'score', area: 'emo', o: 'stable:정서적 안정|Emotional security;spark:설렘과 매력|Excitement and attraction;mind:지적 교류|Intellectual connection;growth:성장|Growth;daily:일상의 즐거움|Everyday enjoyment' });
  Q(103, 'S09', 'single', '이상적인 주말은?', 'Your ideal weekend?', { use: 'score', area: 'emo', o: 'rest:집에서 휴식|Resting at home;new:새로운 경험|New experiences;culture:문화생활과 대화|Culture and conversation;social:친구 및 가족|Friends and family;apart:각자 시간 후 만남|Time apart, then meet' });
  Q(104, 'S09', 'single', '연인의 애정 표현이 적다면?', 'If your partner shows little affection?', { use: 'score', area: 'emo', o: 'ask:더 표현해달라고 요청|Ask them to express more;observe:행동 관찰|Look at their actions;find:서로 편한 방식 찾기|Find a way that suits us both;hard:차이가 크면 어려움|Hard if the difference is large' });
  Q(105, 'S09', 'single', '관계가 깊어지면 원하는 모습은?', 'What do you want the relationship to become as it deepens?', { use: 'score', area: 'emo', o: 'friends:친구 같은 관계|Best friends;grow:성장 동반자|Growth partners;family:따뜻한 가족|A warm family;indep:독립적이면서 깊이 연결|Independent yet deeply connected' });
  /* 10 Communication */
  Q(106, 'S10', 'single', '다투었을 때 나의 행동은?', 'What do you do after an argument?', { req: 1, use: 'score', area: 'comm', o: 'now:즉시 대화|Talk right away;later:시간 후 대화|Talk after some time;wait:상대가 먼저 다가오길 기다림|Wait for them to come to me;avoid:회피|Avoid it' });
  Q(107, 'S10', 'single', '서운함을 표현하는 방식은?', 'How do you express hurt feelings?', { req: 1, use: 'score', area: 'comm', o: 'direct:직접 표현|Say it directly;soft:완곡하게 표현|Say it gently;alone:혼자 정리|Work through it alone;none:표현하지 않음|Don’t express it' });
  Q(108, 'S10', 'single', '상대의 고민에 어떻게 반응하나요?', 'How do you respond to your partner’s worries?', { use: 'score', area: 'emo', o: 'empathy:공감|Empathize;solution:해결책 제시|Offer solutions;ask:질문하며 이해|Ask questions to understand;space:공간 제공|Give space' });
  Q(109, 'S10', 'single', '의견 차이에서 가장 중요한 것은?', 'In a disagreement, what matters most?', { use: 'score', area: 'comm', o: 'logic:논리적 이해|Logical understanding;emotion:감정적 이해|Emotional understanding;compromise:타협|Compromise;respect:관점 존중|Respecting perspectives' });
  Q(110, 'S10', 'single', '실수 후 사과 방식은?', 'How do you apologize after a mistake?', { use: 'score', area: 'emo', o: 'words:말로 사과|Apologize in words;behavior:행동 개선|Change my behavior;talk:충분한 대화|Talk it through fully;time:시간 후 표현|Express it after some time' });
  Q(111, 'S10', 'single', '갈등 후 원하는 것은?', 'What do you want after a conflict?', { use: 'score', area: 'emo', o: 'apology:사과|An apology;change:행동 변화|A change in behavior;empathy:공감|Empathy;alone:혼자만의 시간|Time alone' });
  Q(112, 'S10', 'single', '반복적인 약속 위반에 어떻게 대응하나요?', 'How do you respond to repeated broken promises?', { use: 'score', area: 'comm', o: 'talk:대화|Talk about it;standard:기준 설정|Set clear standards;observe:관찰|Observe for a while;reconsider:관계 재고|Reconsider the relationship' });
  Q(113, 'S10', 'single', '갈등 중 가장 힘든 상대의 행동은?', 'In a conflict, which behavior is hardest for you?', { use: 'score', area: 'comm', o: 'ignore:무시|Being ignored;blame:비난|Blame;avoid:회피|Avoidance;control:통제|Control;harsh:공격적 말투|An aggressive tone' });
  Q(114, 'S10', 'single', '상대에게 개선점을 들으면?', 'When your partner points out something to improve?', { use: 'score', area: 'comm', o: 'accept:바로 수용|Accept it right away;think:생각할 시간 필요|Need time to think;ask:이유 질문|Ask why;defend:방어적 반응|React defensively' });
  Q(115, 'S10', 's5', '갈등을 해결하려는 노력 의향', 'Willingness to work on resolving conflicts', { req: 1, use: 'score', area: 'comm', g: 'compr', sl: '거의 없음|Very little;적은 편|Not much;보통|Moderate;큰 편|Fairly strong;매우 큼|Very strong' });
  /* 11 Marriage & life vision */
  Q(116, 'S11', 'single', '원하는 관계는?', 'What kind of relationship do you want?', { req: 1, use: 'both', area: 'future', o: 'serious:진지한 연애|Serious dating;marriage:결혼 전제 연애|Dating with marriage in mind;explore:아직 찾는 중|Still figuring it out' });
  Q(117, 'S11', 'single', '결혼 희망 시기는?', 'When would you like to marry?', { req: 1, use: 'score', area: 'future', g: 'trad', o: 'y1:1년 이내|Within 1 year;y12:1~2년|1–2 years;y23:2~3년|2–3 years;y35:3~5년|3–5 years;tbd:미정|Undecided' });
  Q(118, 'S11', 'single', '자녀를 희망하나요?', 'Do you want children?', { req: 1, use: 'both', area: 'future', o: 'yes:예|Yes;no:아니오|No;tbd:미정|Undecided' });
  Q(119, 'S11', 'single', '자녀 희망 시기는?', 'When would you like to have children?', { req: 1, cond: [118, 'ne', ['no']], use: 'score', area: 'future', o: 'right:결혼 직후|Right after marriage;y12:1~2년 후|1–2 years later;y3:3년 이후|After 3 years;tbd:미정|Undecided;na:해당 없음|Not applicable' });
  Q(120, 'S11', 'single', '맞벌이 vs 외벌이', 'Dual income vs single income', { use: 'score', area: 'future', o: 'dual:맞벌이 선호|Prefer dual income;single:외벌이 선호|Prefer a single income;depends:상황에 따라|Depends on circumstances' });
  Q(121, 'S11', 'single', '장기 거주 국가', 'Preferred country for the long term', { use: 'score', area: 'future', o: 'us:미국|United States;kr:한국|Korea;other:기타|Other;flex:유동적|Flexible' });
  Q(122, 'S11', 'single', '배우자를 위한 이주', 'Relocating for a spouse', { cond: [121, 'ne', ['flex']], use: 'score', area: 'future', o: 'yes:가능|Possible;cond:조건부 가능|Possible under conditions;hard:어려움|Difficult' });
  Q(123, 'S11', 'single', '재정 관리 방식', 'Managing finances as a couple', { use: 'score', area: 'future', o: 'joint:공동 관리|Joint;sep:개별 관리|Separate;mix:혼합|Mixed' });
  Q(124, 'S11', 'single', '가사 및 육아 분담', 'Sharing housework and childcare', { use: 'score', area: 'future', o: 'equal:균등 분담|Equal split;depends:시간과 상황에 따라|Depends on time and situation;assign:합의된 역할 분담|Agreed roles' });
  Q(125, 'S11', 'long', '10년 후 원하는 가정과 삶 (서술)', 'The home and life you want in 10 years (short answer)', {});
  Q('125a', 'S11', 'long', '내가 만들어 가고 싶은 가정은 나에게 어떤 의미인가요? (서술)', 'What does the family or home you want to build mean to you? (short answer)', {});
  /* 12 Partner preferences */
  Q(126, 'S12', 'range', '희망 나이 범위', 'Preferred age range', { req: 1, use: 'filter', min: 18, max: 80 });
  Q(127, 'S12', 'range', '희망 키 범위 (cm, 선택)', 'Preferred height range (cm, optional)', { use: 'filter', min: 140, max: 210 });
  Q(128, 'S12', 'multi', '선호 체형 (복수, 선택)', 'Preferred body types (optional)', { note: 'text', v: 'pr', o: 'slim:마른 편|Slim;avg:보통|Average;ath:탄탄한 편|Athletic;full:통통한 편|Fuller;large:체격이 큰 편|Larger build', prop: 1 });
  Q(129, 'S12', 'single', '최소 희망 학력', 'Minimum education you prefer', { use: 'filter', o: 'any:무관|No preference;' + EDU });
  Q(130, 'S12', 'multi', '선호하는 직업 및 종사 분야 (복수)', 'Preferred occupations and fields (select all that apply)', { note: 'text', use: 'filter', o: IND });
  Q(131, 'S12', 'single', '희망 소득 범위 (최소, 선택)', 'Preferred minimum income (optional)', { v: 'pr', sens: 1, cons: 'fin', use: 'filter', o: 'any:무관|No preference;i0:$100,000 미만도 괜찮아요|Under $100,000 is fine;' + INC_MIN });
  Q(132, 'S12', 's5', '파트너에게 기대하는 경제적 안정성', 'Financial stability you expect in a partner', { use: 'score', area: 'prac', g: 'fin', flip: 1, hint: '소득 액수가 아니라, 파트너의 경제적 안정이 나에게 얼마나 중요한지 가장 가까운 것을 골라 주세요.|This is not about an exact income, choose the statement closest to how much a partner’s financial stability matters to you.', sl: '경제적 안정성보다 다른 요소를 더 고려할 수 있어요|I can weigh other factors more than financial stability;기본적인 생활이 가능하면 충분해요|Being able to cover basic living is enough;안정적인 소득이 있으면 좋겠어요|I would like them to have a stable income;경제적 안정성이 중요해요. 미래 계획을 함께 세울 수 있는 정도를 기대해요|Financial stability matters, enough to plan a future together;경제적 안정성이 매우 중요해요. 충분히 안정된 분을 원해요|Financial stability matters a great deal, I want someone well established' });
  Q(133, 'S12', 'multi', '선호 거주 지역 (복수)', 'Preferred regions (select all that apply)', { note: 'text', use: 'filter', o: 'us:미국 어디든 괜찮아요|Anywhere in the US;nyc:뉴욕·뉴저지·코네티컷권|NY / NJ / CT area;bos:뉴잉글랜드·보스턴권|New England / Boston area;phl:필라델피아·델라웨어권|Philadelphia / Delaware area;dc:워싱턴 DC·메릴랜드·버지니아권|DC / MD / VA area;se:남동부 (조지아·플로리다·캐롤라이나 등)|Southeast (GA, FL, the Carolinas, etc.);mw:중서부 (일리노이·미시간·오하이오 등)|Midwest (IL, MI, OH, etc.);tx:텍사스·남중부|Texas / South Central;sw:애리조나·콜로라도·네바다 등 산악·남서부|Mountain / Southwest (AZ, CO, NV, etc.);ca:캘리포니아·하와이|California / Hawaii;pnw:워싱턴주·오리건 등 북서부|Pacific Northwest (WA, OR, etc.);other:기타 지역|Other regions', prop: 1 });
  Q(134, 'S12', 'single', '장거리 연애 가능 여부', 'Open to a long-distance relationship?', { use: 'filter', o: 'yes:가능|Yes;cond:조건부 가능|Depends;no:불가능|No' });
  Q(135, 'S12', 'single', '원하는 종교적 가치관 (선택)', 'Preferred religious values in a partner (optional)', { v: 'pr', sens: 1, cons: 'sens', use: 'filter', o: 'any:중요하지 않음|Not important;similar:비슷한 수준의 신앙생활|A similar level of practice;faith:신앙생활이 중요한 사람|Someone for whom faith is important;secular:신앙 비중이 낮은 사람|Someone for whom faith is less central;na:상관없음|No preference', prop: 1 });
  Q(136, 'S12', 'multi', '원하는 언어 및 문화적 친숙도 (복수)', 'Preferred language and cultural familiarity (select all that apply)', { note: 'text', use: 'filter', o: 'kofl:한국어 능숙|Fluent in Korean;enfl:영어 능숙|Fluent in English;kocul:한국 문화에 친숙|Familiar with Korean culture;uscul:미국 문화에 친숙|Familiar with American culture;both:두 문화 모두 친숙|Familiar with both cultures', prop: 1 });
  Q(137, 'S12', 'single', '결혼 경험이 있는 상대와 교제', 'Dating someone who was previously married', { use: 'score', area: 'prac', o: 'ok:가능|Open to it;depends:상황에 따라|Depends;hard:어려움|Difficult' });
  Q(138, 'S12', 'single', '자녀가 있는 상대와 교제', 'Dating someone who has children', { use: 'score', area: 'prac', o: 'ok:가능|Open to it;depends:상황에 따라|Depends;hard:어려움|Difficult' });
  Q(139, 'S12', 'tags', '원하는 성격 특성 (최대 5개)', 'Personality traits you look for (up to 5)', { note: 'text', max: 5, use: 'score', area: 'prac', o: TRAITS });
  Q('139a', 'S12', 'multi', '어떤 가정 환경에서 자란 사람을 선호하시나요? (복수 선택 및 서술)', 'What kind of family environment would you like your partner to have grown up in? (select all that apply, optional write-in)', { note: 'text', o: 'warm:화목하고 대화가 많은 가정|A warm family that talks a lot;close:가족 간 유대가 깊은 가정|A close-knit family;indep:서로의 독립을 존중하는 가정|A family that respects each other’s independence;balanced:가깝지만 적당한 거리를 두는 가정|Close but with healthy distance;trad:전통과 예절을 중시하는 가정|A family that values tradition and etiquette;open:자유롭고 개방적인 분위기의 가정|A free and open-minded family;diverse:한부모·재혼 등 다양한 가족 형태도 괜찮아요|Any family form is fine (single-parent, remarried, etc.);any:상관없음|No preference', prop: 1, hint: '가족의 경제력이나 사회적 지위가 아니라, 가족 문화와 관계의 분위기를 기준으로 적어 주세요.|Please describe family culture and atmosphere, not family wealth or social status.' });
  Q('DRK', 'S12', 'drk', '상대방의 음주 생활은 어떤 편이 좋으신가요?', 'What kind of drinking habits do you prefer in a partner?', { hint: '음주가 나에게 중요한 부분이라면, 함께 반주·음주를 즐기고 싶은지 또는 음주를 하지 않는 사람을 원하는지 표시해 주세요.|If drinking matters to you, tell us whether you want a partner who drinks with you or one who does not drink.' });
  Q('SIM', 'S12', 'sim', '나와 비슷한 정도의 파트너를 원하시나요? (항목별 선택)', 'Do you want a partner who is similar to you? (choose per item)', { cond: [1, 'in', ['__auto']], hint: '항목마다 나와 비슷한 사람을 원하는지 골라 주세요. 필수가 아니며, 세부 설명을 적어 주시면 매칭에 도움이 됩니다.|For each item, tell us whether you want someone similar to you. Optional; a short description helps with matching.' });
  Q(140, 'S12', 'multi', '타협 불가능한 조건 (복수 선택 및 서술)', 'Non-negotiable conditions (select all that apply, optional write-in)', { req: 1, use: 'filter', note: 'text', o: 'age:나이|Age;height:키|Height;edu:학력|Education;job:직업·종사 분야|Occupation or field;income:소득|Income;family:가족 문화|Family culture;region:거주 지역|Region;religion:종교적 가치관|Religious values;culture:문화·언어|Culture or language;marriage:결혼·자녀 계획|Marriage and children plans;lifestyle:흡연·음주 등 생활 습관|Lifestyle habits (smoking, drinking);none:타협 불가 조건 없음|No non-negotiables', prop: 1 });
  Q('M', 'S12', 'matrix', '당신에게 얼마나 중요한 조건인가요?', 'How important is each condition to you?', { req: 1, use: 'both' });
  /* 13 Self introduction */
  ['직업, 학력, 외모를 제외하고 당신은 어떤 사람인가요?|Setting aside job, education and looks, what kind of person are you?', '사랑하는 사람에게 줄 수 있는 가장 큰 것은 무엇인가요?|What is the greatest thing you can give someone you love?', '어떤 사람과 함께 있을 때 가장 나다운 모습이 되나요?|With what kind of person do you feel most like yourself?', '지난 인간관계나 연애를 통해 배운 가장 중요한 것은 무엇인가요?|What is the most important thing you learned from past relationships?', '꿈꾸는 건강하고 행복한 관계는 어떤 모습인가요?|What does a healthy, happy relationship look like to you?'].forEach((t, i) => {
    const [ko, en] = t.split('|'); Q(141 + i, 'S13', 'long', ko, en, { v: 'mt', vopt: 1 });
  });
  /* 14 Dating availability */
  Q(146, 'S14', 'multi', '가능한 요일 (복수)', 'Days you are available (select all that apply)', { o: 'mon:월|Mon;tue:화|Tue;wed:수|Wed;thu:목|Thu;fri:금|Fri;sat:토|Sat;sun:일|Sun' });
  Q(147, 'S14', 'multi', '선호 시간대', 'Preferred times of day', { o: 'am:오전|Morning;noon:점심|Lunch;pm:오후|Afternoon;eve:저녁|Evening' });
  Q(148, 'S14', 'single', '최대 이동 시간', 'Maximum travel time', { o: 'm30:30분|30 minutes;h1:1시간|1 hour;h2:2시간|2 hours;more:그 이상|More than that' });
  Q(149, 'S14', 'single', '첫 데이트 활동', 'First-date activity', { o: 'coffee:커피|Coffee;meal:식사|A meal;walk:산책|A walk;exhibit:전시|An exhibition;other:기타|Something else' });
  Q(150, 'S14', 'single', '1인당 예산', 'Budget per person', { o: 'b0:$25 미만|Under $25;b1:$25~50|$25–50;b2:$50~100|$50–100;any:무관|No preference' });
  /* 15 Membership & safety */
  Q(151, 'S15', 'yn', '만 18세 이상이며 본인 명의로 가입하시나요?', 'Are you 18 or older and signing up in your own name?', { v: 'pr', o: YN, cond: [1, 'in', ['__auto']] });
  Q(152, 'S15', 'single', '현재 새로운 인연을 만날 준비가 되어 있으신가요?', 'Are you ready to meet someone new right now?', { req: 1, v: 'pr', o: 'ready:네, 현재 솔로입니다.|Yes, I am currently single.;partner:아니요, 현재 교제 중인 상대가 있습니다.|No, I am currently in a relationship.' });
  Q(153, 'S15', 'yn', '서로 존중하며 안전하게 만나기 위한 이용 수칙에 동의하시나요?', 'Do you agree to our guidelines for meeting safely and respectfully?', { req: 1, v: 'pr', o: 'yes:네|Yes;no:아니요|No' });
  Q(154, 'S15', 'yn', '허위 정보를 입력하지 않을 것에 동의하십니까?', 'Do you agree not to enter false information?', { req: 1, v: 'pr', o: 'yes:네|Yes;no:아니요|No' });
  Q(155, 'S15', 'consents', '개인정보 수집 및 활용 동의', 'Consent to collection and use of personal information', { req: 1, v: 'pr', o: 'match:기본 프로필 및 성향 분석 결과를 맞춤형 매칭 서비스에 활용하는 것에 동의합니다.|I consent to my basic profile and personality analysis results being used for personalized matching.;sens:사용자가 제공한 정보를 맞춤형 매칭에 활용하는 것에 동의합니다.|I consent to the information I provided being used for personalized matching.;fin:소득 및 자산 등 경제적 정보를 매칭에 활용하는 것에 동의합니다.|I consent to my financial information, such as income and assets, being used in matching.' });

  /* Importance matrix rows (screen 07 of the design reference) */
  const MATRIX = [
    ['character', '성격', 'Personality'], ['values', '가치관', 'Values'], ['emotional', '정서적 교류', 'Emotional connection'],
    ['looks', '외모 및 매력', 'Looks & attraction'], ['height', '키', 'Height'], ['age', '나이', 'Age'], ['education', '학력', 'Education'],
    ['job', '직업', 'Occupation'], ['financial', '경제적 안정성', 'Financial stability'], ['family', '가족 문화', 'Family culture'],
    ['region', '거주 지역', 'Region'], ['religion', '종교적 가치관', 'Religious values'], ['culture', '문화 및 언어', 'Culture & language'],
    ['marriage', '결혼 및 자녀 계획', 'Marriage & children plans'], ['lifestyle', '라이프스타일', 'Lifestyle']
  ];
  const MLEVELS = [['무관', 'None'], ['선호', 'Prefer'], ['중요', 'Important'], ['필수', 'Must']];

  /* Post-date feedback: 10 questions */
  const PD = [
    ['프로필과 실제 모습이 일치했나요?', 'Did the profile match the person you met?'], ['대화가 자연스럽게 이어졌나요?', 'Did the conversation flow naturally?'],
    ['함께 있을 때 편안했나요?', 'Did you feel comfortable together?'], ['존중받는다고 느꼈나요?', 'Did you feel respected?'],
    ['나다운 모습을 보여줄 수 있었나요?', 'Were you able to be yourself?'], ['가치관이 잘 맞는다고 느꼈나요?', 'Did your values feel well aligned?'],
    ['로맨틱한 매력을 느꼈나요?', 'Did you feel romantic attraction?'], ['매칭 추천 이유에 공감했나요?', 'Did you agree with the reasons for the recommendation?'],
    ['다시 만나고 싶나요?', 'Would you like to meet again?'], ['다음 매칭에서 개선되었으면 하는 부분은?', 'What would you like improved in your next match?']
  ];

  const QMAP = {}; QS.forEach(q => QMAP[q.id] = q);
  const REQ = QS.filter(q => q.req).map(q => q.id);
  g.QB = { SEC, STAGES, QS, QMAP, REQ, MATRIX, MLEVELS, PD, LIK: SLP(LIK) };
})(typeof window !== 'undefined' ? window : globalThis);
