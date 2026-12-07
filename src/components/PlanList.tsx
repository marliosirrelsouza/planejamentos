import { useState, type ReactNode } from 'react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/ui';
import type { EditorApi } from '../lib/editor';
import { clearDraft } from '../lib/editor';
import { COLL, type AnyDoc, type DocKind, type Plano } from '../lib/types';
import { clone, uid } from '../lib/utils';
import { Banner, Btn, Empty, PageHead, TurmaOpts } from './common';
import { Ico } from '../lib/icons';
import { exportDoc } from '../export';

/** Validação do editor (validateEd do original). Mostra toast e devolve false se faltar algo. */
export function validatePlan(kind: DocKind, d: any, toast: (m: string) => void): boolean {
  let msg = '';
  if (kind === 'diario') {
    if (!d.data) msg = 'Informe a data.'; else if (!d.turmaId) msg = 'Escolha a turma.';
    else if (!d.objetivoIds.length && !String(d.objetivoAula).trim()) msg = 'Escolha um objetivo da BNCC ou escreva o objetivo da aula.';
    else if (!d.atividades.length) msg = 'Adicione ao menos uma atividade.';
  } else if (kind === 'semanal') {
    if (!d.turmaId) msg = 'Escolha a turma.'; else if (!d.dias.some((x: any) => x.atividades.length)) msg = 'Distribua ao menos uma atividade na semana.';
  } else if (kind === 'mensal') {
    if (!d.turmaId) msg = 'Escolha a turma.'; else if (!d.semanas.some((s: any) => s.atividades.length)) msg = 'Adicione propostas (use “Sugerir distribuição” ou adicione manualmente).';
  }
  if (msg) { toast(msg); return false; } return true;
}

/** Cabeçalho do editor (edTop): Voltar, Duplicar, PDF, Word, Excluir, Salvar + dica de autosave. */
export function EdTop({ kind, title, sub, ed }: { kind: DocKind; title: string; sub: string; ed: EditorApi<any> }) {
  const { db, deleteDoc } = useStore(); const { toast, confirm } = useUI();
  const d = ed.d!;
  const dup = () => {
    const c: any = clone(d); c.id = uid(); c.criadoEm = ''; if (c.tema !== undefined) c.tema = (c.tema ? c.tema + ' ' : '') + '(cópia)';
    ed.open(c, false); window.setTimeout(() => ed.patch(() => { /* grava rascunho */ }), 50); toast('Cópia criada. Ajuste e salve.');
  };
  const del = () => confirm('Excluir este registro? Esta ação não pode ser desfeita.', async () => {
    if (await deleteDoc(kind, d.id)) { clearDraft(); toast('Excluído.'); ed.close(); }
  });
  const exp = (fmt: 'pdf' | 'docx') => { if (!validatePlan(kind, d, toast)) return; void exportDoc(kind, d as AnyDoc, fmt, db, toast); };
  const save = async () => { if (!validatePlan(kind, d, toast)) return; if (await ed.save()) toast('Planejamento salvo.'); };
  return (<>
    <PageHead title={title} sub={sub} right={<>
      <Btn icon="left" onClick={() => ed.close()}>Voltar à lista</Btn>
      {ed.saved ? <Btn icon="copy" onClick={dup}>Duplicar</Btn> : null}
      <Btn icon="pdf" onClick={() => exp('pdf')}>PDF</Btn>
      <Btn icon="doc" onClick={() => exp('docx')}>Word</Btn>
      {ed.saved ? <Btn icon="trash" cls="d" onClick={del}>Excluir</Btn> : null}
      <Btn icon="plus" cls="p" onClick={save}>Salvar</Btn></>} />
    <div className="hint" id="autosave" role="status">{ed.autosaveMsg || (ed.saved ? 'Alterações são salvas automaticamente.' : 'Preencha e clique em Salvar. Um rascunho é guardado enquanto você digita.')}</div>
  </>);
}

/** Lista de planejamentos de um tipo, com filtro por turma, abrir, duplicar, PDF, Word e excluir. */
export function PlanList<T extends Plano>({ kind, title, sub, ed, onNew, l1, l2, sortKey }: {
  kind: 'diario' | 'semanal' | 'mensal'; title: string; sub: string; ed: EditorApi<T>; onNew: () => void;
  l1: (p: T) => string; l2: (p: T) => string; sortKey: string;
}) {
  const { db, saveDoc, deleteDoc } = useStore(); const { toast, confirm } = useUI();
  const [f, setF] = useState('');
  const all = db[COLL[kind]] as unknown as T[];
  const key = (p: T) => String((p as any)[sortKey] || '');
  const l = all.filter(p => !f || p.turmaId === f).sort((a, b) => key(b).localeCompare(key(a)));
  const dup = async (p: T) => {
    const o: any = clone(p); o.id = uid(); if (o.tema !== undefined) o.tema = (o.tema ? o.tema + ' ' : '') + '(cópia)';
    if (await saveDoc(kind, o)) toast('Duplicado.');
  };
  const del = (p: T) => confirm('Excluir este registro? Esta ação não pode ser desfeita.', async () => { if (await deleteDoc(kind, p.id)) toast('Excluído.'); });
  const exp = (p: T, fmt: 'pdf' | 'docx') => { void exportDoc(kind, p as AnyDoc, fmt, db, toast); };
  return (<>
    <PageHead title={title} sub={sub} right={<Btn icon="plus" cls="p" onClick={onNew}>Novo planejamento</Btn>} />
    {ed.draft ? <Banner warn>Você tem um rascunho de planejamento não salvo. <button type="button" className="btn s" onClick={() => ed.open(ed.draft!.d as T, false)}>Continuar</button> <button type="button" className="btn s" onClick={ed.discardDraft}>Descartar</button></Banner> : null}
    <section className="card"><div className="fld" style={{ maxWidth: 260 }}><label htmlFor="lf">Filtrar por turma</label>
      <select id="lf" value={f} onChange={e => setF(e.target.value)}><TurmaOpts db={db} empty="Todas" /></select></div></section>
    <div className="list">{l.length ? l.map((p): ReactNode => (
      <div className="item" key={p.id}><div className="m"><b>{l1(p)}</b><small>{l2(p)}</small></div>
        <div className="row">
          <button type="button" className="btn s" onClick={() => ed.open(p, true)}><Ico n="edit" />Abrir</button>
          <button type="button" className="btn s" onClick={() => dup(p)} aria-label="Duplicar"><Ico n="copy" /></button>
          <button type="button" className="btn s" onClick={() => exp(p, 'pdf')} aria-label="PDF"><Ico n="pdf" />PDF</button>
          <button type="button" className="btn s" onClick={() => exp(p, 'docx')} aria-label="Word"><Ico n="doc" />Word</button>
          <button type="button" className="btn s d" onClick={() => del(p)} aria-label="Excluir"><Ico n="trash" /></button></div></div>
    )) : <Empty>Nenhum planejamento salvo ainda.</Empty>}</div>
  </>);
}
