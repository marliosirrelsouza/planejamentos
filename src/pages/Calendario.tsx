import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useUI, Modal } from '../lib/ui';
import { openEditorNav } from '../lib/editor';
import { clone, uid, iso, today, dateLong } from '../lib/utils';
import { MESES } from '../lib/constants';
import { calItems, type CalItem } from '../lib/calendar';
import { PageHead, Btn, Opts, reqCheck } from '../components/common';
import { Ico } from '../lib/icons';
import type { Diario, Evento, DB } from '../lib/types';

const KIND_LABEL = { dia: 'Planejamento diário', sem: 'Planejamento semanal', mes: 'Planejamento mensal', ev: 'Data importante / projeto' };
const COLLK = { diario: 'planejamentos', semanal: 'semanais', mensal: 'mensais' } as const;
const newDiario = (db: DB, data: string): Diario => { const t = db.turmas[0]; return { id: uid(), tipo: 'diario', data, turmaId: t?.id || '', faixa: t?.faixas[0] || '', tema: '', campo: 'CORPO', objetivoIds: [], objetivoAula: '', atividades: [], estrategias: '', adaptacoes: '', espaco: '', observacoes: '' }; };

export default function Calendario() {
  const { db, saveEvento, deleteEvento } = useStore(); const ui = useUI(); const navigate = useNavigate();
  const now = new Date();
  const [cur, setCur] = useState({ m: now.getMonth(), y: now.getFullYear() }); const [sel, setSel] = useState<string>('');
  const [ev, setEv] = useState<{ e: Evento; isNew: boolean } | null>(null); const evRef = useRef<HTMLDivElement>(null);
  const { m, y } = cur; const items = useMemo(() => calItems(db), [db]);
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());
  const cells: Date[] = []; for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); cells.push(d); }
  const its: CalItem[] = sel ? items.get(sel) || [] : [];
  const nav = (n: number) => { let mm = m + n, yy = y; if (mm < 0) { mm = 11; yy--; } if (mm > 11) { mm = 0; yy++; } setCur({ m: mm, y: yy }); };
  const evNew = (date?: string) => setEv({ e: { id: uid(), titulo: '', data: date || sel || today(), fim: '', tipo: 'Data importante' }, isNew: true });
  const open = (i: CalItem) => { if (i.k === 'evento') return; const doc = (db[COLLK[i.k]] as any[]).find(p => p.id === i.id); if (doc) openEditorNav(navigate, i.k, doc, true); };
  const save = async () => { if (!ev || !reqCheck(evRef.current, ui.toast)) return; if (await saveEvento(ev.e)) { setEv(null); ui.toast('Salvo no calendário.'); } };
  const setE = (k: keyof Evento, v: string) => setEv(s => s && { ...s, e: { ...s.e, [k]: v } });

  return (<>
    <PageHead title="Calendário pedagógico" sub="Planejamentos, datas importantes e projetos em um só lugar." right={<Btn icon="plus" cls="p" onClick={() => evNew()}>Data importante ou projeto</Btn>} />
    <section className="card">
      <div className="row sp" style={{ marginBottom: 10 }}>
        <div className="row"><button type="button" className="btn" aria-label="Mês anterior" onClick={() => nav(-1)}><Ico n="left" /></button>
          <h2 style={{ minWidth: 160, textAlign: 'center' }}>{MESES[m]} {y}</h2>
          <button type="button" className="btn" aria-label="Próximo mês" onClick={() => nav(1)}><Ico n="right" /></button></div>
        <div className="row"><span className="chip e dia">Diário</span><span className="chip e sem">Semanal</span><span className="chip e mes">Mensal</span><span className="chip e ev">Data/projeto</span></div></div>
      <div className="cal">{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(x => <div className="dh" key={x}>{x}</div>)}
        {cells.map(d => { const k = iso(d), l = items.get(k) || [];
          return (<button type="button" key={k} className={`d ${d.getMonth() !== m ? 'out' : ''} ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}`} onClick={() => setSel(k)} aria-label={`${dateLong(k)}${l.length ? ', ' + l.length + ' item(ns)' : ''}`}>
            <span className="n">{d.getDate()}</span>{l.slice(0, 3).map((i, n) => <span key={n} className={`e ${i.c}`}>{i.t}</span>)}
            {l.length > 3 && <span className="e" style={{ background: 'none' }}>+{l.length - 3}</span>}{l.length > 0 && <span className="dot" />}</button>); })}</div>
    </section>
    {sel ? <section className="card"><h2>{dateLong(sel)}</h2>
      <div className="list" style={{ margin: '10px 0' }}>{its.map((i, n) => (
        <div className="item" key={n}><div className="m"><b>{i.t}</b><small>{KIND_LABEL[i.c]}</small></div>
          {i.k === 'evento' ? <div className="row">
            <button type="button" className="btn s" onClick={() => { const e = db.eventos.find(x => x.id === i.id); if (e) setEv({ e: clone(e), isNew: false }); }}><Ico n="edit" /></button>
            <button type="button" className="btn s d" aria-label="Excluir" onClick={() => ui.confirm('Excluir esta data do calendário?', () => { void deleteEvento(i.id); })}><Ico n="trash" /></button></div>
            : <button type="button" className="btn s" onClick={() => open(i)}>Abrir</button>}</div>))}
        {!its.length && <div className="hint">Nada marcado neste dia.</div>}</div>
      <div className="row"><Btn icon="plus" cls="p" onClick={() => openEditorNav(navigate, 'diario', newDiario(db, sel), false)}>Criar planejamento diário neste dia</Btn><Btn icon="plus" onClick={() => evNew(sel)}>Adicionar data importante</Btn></div></section>
      : <p className="hint">Toque em uma data para ver os itens e criar um planejamento.</p>}
    {ev && <Modal onClose={() => setEv(null)}><h2>{ev.isNew ? 'Nova data importante' : 'Editar data'}</h2>
      <div className="form" ref={evRef}>
        <div className="fld full"><label htmlFor="e_t">Título <span className="req">*</span></label><input type="text" id="e_t" data-req value={ev.e.titulo} onChange={e => setE('titulo', e.target.value)} /></div>
        <div className="fld"><label htmlFor="e_d">Data <span className="req">*</span></label><input type="date" id="e_d" data-req value={ev.e.data} onChange={e => setE('data', e.target.value)} /></div>
        <div className="fld"><label htmlFor="e_f">Até (projetos com vários dias)</label><input type="date" id="e_f" value={ev.e.fim || ''} onChange={e => setE('fim', e.target.value)} /></div>
        <div className="fld full"><label htmlFor="e_k">Tipo</label><select id="e_k" value={ev.e.tipo} onChange={e => setE('tipo', e.target.value)}><Opts items={['Data importante', 'Projeto pedagógico', 'Evento da escola']} /></select></div></div>
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}><button type="button" className="btn" onClick={() => setEv(null)}>Cancelar</button><button type="button" className="btn p" onClick={save}>Salvar</button></div></Modal>}
  </>);
}
