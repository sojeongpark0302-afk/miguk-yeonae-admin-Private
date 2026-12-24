/* 미국연애 운영자 화면. 모든 값은 esc() 로 안전하게 출력하고, 인라인 이벤트는 쓰지 않아요. */
(function () {
'use strict';
var QB = globalThis.QB, EN = globalThis.EN, root = document.getElementById('root');
var TK = 'my_admin_token';
var ST = { new: '신규 신청', review: '검토 중', candidate: '매칭 후보 선정', contacted: '연락 완료', accepted: '양측 수락', dating: '데이트 진행', closed: '매칭 종료', paused: '일시 중지' };
var PST = { candidate: '후보', approved: '최종 승인', contacted: '연락 완료', accepted: '양측 수락', dating: '데이트 진행', closed: '매칭 종료', rejected: '제외' };
var STAGE = ['new', 'review', 'candidate', 'contacted', 'accepted', 'dating', 'closed'];
var GN = { f: '여성', m: '남성', nb: '논바이너리' };
var AREA = { pers: '성격', values: '가치관', emo: '정서·애착', future: '결혼·미래', prac: '현실 조건', comm: '갈등·소통', life: '라이프스타일' };
var CONS = { sens: '민감정보(종교·정치 등) 활용', fin: '경제 정보 활용', match: '매칭 활용(필수)' };
var S = { err: '', me: null, apps: [], matches: [], today: '', f: { q: '', gender: '', state: '', job: '', edu: '', status: '', age1: '', age2: '', test: false }, sel: {}, top: null, topBusy: false };

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(s, r) { return (r || document).querySelector(s); }
function ref(id) { return String(id).replace(/-/g, '').slice(0, 8).toUpperCase(); }
function ymd(s) { return s ? String(s).slice(0, 10) : '-'; }
function pct(n, t) { return t ? Math.round(n * 100 / t) : 0; }
function nm(a) { return a.name_ko || a.name_en || ('#' + ref(a.id)); }
function bandOf(a) { return a == null ? '미상' : a < 25 ? '24세 이하' : a < 30 ? '25–29' : a < 35 ? '30–34' : a < 40 ? '35–39' : a < 45 ? '40–44' : '45세 이상'; }
var BANDS = ['24세 이하', '25–29', '30–34', '35–39', '40–44', '45세 이상', '미상'];
function opt(q, k) { var o = q && q.opts && q.opts.filter(function (x) { return x.k === k; })[0]; return o ? o.ko : k; }
function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, m.length > 40 ? 14000 : 2400); }
function hint(s) { return String(s || '').split('|')[0]; }

/* ---------- 서버 통신 ---------- */
function tok() { try { return sessionStorage.getItem(TK); } catch (e) { return null; } }
function setTok(t) { try { t ? sessionStorage.setItem(TK, t) : sessionStorage.removeItem(TK); } catch (e) {} }
var ERR = { unauthorized: '로그인이 필요해요.', forbidden: '운영자 권한이 없는 계정이에요.', server_not_configured: '서버 설정(환경변수)이 아직 완료되지 않았어요.', db_error: '데이터베이스 오류예요. Supabase 에서 supabase_admin.sql 을 실행했는지 확인해 주세요.', not_found: '대상을 찾을 수 없어요.', not_eligible: '매칭 조건에 맞지 않는 쌍이에요.', inactive: '매칭 대상이 아닌 신청자예요.' };
function api(body) {
  return fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (tok() || '') }, body: JSON.stringify(body) })
    .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'bad_response' }; }).then(function (j) { j._code = r.status; return j; }); })
    .then(function (j) { if (j._code === 401 || (j._code === 403 && body.action === 'me')) { setTok(null); S.me = null; draw(); } return j; })
    .catch(function () { return { ok: false, error: 'network' }; });
}
function errText(j) { var m = (j && (ERR[j.error] || j.why || j.reason)) || ('오류: ' + (j && j.error || '알 수 없음')); if (j && j.error === 'db_error' && (j.status || j.code || j.msg)) m += ' [' + [j.status, j.code, j.msg].filter(Boolean).join(' · ') + ']'; return m; }

/* ---------- 답변 보기 좋게 바꾸기 ---------- */
function fmt(q, v, ans) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '<span class="mut">답변 없음</span>';
  var t = ans && ans[q.id + 't'];
  var other = t ? ' <span class="tag">직접 입력: ' + esc(t) + '</span>' : '';
  switch (q.type) {
    case 'single': case 'yn': return esc(opt(q, v)) + other;
    case 'multi': case 'tags': return (Array.isArray(v) ? v : [v]).map(function (k) { return '<span class="tag">' + esc(opt(q, k)) + '</span>'; }).join('') + other;
    case 'rank': return '<ol style="margin:0;padding-left:20px">' + v.map(function (k) { return '<li>' + esc(opt(q, k)) + '</li>'; }).join('') + '</ol>';
    case 's5': var l = (q.sl || QB.LIK)[v]; return esc(l ? l.ko : v) + ' <span class="mut sm">(' + (+v + 1) + '/5)</span>';
    case 'range': return esc(v.min) + ' – ' + esc(v.max);
    case 'height': return esc(v.cm) + ' cm';
    case 'cult': return '한국 ↔ 미국 문화 친숙도 척도 ' + esc(v);
    case 'long': case 'text': case 'num': case 'date': return esc(v);
    case 'consents': return (Array.isArray(v) ? v : []).map(function (k) { return '<span class="badge ok">' + esc(opt(q, k).slice(0, 14)) + '…</span>'; }).join(' ');
    default: return typeof v === 'object' ? '<code class="sm">' + esc(JSON.stringify(v)) + '</code>' : esc(v);
  }
}
function qa(q, ans) {
  return '<div class="qa"><div class="q">' + esc(q.ko) + (q.sens ? ' <span class="badge warn">민감</span>' : '') + '</div><div class="a">' + fmt(q, ans[q.id], ans) + '</div></div>';
}
function answersHtml(ans) {
  var out = '', done = 0, total = 0;
  Object.keys(QB.SEC).forEach(function (sk) {
    var qs = QB.QS.filter(function (q) { return q.sec === sk && ['matrix', 'sim', 'drk', 'consents'].indexOf(q.type) < 0; });
    var rows = qs.filter(function (q) { return ans[q.id] != null && ans[q.id] !== '' && !(Array.isArray(ans[q.id]) && !ans[q.id].length); });
    total += qs.length; done += rows.length; if (!rows.length) return;
    out += '<details' + (sk === 'S01' ? ' open' : '') + '><summary class="sec">' + esc(QB.SEC[sk].ko) + ' <span class="mut sm">(' + rows.length + '/' + qs.length + ')</span></summary>' + rows.map(function (q) { return qa(q, ans); }).join('') + '</details>';
  });
  var M = ans.M;
  if (M) out += '<details><summary class="sec">상대방 조건 중요도</summary>' + QB.MATRIX.map(function (m) { var lv = M[m[0]]; return '<div class="qa"><div class="q">' + esc(m[1]) + '</div><div class="a">' + (lv == null ? '<span class="mut">미응답</span>' : '<span class="badge' + (lv === 3 ? ' bad' : lv === 2 ? ' warn' : '') + '">' + esc(QB.MLEVELS[lv][0]) + '</span>') + '</div></div>'; }).join('') + '</details>';
  ['DRK', 'SIM'].forEach(function (k) { if (ans[k] != null) { var q = QB.QMAP[k]; out += '<details><summary class="sec">' + esc(q ? q.ko : k) + '</summary><div class="qa"><div class="q">응답</div><div class="a"><code class="sm">' + esc(JSON.stringify(ans[k])) + '</code></div></div></details>'; } });
  var known = {}; QB.QS.forEach(function (q) { known[q.id] = 1; known[q.id + 't'] = 1; }); known.M = known.DRK = known.SIM = 1;
  var extra = Object.keys(ans).filter(function (k) { return !known[k]; });
  if (extra.length) out += '<details><summary class="sec">기타 응답</summary>' + extra.map(function (k) { return '<div class="qa"><div class="q">' + esc(k) + '</div><div class="a">' + esc(typeof ans[k] === 'object' ? JSON.stringify(ans[k]) : ans[k]) + '</div></div>'; }).join('') + '</details>';
  return { html: out, done: done, total: total };
}

/* ---------- 공통 조각 ---------- */
function stBadge(s) { return '<span class="badge' + (s === 'new' ? '' : s === 'paused' || s === 'closed' ? ' gray' : s === 'dating' || s === 'accepted' ? ' ok' : ' warn') + '">' + esc(ST[s] || s) + '</span>'; }
function bars(map, order, total, cls) {
  var keys = order || Object.keys(map).sort(function (a, b) { return map[b] - map[a]; });
  if (!keys.length) return '<p class="mut">데이터가 없어요.</p>';
  var mx = Math.max.apply(null, keys.map(function (k) { return map[k] || 0; }).concat([1]));
  return '<div class="bars">' + keys.map(function (k) { var n = map[k] || 0; return '<div class="row"><span>' + esc(k) + '</span><div class="bar"><i class="' + (cls || '') + '" style="width:' + Math.round(n * 100 / mx) + '%"></i></div><span class="r nw">' + n + '명 · ' + pct(n, total) + '%</span></div>'; }).join('') + '</div>';
}
function stateLabel(s) { return opt(QB.QMAP[10], s) || s || '미상'; }
function real() { return S.apps.filter(function (a) { return !a.is_test; }); }
function daysLeft(a) { if (!a.delete_after) return null; return Math.round((new Date(a.delete_after) - new Date(S.today)) / 86400000); }
function confirmBox(msg, cb, needText) {
  var m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = '<div class="mbox"><h3>확인해 주세요</h3><p>' + esc(msg) + '</p>' + (needText ? '<label>아래 칸에 <b>' + esc(needText) + '</b> 를 입력하세요</label><input id="cf" autocomplete="off">' : '') + '<div class="act" style="margin-top:16px;justify-content:flex-end"><button class="btn ghost" data-x="0">취소</button><button class="btn bad" data-x="1">진행</button></div></div>';
  m.addEventListener('click', function (e) { var x = e.target.getAttribute && e.target.getAttribute('data-x'); if (x == null) return; if (x === '1' && needText && $('#cf', m).value !== needText) { toast('확인 문구가 달라요'); return; } m.remove(); if (x === '1') cb(); });
  document.body.appendChild(m);
}

/* ---------- 화면: 로그인 ---------- */
function loginView() {
  root.innerHTML = '<div class="login"><form class="lbox" id="lf" autocomplete="on"><img src="logo.png" alt="미국연애"><p class="t">ADMIN</p><label>운영자 이메일</label><input name="email" type="email" autocomplete="username" required><label>비밀번호</label><input name="password" type="password" autocomplete="current-password" required><button class="btn block" style="margin-top:18px" id="lb">로그인</button><div id="le"></div><p class="mut sm" style="margin-top:16px;text-align:center">승인된 운영자 계정만 사용할 수 있어요.</p></form></div>';
  $('#lf').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, b = $('#lb'); b.disabled = true; $('#le').innerHTML = '';
    fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email.value, password: f.password.value }) })
      .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
      .then(function (x) {
        if (x.r.ok && x.j.access_token) { setTok(x.j.access_token); f.password.value = ''; boot(); return; }
        b.disabled = false; $('#le').innerHTML = '<div class="err">' + (x.r.status === 429 ? '시도 횟수가 많아요. 잠시 후 다시 해 주세요.' : x.j.error === 'server_not_configured' ? '서버 설정이 아직 끝나지 않았어요.' : '이메일 또는 비밀번호가 올바르지 않거나, 운영자 권한이 없는 계정이에요.') + '</div>';
      }).catch(function () { b.disabled = false; $('#le').innerHTML = '<div class="err">네트워크 오류예요. 다시 시도해 주세요.</div>'; });
  });
}

/* ---------- 레이아웃 / 라우팅 ---------- */
var NAV = [['dash', '대시보드'], ['apps', '신청자 관리'], ['match', '매칭'], ['pipe', '진행 현황'], ['priv', '개인정보·보관'], ['audit', '활동 기록']];
function route() { var h = (location.hash || '#/dash').slice(2).split('/'); return { v: h[0] || 'dash', id: h[1] || '' }; }
function shell(inner, cur) {
  var delReq = S.apps.filter(function (a) { return a.delete_requested; }).length;
  return '<div class="top"><button id="mn" aria-label="메뉴">☰</button><img src="logo.png" alt="미국연애"><span style="width:40px"></span></div><div class="app"><aside class="side" id="sd"><div class="brand"><img src="logo.png" alt="미국연애"><b>ADMIN</b></div><nav class="nav">' +
    NAV.map(function (n) { return '<a href="#/' + n[0] + '" class="' + (cur === n[0] ? 'on' : '') + '">' + n[1] + (n[0] === 'priv' && delReq ? '<span class="c">' + delReq + '</span>' : '') + '</a>'; }).join('') +
    '</nav><div class="foot">' + esc(S.me.email) + '<br><button class="btn ghost sm" id="lo">로그아웃</button></div></aside><main class="main">' + (S.err ? '<div class="err" style="margin:0 0 14px"><b>신청 데이터를 불러오지 못했어요.</b><br>' + esc(S.err) + '</div>' : '') + inner + '</main></div>';
}
function draw() {
  if (!tok() || !S.me) { loginView(); return; }
  var r = route(), body = '';
  try {
    if (r.v === 'apps' && r.id) { body = null; appDetail(r.id); }
    else if (r.v === 'match') { body = matchView(r.id); }
    else body = ({ dash: dashView, apps: appsView, pipe: pipeView, priv: privView, audit: auditView }[r.v] || dashView)();
  } catch (e) { body = '<div class="card">화면을 그리는 중 오류가 났어요.</div>'; }
  if (body == null) return;
  root.innerHTML = shell(body, r.v === 'dash' || !r.v ? 'dash' : r.v); bind();
  if (r.v === 'audit') loadAudit();
}
function bind() {
  var lo = $('#lo'); if (lo) lo.onclick = function () { setTok(null); S.me = null; S.apps = []; draw(); };
  var mn = $('#mn'); if (mn) mn.onclick = function () { $('#sd').classList.toggle('open'); };
  var sd = $('#sd'); if (sd) sd.onclick = function (e) { if (e.target.tagName === 'A') sd.classList.remove('open'); };
}
function loadAll(cb) {
  api({ action: 'list' }).then(function (j) { S.err = j.ok ? '' : errText(j) + (j.status ? ' [' + j.status + (j.code ? ' ' + j.code : '') + (j.msg ? ' · ' + j.msg : '') + ']' : ''); if (j.ok) { S.apps = j.apps; S.matches = j.matches; S.today = j.today; if (j.matchesMissing) toast('매칭 표가 없어요. supabase_admin.sql 을 실행해 주세요.'); } else toast(errText(j)); cb && cb(j); });
}

/* ---------- 대시보드 ---------- */
function dashView() {
  var A = real(), n = A.length, g = { f: 0, m: 0, nb: 0 }, st = {}, age = {}, rg = {}, wk = 0, ready = 0;
  A.forEach(function (a) { g[a.gender] = (g[a.gender] || 0) + 1; st[a.status] = (st[a.status] || 0) + 1; var b = bandOf(a.age); age[b] = (age[b] || 0) + 1; var s = stateLabel(a.state); rg[s] = (rg[s] || 0) + 1; if (new Date(a.created_at) > new Date(Date.now() - 7 * 864e5)) wk++; });
  var pc = {}; S.matches.forEach(function (m) { pc[m.status] = (pc[m.status] || 0) + 1; });
  var conf = S.matches.filter(function (m) { return ['approved', 'contacted', 'accepted', 'dating'].indexOf(m.status) >= 0; }), inConf = {}; conf.forEach(function (m) { inConf[m.a_id] = 1; inConf[m.b_id] = 1; });
  var pre = A.filter(function (a) { return ['paused', 'closed'].indexOf(a.status) < 0 && !a.delete_requested && !inConf[a.id]; }).length;
  var sp = [['f', '여성', '#A5384E'], ['m', '남성', '#5B7A99'], ['nb', '기타', '#9C9094']].filter(function (x) { return g[x[0]]; });
  return '<div class="hd"><h1>대시보드</h1><button class="btn ghost sm" data-r="1">새로고침</button></div>' +
    '<div class="grid g4"><div class="stat"><div class="l">전체 신청자</div><div class="n">' + n + '</div></div><div class="stat"><div class="l">신규 신청</div><div class="n">' + (st.new || 0) + '</div><div class="sm mut">최근 7일 ' + wk + '명</div></div><div class="stat"><div class="l">매칭 전</div><div class="n">' + pre + '</div><div class="sm mut">확정 전 진행 중인 신청자</div></div><div class="stat"><div class="l">매칭 확정</div><div class="n">' + conf.length + '</div><div class="sm mut">최종 승인 이상 (쌍)</div></div></div>' +
    '<div class="grid g2" style="margin-top:16px"><div class="card"><h2>성별 비율</h2><div class="split">' + sp.map(function (x) { return '<span style="background:' + x[2] + ';flex:' + g[x[0]] + '">' + pct(g[x[0]], n) + '%</span>'; }).join('') + '</div><p class="sm mut">' + sp.map(function (x) { return x[1] + ' ' + g[x[0]] + '명'; }).join(' · ') + '</p></div>' +
    '<div class="card"><h2>매칭 진행 상황</h2>' + bars(Object.fromEntries(STAGE.map(function (k) { return [ST[k], st[k] || 0]; })), STAGE.map(function (k) { return ST[k]; }), n, 'o') + (st.paused ? '<p class="sm mut">일시 중지 ' + st.paused + '명</p>' : '') + '<p class="sm mut" style="margin:8px 0 0">짝 단위: ' + (Object.keys(pc).length ? Object.keys(pc).map(function (k) { return (PST[k] || k) + ' ' + pc[k]; }).join(' · ') : '아직 없음') + '</p></div></div>' +
    '<div class="grid g2"><div class="card"><h2>연령대 분포</h2>' + bars(age, BANDS.filter(function (b) { return age[b]; }), n) + '</div><div class="card"><h2>지역 분포</h2>' + bars(rg, null, n) + '</div></div>' +
    (S.apps.length - n ? '<p class="sm mut">테스트 데이터 ' + (S.apps.length - n) + '건은 통계에서 제외했어요.</p>' : '');
}

/* ---------- 신청자 목록 ---------- */
function filtered() {
  var f = S.f, q = f.q.trim().toLowerCase();
  return S.apps.filter(function (a) {
    if (a.is_test && !f.test) return false;
    if (q && ((a.name_ko || '') + ' ' + (a.name_en || '') + ' ' + ref(a.id)).toLowerCase().indexOf(q) < 0) return false;
    if (f.gender && a.gender !== f.gender) return false; if (f.state && a.state !== f.state) return false; if (f.status && a.status !== f.status) return false;
    if (f.job && a.job !== f.job) return false; if (f.edu && a.edu !== f.edu) return false;
    if (f.age1 && (a.age == null || a.age < +f.age1)) return false; if (f.age2 && (a.age == null || a.age > +f.age2)) return false;
    return true;
  });
}
function sel(id, label, opts, val) { return '<div><label>' + label + '</label><select data-f="' + id + '"><option value="">전체</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (val === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>'; }
function appsView() {
  var f = S.f, list = filtered();
  return '<div class="hd"><h1>신청자 관리 <span class="mut sm">' + list.length + '명</span></h1><div class="act"><button class="btn ghost sm" data-ex="1">선택 내보내기 (' + Object.keys(S.sel).length + ')</button><button class="btn ghost sm" data-r="1">새로고침</button></div></div>' +
    '<div class="card"><div class="filters"><div class="wide"><label>검색 (이름 / 접수번호)</label><input data-f="q" value="' + esc(f.q) + '" placeholder="예: 김, Kim, 3F9A..."></div>' +
    sel('gender', '성별', [['f', '여성'], ['m', '남성'], ['nb', '논바이너리']], f.gender) +
    sel('state', '지역', QB.QMAP[10].opts.map(function (o) { return [o.k, o.ko]; }), f.state) +
    sel('job', '직업', QB.QMAP[30].opts.map(function (o) { return [o.k, o.ko]; }), f.job) +
    sel('edu', '학력', QB.QMAP[26].opts.map(function (o) { return [o.k, o.ko]; }), f.edu) +
    sel('status', '상태', Object.keys(ST).map(function (k) { return [k, ST[k]]; }), f.status) +
    '<div><label>나이 (최소)</label><input data-f="age1" type="number" min="18" max="99" value="' + esc(f.age1) + '"></div><div><label>나이 (최대)</label><input data-f="age2" type="number" min="18" max="99" value="' + esc(f.age2) + '"></div>' +
    '<div><label class="ck" style="margin-top:22px"><input type="checkbox" data-f="test"' + (f.test ? ' checked' : '') + '>테스트 데이터 포함</label></div><div><button class="btn ghost sm" data-clear="1" style="margin-top:20px">필터 초기화</button></div></div></div>' +
    '<div class="card tw"><table><thead><tr><th></th><th>접수번호</th><th>이름</th><th>성별</th><th>나이</th><th>지역</th><th>직업</th><th>학력</th><th>상태</th><th>접수일</th><th>표시</th></tr></thead><tbody>' +
    (list.length ? list.map(function (a) { return '<tr class="click" data-id="' + esc(a.id) + '"><td><input type="checkbox" data-sel="' + esc(a.id) + '"' + (S.sel[a.id] ? ' checked' : '') + '></td><td class="nw">' + ref(a.id) + '</td><td><b>' + esc(nm(a)) + '</b>' + (a.name_ko && a.name_en ? '<div class="mut sm">' + esc(a.name_en) + '</div>' : '') + '</td><td>' + esc(GN[a.gender] || '-') + '</td><td>' + (a.age == null ? '-' : a.age) + '</td><td>' + esc(stateLabel(a.state)) + '</td><td>' + esc(a.job ? opt(QB.QMAP[30], a.job) : '-') + '</td><td>' + esc(a.edu ? opt(QB.QMAP[26], a.edu) : '-') + '</td><td>' + stBadge(a.status) + '</td><td class="nw">' + ymd(a.created_at) + '</td><td>' + (a.is_test ? '<span class="badge gray">테스트</span>' : '') + (a.delete_requested ? '<span class="badge bad">삭제요청</span>' : '') + ((a.withdrawn || []).length ? '<span class="badge warn">동의철회</span>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="11" class="mut">조건에 맞는 신청자가 없어요.</td></tr>') + '</tbody></table></div>';
}
function bindApps() {
  var m = $('.main');
  m.oninput = function (e) { var k = e.target.getAttribute('data-f'); if (!k || e.target.tagName === 'SELECT' || e.target.type === 'checkbox') return; S.f[k] = e.target.value; keepRedraw(e.target); };
  m.onchange = function (e) { var k = e.target.getAttribute('data-f'); if (k) { S.f[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; keepRedraw(); } var s = e.target.getAttribute('data-sel'); if (s) { e.target.checked ? S.sel[s] = 1 : delete S.sel[s]; var b = $('[data-ex]'); if (b) b.textContent = '선택 내보내기 (' + Object.keys(S.sel).length + ')'; } };
  m.onclick = function (e) {
    var t = e.target; if (t.getAttribute('data-sel')) { e.stopPropagation(); return; }
    if (t.getAttribute('data-clear')) { S.f = { q: '', gender: '', state: '', job: '', edu: '', status: '', age1: '', age2: '', test: false }; keepRedraw(); return; }
    if (t.getAttribute('data-r')) { loadAll(draw); return; } if (t.getAttribute('data-ex')) { exportModal(Object.keys(S.sel)); return; }
    var tr = t.closest && t.closest('tr[data-id]'); if (tr) location.hash = '#/apps/' + tr.getAttribute('data-id');
  };
}
function keepRedraw(el) { var id = el && el.getAttribute('data-f'), pos = el && el.selectionStart; draw(); if (id) { var n = $('[data-f="' + id + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } } }

/* ---------- 내보내기 ---------- */
function exportModal(ids) {
  if (!ids.length) { toast('먼저 내보낼 신청자를 체크해 주세요'); return; }
  var F = [['ref', '접수번호', 1], ['created_at', '접수일', 1], ['name_ko', '한글 이름', 0], ['gender', '성별', 1], ['age', '나이', 1], ['state', '지역', 1], ['status', '상태', 1], ['delete_after', '보관 만료일', 1], ['note', '운영자 메모', 0]];
  var m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = '<div class="mbox"><h3>선택한 ' + ids.length + '명 내보내기 (CSV)</h3><p class="sm mut">필요한 항목만 고르세요. 기본값은 연락처·생년월일·답변 전체를 <b>포함하지 않아요</b>.</p>' + F.map(function (f) { return '<label class="ck"><input type="checkbox" data-k="' + f[0] + '"' + (f[2] ? ' checked' : '') + '>' + f[1] + '</label>'; }).join('') +
    '<hr><label class="ck"><input type="checkbox" id="xc">이메일·전화번호 포함 (민감)</label><label class="ck"><input type="checkbox" id="xb">생년월일 포함 (민감)</label><div class="act" style="margin-top:14px;justify-content:flex-end"><button class="btn ghost" data-x="0">취소</button><button class="btn" data-x="1">CSV 만들기</button></div></div>';
  m.addEventListener('click', function (e) {
    var x = e.target.getAttribute && e.target.getAttribute('data-x'); if (x == null) return; if (x === '0') { m.remove(); return; }
    var fields = [].map.call(m.querySelectorAll('[data-k]:checked'), function (i) { return i.getAttribute('data-k'); });
    api({ action: 'export', ids: ids, fields: fields, contact: $('#xc', m).checked, birth: $('#xb', m).checked }).then(function (j) {
      if (!j.ok) { toast(errText(j)); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j.csv], { type: 'text/csv;charset=utf-8' })); a.download = 'miguk_export_' + S.today + '.csv'; document.body.appendChild(a); a.click(); a.remove(); m.remove(); toast(j.rows + '명 내보냈어요. 사용 후 파일을 삭제해 주세요');
    });
  });
  document.body.appendChild(m);
}

/* ---------- 신청자 상세 ---------- */
function appDetail(id) {
  root.innerHTML = shell('<p class="mut">불러오는 중…</p>', 'apps'); bind();
  api({ action: 'get', id: id }).then(function (j) {
    if (route().id !== id) return;
    if (!j.ok) { root.innerHTML = shell('<button class="back" data-b="1">← 목록으로</button><div class="card">' + esc(errText(j)) + '</div>', 'apps'); bind(); $('.main').onclick = function (e) { if (e.target.getAttribute('data-b')) location.hash = '#/apps'; }; return; }
    var a = j.app, ans = a.answers || {}, ar = answersHtml(ans), agreed = Array.isArray(ans[155]) ? ans[155] : [], wd = a.withdrawn || [], dl = daysLeft(a), q155 = QB.QMAP[155];
    var h = '<button class="back" data-b="1">← 목록으로</button><div class="hd"><div><h1>' + esc(nm(a)) + ' <span class="mut sm">' + ref(a.id) + '</span></h1><div class="mut">' + esc(a.name_en || '') + ' · ' + esc(GN[a.gender] || '-') + ' · ' + (a.age == null ? '-' : a.age + '세') + ' · ' + esc(stateLabel(a.state)) + '</div></div><div class="act"><a class="btn sm" href="#/match/' + esc(a.id) + '" style="text-decoration:none;display:inline-grid;align-items:center">추천 매칭 보기</a></div></div>' +
      '<div class="grid g2"><div class="card" id="ctl"><h2>진행 관리</h2><label>상태</label><select id="st">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (a.status === k ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select>' +
      '<label>운영자 메모 (내부용)</label><textarea id="nt" rows="4" maxlength="4000">' + esc(a.note || '') + '</textarea><div class="act" style="margin-top:10px"><button class="btn" id="sv">저장</button></div>' +
      '<hr style="border:0;border-top:1px solid var(--ln);margin:16px 0"><label class="ck"><input type="checkbox" id="ist"' + (a.is_test ? ' checked' : '') + '>테스트 데이터로 표시 (통계·매칭에서 제외)</label></div>' +
      '<div class="card"><h2>연락처 · 보관</h2><div class="qa"><div class="q">이메일</div><div class="a">' + esc(a.email || '-') + '</div></div><div class="qa"><div class="q">전화번호</div><div class="a">' + esc(a.phone || '-') + '</div></div><div class="qa"><div class="q">생년월일</div><div class="a">' + esc(ymd(a.birth_date)) + '</div></div><div class="qa"><div class="q">접수일</div><div class="a">' + ymd(a.created_at) + '</div></div><div class="qa"><div class="q">보관 만료일</div><div class="a">' + ymd(a.delete_after) + (dl == null ? '' : dl < 0 ? ' <span class="badge bad">만료됨</span>' : dl <= 30 ? ' <span class="badge warn">' + dl + '일 남음</span>' : ' <span class="mut sm">(' + dl + '일 남음)</span>') + '</div></div></div></div>' +
      '<div class="card"><h2>동의 상태</h2>' + (q155 ? q155.opts.map(function (o) { var on = agreed.indexOf(o.k) >= 0, w = wd.indexOf(o.k) >= 0; return '<div class="qa"><div class="q">' + esc(o.ko) + '</div><div class="a">' + (on ? (w ? '<span class="badge bad">철회됨</span>' : '<span class="badge ok">동의</span>') : '<span class="badge gray">동의 안 함</span>') + (on ? ' <label class="ck" style="display:inline-flex;margin:0 0 0 10px"><input type="checkbox" data-w="' + o.k + '"' + (w ? ' checked' : '') + '>철회 처리</label>' : '') + '</div></div>'; }).join('') : '') +
      '<div class="qa"><div class="q">개인정보 처리 동의서 · 약관</div><div class="a">' + ['151', '153', '154'].map(function (k) { var q = QB.QMAP[k]; return q && ans[k] ? '<div>' + esc(q.ko) + ': ' + esc(opt(q, ans[k])) + '</div>' : ''; }).join('') + '</div></div><p class="sm mut">철회를 체크하면 해당 정보는 매칭 계산에서 즉시 제외돼요. (필수 동의 철회 시 매칭 대상에서 완전히 제외)</p><label class="ck"><input type="checkbox" id="dr"' + (a.delete_requested ? ' checked' : '') + '>삭제 요청 접수됨 (매칭 제외 · 삭제 대기 목록에 표시)</label></div>' +
      '<div class="card"><div class="ch"><h2>설문 응답</h2><span class="mut sm">' + ar.done + '/' + ar.total + ' 문항 응답</span></div>' + ar.html + '</div>' +
      '<div class="card"><h2>이 사람의 매칭 짝</h2>' + (j.matches.length ? j.matches.map(function (m) { var o = m.a_id === a.id ? m.b_id : m.a_id, oa = S.apps.filter(function (x) { return x.id === o; })[0]; return '<div class="qa"><div class="q"><a href="#/apps/' + esc(o) + '">' + esc(oa ? nm(oa) : ref(o)) + '</a></div><div class="a">' + esc(PST[m.status] || m.status) + ' · 점수 ' + esc(m.score) + (m.forced ? ' <span class="badge warn">강제 등록</span>' : '') + '</div></div>'; }).join('') : '<p class="mut">아직 없어요.</p>') + '</div>' +
      '<div class="card"><h2>위험 구역</h2><p class="sm mut">삭제하면 신청서와 관련 매칭 기록이 모두 지워지고 되돌릴 수 없어요.</p><button class="btn bad" id="dl">이 신청자 영구 삭제</button></div>';
    root.innerHTML = shell(h, 'apps'); bind();
    var m = $('.main');
    function patch(p, msg) { return api({ action: 'update', id: a.id, patch: p }).then(function (r) { toast(r.ok ? msg : errText(r)); if (r.ok) loadAll(); return r; }); }
    m.onclick = function (e) {
      var t = e.target; if (t.getAttribute('data-b')) { location.hash = '#/apps'; return; }
      if (t.id === 'sv') patch({ status: $('#st').value, note: $('#nt').value }, '저장했어요');
      if (t.id === 'dl') confirmBox('이 신청자(' + nm(a) + ')와 관련 데이터를 영구 삭제합니다. 되돌릴 수 없어요.', function () { api({ action: 'delete', id: a.id, confirm: true }).then(function (r) { if (r.ok) { toast('삭제했어요'); loadAll(function () { location.hash = '#/apps'; }); } else toast(errText(r)); }); }, 'DELETE');
    };
    m.onchange = function (e) {
      var t = e.target;
      if (t.id === 'ist') patch({ is_test: t.checked }, t.checked ? '테스트로 표시' : '테스트 표시 해제');
      if (t.id === 'dr') patch({ delete_requested: t.checked }, t.checked ? '삭제 요청으로 표시' : '삭제 요청 해제');
      if (t.getAttribute('data-w')) { var w = [].map.call(m.querySelectorAll('[data-w]:checked'), function (i) { return i.getAttribute('data-w'); }); patch({ withdrawn: w }, '동의 상태를 저장했어요'); }
    };
  });
}

/* ---------- 매칭 ---------- */
function pickList() {
  return S.apps.filter(function (a) { return !a.is_test; }).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(nm(a) + ' (' + ref(a.id) + ', ' + (GN[a.gender] || '-') + ', ' + (a.age == null ? '-' : a.age) + ')') + '</option>'; }).join('');
}
function matchView(id) {
  var h = '<div class="hd"><h1>매칭</h1></div><div class="card"><div class="filters"><div class="wide"><label>신청자 선택</label><select id="mp"><option value="">선택하세요</option>' + pickList() + '</select></div><div><label>최소 응답 반영률</label><select id="mc"><option value="40">40% (기본)</option><option value="0">0% (모두)</option><option value="60">60%</option></select></div><div><button class="btn" id="mg" style="margin-top:20px">TOP 5 찾기</button></div></div><p class="sm mut" style="margin:10px 0 0">기존 신청자 사이트와 같은 매칭 알고리즘을 실제 신청 데이터에 적용해요. 가상 회원은 포함되지 않고, 동의하지 않은 선택 정보는 계산에서 빠져요. 최종 매칭은 운영자가 직접 승인해야 확정돼요.<br><b>응답 반영률</b>은 점수 계산에 쓰인 항목 중 두 사람이 모두 답한 항목의 비중이에요. 낮으면 점수가 적은 정보로 계산됐다는 뜻이에요.</p></div><div id="mr"></div>';
  setTimeout(function () {
    var sl = $('#mp'); if (!sl) return; if (id) { sl.value = id; runTop(id); }
    $('#mg').onclick = function () { if (sl.value) { history.replaceState(null, '', '#/match/' + sl.value); runTop(sl.value); } else toast('신청자를 선택해 주세요'); };
  }, 0);
  return h;
}
function runTop(id) {
  var box = $('#mr'); box.innerHTML = '<p class="mut">계산 중…</p>';
  api({ action: 'matchTop', id: id, n: 5, minConf: +$('#mc').value }).then(function (j) {
    if (!j.ok) { box.innerHTML = '<div class="note">' + esc(errText(j)) + (j.reason ? ' (' + esc(j.reason) + ')' : '') + '</div>'; return; }
    S.top = j; var me = j.me;
    var ex = Object.keys(j.excluded || {}).map(function (k) { var lab = k.indexOf('must:') === 0 ? '필수 조건(' + esc((QB.MATRIX.filter(function (m) { return m[0] === k.slice(5); })[0] || [0, k.slice(5)])[1]) + ') 불일치' : esc(j.whyKo[k] || k); return lab + ' ' + j.excluded[k] + '명'; });
    box.innerHTML = '<div class="card"><h2>' + esc(nm(me)) + ' 님의 추천 TOP ' + j.results.length + '</h2><p class="sm mut">비교 대상 ' + j.poolSize + '명 중 조건을 통과한 후보예요.' + (ex.length ? ' 제외 사유: ' + ex.join(', ') : '') + '</p></div>' +
      (j.results.length ? j.results.map(function (r, i) { return candCard(r, i, me); }).join('') : '<div class="card mut">조건에 맞는 후보가 아직 없어요. 신청자가 더 모이면 다시 확인해 주세요.</div>');
    box.onclick = function (e) { var b = e.target.closest('[data-pair]'); if (!b) return; var p = b.getAttribute('data-pair').split('|'), k = b.getAttribute('data-do'); if (k === 'view') pairDetail(p[0], p[1]); else setPair(p[0], p[1], k, false, function () { runTop(id); }); };
  });
}
function mustBadges(list, side) { return list.length ? list.map(function (m) { var lab = (QB.MATRIX.filter(function (x) { return x[0] === m.key; })[0] || [0, m.key])[1]; return '<span class="badge ' + (m.ok === true ? 'ok' : m.ok === false ? 'bad' : 'gray') + '">' + (m.ok === true ? '✔ ' : m.ok === false ? '✘ ' : '? ') + esc(lab) + (m.ok == null ? ' 미확인' : '') + '</span> '; }).join('') : '<span class="mut sm">필수 조건 없음</span>'; }
function candCard(r, i, me) {
  var p = r.person, pr = r.pair;
  return '<div class="card"><div class="cand"><div class="rk">' + (i + 1) + '</div><div><b style="font-size:1.05rem">' + esc(nm(p)) + '</b> <span class="mut sm">' + ref(p.id) + ' · ' + esc(GN[p.gender] || '-') + ' · ' + (p.age == null ? '-' : p.age) + '세 · ' + esc(stateLabel(p.state)) + '</span>' + (pr ? ' ' + '<span class="badge ok">' + esc(PST[pr.status] || pr.status) + '</span>' : '') +
    '<div class="sm" style="margin-top:6px">' + Object.keys(r.areas).filter(function (a) { return r.areas[a].s != null; }).map(function (a) { return '<span class="tag">' + esc(AREA[a] || a) + ' ' + Math.round(r.areas[a].s) + '</span>'; }).join('') + '</div>' +
    '<div class="sm" style="margin-top:4px"><span class="mut">나의 필수:</span> ' + mustBadges(r.musts.a) + '<br><span class="mut">상대 필수:</span> ' + mustBadges(r.musts.b) + '</div></div><div class="r"><div class="sc">' + Math.round(r.overall) + '</div><div class="mut sm">응답 반영률 ' + Math.round(r.conf) + '%</div></div>' +
    '<div class="act"><button class="btn ghost sm" data-do="view" data-pair="' + esc(me.id + '|' + p.id) + '">근거·비교 보기</button><button class="btn sm" data-do="candidate" data-pair="' + esc(me.id + '|' + p.id) + '">후보로 등록</button><button class="btn sm" data-do="approved" data-pair="' + esc(me.id + '|' + p.id) + '">최종 승인</button></div></div></div>';
}
function setPair(a, b, status, force, cb, note) {
  var go = function () { api({ action: 'matchSet', a: a, b: b, status: status, force: force || undefined, note: note }).then(function (j) { if (j.ok) { toast('저장했어요: ' + (PST[status] || status)); loadAll(); cb && cb(); } else if (j.error === 'not_eligible') confirmBox('조건에 맞지 않는 쌍이에요 (' + (j.why || '') + '). 그래도 운영자 판단으로 진행할까요?', function () { setPair(a, b, status, true, cb, note); }); else toast(errText(j)); }); };
  if (status === 'approved') confirmBox('이 두 사람의 매칭을 최종 승인합니다. 승인 기록(운영자·시각)이 남아요.', go); else go();
}
var CMP = { '성격': function (q) { return q.area === 'pers'; }, '가치관': function (q) { return q.area === 'values'; }, '경제': function (q) { return q.cons === 'fin'; }, '라이프스타일': function (q) { return q.area === 'life'; }, '결혼·미래': function (q) { return q.area === 'future'; } };
function cmpTable(p1, p2, fn) {
  var rows = QB.QS.filter(function (q) { return fn(q) && ['matrix', 'sim', 'drk', 'consents'].indexOf(q.type) < 0 && (p1.ans[q.id] != null || p2.ans[q.id] != null); });
  if (!rows.length) return '<p class="mut sm">비교할 응답이 없어요.</p>';
  function cell(p, q) { if (q.cons && !p.consents[q.cons]) return '<span class="badge gray">동의 안 함 · 제외</span>'; return fmt(q, p.ans[q.id], p.ans); }
  return '<div class="cmp h"><div>문항</div><div>' + esc(p1.name_ko || ref(p1.id)) + '</div><div>' + esc(p2.name_ko || ref(p2.id)) + '</div></div>' + rows.map(function (q) { return '<div class="cmp"><div>' + esc(q.ko) + '</div><div>' + cell(p1, q) + '</div><div>' + cell(p2, q) + '</div></div>'; }).join('');
}
function pairDetail(a, b) {
  var box = $('#mr') || $('.main'); var old = $('#pd'); if (old) old.remove();
  var d = document.createElement('div'); d.id = 'pd'; d.innerHTML = '<div class="card">근거를 불러오는 중…</div>'; box.insertBefore(d, box.firstChild);
  api({ action: 'matchPair', a: a, b: b }).then(function (j) {
    if (!j.ok) { d.innerHTML = '<div class="card note">' + esc(errText(j)) + '</div>'; return; }
    var p1 = j.people[0], p2 = j.people[1], ex = j.explain || {};
    var areaRows = Object.keys(j.areas).filter(function (k) { return j.areas[k].items.length; }).map(function (k) { var ar = j.areas[k]; return '<details><summary class="sec">' + esc(AREA[k] || k) + ' · ' + (ar.s == null ? '-' : Math.round(ar.s)) + '점 <span class="mut sm">(응답 반영 ' + (ar.cov == null ? '-' : Math.round(ar.cov)) + '%)</span></summary><div class="tw"><table><thead><tr><th>항목</th><th>' + esc(j.a.name_ko || 'A') + ' → ' + esc(j.b.name_ko || 'B') + '</th><th>' + esc(j.b.name_ko || 'B') + ' → ' + esc(j.a.name_ko || 'A') + '</th><th>비중</th></tr></thead><tbody>' + ar.items.map(function (it) { return '<tr><td>' + esc((it.topic || [])[0] || it.id) + '</td><td>' + (it.ab == null ? '<span class="mut">미확인</span>' : Math.round(it.ab)) + '</td><td>' + (it.ba == null ? '<span class="mut">미확인</span>' : Math.round(it.ba)) + '</td><td>' + esc(it.w) + '</td></tr>'; }).join('') + '</tbody></table></div></details>'; }).join('');
    function lst(arr) { return (arr || []).map(function (x) { return '<li>' + esc((x.topic || [])[0] || x.id) + ' <span class="mut sm">(' + Math.round(x.min) + ')</span></li>'; }).join('') || '<li class="mut">해당 없음</li>'; }
    d.innerHTML = '<div class="card" style="border-color:var(--p)"><div class="ch"><h2>' + esc(nm(j.a)) + ' × ' + esc(nm(j.b)) + '</h2><button class="back" data-cl="1" style="margin:0">닫기 ✕</button></div>' +
      '<div class="grid g3"><div><div class="sc">' + Math.round(j.overall) + '</div><div class="mut sm">종합 점수 · 응답 반영률 ' + Math.round(j.conf) + '%</div></div><div class="sm"><b>자격 확인</b><br>' + (j.elig.ok ? '<span class="badge ok">매칭 가능</span>' + (j.elig.unconfirmed.length ? '<div class="mut sm">미확인 항목 있음</div>' : '') : '<span class="badge bad">' + esc(j.elig.whyKo) + '</span>') + '</div><div class="sm"><b>필수 조건</b><br>' + esc(nm(j.a)) + ': ' + mustBadges(j.musts.a) + '<br>' + esc(nm(j.b)) + ': ' + mustBadges(j.musts.b) + '</div></div>' +
      '<h3 style="margin-top:16px">점수 근거 (양방향)</h3><p class="sm mut">한 사람이 다른 사람의 답에 얼마나 맞는지를 양쪽에서 각각 계산해요. 응답하지 않은 항목은 감점하지 않고 "미확인"으로 둬요.</p>' + areaRows +
      '<div class="grid g2" style="margin-top:12px"><div><h3>잘 맞는 부분</h3><ul class="sm">' + lst(ex.shared) + '</ul></div><div><h3>서로 보완되는 부분</h3><ul class="sm">' + lst(ex.complements) + '</ul></div></div>' +
      '<h3 style="margin-top:12px">항목별 비교</h3><p class="sm mut">경제 정보 등 동의하지 않은 선택 정보는 표시·계산에서 제외돼요.</p>' + Object.keys(CMP).map(function (k) { return '<details><summary class="sec">' + k + ' 비교</summary>' + cmpTable(p1, p2, CMP[k]) + '</details>'; }).join('') +
      '<div class="act" style="margin-top:14px"><button class="btn ghost sm" data-s="candidate">후보로 등록</button><button class="btn sm" data-s="approved">최종 승인</button><button class="btn ghost sm" data-s="rejected">제외</button></div></div>';
    d.onclick = function (e) { var t = e.target; if (t.getAttribute('data-cl')) d.remove(); var s = t.getAttribute('data-s'); if (s) setPair(a, b, s, false, function () { if (S.top && $('#mp')) runTop($('#mp').value); }); };
    d.scrollIntoView && d.scrollIntoView({ block: 'start' });
  });
}

/* ---------- 진행 현황 ---------- */
function pipeView() {
  var A = real(), by = {}; A.forEach(function (a) { (by[a.status] = by[a.status] || []).push(a); });
  var h = '<div class="hd"><h1>진행 현황</h1><button class="btn ghost sm" data-r="1">새로고침</button></div><div class="grid g3">' + STAGE.concat(['paused']).map(function (k) { var l = by[k] || []; return '<div class="card"><div class="ch"><h2>' + ST[k] + '</h2><span class="badge">' + l.length + '</span></div>' + (l.length ? l.slice(0, 30).map(function (a) { return '<div class="qa" style="grid-template-columns:1fr auto"><a href="#/apps/' + esc(a.id) + '">' + esc(nm(a)) + '</a><span class="mut sm">' + (GN[a.gender] || '') + ' ' + (a.age == null ? '' : a.age) + '</span></div>'; }).join('') + (l.length > 30 ? '<p class="mut sm">외 ' + (l.length - 30) + '명</p>' : '') : '<p class="mut sm">없음</p>') + '</div>'; }).join('') + '</div>';
  var byId = {}; S.apps.forEach(function (a) { byId[a.id] = a; });
  h += '<div class="card"><h2>매칭 짝 관리</h2>' + (S.matches.length ? '<div class="tw"><table><thead><tr><th>짝</th><th>점수</th><th>상태</th><th>승인</th><th></th></tr></thead><tbody>' + S.matches.map(function (m) { var x = byId[m.a_id], y = byId[m.b_id]; return '<tr><td>' + (x ? '<a href="#/apps/' + esc(x.id) + '">' + esc(nm(x)) + '</a>' : ref(m.a_id)) + ' × ' + (y ? '<a href="#/apps/' + esc(y.id) + '">' + esc(nm(y)) + '</a>' : ref(m.b_id)) + (m.forced ? ' <span class="badge warn">강제</span>' : '') + '</td><td>' + esc(Math.round(m.score)) + '</td><td><select data-ps="' + esc(m.a_id + '|' + m.b_id) + '" style="min-height:34px;padding:4px 8px">' + Object.keys(PST).map(function (k) { return '<option value="' + k + '"' + (m.status === k ? ' selected' : '') + '>' + PST[k] + '</option>'; }).join('') + '</select></td><td class="sm">' + (m.approved_by ? esc(m.approved_by) + '<br>' + ymd(m.approved_at) : '-') + '</td><td><button class="btn bad sm" data-pd="' + esc(m.id) + '">삭제</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="mut">아직 등록된 짝이 없어요. 매칭 메뉴에서 후보를 등록해 보세요.</p>') + '</div>';
  setTimeout(function () {
    var m = $('.main'); if (!m) return;
    m.onclick = function (e) { var t = e.target; if (t.getAttribute('data-r')) loadAll(draw); var d = t.getAttribute('data-pd'); if (d) confirmBox('이 짝 기록을 삭제할까요? (신청자 데이터는 지워지지 않아요)', function () { api({ action: 'matchDelete', id: d }).then(function (r) { toast(r.ok ? '삭제했어요' : errText(r)); loadAll(draw); }); }); };
    m.onchange = function (e) { var p = e.target.getAttribute('data-ps'); if (p) { var q = p.split('|'); setPair(q[0], q[1], e.target.value, false, function () { loadAll(draw); }); } };
  }, 0);
  return h;
}

/* ---------- 개인정보·보관 ---------- */
function privView() {
  var A = S.apps, exp = A.filter(function (a) { var d = daysLeft(a); return d != null && d < 0; }), soon = A.filter(function (a) { var d = daysLeft(a); return d != null && d >= 0 && d <= 30; }), dr = A.filter(function (a) { return a.delete_requested; }), wd = A.filter(function (a) { return (a.withdrawn || []).length; });
  function tb(l, extra) { return l.length ? '<div class="tw"><table><thead><tr><th>접수번호</th><th>이름</th><th>상태</th><th>보관 만료일</th>' + (extra ? '<th>' + extra[0] + '</th>' : '') + '</tr></thead><tbody>' + l.map(function (a) { return '<tr class="click" data-id="' + esc(a.id) + '"><td>' + ref(a.id) + '</td><td>' + esc(nm(a)) + '</td><td>' + stBadge(a.status) + '</td><td>' + ymd(a.delete_after) + ' <span class="mut sm">(' + (daysLeft(a) == null ? '-' : daysLeft(a) + '일') + ')</span></td>' + (extra ? '<td>' + extra[1](a) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' : '<p class="mut">없어요.</p>'; }
  setTimeout(function () {
    var m = $('.main'); if (!m) return;
    m.onclick = function (e) { var t = e.target, tr = t.closest && t.closest('tr[data-id]'); if (tr) location.hash = '#/apps/' + tr.getAttribute('data-id'); if (t.getAttribute('data-r')) loadAll(draw);
      if (t.id === 'pg') confirmBox('보관 기간이 지난 ' + exp.length + '명의 신청서를 영구 삭제합니다. 되돌릴 수 없어요.', function () { api({ action: 'purgeExpired', confirm: 'DELETE' }).then(function (r) { toast(r.ok ? r.deleted + '건 삭제했어요' : errText(r)); loadAll(draw); }); }, 'DELETE'); };
  }, 0);
  return '<div class="hd"><h1>개인정보·보관</h1><button class="btn ghost sm" data-r="1">새로고침</button></div><div class="grid g4"><div class="stat"><div class="l">보관 기간 만료</div><div class="n">' + exp.length + '</div></div><div class="stat"><div class="l">30일 내 만료</div><div class="n">' + soon.length + '</div></div><div class="stat"><div class="l">삭제 요청</div><div class="n">' + dr.length + '</div></div><div class="stat"><div class="l">동의 철회</div><div class="n">' + wd.length + '</div></div></div>' +
    '<div class="card" style="margin-top:16px"><div class="ch"><h2>삭제 예정 · 만료됨</h2><button class="btn bad sm" id="pg"' + (exp.length ? '' : ' disabled') + '>만료된 신청서 일괄 삭제</button></div>' + tb(exp) + '</div>' +
    '<div class="card"><h2>30일 내 만료 예정</h2>' + tb(soon) + '</div><div class="card"><h2>삭제 요청 처리</h2><p class="sm mut">요청이 접수되면 신청자 상세에서 "삭제 요청"을 체크해 매칭에서 빼고, 확인 후 영구 삭제해 주세요.</p>' + tb(dr) + '</div>' +
    '<div class="card"><h2>동의 철회 처리</h2><p class="sm mut">철회한 항목은 매칭 계산에서 자동으로 빠져요.</p>' + tb(wd, ['철회 항목', function (a) { return (a.withdrawn || []).map(function (k) { return '<span class="badge warn">' + esc(CONS[k] || k) + '</span> '; }).join(''); }]) + '</div>';
}

/* ---------- 활동 기록 ---------- */
function auditView() { return '<div class="hd"><h1>활동 기록</h1></div><div class="card tw" id="ad"><p class="mut">불러오는 중…</p></div><p class="sm mut">기록에는 이름·연락처·메모 내용이 남지 않고, 누가 언제 무엇을 했는지와 접수번호만 남아요.</p>'; }
function loadAudit() { api({ action: 'audit' }).then(function (j) { var b = $('#ad'); if (!b) return; if (!j.ok) { b.innerHTML = esc(errText(j)); return; } b.innerHTML = '<table><thead><tr><th>시각</th><th>운영자</th><th>작업</th><th>대상</th><th>비고</th></tr></thead><tbody>' + j.rows.map(function (r) { return '<tr><td class="nw">' + esc(String(r.at).replace('T', ' ').slice(0, 19)) + '</td><td>' + esc(r.actor) + '</td><td>' + esc(r.action) + '</td><td>' + esc(r.target ? String(r.target).replace(/-/g, '').slice(0, 8).toUpperCase() : '-') + '</td><td class="sm mut">' + esc(r.detail || '') + '</td></tr>'; }).join('') + '</tbody></table>'; }); }

/* ---------- 시작 ---------- */
var _draw = draw; draw = function () { _draw(); if (route().v === 'apps' && !route().id && S.me) bindApps(); };
function boot() {
  if (!tok()) { S.me = null; loginView(); return; }
  api({ action: 'me' }).then(function (j) { if (!j.ok) { setTok(null); loginView(); return; } S.me = j; loadAll(function () { draw(); }); });
}
window.addEventListener('hashchange', function () { if (S.me) draw(); });
boot();
})();
