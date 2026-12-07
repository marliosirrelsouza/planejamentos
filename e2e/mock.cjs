// Supabase simulado em memória (PostgREST + auth mínimos) para testes de interface.
const U = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'prof@teste.com', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const sess = () => ({ access_token: 'x.y.z', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r', user: U });
module.exports = function install(page, base) {
  const T = {}; const tb = n => (T[n] ||= []);
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  const log = []; 
  page.route(base + '/**', async route => {
    const req = route.request(), url = new URL(req.url()), m = req.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const json = (status, body, extra = {}) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) });
    if (url.pathname.startsWith('/auth/v1')) {
      if (url.pathname.endsWith('/token') || url.pathname.endsWith('/signup')) return json(200, sess());
      if (url.pathname.endsWith('/user')) return json(200, U);
      return json(200, {});
    }
    const mm = url.pathname.match(/^\/rest\/v1\/(\w+)/); if (!mm) return json(404, {});
    const name = mm[1], rows = tb(name);
    const filt = r => [...url.searchParams].every(([k, v]) => { const e = v.match(/^eq\.(.*)$/); return e ? String(r[k]) === e[1] : true; });
    log.push(m + ' ' + name);
    if (m === 'GET') {
      let out = rows.filter(filt); const o = url.searchParams.get('order');
      if (o) { const [k, d] = o.split('.'); out = [...out].sort((a, b) => (String(a[k] ?? '') < String(b[k] ?? '') ? -1 : 1) * (d === 'desc' ? -1 : 1)); }
      const sel = url.searchParams.get('select');
      if (sel && sel !== '*') out = out.map(r => Object.fromEntries(sel.split(',').map(c => [c, r[c]])));
      if ((req.headers()['accept'] || '').includes('pgrst.object')) return out.length ? json(200, out[0]) : json(406, { code: 'PGRST116', message: 'no rows', details: '', hint: '' });
      return json(200, out);
    }
    if (m === 'POST') {
      const body = JSON.parse(req.postData() || '[]'); const list = Array.isArray(body) ? body : [body]; const up = (req.headers()['prefer'] || '').includes('merge-duplicates');
      for (const r of list) {
        const key = name === 'config' ? ['user_id'] : name === 'favoritos' ? ['user_id', 'atividade_id'] : ['id'];
        const i = rows.findIndex(x => key.every(k => x[k] === r[k]));
        const full = { created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...r };
        if (i >= 0) { if (!up) return json(409, { code: '23505', message: 'duplicate' }); rows[i] = { ...rows[i], ...full }; } else rows.push(full);
      }
      return route.fulfill({ status: 201, headers: cors, body: '' });
    }
    if (m === 'PATCH') { const b = JSON.parse(req.postData() || '{}'); rows.filter(filt).forEach(r => Object.assign(r, b)); return route.fulfill({ status: 204, headers: cors }); }
    if (m === 'DELETE') { for (let i = rows.length - 1; i >= 0; i--) if (filt(rows[i])) { if (name === 'atividades') { const f = tb('favoritos'); for (let j = f.length - 1; j >= 0; j--) if (f[j].atividade_id === rows[i].id) f.splice(j, 1); } rows.splice(i, 1); } return route.fulfill({ status: 204, headers: cors }); }
    return json(405, {});
  });
  return { T, log };
};
