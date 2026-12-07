import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Ico } from '../lib/icons';
import { useAuth } from '../lib/auth';

export const ROUTES: [string, string, string][] = [
  ['inicio', 'Início', 'home'], ['atividades', 'Banco de atividades', 'run'], ['objetivos', 'Objetivos da BNCC', 'target'], ['diario', 'Planejamento diário', 'day'],
  ['semanal', 'Planejamento semanal', 'week'], ['mensal', 'Planejamento mensal', 'month'], ['relatorios', 'Relatórios e pareceres', 'doc'], ['calendario', 'Calendário', 'cal'],
  ['favoritos', 'Favoritos', 'star'], ['turmas', 'Cadastro de turmas', 'users'], ['config', 'Configurações', 'gear']
];
export const Logo = () => <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="var(--sun-soft)" /><circle cx="26" cy="11" r="4.5" fill="var(--coral)" /><path d="M8 29c4-1 6-5 9-9s6-4 9-1" fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" /><circle cx="12" cy="14" r="3" fill="var(--leaf)" /></svg>;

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
