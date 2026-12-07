import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useUI, Modal } from '../lib/ui';
import { PageHead, Btn, Chip, Opts, CampoOpts, Empty, Banner, reqCheck, splitList } from '../components/common';
import { Ico } from '../lib/icons';
import { CAMPOS, FAIXAS } from '../lib/constants';
import { clone, norm, uid } from '../lib/utils';
import type { Objetivo } from '../lib/types';
import { useRef } from 'react';

export default function Objetivos() {
  const { db, saveObjetivo, deleteObjetivo } = useStore(); const ui = useUI(); const nav = useNavigate();
  const [f, setF] = useState({ q: '', campo: '', faixa: '', n: 40 }); const [form, setForm] = useState<Objetivo | null>(null); const [orig, setOrig] = useState<Objetivo | null>(null);
  const q = norm(f.q);
  const l = db.objetivos.filter(o => (!f.campo || o.campo === f.campo) && (!f.faixa || o.faixa === f.faixa) && (!q || norm([o.codigo, o.descricao, o.palavras.join(' '), o.relacaoEF, o.habilidades, CAMPOS[o.campo]].join(' ')).includes(q)));
  const cnt = (id: string) => db.atividades.filter(a => a.objetivos.includes(id)).length;
  const blank = (): Objetivo => ({ id: '', codigo: '', campo: 'CORPO', faixa: FAIXAS[0], descricao: '', original: '', palavras: [], relacaoEF: '', habilidades: '', fonte: 'Cadastro do professor' });
  const del = (o: Objetivo) => { const n = cnt(o.id); ui.confirm(`Excluir este objetivo? ${n ? n + ' atividade(s) perderão o vínculo com ele. ' : ''}Planejamentos já salvos guardam o texto do objetivo e não são alterados.`, () => void deleteObjetivo(o.id)); };
  return (<>
    <PageHead title="Objetivos da BNCC" sub="Objetivos de aprendizagem e desenvolvimento por campo de experiência e faixa etária." right={<Btn icon="plus" cls="p" onClick={() => setForm(blank())}>Novo objetivo</Btn>} />
    <Banner warn>Os textos vieram da planilha base, que segue a matriz municipal de 2021, e não trazem códigos BNCC (como EI02CG02). Preencha o campo “Código” a partir do documento oficial; o app não inventa códigos.</Banner>
    <section className="card"><div className="filters">
      <div className="fld"><label htmlFor="oq">Pesquisar (código, palavra-chave ou texto)</label><input type="search" id="oq" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} /></div>
      <div className="fld"><label htmlFor="oc">Campo de Experiência</label><select id="oc" value={f.campo} onChange={e => setF({ ...f, campo: e.target.value })}><CampoOpts empty="Todos" /></select></div>
      <div className="fld"><label htmlFor="of">Faixa etária</label><select id="of" value={f.faixa} onChange={e => setF({ ...f, faixa: e.target.value })}><Opts items={FAIXAS} empty="Todas" /></select></div></div>
      <div className="hint" style={{ marginTop: 8 }}>{l.length} objetivo(s)</div></section>
    <div className="list">{l.length ? l.slice(0, f.n).map(o => (
      <article className="item" key={o.id}><div className="m"><div className="chips"><Chip cls={o.codigo ? 't' : 'c'}>{o.codigo || 'sem código'}</Chip><Chip>{o.faixa}</Chip><Chip cls="k">{CAMPOS[o.campo]}</Chip></div>
        <p style={{ margin: '6px 0 4px' }}>{o.descricao}</p>
        {o.palavras.length ? <div className="chips">{o.palavras.map(p => <Chip key={p} cls="s">{p}</Chip>)}</div> : null}
        <small className="hint">{cnt(o.id)} atividade(s) relacionada(s){o.original && norm(o.original.replace(/"/g, '')) !== norm(o.descricao) ? <> · <a href="#/objetivos" onClick={e => { e.preventDefault(); setOrig(o); }}>ver texto original da planilha</a></> : null}</small></div>
        <div className="row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <Btn icon="run" cls="s" onClick={() => nav('/atividades', { state: { obj: o.id } })}>Atividades</Btn><Btn icon="edit" cls="s" onClick={() => setForm(clone(o))}>Editar</Btn>
          <button className="btn s d" aria-label="Excluir objetivo" onClick={() => del(o)}><Ico n="trash" /></button></div></article>)) : <Empty>Nenhum objetivo encontrado.</Empty>}</div>
    {l.length > f.n && <div className="row" style={{ justifyContent: 'center' }}><Btn icon="down" onClick={() => setF({ ...f, n: f.n + 40 })}>Mostrar mais ({l.length - f.n})</Btn></div>}
    {orig && <Modal onClose={() => setOrig(null)}><h2>Texto original da planilha</h2><p>{orig.original}</p><p className="hint">O texto exibido no app foi reconstituído a partir deste (quebras de palavras do PDF removidas). Edite o objetivo se encontrar algum erro.</p><div className="row" style={{ justifyContent: 'flex-end' }}><Btn onClick={() => setOrig(null)}>Fechar</Btn></div></Modal>}
    {form && <ObjForm init={form} onClose={() => setForm(null)} onSave={async o => { if (await saveObjetivo({ ...o, id: o.id || uid() })) setForm(null); }} />}
  </>);
}

function ObjForm({ init, onClose, onSave }: { init: Objetivo; onClose: () => void; onSave: (o: Objetivo) => void }) {
  const ui = useUI(); const body = useRef<HTMLDivElement>(null); const [o, setO] = useState(init);
  const set = <K extends keyof Objetivo>(k: K, v: Objetivo[K]) => setO(x => ({ ...x, [k]: v }));
  return (<Modal onClose={onClose}><h2>{o.id ? 'Editar objetivo' : 'Novo objetivo'}</h2>
    <div ref={body} className="form">
      <div className="fld"><label htmlFor="o_cod">Código BNCC</label><input type="text" id="o_cod" value={o.codigo} onChange={e => set('codigo', e.target.value)} placeholder="Ex.: EI02CG02 (somente se oficial)" /></div>
      <div className="fld"><label htmlFor="o_fx">Faixa etária <span className="req">*</span></label><select id="o_fx" value={o.faixa} onChange={e => set('faixa', e.target.value)}><Opts items={FAIXAS} /></select></div>
      <div className="fld full"><label htmlFor="o_c">Campo de Experiência <span className="req">*</span></label><select id="o_c" value={o.campo} onChange={e => set('campo', e.target.value)}><CampoOpts /></select></div>
      <div className="fld full"><label htmlFor="o_d">Descrição do objetivo <span className="req">*</span></label><textarea id="o_d" data-req value={o.descricao} onChange={e => set('descricao', e.target.value)} /></div>
      <div className="fld full"><label htmlFor="o_p">Palavras-chave (separadas por vírgula)</label><input type="text" id="o_p" defaultValue={o.palavras.join(', ')} onChange={e => set('palavras', splitList(e.target.value))} /></div>
      <div className="fld full"><label htmlFor="o_r">Relação com a Educação Física</label><textarea id="o_r" value={o.relacaoEF} onChange={e => set('relacaoEF', e.target.value)} /></div>
      <div className="fld full"><label htmlFor="o_h">Habilidades ou aspectos do desenvolvimento relacionados</label><textarea id="o_h" value={o.habilidades} onChange={e => set('habilidades', e.target.value)} /></div></div>
    <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}><Btn onClick={onClose}>Cancelar</Btn><Btn cls="p" onClick={() => { if (reqCheck(body.current, ui.toast)) onSave(o); }}>Salvar objetivo</Btn></div></Modal>);
}
