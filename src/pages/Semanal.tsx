import { useStore } from '../lib/store';
import { useUI } from '../lib/ui';
import { useDocEditor } from '../lib/editor';
import { activitiesFor, actOf, snapOf, tnome, turmaFaixas } from '../lib/domain';
import { DIAS } from '../lib/constants';
import { addDays, br, mondayOf, norm, parse, today, uid } from '../lib/utils';
import { Ico } from '../lib/icons';
import { Btn, Opts, TurmaOpts } from '../components/common';
import { ActSelect, ChipAct } from '../components/ActSelect';
import { EdTop, PlanList } from '../components/PlanList';
import type { DB, Semanal as TSemanal, Atividade } from '../lib/types';

const keyOf = (a: { atividadeId: string | null; nome: string }) => a.atividadeId ?? a.nome;

/** Atividades usadas nas duas semanas anteriores (semanal e diário) da mesma turma: chave -> data. */
function recentUse(db: DB, d: TSemanal): Map<string, string> {
  const from = addDays(d.inicio, -14), m = new Map<string, string>();
  db.semanais.filter(s => s.turmaId === d.turmaId && s.id !== d.id && s.inicio >= from && s.inicio < d.inicio).forEach(s => s.dias.forEach(x => x.atividades.forEach(a => m.set(keyOf(a), s.inicio))));
  db.planejamentos.filter(p => p.turmaId === d.turmaId && p.data >= from && p.data < d.inicio).forEach(p => p.atividades.forEach(a => m.set(keyOf(a), p.data)));
  return m;
}

export default function Semanal() {
  const { db } = useStore(); const { toast } = useUI(); const ed = useDocEditor<TSemanal>('semanal');

  const novo = () => {
    const t = db.turmas[0]; const ini = mondayOf(today());
    ed.open({ id: uid(), tipo: 'semanal', turmaId: t?.id || '', inicio: ini, tema: '', observacoes: '', dias: [0, 1, 2, 3, 4].map(i => ({ data: addDays(ini, i), objetivoId: '', atividades: [], obs: '' })) }, false);
  };

  if (!ed.d) {
    return <PlanList<TSemanal> kind="semanal" title="Planejamento semanal" sub="Distribua as vivências pelos dias da semana, variando as experiências." ed={ed} onNew={novo}
      l1={p => `Semana de ${br(p.inicio)} a ${br(addDays(p.inicio, 4))}`}
      l2={p => `${tnome(db, p)}${p.tema ? ' · ' + p.tema : ''} · ${p.dias.reduce((n, x) => n + x.atividades.length, 0)} proposta(s)`} sortKey="inicio" />;
  }
  const d = ed.d; const fx = turmaFaixas(db, d.turmaId); const rec = recentUse(db, d);
  const cnt: Record<string, number> = {}; d.dias.forEach(x => x.atividades.forEach(a => { const k = keyOf(a); cnt[k] = (cnt[k] || 0) + 1; }));
  const objsT = db.objetivos.filter(o => fx.includes(o.faixa));

  const setWeek = (ini: string) => ed.patch(x => { x.inicio = ini; x.dias.forEach((y, i) => { y.data = addDays(ini, i); }); });
  const turmaChg = (v: string) => ed.patch(x => { x.turmaId = v; x.dias.forEach(y => { y.objetivoId = ''; }); });
  const add = (i: number, a: Atividade) => { const s = snapOf(db, a); if (s) ed.patch(x => { x.dias[i].atividades.push(s); }); };
  const rm = (i: number, j: number) => ed.patch(x => { x.dias[i].atividades.splice(j, 1); });

  const suggest = () => {
    if (!d.turmaId) { toast('Escolha a turma primeiro.'); return; }
    let n = 0;
    ed.patch(x => {
      const pool = activitiesFor(db, x.turmaId), used = new Set<string>(); let prev: Atividade | null | undefined = null;
      x.dias.forEach(y => y.atividades.forEach(a => used.add(keyOf(a))));
      x.dias.forEach((y, i) => {
        if (y.atividades.length) { prev = actOf(db, y.atividades[0].atividadeId); return; }
        let best: Atividade | null = null, bs = -1e9;
        pool.forEach((a, k) => {
          let s = 0; if (used.has(a.id)) s -= 50; if (rec.has(a.id)) s -= 8;
          if (y.objetivoId && (a.objetivos || []).includes(y.objetivoId)) s += 6;
          if (prev && prev.habilidade && a.habilidade && norm(prev.habilidade) === norm(a.habilidade)) s -= 4;
          if (prev && (a.categorias || []).some(c => (prev!.categorias || []).includes(c))) s -= 2;
          s += ((k * 7 + i * 13 + parse(x.inicio).getDate()) % 10) / 10; if (s > bs) { bs = s; best = a; }
        });
        if (best) { y.atividades.push(snapOf(db, best)!); used.add((best as Atividade).id); prev = best; n++; }
      });
    });
    toast(n ? `${n} proposta(s) sugerida(s). Edite como quiser.` : 'Nenhum dia vazio para preencher.');
  };

  return (<>
    <EdTop kind="semanal" ed={ed} title={ed.saved ? 'Editar planejamento semanal' : 'Novo planejamento semanal'} sub="Um dia por vez, com objetivos diferentes e propostas variadas." />
    <section className="card"><div className="form">
      <div className="fld"><label htmlFor="s_t">Turma <span className="req">*</span></label><select id="s_t" value={d.turmaId} onChange={e => turmaChg(e.target.value)}><TurmaOpts db={db} empty="Escolha" /></select></div>
      <div className="fld"><label htmlFor="s_i">Semana (escolha qualquer dia)</label>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <button type="button" className="btn" onClick={() => setWeek(addDays(d.inicio, -7))} aria-label="Semana anterior"><Ico n="left" /></button>
          <input type="date" id="s_i" value={d.inicio} onChange={e => { if (e.target.value) setWeek(mondayOf(e.target.value)); }} />
          <button type="button" className="btn" onClick={() => setWeek(addDays(d.inicio, 7))} aria-label="Próxima semana"><Ico n="right" /></button></div>
        <span className="hint">{br(d.inicio)} a {br(addDays(d.inicio, 4))}</span></div>
      <div className="fld full"><label htmlFor="s_tema">Tema da semana</label><input type="text" id="s_tema" value={d.tema} onChange={e => ed.patch(x => { x.tema = e.target.value; })} /></div></div>
      <div className="row" style={{ marginTop: 12 }}><Btn icon="wand" cls="p" onClick={suggest}>Sugerir propostas diversificadas</Btn>
        <span className="hint">Preenche só os dias vazios, evitando repetir o que foi usado nas últimas duas semanas.</span></div></section>
    <div className="grid g3">{d.dias.map((x, i) => (
      <section className="day" key={i}><h3>{DIAS[parse(x.data).getDay()]} <small className="hint">{br(x.data).slice(0, 5)}</small></h3>
        <div className="fld"><label htmlFor={`sd_o${i}`}>Objetivo do dia</label>
          <select id={`sd_o${i}`} value={x.objetivoId} onChange={e => ed.patch(y => { y.dias[i].objetivoId = e.target.value; })}>
            <Opts items={objsT.map(o => [o.id, `${o.codigo || 'sem código'} · ${o.descricao.slice(0, 55)}`] as [string, string])} empty="Escolha um objetivo" /></select></div>
        <div className="chips">{x.atividades.length ? x.atividades.map((s, j) => {
          const k = keyOf(s);
          const flag = cnt[k] > 1 ? <> <span className="chip c">repetida na semana</span></> : rec.has(k) ? <> <span className="chip s">usada em {br(rec.get(k)).slice(0, 5)}</span></> : null;
          return <ChipAct key={j} s={s} extra={flag} onRemove={() => rm(i, j)} />;
        }) : <span className="hint">Nenhuma proposta</span>}</div>
        <ActSelect id={'sa' + i} tid={d.turmaId} objIds={x.objetivoId ? [x.objetivoId] : []} onPick={a => add(i, a)} />
        <div className="fld"><label htmlFor={`sd_n${i}`}>Observações do dia</label><textarea id={`sd_n${i}`} style={{ minHeight: 60 }} value={x.obs} onChange={e => ed.patch(y => { y.dias[i].obs = e.target.value; })} /></div></section>
    ))}</div>
    <section className="card"><h2>Sequência da semana</h2><div className="scroll"><table className="t"><tbody>
      <tr>{d.dias.map((x, i) => <th key={i}>{DIAS[parse(x.data).getDay()].slice(0, 3)} {br(x.data).slice(0, 5)}</th>)}</tr>
      <tr>{d.dias.map((x, i) => <td key={i}>{x.atividades.length ? x.atividades.map((a, j) => <span key={j}>{j ? <br /> : null}{a.nome}</span>) : '—'}</td>)}</tr></tbody></table></div>
      <div className="fld" style={{ marginTop: 12 }}><label htmlFor="s_ob">Observações da semana</label><textarea id="s_ob" value={d.observacoes} onChange={e => ed.patch(x => { x.observacoes = e.target.value; })} /></div></section>
  </>);
}
