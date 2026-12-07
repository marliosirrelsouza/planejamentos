import { useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useUI, Modal } from '../lib/ui';
import { PageHead, Btn, Chip, reqCheck } from '../components/common';
import { FAIXAS } from '../lib/constants';
import { clone, uid } from '../lib/utils';
import { activitiesFor } from '../lib/domain';
import type { Turma } from '../lib/types';

export default function Turmas() {
  const { db, saveTurma, deleteTurma } = useStore(); const ui = useUI(); const [form, setForm] = useState<{ t: Turma; isNew: boolean } | null>(null);
  const del = (t: Turma) => { const n = [...db.planejamentos, ...db.semanais, ...db.mensais, ...db.relatorios].filter(p => p.turmaId === t.id).length;
    ui.confirm(`Excluir a turma “${t.nome}”? ${n ? n + ' planejamento(s)/relatório(s) continuam salvos com o nome da turma.' : ''}`, () => void deleteTurma(t.id)); };
  return (<>
    <PageHead title="Cadastro de turmas" sub="Turmas atendidas e as faixas etárias de cada uma." right={<Btn icon="plus" cls="p" onClick={() => setForm({ t: { id: uid(), sigla: '', nome: '', idade: '', faixas: [], obs: '' }, isNew: true })}>Nova turma</Btn>} />
    <div className="grid g2">{db.turmas.map(t => (
      <article className="card acard" key={t.id}><h3>{t.nome} <small className="hint">({t.sigla})</small></h3>
        <div className="chips"><Chip cls="s">{t.idade}</Chip>{t.faixas.map(f => <Chip key={f} cls="t">{f}</Chip>)}</div><p>{t.obs}</p>
        <small className="hint">{activitiesFor(db, t.id).length} atividades compatíveis</small>
        <div className="act"><Btn icon="edit" cls="s" onClick={() => setForm({ t: clone(t), isNew: false })}>Editar</Btn><Btn icon="trash" cls="s d" onClick={() => del(t)}>Excluir</Btn></div></article>))}</div>
    <p className="hint">Crianças da mesma idade não se desenvolvem do mesmo jeito. Use as faixas como ponto de partida e adapte cada proposta.</p>
    {form && <TurForm init={form.t} isNew={form.isNew} onClose={() => setForm(null)} onSave={async t => { if (await saveTurma(t)) setForm(null); }} />}
  </>);
}

function TurForm({ init, isNew, onClose, onSave }: { init: Turma; isNew: boolean; onClose: () => void; onSave: (t: Turma) => void }) {
  const ui = useUI(); const body = useRef<HTMLDivElement>(null); const [t, setT] = useState(init);
  const set = <K extends keyof Turma>(k: K, v: Turma[K]) => setT(x => ({ ...x, [k]: v }));
  return (<Modal onClose={onClose}><h2>{isNew ? 'Nova turma' : 'Editar turma'}</h2>
    <div ref={body} className="form">
      <div className="fld"><label htmlFor="t_n">Nome da turma <span className="req">*</span></label><input type="text" id="t_n" data-req value={t.nome} onChange={e => set('nome', e.target.value)} /></div>
      <div className="fld"><label htmlFor="t_s">Sigla <span className="req">*</span></label><input type="text" id="t_s" data-req maxLength={6} value={t.sigla} onChange={e => set('sigla', e.target.value)} /></div>
      <div className="fld full"><label htmlFor="t_i">Idade das crianças</label><input type="text" id="t_i" value={t.idade} placeholder="Ex.: 2½ a 3 anos" onChange={e => set('idade', e.target.value)} /></div>
      <div className="fld full"><label>Faixas etárias dos objetivos <span className="req">*</span></label><div className="chips">{FAIXAS.map(f => <label key={f} className="chip btnlike"><input type="checkbox" checked={t.faixas.includes(f)} onChange={() => set('faixas', t.faixas.includes(f) ? t.faixas.filter(x => x !== f) : [...t.faixas, f])} /> {f}</label>)}</div></div>
      <div className="fld full"><label htmlFor="t_o">Observações</label><textarea id="t_o" value={t.obs} onChange={e => set('obs', e.target.value)} /></div></div>
    <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}><Btn onClick={onClose}>Cancelar</Btn>
      <Btn cls="p" onClick={() => { if (!reqCheck(body.current, ui.toast)) return; if (!t.faixas.length) { ui.toast('Escolha ao menos uma faixa etária.'); return; } onSave(t); }}>Salvar turma</Btn></div></Modal>);
}
