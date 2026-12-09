/* 관리자 API 공통 도구. 이 파일은 서버에서만 실행돼요 (브라우저로 전달되지 않음).
   - SUPABASE_SECRET_KEY 는 여기서만 사용합니다.
   - 개인정보(이름, 연락처, 답변)는 절대 console.log 로 출력하지 않아요. */
'use strict';

const base = () => String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const secretKey = () => process.env.SUPABASE_SECRET_KEY || '';
const anonKey = () => process.env.SUPABASE_ANON_KEY || '';
// 허용된 운영자 이메일 목록 (Vercel 환경변수 ADMIN_EMAILS, 쉼표로 구분). 비어 있으면 아무도 로그인할 수 없어요.
const adminList = () => String(process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const isAdminEmail = e => !!e && adminList().includes(String(e).trim().toLowerCase());

function send(res, code, obj) { res.setHeader('Cache-Control', 'no-store'); res.status(code).json(obj); }

function svcHeaders(extra) {
  const k = secretKey(); const h = { apikey: k, 'Content-Type': 'application/json' };
  if (k.startsWith('eyJ')) h.Authorization = 'Bearer ' + k;     // 예전 방식 JWT 키일 때만
  return Object.assign(h, extra || {});
}

/* Supabase REST 호출 (Secret Key 사용) */
async function rest(path, opt) {
  opt = opt || {};
  const r = await fetch(base() + '/rest/v1/' + path, { method: opt.method || 'GET', headers: svcHeaders(opt.headers), body: opt.body == null ? undefined : JSON.stringify(opt.body) });
  let data = null; const t = await r.text(); if (t) { try { data = JSON.parse(t); } catch (e) { data = null; } }
  return { ok: r.ok, status: r.status, data, headers: r.headers };
}

/* 모든 행 가져오기 (Range 헤더로 나눠서) */
async function restAll(path, pageSize) {
  pageSize = pageSize || 500; const out = []; let from = 0;
  for (let i = 0; i < 40; i++) {
    const r = await rest(path, { headers: { Range: `${from}-${from + pageSize - 1}`, 'Range-Unit': 'items' } });
    if (!r.ok && r.status !== 206) return { ok: false, status: r.status, data: null };
    const rows = Array.isArray(r.data) ? r.data : [];
    out.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }
  return { ok: true, status: 200, data: out };
}

function readBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return null; } }
  return b && typeof b === 'object' ? b : null;
}

/* 로그인한 사용자가 승인된 운영자인지 서버에서 확인합니다.
   1) 토큰을 Supabase Auth 에 보내 실제 사용자 정보를 받아 오고 (위조 불가)
   2) 이메일이 ADMIN_EMAILS 에 있고, 이메일 인증이 끝난 계정인지 확인합니다. */
async function authenticate(req) {
  const h = String(req.headers['authorization'] || '');
  const m = /^Bearer\s+([A-Za-z0-9._-]{20,4000})$/.exec(h);
  if (!m) return { ok: false, code: 401 };
  if (!base() || !anonKey() || !adminList().length) return { ok: false, code: 500 };
  let r;
  try { r = await fetch(base() + '/auth/v1/user', { headers: { apikey: anonKey(), Authorization: 'Bearer ' + m[1] } }); }
  catch (e) { return { ok: false, code: 502 }; }
  if (!r.ok) return { ok: false, code: 401 };
  let u = null; try { u = await r.json(); } catch (e) { }
  if (!u || !u.email) return { ok: false, code: 401 };
  if (!(u.email_confirmed_at || u.confirmed_at)) return { ok: false, code: 403 };
  if (!isAdminEmail(u.email)) return { ok: false, code: 403 };
  return { ok: true, email: String(u.email).toLowerCase(), uid: u.id };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ageOf(iso, today) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); if (!m) return null;
  const n = today || new Date(); let a = n.getUTCFullYear() - +m[1];
  if (n.getUTCMonth() + 1 < +m[2] || (n.getUTCMonth() + 1 === +m[2] && n.getUTCDate() < +m[3])) a--;
  return a;
}

/* 감사 기록 (누가 언제 무엇을 했는지). 이름·연락처·답변 같은 개인정보는 넣지 않고 ID 만 기록해요. */
async function audit(email, action, target, detail) {
  try { await rest('admin_audit', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { admin_email: email, action, target: target || null, detail: detail ? String(detail).slice(0, 300) : null } }); } catch (e) { }
}

module.exports = { base, secretKey, anonKey, adminList, isAdminEmail, send, svcHeaders, rest, restAll, readBody, authenticate, UUID, ageOf, audit };
