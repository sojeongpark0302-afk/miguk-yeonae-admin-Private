/* 관리자 전용 API (하나의 주소 /api/admin 에서 action 으로 구분해요).
   모든 요청은 먼저 authenticate() 로 "로그인했고, 승인된 운영자인지"를 서버에서 확인합니다.
   확인에 실패하면 어떤 개인정보도 돌려주지 않아요. */
'use strict';
const C = require('./_lib/common');
require('../questions.js');   // 기존 신청자 사이트와 같은 질문지 (globalThis.QB)
require('../engine.js');      // 기존 매칭 알고리즘 (globalThis.EN)
const EN = globalThis.EN, QB = globalThis.QB;

const APP_STATUS = ['new', 'review', 'candidate', 'contacted', 'accepted', 'dating', 'closed', 'paused'];
const PAIR_STATUS = ['candidate', 'approved', 'contacted', 'accepted', 'dating', 'closed', 'rejected'];
const WITHDRAW = ['sens', 'fin', 'match'];
const WHY = { self: '본인', inactive: '비활성', consent: '필수 동의 없음', adult: '성인 확인 불가', paused: '교제 중(일시 중지)', gender: '성별 선호 불일치', blocked: '차단', history: '과거 이력', must: '필수·타협 불가 조건 불일치' };

const LIGHT = 'id,created_at,status,note,name_ko,name_en,gender,state,birth_date,delete_after,delete_requested,is_test,withdrawn';
const PERSON_COLS = 'id,status,name_ko,name_en,gender,state,birth_date,answers,withdrawn,delete_requested,is_test';
const DETAIL_COLS = 'id,created_at,delete_after,status,note,name_en,name_ko,email,phone,birth_date,gender,state,lang,answers,share,pna,withdrawn,delete_requested,is_test';

// DB 오류 요약: 상태 코드와 오류 종류만 알려 줘요 (개인정보 없음)
const dbErr = (r, error) => ({ ok: false, error: error || 'db_error', status: r && r.status || 0, code: (r && r.data && r.data.code) || null, msg: String((r && r.data && r.data.message) || '').slice(0, 160) });
const fail = (res, code, error) => C.send(res, code, { ok: false, error });

/* ---------- 매칭용 사람 객체 만들기 ---------- */
function isActive(r) { return !r.is_test && !r.delete_requested && !(r.withdrawn || []).includes('match') && !['paused', 'closed'].includes(r.status); }
function person(r) {
  const ans = Object.assign({}, r.answers || {}); ans[4] = r.birth_date || ans[4];
  const agreed = Array.isArray(ans[155]) ? ans[155] : [], consents = {};
  agreed.forEach(k => { if (!(r.withdrawn || []).includes(k)) consents[k] = true; });   // 동의 철회한 항목은 매칭에서 제외
  return { id: r.id, name: [r.name_ko, r.name_en], ans, consents, status: isActive(r) ? 'approved' : 'inactive', synthetic: false, _row: r };
}
function brief(p) { const r = p._row; return { id: r.id, name_ko: r.name_ko, name_en: r.name_en, gender: r.gender, state: r.state, age: C.ageOf(r.birth_date), status: r.status, active: p.status === 'approved' }; }
let lastDb = null;   // 가장 최근 DB 실패 정보 (오류 원인 표시용)
async function loadPeople() {
  const r = await C.restAll(`applications?select=${PERSON_COLS}&order=created_at.asc`, 100);
  if (!r.ok) { lastDb = r; return null; } return r.data.map(person);
}
function mustChecks(X, Y) {
  return EN.musts(X).map(k => ({ key: k, ok: EN.checkKey(X, Y, k) }));
}
function pairInfo(U, Cn, W) {
  const e = EN.elig(U, Cn, {}), res = EN.compat(U, Cn, W);
  return {
    elig: e.ok ? { ok: true, unconfirmed: e.unconfirmed || [] } : { ok: false, why: e.why, whyKo: WHY[e.why] || e.why, key: e.key || null, side: e.side || null },
    overall: res.overall, conf: res.conf,
    areas: Object.fromEntries(Object.entries(res.areas).map(([a, v]) => [a, { s: v.s, cov: v.cov, used: v.used, items: v.items }])),
    explain: EN.explain(U, Cn, res),
    musts: { a: mustChecks(U, Cn), b: mustChecks(Cn, U) },
  };
}
const answersOf = p => ({ id: p.id, name_ko: p._row.name_ko, name_en: p._row.name_en, ans: p.ans, consents: p.consents });

/* ---------- 응답 만들기 도우미 ---------- */
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // 엑셀 수식 주입 방지
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

const actions = {
  async me(ctx) { return { ok: true, email: ctx.email, statuses: APP_STATUS, pairStatuses: PAIR_STATUS }; },

  async list() {
    let r = await C.restAll(`applications?select=${LIGHT},job:answers->>30,edu:answers->>26&order=created_at.desc`);
    if (!r.ok) {   // JSON 경로 선택이 안 되는 환경이면, 답변을 서버에서만 읽어 필요한 값만 꺼내요
      const f = await C.restAll(`applications?select=${LIGHT},answers&order=created_at.desc`, 100);
      if (!f.ok) { const t = await C.rest(`applications?select=id&limit=1`); return dbErr(t.ok ? f : t); }
      r = { data: f.data.map(x => { const a = x.answers || {}; delete x.answers; x.job = a['30'] || null; x.edu = a['26'] || null; return x; }) };
    }
    const m = await C.restAll('matches?select=*&order=created_at.desc');   // matches 표가 아직 없으면(SQL 미실행) 빈 목록으로 두고 안내해요
    const rows = r.data.map(x => Object.assign(x, { age: C.ageOf(x.birth_date) }));
    return { ok: true, apps: rows, matches: m.ok ? m.data : [], matchesMissing: !m.ok, today: new Date().toISOString().slice(0, 10) };
  },

  async get(ctx, b) {
    if (!C.UUID.test(b.id || '')) return { ok: false, error: 'bad_id' };
    const r = await C.rest(`applications?select=${DETAIL_COLS}&id=eq.${b.id}`);
    if (!r.ok) return { ok: false, error: 'db_error' };
    const row = Array.isArray(r.data) && r.data[0]; if (!row) return { ok: false, error: 'not_found' };
    row.age = C.ageOf(row.birth_date);
    const m = await C.restAll(`matches?select=*&or=(a_id.eq.${b.id},b_id.eq.${b.id})&order=created_at.desc`);
    await C.audit(ctx.email, 'view', b.id, null);
    return { ok: true, app: row, matches: m.ok ? m.data : [] };
  },

  async update(ctx, b) {
    if (!C.UUID.test(b.id || '') || !b.patch || typeof b.patch !== 'object') return { ok: false, error: 'bad_request' };
    const p = {}, p0 = b.patch;
    if ('status' in p0) { if (!APP_STATUS.includes(p0.status)) return { ok: false, error: 'bad_status' }; p.status = p0.status; }
    if ('note' in p0) { if (typeof p0.note !== 'string' || p0.note.length > 4000) return { ok: false, error: 'bad_note' }; p.note = p0.note; }
    if ('withdrawn' in p0) { if (!Array.isArray(p0.withdrawn) || p0.withdrawn.some(x => !WITHDRAW.includes(x))) return { ok: false, error: 'bad_withdrawn' }; p.withdrawn = [...new Set(p0.withdrawn)]; }
    if ('delete_requested' in p0) { if (typeof p0.delete_requested !== 'boolean') return { ok: false, error: 'bad_flag' }; p.delete_requested = p0.delete_requested; }
    if ('is_test' in p0) { if (typeof p0.is_test !== 'boolean') return { ok: false, error: 'bad_flag' }; p.is_test = p0.is_test; }
    if (!Object.keys(p).length) return { ok: false, error: 'empty_patch' };
    const r = await C.rest(`applications?id=eq.${b.id}&select=id`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: p });
    if (!r.ok) return { ok: false, error: 'db_error' };
    if (!Array.isArray(r.data) || !r.data.length) return { ok: false, error: 'not_found' };
    await C.audit(ctx.email, 'update', b.id, 'fields: ' + Object.keys(p).join(','));   // 메모 내용 자체는 기록하지 않아요
    return { ok: true };
  },

  async delete(ctx, b) {
    if (!C.UUID.test(b.id || '') || b.confirm !== true) return { ok: false, error: 'bad_request' };
    const r = await C.rest(`applications?id=eq.${b.id}&select=id`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    if (!r.ok) return { ok: false, error: 'db_error' };
    if (!Array.isArray(r.data) || !r.data.length) return { ok: false, error: 'not_found' };
    await C.audit(ctx.email, 'delete', b.id, 'applicant and related matches deleted');
    return { ok: true };
  },

  async purgeExpired(ctx, b) {
    if (b.confirm !== 'DELETE') return { ok: false, error: 'bad_request' };
    const today = new Date().toISOString().slice(0, 10);
    const r = await C.rest(`applications?delete_after=lt.${today}&select=id`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    if (!r.ok) return { ok: false, error: 'db_error' };
    const n = Array.isArray(r.data) ? r.data.length : 0;
    await C.audit(ctx.email, 'purge_expired', null, `deleted ${n} rows with delete_after < ${today}`);
    return { ok: true, deleted: n };
  },

  async matchTop(ctx, b) {
    if (!C.UUID.test(b.id || '')) return { ok: false, error: 'bad_id' };
    const people = await loadPeople(); if (!people) return { ok: false, error: 'db_error' };
    const U = people.find(p => p.id === b.id); if (!U) return { ok: false, error: 'not_found' };
    if (U.status !== 'approved') return { ok: false, error: 'inactive', reason: U._row.is_test ? '테스트 데이터' : U._row.delete_requested ? '삭제 요청됨' : (U._row.withdrawn || []).includes('match') ? '필수 동의 철회' : '상태: ' + U._row.status };
    const pool = people.filter(p => p.id !== U.id && p.status === 'approved');
    const minConf = Math.max(0, Math.min(100, +b.minConf || 40)), W = EN.DEFAULT_W;
    const excluded = {}; pool.forEach(p => { const e = EN.elig(U, p, {}); if (!e.ok) { const k = e.why === 'must' ? 'must:' + e.key : e.why; excluded[k] = (excluded[k] || 0) + 1; } });
    const ranked = EN.rank(U, pool, {}, W, minConf).slice(0, Math.max(1, Math.min(10, +b.n || 5)));
    const mrows = await C.restAll(`matches?select=*&or=(a_id.eq.${U.id},b_id.eq.${U.id})`);
    const pairs = mrows.ok ? mrows.data : [];
    const out = ranked.map(x => Object.assign({ person: brief(x.C), pair: pairs.find(m => m.a_id === x.C.id || m.b_id === x.C.id) || null }, pairInfo(U, x.C, W)));
    await C.audit(ctx.email, 'match_top', U.id, `candidates ${out.length}`);
    return { ok: true, me: brief(U), results: out, excluded, poolSize: pool.length, minConf, people: [answersOf(U)].concat(ranked.map(x => answersOf(x.C))), whyKo: WHY };
  },

  async matchPair(ctx, b) {
    if (!C.UUID.test(b.a || '') || !C.UUID.test(b.b || '') || b.a === b.b) return { ok: false, error: 'bad_id' };
    const people = await loadPeople(); if (!people) return dbErr(lastDb);
    const A = people.find(p => p.id === b.a), B = people.find(p => p.id === b.b); if (!A || !B) return { ok: false, error: 'not_found' };
    // 비활성 상태여도 운영자가 볼 수 있게, 비교용으로만 활성 상태로 바꿔서 계산해요 (자격 여부는 elig 로 따로 표시)
    return Object.assign({ ok: true, a: brief(A), b: brief(B), people: [answersOf(A), answersOf(B)] }, pairInfo(A, B, EN.DEFAULT_W));
  },

  async matchSet(ctx, b) {
    if (!C.UUID.test(b.a || '') || !C.UUID.test(b.b || '') || b.a === b.b) return { ok: false, error: 'bad_id' };
    if (!PAIR_STATUS.includes(b.status)) return { ok: false, error: 'bad_status' };
    if (b.note != null && (typeof b.note !== 'string' || b.note.length > 2000)) return { ok: false, error: 'bad_note' };
    const [a, c] = [b.a, b.b].sort();
    const people = await loadPeople(); if (!people) return dbErr(lastDb);
    const A = people.find(p => p.id === a), B = people.find(p => p.id === c); if (!A || !B) return { ok: false, error: 'not_found' };
    const e = EN.elig(A, B, {}); let forced = false;
    if (!e.ok && ['candidate', 'approved'].includes(b.status)) {
      if (b.force !== true) return { ok: false, error: 'not_eligible', why: WHY[e.why] || e.why };   // 조건에 맞지 않으면 운영자가 "강제"로 선택해야만 가능
      forced = true;
    }
    const res = EN.compat(A, B, EN.DEFAULT_W);
    const row = { a_id: a, b_id: c, score: res.overall, status: b.status, forced, updated_at: new Date().toISOString() };
    if (b.note != null) row.note = b.note;
    if (b.status === 'approved') { row.approved_by = ctx.email; row.approved_at = new Date().toISOString(); }
    const ex = await C.rest(`matches?select=id&a_id=eq.${a}&b_id=eq.${c}`);
    let r;
    if (ex.ok && ex.data && ex.data[0]) r = await C.rest(`matches?id=eq.${ex.data[0].id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: row });
    else r = await C.rest('matches', { method: 'POST', headers: { Prefer: 'return=representation' }, body: Object.assign({ created_by: ctx.email }, row) });
    if (!r.ok) return dbErr(r);
    await C.audit(ctx.email, 'match_' + b.status, a + '|' + c, forced ? 'forced by operator' : null);
    return { ok: true, match: Array.isArray(r.data) ? r.data[0] : null };
  },

  async matchDelete(ctx, b) {
    if (!C.UUID.test(b.id || '')) return { ok: false, error: 'bad_id' };
    const r = await C.rest(`matches?id=eq.${b.id}&select=id`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    if (!r.ok) return { ok: false, error: 'db_error' };
    await C.audit(ctx.email, 'match_delete', b.id, null);
    return { ok: true };
  },

  async exportCsv(ctx, b) {
    const ids = Array.isArray(b.ids) ? b.ids.filter(x => C.UUID.test(x)).slice(0, 500) : [];
    if (!ids.length) return { ok: false, error: 'no_ids' };
    const F = { ref: '접수번호', created_at: '접수일', name_ko: '한글 이름', name_en: '영문 이름', gender: '성별', age: '나이', state: '지역', status: '상태', delete_after: '보관 만료일', note: '운영자 메모' };
    const fields = (Array.isArray(b.fields) ? b.fields : []).filter(k => F[k]);
    const extra = []; if (b.contact === true) extra.push('email', 'phone'); if (b.birth === true) extra.push('birth_date'); if (b.answers === true) extra.push('answers');
    if (!fields.length && !extra.length) return { ok: false, error: 'no_fields' };
    const r = await C.restAll(`applications?select=id,created_at,delete_after,status,note,name_ko,name_en,email,phone,birth_date,gender,state${b.answers === true ? ',answers' : ''}&id=in.(${ids.join(',')})&order=created_at.asc`, 100);
    if (!r.ok) return { ok: false, error: 'db_error' };
    const head = fields.map(k => F[k]).concat(extra.map(k => ({ email: '이메일', phone: '전화번호', birth_date: '생년월일', answers: '답변(JSON)' }[k])));
    const lines = [head.map(csvCell).join(',')];
    r.data.forEach(x => {
      const v = Object.assign({}, x, { ref: String(x.id).replace(/-/g, '').slice(0, 8).toUpperCase(), age: C.ageOf(x.birth_date) });
      lines.push(fields.concat(extra).map(k => csvCell(k === 'answers' ? JSON.stringify(x.answers) : v[k])).join(','));
    });
    await C.audit(ctx.email, 'export', null, `rows ${r.data.length}; fields ${fields.concat(extra).join(',')}`);
    return { ok: true, csv: '﻿' + lines.join('\r\n'), rows: r.data.length };
  },

  async audit() {
    const r = await C.rest('admin_audit?select=*&order=at.desc&limit=150');
    if (!r.ok) return { ok: false, error: 'db_error' };
    return { ok: true, rows: r.data || [] };
  },
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');
  const a = await C.authenticate(req);                      // ← 모든 요청에서 가장 먼저 실행되는 관리자 확인
  if (!a.ok) return fail(res, a.code, a.code === 403 ? 'forbidden' : a.code === 500 ? 'server_not_configured' : 'unauthorized');
  const b = C.readBody(req); if (!b || typeof b.action !== 'string' || !Object.prototype.hasOwnProperty.call(actions, b.action === 'export' ? 'exportCsv' : b.action)) return fail(res, 400, 'unknown_action');
  try {
    const out = await actions[b.action === 'export' ? 'exportCsv' : b.action]({ email: a.email }, b);
    return C.send(res, out.ok ? 200 : (out.error === 'not_found' ? 404 : out.error === 'db_error' || out.error === 'db_error_matches' ? 502 : 400), out);
  } catch (e) {
    console.error('admin_error', b.action, e && e.message);    // 개인정보는 기록하지 않고 action 이름과 오류 종류만 남겨요
    return fail(res, 500, 'server_error');
  }
};
