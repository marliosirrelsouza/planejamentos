import { useStore } from '../lib/store';
import { useUI } from '../lib/ui';
import { useDocEditor } from '../lib/editor';
import { activitiesFor, actOf, snapOf, tnome, turmaFaixas, turmaOf } from '../lib/domain';
import { CAMPOS, MESES, NIVEIS, campoName } from '../lib/constants';
import { norm, uid } from '../lib/utils';
import { Btn, Opts, TurmaOpts } from '../components/common';
import { ActSelect, ChipAct } from '../components/ActSelect';
import { EdTop, PlanList } from '../components/PlanList';
import { weeksOf } from '../lib/weeks';
import type { Mensal as TMensal, Atividade, PeriodoMensal } from '../lib/types';

export { weeksOf };

const PER: [PeriodoMensal, string][] = [['mes', 'Mês inteiro'], ['q1', '1ª quinzena (01 a 15)'], ['q2', '2ª quinzena (16 ao fim)']];

export default function Mensal() {
  const { db } = useStore(); const { toast } = useUI(); const ed = useDocEditor<TMensal>('mensal');
  const mTurmas = (p: TMensal) => (p.turmaIds && p.turmaIds.length > 1 ? p.turmaIds.map(i => turmaOf(db, i)?.nome).filter(Boolean).join(' e ') : tnome(db, p));

  const novo = () => {
    const n = new Date(); const t = db.turmas[0]; const mes = n.getMonth() + 1, ano = n.getFullYear();
    ed.open({ id: uid(), tipo: 'mensal', turmaId: t?.id || '', mes, ano, periodo: 'mes', projeto: db.config.projeto, eixo: db.config.eixo, professor: db.config.professor,
      campos: [], objetivosPrincipais: [], observacoes: '', semanas: weeksOf(mes, ano, 'mes') }, false);
  };

  if (!ed.d) {
    return <PlanList<TMensal> kind="mensal" title="Planejamento mensal" sub="Mensal ou quinzenal, com distribuição sugerida pelas semanas." ed={ed} onNew={novo}
      l1={p => `${PER.find(x => x[0] === p.periodo)?.[1].split(' (')[0] || 'Mês'} · ${MESES[p.mes - 1]} de ${p.ano}`}
      l2={p => `${mTurmas(p)}${p.projeto ? ' · ' + p.projeto : ''} · ${p.semanas.reduce((n, s) => n + s.atividades.length, 0)} proposta(s)`} sortKey="ano" />;
  }
  const d = ed.d; const fx = turmaFaixas(db, d.turmaId);
  const objs = db.objetivos.filter(o => fx.includes(o.faixa) && (!d.campos.length || d.campos.includes(o.campo))).slice(0, 80);
  const mats = [...new Set(d.semanas.flatMap(s => s.atividades.flatMap(a => a.materiais || [])))];

  /** Mês, ano ou período mudou: recria as semanas redistribuindo proporcionalmente as propostas já escolhidas. */
  const per = (mes: number, ano: number, periodo: PeriodoMensal) => ed.patch(x => {
    x.mes = mes; x.ano = ano || x.ano; x.periodo = periodo;
    const old = x.semanas.flatMap(s => s.atividades); const w = weeksOf(x.mes, x.ano, x.periodo);
    if (old.length) old.forEach((a, k) => w[Math.min(w.length - 1, Math.floor(k * w.length / old.length))].atividades.push(a));
    x.semanas = w;
  });
  const add = (i: number, a: Atividade) => { const s = snapOf(db, a); if (s) ed.patch(x => { x.semanas[i].atividades.push(s); }); };
  const rm = (i: number, j: number) => ed.patch(x => { x.semanas[i].atividades.splice(j, 1); });
  const toggle = (l: string[], v: string, on: boolean) => { if (on) l.push(v); else { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); } };

  const suggest = () => {
    if (!d.turmaId) { toast('Escolha a turma primeiro.'); return; }
    let pool = activitiesFor(db, d.turmaId);
    if (d.objetivosPrincipais.length) { const l = pool.filter(a => (a.objetivos || []).some(i => d.objetivosPrincipais.includes(i))); if (l.length >= 2) pool = l; }
    else if (d.campos.length) { const l = pool.filter(a => d.campos.includes(a.campo)); if (l.length >= 2) pool = l; }
    if (!pool.length) { toast('Não há atividades para esta turma. Cadastre atividades no banco.'); return; }
    const nv = (a: Atividade) => Math.max(0, NIVEIS.indexOf(a.nivel)); const W = d.semanas.length;
    ed.patch(x => {
      const used = new Set<string>(); let prev: Atividade | null = null;
      x.semanas.forEach(s => { s.atividades = []; });
      const perW = Math.min(3, Math.max(1, Math.ceil(pool.length / W)));
      x.semanas.forEach((s, wi) => {
        const target = Math.min(2, Math.floor(wi * 3 / W));
        for (let k = 0; k < perW; k++) {
          let best: Atividade | null = null, bs = -1e9;
          pool.forEach((a, idx) => {
            let sc = -Math.abs(nv(a) - target) * 1.5; if (used.has(a.id)) sc -= 20;
            if (prev && a.habilidade && norm(prev.habilidade) === norm(a.habilidade)) sc -= 3;
            if (s.atividades.some(y => { const o = actOf(db, y.atividadeId); return o && (o.categorias || []).some(c => (a.categorias || []).includes(c)); })) sc -= 1.5;
            sc += ((idx * 5 + wi * 3 + k) % 7) / 10; if (sc > bs) { bs = sc; best = a; }
          });
          if (best) { s.atividades.push(snapOf(db, best)!); used.add((best as Atividade).id); prev = best; }
        }
      });
    });
    toast('Distribuição sugerida. Ajuste as semanas como preferir.');
  };

  return (<>
    <EdTop kind="mensal" ed={ed} title={ed.saved ? 'Editar planejamento mensal' : 'Novo planejamento mensal'} sub="Projeto, objetivos, campos de experiência e propostas semana a semana." />
    <section className="card"><div className="form">
      <div className="fld"><label htmlFor="m_m">Mês</label><select id="m_m" value={d.mes} onChange={e => per(+e.target.value, d.ano, d.periodo)}><Opts items={MESES.map((m, i) => [i + 1, m] as [number, string])} /></select></div>
      <div className="fld"><label htmlFor="m_a">Ano</label><input type="number" id="m_a" value={d.ano} min={2000} max={2100} onChange={e => per(d.mes, +e.target.value, d.periodo)} /></div>
      <div className="fld"><label htmlFor="m_p">Período</label><select id="m_p" value={d.periodo} onChange={e => per(d.mes, d.ano, e.target.value as PeriodoMensal)}><Opts items={PER} /></select></div>
      <div className="fld"><label htmlFor="m_t">Turma <span className="req">*</span></label><select id="m_t" value={d.turmaId} onChange={e => ed.patch(x => { x.turmaId = e.target.value; x.objetivosPrincipais = []; })}><TurmaOpts db={db} empty="Escolha" /></select></div>
      <div className="fld"><label htmlFor="m_pj">Projeto ou tema do período</label><input type="text" id="m_pj" value={d.projeto} onChange={e => ed.patch(x => { x.projeto = e.target.value; })} /></div>
      <div className="fld"><label htmlFor="m_pr">Professor(a)</label><input type="text" id="m_pr" value={d.professor} onChange={e => ed.patch(x => { x.professor = e.target.value; })} /></div>
      <div className="fld full"><label>Campos de Experiência (opcional, restringe as sugestões)</label><div className="chips">{Object.entries(CAMPOS).map(([k, v]) => (
        <label className="chip btnlike" key={k}><input type="checkbox" checked={d.campos.includes(k)} onChange={e => ed.patch(x => toggle(x.campos, k, e.target.checked))} /> {v}</label>))}</div></div>
      <div className="fld full"><label>Objetivos principais ({d.objetivosPrincipais.length} escolhido(s))</label><div className="list" style={{ maxHeight: 200, overflow: 'auto' }}>{objs.length ? objs.map(o => (
        <label className="item" style={{ cursor: 'pointer' }} key={o.id}><span className="m"><small>{o.codigo || 'sem código'} · {o.faixa} · {CAMPOS[o.campo]}</small>{o.descricao}</span>
          <input type="checkbox" checked={d.objetivosPrincipais.includes(o.id)} onChange={e => ed.patch(x => toggle(x.objetivosPrincipais, o.id, e.target.checked))} /></label>
      )) : <div className="hint">Escolha a turma para ver os objetivos.</div>}</div></div>
      <div className="fld full"><label htmlFor="m_ob">Observações gerais</label><textarea id="m_ob" value={d.observacoes} onChange={e => ed.patch(x => { x.observacoes = e.target.value; })} /></div></div>
      <div className="row" style={{ marginTop: 12 }}><Btn icon="wand" cls="p" onClick={suggest}>Sugerir distribuição ao longo das semanas</Btn>
        <span className="hint">Segue a progressão da complexidade (do mais simples ao mais desafiador) e alterna habilidades.</span></div></section>
    {d.semanas.map((s, i) => (
      <section className="card" key={i}><h2>{s.rotulo}</h2>
        <div className="chips" style={{ margin: '10px 0' }}>{s.atividades.length ? s.atividades.map((a, j) => <ChipAct key={j} s={a} onRemove={() => rm(i, j)} />) : <span className="hint">Nenhuma proposta nesta semana</span>}</div>
        <ActSelect id={'ma' + i} tid={d.turmaId} objIds={d.objetivosPrincipais} onPick={a => add(i, a)} /></section>
    ))}
    <section className="card"><h2>Visão do {d.periodo === 'mes' ? 'mês' : 'período'}</h2><div className="scroll"><table className="t"><tbody>
      <tr><th>Semana</th><th>Propostas</th><th>Campos</th></tr>
      {d.semanas.map((s, i) => <tr key={i}><td>{s.rotulo}</td><td>{s.atividades.map(a => a.nome).join(', ') || '—'}</td><td>{[...new Set(s.atividades.map(a => campoName(a.campo)))].join(', ') || '—'}</td></tr>)}</tbody></table></div>
      <p className="hint" style={{ marginTop: 8 }}><b>Materiais do período:</b> {mats.join(', ') || '—'}</p></section>
  </>);
}
