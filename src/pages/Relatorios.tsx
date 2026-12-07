import { useState } from 'react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/ui';
import { useDocEditor, type EditorApi } from '../lib/editor';
import { clone, uid, br, norm, pad } from '../lib/utils';
import { tnome, turmaFaixas, turmaOf } from '../lib/domain';
import { MESES } from '../lib/constants';
import { RFIELDS, RCHIPS, genTexto } from '../lib/parecer';
import { PER } from '../lib/calendar';
import { clearDraft } from '../lib/editor';
import { PageHead, Btn, Opts, TurmaOpts, Banner, Empty } from '../components/common';
import { exportDoc, exportRelatorios } from '../export';
import type { Relatorio, Registro, DB, AnyDoc, DocKind } from '../lib/types';
import { Ico } from '../lib/icons';

type Tab = 'pareceres' | 'registros';
const perLabel = (p: string) => (p === 'mes' ? 'mensal' : 'quinzenal');
export function cronoAuto(p: { ano: number; mes: number; periodo: string }) {
  const last = new Date(p.ano, p.mes, 0).getDate(), m = pad(p.mes);
  return p.periodo === 'q2' ? `16/${m} A ${last}/${m}` : p.periodo === 'q1' ? `01/${m} A 15/${m}` : `01/${m} A ${last}/${m}`;
}
const newRelatorio = (db: DB): Relatorio => ({ id: uid(), tipo: 'relatorio', turmaId: db.turmas[0]?.id || '', periodo: '', ini: '', fim: '', crianca: '', experiencias: '', avancos: '', motores: '', sensoriais: '', social: '', participacao: '', autonomia: '', observacoes: '', texto: '' });
function newRegistro(db: DB): Registro {
  const n = new Date();
  return { id: uid(), tipo: 'registro', projeto: db.config.projeto, professor: db.config.professor, mes: n.getMonth() + 1, ano: n.getFullYear(), periodo: n.getDate() > 15 ? 'q2' : 'q1', crono: '', entradas: db.turmas.map(t => ({ rot: t.sigla, turmaId: t.id, texto: '' })) };
}
function plannedFor(db: DB, d: Registro, turmaId: string): string[] {
  const names = new Set<string>();
  db.mensais.filter(m => m.mes === d.mes && m.ano === d.ano && m.periodo === d.periodo && (m.turmaId === turmaId || (m.turmaIds || []).includes(turmaId))).forEach(m => m.semanas.forEach(s => s.atividades.forEach(a => names.add(a.nome))));
  const ini = `${d.ano}-${pad(d.mes)}-${d.periodo === 'q2' ? '16' : '01'}`, fim = `${d.ano}-${pad(d.mes)}-${d.periodo === 'q1' ? '15' : '31'}`;
  db.planejamentos.filter(p => p.turmaId === turmaId && p.data >= ini && p.data <= fim).forEach(p => p.atividades.forEach(a => names.add(a.nome)));
  return [...names];
}
const sortStamp = (a?: string, b?: string) => String(b).localeCompare(String(a));

function DraftBanner<T extends AnyDoc>({ ed }: { ed: EditorApi<T> }) {
  if (!ed.draft) return null;
  return <Banner warn>Você tem um rascunho de planejamento não salvo. <Btn cls="s" onClick={() => ed.open(ed.draft!.d as T, false)}>Continuar</Btn> <Btn cls="s" onClick={ed.discardDraft}>Descartar</Btn></Banner>;
}

export default function Relatorios() {
  const { db, deleteDoc, saveDoc } = useStore(); const ui = useUI();
  const [tab, setTab] = useState<Tab>('pareceres'); const [filtro, setFiltro] = useState('');
  const er = useDocEditor<Relatorio>('relatorio'); const eg = useDocEditor<Registro>('registro');

  const tabs = (
    <div className="seg" role="group" aria-label="Tipo de documento">
      <button type="button" aria-pressed={tab === 'pareceres'} onClick={() => setTab('pareceres')}>Pareceres descritivos</button>
      <button type="button" aria-pressed={tab === 'registros'} onClick={() => setTab('registros')}>Registros quinzenais</button>
    </div>
  );

  const validate = (kind: DocKind, d: any): boolean => {
    let msg = '';
    if (kind === 'registro') { if (!d.entradas.some((x: any) => String(x.texto).trim())) msg = 'Escreva o registro de ao menos uma turma.'; }
    else if (!d.turmaId) msg = 'Escolha a turma.'; else if (!String(d.periodo).trim()) msg = 'Informe o período avaliado.'; else if (!String(d.texto).trim()) msg = 'Gere ou escreva o texto do relatório.';
    if (msg) { ui.toast(msg); return false; } return true;
  };
  const dup = (kind: DocKind, doc: AnyDoc) => { const o = clone(doc); o.id = uid(); return saveDoc(kind, o).then(ok => ok && ui.toast('Duplicado.')); };
  const del = (kind: DocKind, id: string, after?: () => void) => ui.confirm('Excluir este registro? Esta ação não pode ser desfeita.', async () => { if (await deleteDoc(kind, id)) { clearDraft(); ui.toast('Excluído.'); after?.(); } });

  function EdTop({ ed, kind, title, sub }: { ed: EditorApi<any>; kind: DocKind; title: string; sub: string }) {
    const d = ed.d!;
    const copy = () => { const c = clone(d); c.id = uid(); c.criadoEm = ''; ed.open(c, false); setTimeout(() => ed.patch(() => {}), 0); ui.toast('Cópia criada. Ajuste e salve.'); };
    const exp = (fmt: 'pdf' | 'docx') => { if (validate(kind, d)) void exportDoc(kind, d, fmt, db, ui.toast); };
    const save = async () => { if (!validate(kind, d)) return; if (await ed.save()) ui.toast(kind === 'relatorio' ? 'Relatório salvo.' : 'Planejamento salvo.'); };
    return (<>
      <PageHead title={title} sub={sub} right={<>
        <Btn icon="left" onClick={ed.close}>Voltar à lista</Btn>
        {ed.saved && <Btn icon="copy" onClick={copy}>Duplicar</Btn>}
        <Btn icon="pdf" onClick={() => exp('pdf')}>PDF</Btn><Btn icon="doc" onClick={() => exp('docx')}>Word</Btn>
        {ed.saved && <Btn icon="trash" cls="d" onClick={() => del(kind, d.id, ed.close)}>Excluir</Btn>}
        <Btn icon="plus" cls="p" onClick={save}>Salvar</Btn></>} />
      <div className="hint" role="status">{ed.autosaveMsg || (ed.saved ? 'Alterações são salvas automaticamente.' : 'Preencha e clique em Salvar. Um rascunho é guardado enquanto você digita.')}</div>
    </>);
  }

  /* ---- editor de relatório ---- */
  if (er.d) {
    const d = er.d, fx = turmaFaixas(db, d.turmaId);
    const set = (k: keyof Relatorio, v: string) => er.patch(x => { (x as any)[k] = v; });
    const perChg = (ini: string, fim: string) => er.patch(x => { x.ini = ini; x.fim = fim; if (ini && fim && !x.periodo.trim()) x.periodo = `${br(ini)} a ${br(fim)}`; });
    const chip = (k: keyof Relatorio, v: string) => er.patch(x => { const cur = String(x[k]).trim(); (x as any)[k] = cur ? cur.replace(/[.\s]+$/, '') + ', ' + v : v; });
    const imp = () => {
      if (!d.ini || !d.fim) { ui.toast('Informe início e fim do período para trazer as atividades.'); return; }
      const names = [...new Set(db.planejamentos.filter(p => p.turmaId === d.turmaId && p.data >= d.ini && p.data <= d.fim).flatMap(p => p.atividades.map(a => a.nome)))];
      if (!names.length) { ui.toast('Nenhum planejamento diário desta turma no período.'); return; }
      er.patch(x => { x.experiencias = (x.experiencias.trim() ? x.experiencias.trim() + '; ' : '') + names.join(', '); });
    };
    const gen = () => { const x = genTexto(d, fx); if (!x) { ui.toast('Preencha ao menos um campo de observações.'); return; } set('texto', x); ui.toast('Texto gerado. Revise e edite.'); };
    return (<>
      <EdTop ed={er} kind="relatorio" title={er.saved ? 'Editar relatório' : 'Novo relatório'} sub="Escreva suas observações nos campos e o app monta o texto. Nada é inventado: o texto usa só o que você informar." />
      <section className="card"><div className="form">
        <div className="fld"><label htmlFor="r_t">Turma <span className="req">*</span></label><select id="r_t" value={d.turmaId} onChange={e => set('turmaId', e.target.value)}><TurmaOpts db={db} empty="Escolha" /></select></div>
        <div className="fld"><label htmlFor="r_c">Criança (opcional; vazio gera relatório da turma)</label><input type="text" id="r_c" value={d.crianca} onChange={e => set('crianca', e.target.value)} /></div>
        <div className="fld"><label htmlFor="r_i">Início do período</label><input type="date" id="r_i" value={d.ini} onChange={e => perChg(e.target.value, d.fim)} /></div>
        <div className="fld"><label htmlFor="r_f">Fim do período</label><input type="date" id="r_f" value={d.fim} onChange={e => perChg(d.ini, e.target.value)} /></div>
        <div className="fld full"><label htmlFor="r_p">Período avaliado <span className="req">*</span></label><input type="text" id="r_p" value={d.periodo} onChange={e => set('periodo', e.target.value)} placeholder="Ex.: 1º semestre de 2026" /></div></div></section>
      <section className="card"><h2>Suas observações</h2>
        <div className="row" style={{ margin: '6px 0 10px' }}><Btn icon="wand" cls="s" onClick={imp}>Trazer atividades dos planejamentos do período</Btn></div>
        <div className="form">{RFIELDS.map(([k, l]) => (
          <div key={k} className={`fld ${k === 'experiencias' || k === 'observacoes' ? 'full' : ''}`}><label htmlFor={`r_${k}`}>{l}</label>
            <textarea id={`r_${k}`} value={String(d[k])} onChange={e => set(k, e.target.value)} />
            {RCHIPS[k] && <div className="chips">{RCHIPS[k].map(c => <button key={c} type="button" className="chip btnlike" onClick={() => chip(k, c)}>+ {c}</button>)}</div>}
          </div>))}</div>
        <p className="hint" style={{ marginTop: 8 }}>Escreva em frases completas sobre {d.crianca ? d.crianca : 'o grupo'}. Evite comparar crianças.{fx.includes('0 a 6 meses') ? ' No Berçário 1, considere as etapas de 0 a 6 e 7 a 12 meses.' : ''}</p></section>
      <section className="card"><div className="row sp"><h2>Texto do relatório</h2><Btn icon="wand" cls="p" onClick={gen}>Gerar texto</Btn></div>
        <div className="fld" style={{ marginTop: 10 }}><label htmlFor="r_x">Edite livremente antes de salvar ou exportar</label><textarea id="r_x" value={d.texto} onChange={e => set('texto', e.target.value)} style={{ minHeight: 280 }} /></div></section>
    </>);
  }

  /* ---- editor de registro ---- */
  if (eg.d) {
    const d = eg.d;
    const set = (fn: (x: Registro) => void) => eg.patch(fn);
    return (<>
      <EdTop ed={eg} kind="registro" title={eg.saved ? 'Editar registro' : 'Novo registro quinzenal'} sub="Um texto por turma, no modelo do registro da rede." />
      <section className="card"><div className="form">
        <div className="fld"><label htmlFor="g_m">Mês</label><select id="g_m" value={d.mes} onChange={e => set(x => { x.mes = +e.target.value; })}><Opts items={MESES.map((m, i) => [i + 1, m] as [number, string])} /></select></div>
        <div className="fld"><label htmlFor="g_a">Ano</label><input type="number" id="g_a" min={2000} max={2100} value={d.ano} onChange={e => set(x => { x.ano = +e.target.value; })} /></div>
        <div className="fld"><label htmlFor="g_p">Período</label><select id="g_p" value={d.periodo} onChange={e => set(x => { x.periodo = e.target.value as Registro['periodo']; })}><Opts items={PER} /></select></div>
        <div className="fld"><label htmlFor="g_c">Cronograma (deixe vazio para automático)</label><input type="text" id="g_c" value={d.crono} onChange={e => set(x => { x.crono = e.target.value; })} placeholder={cronoAuto(d)} /></div>
        <div className="fld"><label htmlFor="g_pj">Projeto</label><input type="text" id="g_pj" value={d.projeto} onChange={e => set(x => { x.projeto = e.target.value; })} /></div>
        <div className="fld"><label htmlFor="g_pr">Professor(a)</label><input type="text" id="g_pr" value={d.professor} onChange={e => set(x => { x.professor = e.target.value; })} /></div></div></section>
      {d.entradas.map((e, i) => { const pl = plannedFor(db, d, e.turmaId); return (
        <section className="card" key={i}><div className="form">
          <div className="fld"><label htmlFor={`g_r${i}`}>Turma no documento</label><input type="text" id={`g_r${i}`} value={e.rot} onChange={v => set(x => { x.entradas[i].rot = v.target.value; })} placeholder="Ex.: B1" /></div>
          <div className="fld"><label htmlFor={`g_t${i}`}>Turma cadastrada (para sugerir propostas)</label><select id={`g_t${i}`} value={e.turmaId} onChange={v => set(x => { x.entradas[i].turmaId = v.target.value; })}><TurmaOpts db={db} empty="Nenhuma" /></select></div>
          <div className="fld full"><label htmlFor={`g_x${i}`}>Registro da turma</label><textarea id={`g_x${i}`} value={e.texto} onChange={v => set(x => { x.entradas[i].texto = v.target.value; })} style={{ minHeight: 170 }} />
            {pl.length > 0 && <span className="hint">Propostas planejadas no período: {pl.join(', ')}</span>}</div></div>
          <div className="row" style={{ marginTop: 8 }}><Btn cls="s d" icon="trash" onClick={() => set(x => { x.entradas.splice(i, 1); })}>Remover turma</Btn></div></section>); })}
      <div className="row"><Btn icon="plus" onClick={() => set(x => { x.entradas.push({ rot: '', turmaId: '', texto: '' }); })}>Adicionar turma</Btn></div>
    </>);
  }

  /* ---- listas ---- */
  if (tab === 'registros') {
    const l = [...db.registros].sort((a, b) => (b.ano * 100 + b.mes) - (a.ano * 100 + a.mes) || sortStamp(a.atualizadoEm, b.atualizadoEm));
    return (<>
      <PageHead title="Relatórios e pareceres" sub="Registro pedagógico da quinzena, escrito por turma." right={<Btn icon="plus" cls="p" onClick={() => eg.open(newRegistro(db), false)}>Novo registro</Btn>} />
      {tabs}<DraftBanner ed={eg} />
      <div className="list">{l.length ? l.map(r => (
        <div className="item" key={r.id}><div className="m"><b>Registro {perLabel(r.periodo)} · {r.crono || cronoAuto(r)}</b><small>{MESES[r.mes - 1]} de {r.ano} · {r.entradas.filter(x => x.texto.trim()).map(x => x.rot).join(', ') || 'sem textos'}</small></div>
          <div className="row"><button type="button" className="btn s" onClick={() => eg.open(r, true)}><Ico n="edit" />Abrir</button>
            <button type="button" className="btn s" aria-label="Duplicar" onClick={() => dup('registro', r)}><Ico n="copy" /></button>
            <button type="button" className="btn s" onClick={() => exportDoc('registro', r, 'pdf', db, ui.toast)}><Ico n="pdf" />PDF</button>
            <button type="button" className="btn s" onClick={() => exportDoc('registro', r, 'docx', db, ui.toast)}><Ico n="doc" />Word</button>
            <button type="button" className="btn s d" aria-label="Excluir" onClick={() => del('registro', r.id)}><Ico n="trash" /></button></div></div>)) : <Empty>Nenhum registro quinzenal salvo ainda.</Empty>}</div>
    </>);
  }
  const l = db.relatorios.filter(r => !filtro || r.turmaId === filtro).sort((a, b) => sortStamp(a.atualizadoEm, b.atualizadoEm));
  const turmaExp = (fmt: 'pdf' | 'docx') => {
    const list = db.relatorios.filter(r => r.turmaId === filtro);
    if (!list.length) { ui.toast('Esta turma não tem relatórios salvos.'); return; }
    void exportRelatorios(db, list, `relatorios-${norm(turmaOf(db, filtro)?.nome || 'turma').replace(/\W+/g, '-')}.pdf`, fmt, ui.toast);
  };
  return (<>
    <PageHead title="Relatórios e pareceres" sub="Pareceres descritivos escritos a partir das suas observações." right={<Btn icon="plus" cls="p" onClick={() => er.open(newRelatorio(db), false)}>Novo relatório</Btn>} />
    {tabs}<DraftBanner ed={er} />
    <section className="card"><div className="row sp"><div className="fld" style={{ minWidth: 240 }}><label htmlFor="lf">Filtrar por turma</label>
      <select id="lf" value={filtro} onChange={e => setFiltro(e.target.value)}><TurmaOpts db={db} empty="Todas" /></select></div>
      {filtro ? <><Btn icon="pdf" onClick={() => turmaExp('pdf')}>PDF da turma</Btn><Btn icon="doc" onClick={() => turmaExp('docx')}>Word da turma</Btn></> : <span className="hint">Escolha uma turma para exportar todos os relatórios dela em um PDF.</span>}</div></section>
    <div className="list">{l.length ? l.map(r => (
      <div className="item" key={r.id}><div className="m"><b>{r.crianca || 'Relatório da turma'}</b><small>{tnome(db, r)} · {r.periodo}</small></div>
        <div className="row"><button type="button" className="btn s" onClick={() => er.open(r, true)}><Ico n="edit" />Abrir</button>
          <button type="button" className="btn s" aria-label="Duplicar" onClick={() => dup('relatorio', r)}><Ico n="copy" /></button>
          <button type="button" className="btn s" aria-label="PDF" onClick={() => exportDoc('relatorio', r, 'pdf', db, ui.toast)}><Ico n="pdf" />PDF</button>
          <button type="button" className="btn s" aria-label="Word" onClick={() => exportDoc('relatorio', r, 'docx', db, ui.toast)}><Ico n="doc" />Word</button>
          <button type="button" className="btn s d" aria-label="Excluir" onClick={() => del('relatorio', r.id)}><Ico n="trash" /></button></div></div>)) : <Empty>Nenhum relatório salvo ainda.</Empty>}</div>
  </>);
}
