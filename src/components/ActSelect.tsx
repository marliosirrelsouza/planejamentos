import type { ReactNode } from 'react';
import { useStore } from '../lib/store';
import { activitiesFor } from '../lib/domain';
import { Ico } from '../lib/icons';
import type { Atividade, AtividadeSnap, Id } from '../lib/types';

/** Seletor "+ Adicionar do banco…": atividades relacionadas aos objetivos primeiro, depois todas da turma. */
export function ActSelect({ id, tid, objIds, onPick }: { id?: string; tid: Id; objIds?: Id[]; onPick: (a: Atividade) => void }) {
  const { db } = useStore();
  const pool = activitiesFor(db, tid); const ids = objIds || [];
  const sug = pool.filter(a => (a.objetivos || []).some(i => ids.includes(i)));
  const rest = pool.filter(a => !sug.includes(a));
  const o = (a: Atividade) => <option key={a.id} value={a.id}>{a.nome} ({a.tempo || '?'} min)</option>;
  return (
    <select id={id} aria-label="Adicionar atividade do banco" value="" onChange={e => { const a = db.atividades.find(x => x.id === e.target.value); if (a) onPick(a); }}>
      <option value="">+ Adicionar do banco…</option>
      {sug.length ? <optgroup label="Relacionadas ao objetivo">{sug.map(o)}</optgroup> : null}
      <optgroup label="Todas da turma">{rest.map(o)}</optgroup>
    </select>
  );
}

/** Chip de atividade (snapshot) com botão de remover. */
export function ChipAct({ s, onRemove, extra }: { s: AtividadeSnap; onRemove: () => void; extra?: ReactNode }) {
  return (
    <span className="chip t">{s.nome} <small>{s.tempo || ''}{s.tempo ? ' min' : ''}</small>{extra}
      <button type="button" className="fav" onClick={onRemove} aria-label={`Remover ${s.nome}`}><Ico n="x" /></button></span>
  );
}
