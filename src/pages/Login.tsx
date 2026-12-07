import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { Logo } from '../components/Shell';

export default function Login() {
  const { signIn, signUp, reset } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in'); const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    const err = mode === 'in' ? await signIn(email.trim(), pw) : await signUp(email.trim(), pw);
    setBusy(false);
    if (err === 'CONFIRM') setMsg('Conta criada. Confirme o e-mail enviado para entrar.'); else if (err) setMsg(err);
  }
  return (
    <div className="wrap" style={{ maxWidth: 420, margin: '8vh auto' }}>
      <form className="card" onSubmit={submit}>
        <div className="brand" style={{ marginBottom: 12 }}><Logo /><div><b>Movimento na Infância</b><small>Educação Física · Educação Infantil</small></div></div>
        <h1 style={{ fontSize: '1.3rem' }}>{mode === 'in' ? 'Entrar' : 'Criar conta'}</h1>
        <div className="fld"><label htmlFor="em">E-mail</label><input id="em" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="fld"><label htmlFor="pw">Senha</label><input id="pw" type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} /></div>
        {msg && <p role="alert" className="hint" style={{ color: 'var(--coral)' }}>{msg}</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn p" disabled={busy}>{mode === 'in' ? 'Entrar' : 'Criar conta'}</button>
          <button type="button" className="btn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>{mode === 'in' ? 'Criar conta' : 'Já tenho conta'}</button>
          {mode === 'in' && <button type="button" className="btn s" onClick={async () => { if (!email) { setMsg('Informe o e-mail para recuperar a senha.'); return; } const e = await reset(email.trim()); setMsg(e || 'Enviamos um e-mail para redefinir a senha.'); }}>Esqueci a senha</button>}
        </div>
      </form>
    </div>
  );
}
