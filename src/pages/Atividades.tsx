import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../lib/store';
import { PageHead, Btn, Opts, CampoOpts, TurmaOpts, Empty } from '../components/common';
import { ActCard } from '../components/ActCard';
import { ActUIProvider, useActUI } from '../components/ActUI';
import { CATS, FAIXAS } from '../lib/constants';
import { norm } from '../lib/utils';
import { searchActs, turmaFaixas, objOf } from '../lib/domain';
import { useUI } from '../lib/ui';
import { exportBanco } from '../export';

interface F { q: string; turma: string; faixa: string; campo: string; cat: string; hab: string; mat: string; tmax: string; obj: string; n: number; }
const F0: F = { q: '', turma: '', faixa: '', campo: '', cat: '', hab: '', mat: '', tmax: '', obj: '', n: 24 };

function Body({ init }: { init: Partial<F> }) {
  const { db } = useStore(); const ui = useUI(); const act = useActUI();
  const [f, setF] = useState<F>({ ...F0, ...init });
  const set = (k: keyof F, v: string) => setF(x => ({ ...x, [k]: v }));
  const l = useMemo(() => {
    let r = f.q.trim() ? searchActs(db, f.q) : [...db.atividades];
    if (f.turma) r = r.filter(a => a.faixas.some(x => turmaFaixas(db, f.turma).includes(x)));
    if (f.faixa) r = r.filter(a => a.faixas.includes(f.faixa));
    if (f.campo) r = r.filter(a => a.campo === f.campo);
    if (f.cat) r = r.filter(a => a.categorias.includes(f.cat));
    if (f.hab) r = r.filter(a => norm(a.habilidade).includes(norm(f.hab)));
    if (f.mat) r = r.filter(a => norm(a.materiais.join(' ')).includes(norm(f.mat)));
    if (f.tmax) r = r.filter(a => (a.tempo || 0) <= +f.tmax);
    if (f.obj) r = r.filter(a => a.objetivos.includes(f.obj));
    return r;
  }, [db, f]);
  const objSel = f.obj ? objOf(db, f.obj) : null;
  const sel = (id: string, label: string, k: keyof F, children: React.ReactNode) => <div className="fld"><label htmlFor={id}>{label}</label><select id={id} value={String(f[k])} onChange={e => set(k, e.target.value)}>{children}</select></div>;
  return (<>
    <PageHead title="Banco de atividades" sub={`${db.atividades.length} propostas de movimento. Pesquise, filtre e reaproveite nos planejamentos.`}
      right={<><Btn icon="plus" cls="p" onClick={act.create}>Nova atividade</Btn><Btn icon="pdf" onClick={() => void exportBanco(db, l, 'pdf', ui.toast)}>PDF filtrado</Btn><Btn icon="doc" onClick={() => void exportBanco(db, l, 'docx', ui.toast)}>Word filtrado</Btn></>} />
    <section className="card"><div className="fld"><label htmlFor="q">Busca inteligente</label><input type="search" id="q" value={f.q} onChange={e => set('q', e.target.value)} placeholder="Ex.: bebês de 6 a 12 meses, equilíbrio, circuitos motores para Maternal 1, EI02CG02" />
      <span className="hint">Entende idade, turma, código de objetivo e palavras como bola, equilíbrio ou circuito.</span></div>
      <div className="filters" style={{ marginTop: 12 }}>
        {sel('fturma', 'Turma', 'turma', <TurmaOpts db={db} empty="Todas" />)}{sel('ffaixa', 'Idade', 'faixa', <Opts items={FAIXAS} empty="Todas" />)}
        {sel('fcampo', 'Campo de Experiência', 'campo', <CampoOpts empty="Todos" />)}{sel('fcat', 'Categoria', 'cat', <Opts items={CATS} empty="Todas" />)}
        <div className="fld"><label htmlFor="fhab">Habilidade motora</label><input type="text" id="fhab" value={f.hab} onChange={e => set('hab', e.target.value)} placeholder="Ex.: equilíbrio" /></div>
        <div className="fld"><label htmlFor="fmat">Material</label><input type="text" id="fmat" value={f.mat} onChange={e => set('mat', e.target.value)} placeholder="Ex.: bolas" /></div>
        {sel('ftmax', 'Tempo', 'tmax', <Opts items={[['10', 'Até 10 min'], ['15', 'Até 15 min'], ['20', 'Até 20 min'], ['30', 'Até 30 min']]} empty="Qualquer" />)}
        {sel('fobj', 'Objetivo da BNCC', 'obj', <Opts items={db.objetivos.map(o => [o.id, `${o.codigo || 'sem código'} · ${o.descricao.slice(0, 60)}`] as [string, string])} empty="Todos" />)}
      </div>
      <div className="row sp" style={{ marginTop: 10 }}><span className="hint">{l.length} atividade(s) encontrada(s){objSel ? ' para o objetivo selecionado' : ''}</span><Btn icon="x" cls="s" onClick={() => setF(F0)}>Limpar filtros</Btn></div></section>
    {l.length ? <><div className="grid g3">{l.slice(0, f.n).map(a => <ActCard key={a.id} a={a} />)}</div>
      {l.length > f.n && <div className="row" style={{ justifyContent: 'center' }}><Btn icon="down" onClick={() => setF(x => ({ ...x, n: x.n + 24 }))}>Mostrar mais ({l.length - f.n})</Btn></div>}</>
      : <Empty>Nenhuma atividade encontrada. Tente menos filtros ou cadastre uma nova atividade.</Empty>}
  </>);
}

export default function Atividades() {
  const st = useLocation().state as { obj?: string; view?: string } | null;
  return <ActUIProvider openId={st?.view}><Body key={st?.obj || 'x'} init={{ obj: st?.obj || '' }} /></ActUIProvider>;
}
