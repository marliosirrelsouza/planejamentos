import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useUI, Modal } from '../lib/ui';
import { Ico } from '../lib/icons';
import { Chip, Opts, CampoOpts, reqCheck, splitList } from './common';
import { CAMPOS, CATS, FAIXAS, FORMATOS, NIVEIS, campoName } from '../lib/constants';
import { clone, norm, uid } from '../lib/utils';
import { objOf, snapOf, turmasDeAtiv } from '../lib/domain';
import { openEditorNav } from '../lib/editor';
import { newDiario } from '../lib/factories';
import type { Atividade } from '../lib/types';

interface ActUI { view: (a: Atividade) => void; edit: (a: Atividade) => void; create: () => void; dup: (a: Atividade) => Promise<void>; del: (a: Atividade) => void; }
const Ctx = createContext<ActUI | null>(null);
export const useActUI = () => { const c = useContext(Ctx); if (!c) throw new Error('useActUI fora de ActUIProvider'); return c; };

const blank = (): Atividade => ({ id: '', nome: '', faixas: [], categorias: [], habilidade: '', campo: 'CORPO', objetivos: [], descricao: '', objetivoPed: '', materiais: [], espaco: '', desenvolvimento: '', adaptacoes: '', seguranca: '', tempo: 15, nivel: 'Baixo', formato: 'Em grupo', origem: 'Cadastro do professor', completa: true });

export function ActUIProvider({ children, openId }: { children: ReactNode; openId?: string }) {
  const { db, saveAtividade, deleteAtividade } = useStore(); const ui = useUI();
  const [viewing, setViewing] = useState<string | null>(openId || null); const [form, setForm] = useState<Atividade | null>(null);
  const v = useMemo<ActUI>(() => ({
    view: a => setViewing(a.id), edit: a => setForm(clone(a)), create: () => setForm(blank()),
    dup: async a => { const c = clone(a); c.id = uid(); c.nome += ' (cópia)'; c.origem = 'Cópia criada pelo professor'; await saveAtividade(c); },
    del: a => ui.confirm(`Excluir a atividade “${a.nome}”? Planejamentos antigos que a usaram continuam intactos.`, () => void deleteAtividade(a.id))
  }), [saveAtividade, deleteAtividade, ui]);
  const viewed = db.atividades.find(a => a.id === viewing);
  return (<Ctx.Provider value={v}>{children}
    {viewed && <ActView a={viewed} onClose={() => setViewing(null)} onEdit={() => { setViewing(null); setForm(clone(viewed)); }} />}
    {form && <ActForm init={form} onClose={() => setForm(null)} />}
  </Ctx.Provider>);
}

function Sec({ t, v }: { t: string; v?: string }) { return v ? <><h3 style={{ marginTop: 12 }}>{t}</h3><p style={{ margin: '4px 0', whiteSpace: 'pre-wrap' }}>{v}</p></> : null; }

function ActView({ a, onClose, onEdit }: { a: Atividade; onClose: () => void; onEdit: () => void }) {
  const { db } = useStore(); const nav = useNavigate(); const ob = a.objetivos.map(i => objOf(db, i)).filter(Boolean);
  const toPlan = () => { const tid = db.turmas.find(t => t.faixas.some(f => a.faixas.includes(f)))?.id || db.turmas[0]?.id; const d = newDiario(db, tid); d.faixa = a.faixas[0] || d.faixa; d.campo = a.campo; d.objetivoIds = a.objetivos.slice(0, 1); const s = snapOf(db, a); d.atividades = s ? [s] : []; onClose(); openEditorNav(nav, 'diario', d, false); };
  return (<Modal onClose={onClose}>
    <div className="row sp"><h2>{a.nome}</h2><button className="btn s" aria-label="Fechar" onClick={onClose}><Ico n="x" /></button></div>
    <div className="chips"><Chip cls="t">{a.faixas.join(' · ')}</Chip><Chip>{turmasDeAtiv(db, a).join(', ')}</Chip><Chip cls="k">{campoName(a.campo)}</Chip><Chip cls="s">{a.tempo || '?'} min</Chip>{a.nivel ? <Chip cls="l">Complexidade {a.nivel.toLowerCase()}</Chip> : null}{a.formato ? <Chip>{a.formato}</Chip> : null}</div>
    <Sec t="Descrição" v={a.descricao} /><Sec t="Objetivo pedagógico" v={a.objetivoPed} /><Sec t="Habilidade motora" v={a.habilidade} />
    {a.categorias.length ? <><h3 style={{ marginTop: 12 }}>Categorias</h3><div className="chips">{a.categorias.map(c => <Chip key={c}>{c}</Chip>)}</div></> : null}
    <Sec t="Materiais" v={a.materiais.join(', ')} /><Sec t="Organização do espaço" v={a.espaco} /><Sec t="Desenvolvimento da proposta" v={a.desenvolvimento} /><Sec t="Possíveis adaptações" v={a.adaptacoes} /><Sec t="Cuidados de segurança" v={a.seguranca} />
    <h3 style={{ marginTop: 12 }}>Objetivos relacionados</h3>
    {ob.length ? <ul style={{ margin: '4px 0', paddingLeft: 18 }}>{ob.map(o => o && <li key={o.id}><b>{o.codigo || 'Objetivo sem código'}</b> ({o.faixa}): {o.descricao}</li>)}</ul> : <p className="hint">Nenhum objetivo vinculado.</p>}
    <p className="hint" style={{ marginTop: 10 }}>Origem: {a.origem || 'cadastro do professor'}</p>
    <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}><button className="btn" onClick={toPlan}><Ico n="day" />Usar em um planejamento</button><button className="btn p" onClick={onEdit}><Ico n="edit" />Editar</button></div>
  </Modal>);
}

function ActForm({ init, onClose }: { init: Atividade; onClose: () => void }) {
  const { db, saveAtividade } = useStore(); const ui = useUI(); const body = useRef<HTMLDivElement>(null);
  const [a, setA] = useState<Atividade>(init); const [q, setQ] = useState('');
  const set = <K extends keyof Atividade>(k: K, v: Atividade[K]) => setA(x => ({ ...x, [k]: v }));
  const toggle = (k: 'faixas' | 'categorias' | 'objetivos', v: string) => setA(x => ({ ...x, [k]: x[k].includes(v) ? x[k].filter(i => i !== v) : [...x[k], v] }));
  const nq = norm(q);
  const ol = db.objetivos.filter(o => (!a.faixas.length || a.faixas.includes(o.faixa)) && (!nq || norm(o.descricao + ' ' + o.codigo + ' ' + o.palavras.join(' ')).includes(nq))).slice(0, 40);
  const save = async () => {
    if (!reqCheck(body.current, ui.toast)) return; if (!a.faixas.length) { ui.toast('Escolha ao menos uma faixa etária.'); return; }
    const out = { ...a, id: a.id || uid(), tempo: +a.tempo || 15, completa: true };
    if (await saveAtividade(out)) onClose();
  };
  const T = (id: string, k: keyof Atividade, rows?: boolean, req?: boolean) => rows
    ? <textarea id={id} data-req={req ? '' : undefined} value={String(a[k] ?? '')} onChange={e => set(k, e.target.value as never)} />
    : <input type="text" id={id} data-req={req ? '' : undefined} value={String(a[k] ?? '')} onChange={e => set(k, e.target.value as never)} />;
  return (<Modal onClose={onClose}>
    <h2>{init.id ? 'Editar atividade' : 'Nova atividade'}</h2>
    <div ref={body} className="form">
      <div className="fld full"><label htmlFor="a_nome">Nome da atividade <span className="req">*</span></label>{T('a_nome', 'nome', false, true)}</div>
      <div className="fld full"><label>Turma / faixa etária <span className="req">*</span></label><div className="chips">{FAIXAS.map(f => <label key={f} className="chip btnlike"><input type="checkbox" checked={a.faixas.includes(f)} onChange={() => toggle('faixas', f)} /> {f} <small>({db.turmas.filter(t => t.faixas.includes(f)).map(t => t.sigla).join(', ') || '—'})</small></label>)}</div></div>
      <div className="fld"><label htmlFor="a_campo">Campo de Experiência</label><select id="a_campo" value={a.campo} onChange={e => set('campo', e.target.value)}><CampoOpts /></select></div>
      <div className="fld"><label htmlFor="a_hab">Habilidade motora trabalhada</label>{T('a_hab', 'habilidade')}</div>
      <div className="fld"><label htmlFor="a_tempo">Tempo aproximado (min) <span className="req">*</span></label><input type="number" min={1} max={120} id="a_tempo" data-req value={a.tempo} onChange={e => set('tempo', +e.target.value)} /></div>
      <div className="fld"><label htmlFor="a_niv">Nível de complexidade</label><select id="a_niv" value={a.nivel} onChange={e => set('nivel', e.target.value)}><Opts items={NIVEIS} empty="Não informado" /></select></div>
      <div className="fld"><label htmlFor="a_for">Individual ou em grupo</label><select id="a_for" value={a.formato} onChange={e => set('formato', e.target.value)}><Opts items={FORMATOS} empty="Não informado" /></select></div>
      <div className="fld full"><label>Categorias</label><div className="chips" style={{ maxHeight: 140, overflow: 'auto' }}>{CATS.map(c => <label key={c} className="chip btnlike"><input type="checkbox" checked={a.categorias.includes(c)} onChange={() => toggle('categorias', c)} /> {c}</label>)}</div></div>
      <div className="fld full"><label htmlFor="a_desc">Descrição detalhada <span className="req">*</span></label>{T('a_desc', 'descricao', true, true)}</div>
      <div className="fld full"><label htmlFor="a_op">Objetivo pedagógico</label>{T('a_op', 'objetivoPed', true)}</div>
      <div className="fld full"><label htmlFor="a_mat">Materiais necessários (um por linha ou separados por vírgula)</label><textarea id="a_mat" defaultValue={a.materiais.join('\n')} onChange={e => set('materiais', splitList(e.target.value))} /></div>
      <div className="fld full"><label htmlFor="a_esp">Organização do espaço</label>{T('a_esp', 'espaco', true)}</div>
      <div className="fld full"><label htmlFor="a_dev">Desenvolvimento da proposta</label>{T('a_dev', 'desenvolvimento', true)}</div>
      <div className="fld"><label htmlFor="a_ada">Possíveis adaptações</label>{T('a_ada', 'adaptacoes', true)}</div>
      <div className="fld"><label htmlFor="a_seg">Cuidados de segurança</label>{T('a_seg', 'seguranca', true)}</div>
      <div className="fld full"><label>Objetivos relacionados ({a.objetivos.length} selecionado(s))</label>
        <div className="chips">{a.objetivos.map(i => { const o = objOf(db, i); return o ? <span key={i} className="chip t">{o.codigo || 'sem código'} · {o.descricao.slice(0, 38)}… <button type="button" className="fav" aria-label="Remover objetivo" onClick={() => toggle('objetivos', i)}><Ico n="x" /></button></span> : null; })}</div>
        <input type="search" placeholder="Buscar objetivo por palavra ou código" value={q} onChange={e => setQ(e.target.value)} />
        <div className="list" style={{ maxHeight: 180, overflow: 'auto' }}>{ol.length ? ol.map(o => <label key={o.id} className="item" style={{ cursor: 'pointer' }}><span className="m"><small>{o.codigo || 'sem código'} · {o.faixa} · {CAMPOS[o.campo]}</small>{o.descricao}</span><input type="checkbox" checked={a.objetivos.includes(o.id)} onChange={() => toggle('objetivos', o.id)} /></label>) : <div className="hint">Nenhum objetivo encontrado.</div>}</div></div>
    </div>
    <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}><button className="btn" onClick={onClose}>Cancelar</button><button className="btn p" onClick={() => void save()}><Ico n="plus" />Salvar atividade</button></div>
  </Modal>);
}
