import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Ico } from '../lib/icons';
import { useAuth } from '../lib/auth';

export const ROUTES: [string, string, string][] = [
  ['inicio', 'Início', 'home'], ['atividades', 'Banco de atividades', 'run'], ['objetivos', 'Objetivos da BNCC', 'target'], ['diario', 'Planejamento diário', 'day'],
  ['semanal', 'Planejamento semanal', 'week'], ['mensal', 'Planejamento mensal', 'month'], ['relatorios', 'Relatórios e pareceres', 'doc'], ['calendario', 'Calendário', 'cal'],
  ['favoritos', 'Favoritos', 'star'], ['turmas', 'Cadastro de turmas', 'users'], ['config', 'Configurações', 'gear']
];
export const Logo = () => <svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00a6b5" /><stop offset=".55" stopColor="#7b61ff" /><stop offset="1" stopColor="#ff4d5e" /></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="14" fill="url(#lg)" /><circle cx="34" cy="13" r="6.5" fill="#ffc400" /><circle cx="19" cy="19" r="5" fill="#ffffff" /><path d="M12 36c4-1.5 6-5 9-9s6-4.5 10-1.5" fill="none" stroke="#7ed957" strokeWidth="4" strokeLinecap="round" /><circle cx="31" cy="30" r="4" fill="#ff4d5e" /></svg>;

export default function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false); const loc = useLocation(); const { user, signOut } = useAuth();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [loc.pathname]);
  const cur = ROUTES.find(r => '/' + r[0] === loc.pathname)?.[1] || '';
  return (
    <div className="app">
      <aside className={`side${open ? ' open' : ''}`} aria-label="Menu principal">
        <div className="brand"><Logo /><div><b>Movimento<br />na Infância</b><small>Educação Física · Educação Infantil</small></div></div>
        <nav className="nav">{ROUTES.map(([k, l, i]) => <NavLink key={k} to={'/' + k} aria-current={loc.pathname === '/' + k ? 'page' : 'false'}><Ico n={i} />{l}</NavLink>)}</nav>
        <div className="foot">{user?.email}<br /><button className="btn s" style={{ marginTop: 6 }} onClick={() => void signOut()}>Sair</button></div>
      </aside>
      <main className="main">
        <div className="mbar"><button className="btn" onClick={() => setOpen(o => !o)} aria-label="Abrir menu"><Ico n="menu" /></button><b style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{cur}</b></div>
        <div className="wrap"><div id="view" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>{children}</div></div>
      </main>
    </div>
  );
}
