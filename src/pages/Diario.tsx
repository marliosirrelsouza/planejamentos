import { useState } from 'react';
import { useStore } from '../lib/store';
import { useDocEditor } from '../lib/editor';
import { activitiesFor, objOf, searchActs, snapOf, tnome, turmaFaixas, turmaOf } from '../lib/domain';
import { dateLong, uid, today } from '../lib/utils';
import { Ico } from '../lib/icons';
import { Btn, CampoOpts, Opts, TurmaOpts, splitList } from '../components/common';
import { EdTop, PlanList } from '../components/PlanList';
import type { Diario as TDiario } from '../lib/types';

/** Textarea de lista (um por linha ou vírgulas) que mantém o texto digitado localmente. */
function ListArea({ id, value, onChange }: { id: string; value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState((value || []).join('\n'));
  return <textarea id={id} value={t} onChange={e => { setT(e.target.value); onChange(splitList(e.target.value)); }} />;
}

export default function Diario() {
  const { db } = useStore(); const ed = useDocEditor<TDiario>('diario');
  const [sq, setSq] = useState('');

  const novo = () => {
    const t = turmaOf(db, db.turmas[0]?.id);
    ed.open({ id: uid(), tipo: 'diario', data: today(), turmaId: t?.id || '', faixa: t?.faixas[0] || '', tema: '', campo: 'CORPO', objetivoIds: [], objetivoAula: '', atividades: [], estrategias: '', adaptacoes: '', espaco: '', observacoes: '' }, false);
  };

  if (!ed.d) {
    return <PlanList<TDiario> kind="diario" title="Planejamento diário" sub="Planeje a vivência do dia com objetivos, atividades e materiais." ed={ed} onNew={novo}
      l1={p => dateLong(p.data)} l2={p => `${tnome(db, p)}${p.tema ? ' · ' + p.tema : ''} · ${p.atividades.length} atividade(s)`} sortKey="data" />;
  }
  const d = ed.d; const t = turmaOf(db, d.turmaId); const fx = t?.faixas || [];
  const faixasObj = d.faixa ? [d.faixa] : fx;
  const objs = db.objetivos.filter(o => faixasObj.includes(o.faixa) && (!d.campo || o.campo === d.campo));
  const sug = activitiesFor(db, d.turmaId).filter(a => !d.faixa || a.faixas.includes(d.faixa));
  const linked = d.objetivoIds.length ? sug.filter(a => (a.objetivos || []).some(i => d.objetivoIds.includes(i))) : sug.filter(a => a.campo === d.campo);
  const have = d.atividades.map(x => x.atividadeId);
  const list = sq ? searchActs(db, sq).filter(a => sug.includes(a)) : linked;
  const set = <K extends keyof TDiario>(k: K, v: TDiario[K]) => ed.patch(x => { x[k] = v; });
  const setAt = (i: number, k: string, v: unknown) => ed.patch(x => { (x.atividades[i] as any)[k] = v; });

  const turmaChg = (v: string) => ed.patch(x => { x.turmaId = v; const f = turmaFaixas(db, v); x.faixa = f.length === 1 ? f[0] : ''; x.objetivoIds = []; });
  const toggleObj = (id: string, on: boolean) => ed.patch(x => { const l = x.objetivoIds; if (on) { if (!l.includes(id)) l.push(id); } else { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); } });
  const fill = () => ed.patch(x => { x.objetivoAula = x.objetivoIds.map(i => objOf(db, i)).filter(Boolean).map(o => o!.descricao).join(' '); });
  const add = (id: string) => { const a = db.atividades.find(z => z.id === id); const s = snapOf(db, a); if (!a || !s) return; ed.patch(x => { x.atividades.push(s); if (!x.objetivoAula && a.objetivoPed) x.objetivoAula = a.objetivoPed; }); };
  const move = (i: number, dir: number) => ed.patch(x => { const l = x.atividades, j = i + dir; [l[i], l[j]] = [l[j], l[i]]; });
  const rm = (i: number) => ed.patch(x => { x.atividades.splice(i, 1); });

  return (<>
    <EdTop kind="diario" ed={ed} title={ed.saved ? 'Editar planejamento diário' : 'Novo planejamento diário'} sub="Dia da vivência, objetivos, proposta, materiais e observações." />
    <section className="card"><h2>Dia da vivência</h2><div className="form" style={{ marginTop: 10 }}>
      <div className="fld"><label htmlFor="d_data">Data <span className="req">*</span></label><input type="date" id="d_data" value={d.data} onChange={e => set('data', e.target.value)} /></div>
      <div className="fld"><label htmlFor="d_t">Turma <span className="req">*</span></label><select id="d_t" value={d.turmaId} onChange={e => turmaChg(e.target.value)}><TurmaOpts db={db} empty="Escolha" /></select></div>
      <div className="fld"><label htmlFor="d_f">Faixa etária</label><select id="d_f" value={d.faixa} onChange={e => set('faixa', e.target.value)}><Opts items={fx} empty={fx.length > 1 ? 'Todas da turma' : undefined} /></select></div>
      <div className="fld"><label htmlFor="d_tema">Tema da proposta</label><input type="text" id="d_tema" value={d.tema} onChange={e => set('tema', e.target.value)} /></div></div></section>
    <section className="card"><h2>Campo de Experiência e objetivos</h2><div className="form" style={{ marginTop: 10 }}>
      <div className="fld"><label htmlFor="d_c">Campo de Experiência <span className="req">*</span></label><select id="d_c" value={d.campo} onChange={e => set('campo', e.target.value)}><CampoOpts /></select></div>
      <div className="fld full"><label>Objetivo da BNCC ({objs.length} neste campo e faixa)</label>
        <div className="list" style={{ maxHeight: 200, overflow: 'auto' }}>{objs.length ? objs.map(o => (
          <label className="item" style={{ cursor: 'pointer' }} key={o.id}><span className="m"><small>{o.codigo || 'sem código'} · {o.faixa}</small>{o.descricao}</span>
            <input type="checkbox" checked={d.objetivoIds.includes(o.id)} onChange={e => toggleObj(o.id, e.target.checked)} /></label>
        )) : <div className="hint">Nenhum objetivo cadastrado para este campo e faixa.</div>}</div></div>
      <div className="fld full"><div className="row sp"><label htmlFor="d_oa">Objetivo da aula</label><Btn icon="wand" cls="s" onClick={fill}>Usar objetivos selecionados</Btn></div>
        <textarea id="d_oa" value={d.objetivoAula} onChange={e => set('objetivoAula', e.target.value)} /></div></div></section>
    <section className="card"><h2>Atividades</h2>
      <p className="hint">Escolha uma ou mais propostas. O app preenche materiais, desenvolvimento e tempo; você pode editar tudo para este planejamento sem alterar o banco.</p>
      <div className="fld" style={{ marginTop: 8 }}><label htmlFor="d_sq">{d.objetivoIds.length ? 'Sugeridas para os objetivos escolhidos' : 'Sugeridas para o campo e a faixa'} (ou pesquise)</label>
        <input type="search" id="d_sq" value={sq} onChange={e => setSq(e.target.value)} placeholder="Pesquisar no banco" /></div>
      <div className="list" style={{ marginTop: 8 }}>{(() => { const l = list.filter(a => !have.includes(a.id)).slice(0, 6); return l.length ? l.map(a => (
        <div className="item" key={a.id}><div className="m"><b>{a.nome}</b><small>{a.faixas.join(' · ')} · {a.tempo || '?'} min · {(a.materiais || []).slice(0, 3).join(', ')}</small></div>
          <Btn icon="plus" cls="s p" onClick={() => add(a.id)}>Adicionar</Btn></div>
      )) : <div className="hint">Nenhuma sugestão. Pesquise no banco ou cadastre uma atividade.</div>; })()}</div>
      <div className="list" style={{ marginTop: 14 }}>{d.atividades.map((s, i) => (
        <details className="item" style={{ display: 'block' }} open key={i}><summary style={{ cursor: 'pointer', fontWeight: 800 }}>{i + 1}. {s.nome} <small className="hint">{s.tempo || ''} min</small></summary>
          <div className="form" style={{ marginTop: 10 }}>
            <div className="fld"><label htmlFor={`s_n${i}`}>Nome</label><input type="text" id={`s_n${i}`} value={s.nome} onChange={e => setAt(i, 'nome', e.target.value)} /></div>
            <div className="fld"><label htmlFor={`s_t${i}`}>Tempo (min)</label><input type="number" id={`s_t${i}`} value={s.tempo} onChange={e => setAt(i, 'tempo', +e.target.value)} /></div>
            <div className="fld full"><label htmlFor={`s_m${i}`}>Materiais</label><ListArea key={`${i}-${s.atividadeId}`} id={`s_m${i}`} value={s.materiais} onChange={v => setAt(i, 'materiais', v)} /></div>
            <div className="fld full"><label htmlFor={`s_e${i}`}>Organização do espaço</label><textarea id={`s_e${i}`} value={s.espaco} onChange={e => setAt(i, 'espaco', e.target.value)} /></div>
            <div className="fld full"><label htmlFor={`s_d${i}`}>Desenvolvimento detalhado</label><textarea id={`s_d${i}`} value={s.desenvolvimento} onChange={e => setAt(i, 'desenvolvimento', e.target.value)} /></div>
            <div className="fld full"><label htmlFor={`s_a${i}`}>Adaptações</label><textarea id={`s_a${i}`} value={s.adaptacoes} onChange={e => setAt(i, 'adaptacoes', e.target.value)} /></div></div>
          <div className="row" style={{ marginTop: 8 }}>
            <button type="button" className="btn s" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir"><Ico n="up" /></button>
            <button type="button" className="btn s" onClick={() => move(i, 1)} disabled={i === d.atividades.length - 1} aria-label="Descer"><Ico n="down" /></button>
            <button type="button" className="btn s d" onClick={() => rm(i)}><Ico n="trash" />Remover</button></div></details>
      ))}</div>
      {d.atividades.length ? null : <div className="empty" style={{ marginTop: 10 }}>Nenhuma atividade adicionada.</div>}</section>
    <section className="card"><h2>Estratégias e observações</h2><div className="form" style={{ marginTop: 10 }}>
      <div className="fld full"><label htmlFor="d_es">Estratégias do professor</label><textarea id="d_es" value={d.estrategias} onChange={e => set('estrategias', e.target.value)} /></div>
      <div className="fld"><label htmlFor="d_ad">Adaptações gerais</label><textarea id="d_ad" value={d.adaptacoes} onChange={e => set('adaptacoes', e.target.value)} /></div>
      <div className="fld"><label htmlFor="d_sp">Organização do espaço (geral)</label><textarea id="d_sp" value={d.espaco} onChange={e => set('espaco', e.target.value)} /></div>
      <div className="fld full"><label htmlFor="d_ob">Observações</label><textarea id="d_ob" value={d.observacoes} onChange={e => set('observacoes', e.target.value)} /></div></div></section>
  </>);
}
