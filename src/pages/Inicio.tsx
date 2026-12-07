import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { Ico } from '../lib/icons';
import { Btn, Empty } from '../components/common';
import { MESES } from '../lib/constants';
import { br } from '../lib/utils';
import { tnome, actOf } from '../lib/domain';
import { openEditorNav } from '../lib/editor';
import { newDiario } from '../lib/factories';
import type { DocKind, Plano } from '../lib/types';

export default function Inicio() {
  const { db } = useStore(); const nav = useNavigate();
  const plans = ([...db.planejamentos.map(p => ({ p, k: 'diario' as DocKind })), ...db.semanais.map(p => ({ p, k: 'semanal' as DocKind })), ...db.mensais.map(p => ({ p, k: 'mensal' as DocKind }))])
    .sort((a, b) => String(b.p.atualizadoEm).localeCompare(String(a.p.atualizadoEm)));
  const favs = db.favoritos.map(i => actOf(db, i)).filter(Boolean).slice(0, 5);
  const lab = (p: Plano) => p.tipo === 'diario' ? `Diário · ${br(p.data)}` : p.tipo === 'semanal' ? `Semanal · ${br(p.inicio)}` : `${p.periodo === 'mes' ? 'Mensal' : 'Quinzenal'} · ${MESES[(p.mes || 1) - 1]}/${p.ano}`;
  const stat = (n: number, l: string, c: string, ic: string) => <div className="card stat"><div className="ic" style={{ background: `var(--${c}-soft)`, color: `var(--${c === 'sun' ? 'ink' : c})` }}><Ico n={ic} /></div><div><b>{n}</b><span>{l}</span></div></div>;
  return (<>
    <section className="hero"><div className="in"><h1>Olá, professor(a)!</h1><p style={{ margin: '6px 0 14px' }}>Planeje as vivências de movimento das crianças, consulte objetivos e gere documentos em PDF e Word.</p>
      <div className="row"><Btn icon="plus" cls="p" onClick={() => openEditorNav(nav, 'diario', newDiario(db), false)}>Criar planejamento</Btn><Btn icon="search" onClick={() => nav('/atividades')}>Consultar atividades</Btn><Btn icon="doc" onClick={() => nav('/relatorios')}>Gerar relatório</Btn></div></div>
      <svg className="art" viewBox="0 0 170 120" aria-hidden="true"><circle cx="130" cy="40" r="26" fill="var(--sun)" /><circle cx="60" cy="86" r="22" fill="var(--coral)" opacity=".85" /><path d="M10 100c30-8 50-40 90-34" fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" /><circle cx="96" cy="100" r="9" fill="var(--leaf)" /></svg></section>
    <div className="grid g4">{stat(db.atividades.length, 'atividades cadastradas', 'primary', 'run')}{stat(db.objetivos.length, 'objetivos', 'sky', 'target')}{stat(plans.length, 'planejamentos', 'leaf', 'day')}{stat(db.relatorios.length, 'relatórios', 'coral', 'doc')}</div>
    <div className="grid g2">
      <section className="card"><h2>Últimos planejamentos</h2><div className="list" style={{ marginTop: 10 }}>
        {plans.length ? plans.slice(0, 6).map(({ p, k }) => <div className="item" key={p.id}><div className="m"><b>{lab(p)}</b><small>{tnome(db, p)}{'tema' in p && p.tema ? ' · ' + p.tema : ''}</small></div><Btn cls="s" onClick={() => openEditorNav(nav, k, p, true)}>Abrir</Btn></div>) : <Empty>Nenhum planejamento ainda. Crie o primeiro em “Criar planejamento”.</Empty>}</div></section>
      <section className="card"><h2>Atividades favoritas</h2><div className="list" style={{ marginTop: 10 }}>
        {favs.length ? favs.map(a => a && <div className="item" key={a.id}><div className="m"><b>{a.nome}</b><small>{a.faixas.join(' · ')} · {a.tempo || '?'} min</small></div><Btn cls="s" onClick={() => nav('/atividades', { state: { view: a.id } })}>Ver</Btn></div>) : <Empty>Toque na estrela de uma atividade para guardá-la aqui.</Empty>}</div></section>
    </div>
    <section className="card flat"><h2>Atalhos</h2><div className="row" style={{ marginTop: 10 }}>
      <Btn icon="week" onClick={() => nav('/semanal')}>Planejamento semanal</Btn><Btn icon="month" onClick={() => nav('/mensal')}>Planejamento mensal</Btn><Btn icon="cal" onClick={() => nav('/calendario')}>Calendário</Btn><Btn icon="target" onClick={() => nav('/objetivos')}>Objetivos da BNCC</Btn></div></section>
  </>);
}
