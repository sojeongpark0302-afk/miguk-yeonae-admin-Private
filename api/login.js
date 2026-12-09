/* 관리자 로그인. 승인된 운영자 이메일만 Supabase Auth 로 비밀번호 확인을 시도해요.
   - 회원가입 기능은 없습니다. 운영자 계정은 Supabase 대시보드에서 직접 만들어요.
   - 실패 이유는 항상 같은 메시지로 돌려줘서, 어떤 이메일이 운영자인지 알아낼 수 없어요. */
'use strict';
const { base, anonKey, send, readBody, isAdminEmail, adminList } = require('./_lib/common');

const tries = new Map();   // 같은 접속지에서 10분에 10번까지만 (서버 인스턴스 단위의 간단한 제한)
function limited(ip) {
  const now = Date.now(), arr = (tries.get(ip) || []).filter(t => now - t < 600000);
  arr.push(now); tries.set(ip, arr); if (tries.size > 500) tries.clear();
  return arr.length > 10;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'method_not_allowed' });
  if (!base() || !anonKey() || !adminList().length) return send(res, 500, { ok: false, error: 'server_not_configured' });
  const ip = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim();
  if (limited(ip)) return send(res, 429, { ok: false, error: 'too_many_attempts' });
  const b = readBody(req); const email = b && typeof b.email === 'string' ? b.email.trim().toLowerCase().slice(0, 200) : '', password = b && typeof b.password === 'string' ? b.password.slice(0, 200) : '';
  const bad = () => send(res, 401, { ok: false, error: 'invalid_credentials' });
  if (!email || !password) return bad();
  if (!isAdminEmail(email)) { await new Promise(r => setTimeout(r, 400)); return bad(); }
  try {
    const r = await fetch(base() + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: anonKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!r.ok) return bad();
    const j = await r.json();
    if (!j || !j.access_token || !j.user || !isAdminEmail(j.user.email) || !(j.user.email_confirmed_at || j.user.confirmed_at)) return bad();
    return send(res, 200, { ok: true, access_token: j.access_token, expires_in: j.expires_in || 3600, email: String(j.user.email).toLowerCase() });
  } catch (e) { return send(res, 502, { ok: false, error: 'auth_unavailable' }); }
};
