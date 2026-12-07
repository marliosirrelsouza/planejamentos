import { useStore } from '../lib/store';
import { Ico, StarIco } from '../lib/icons';
import { Chip } from './common';
import { campoName } from '../lib/constants';
import { objOf } from '../lib/domain';
import type { Atividade } from '../lib/types';
import { useActUI } from './ActUI';

export function ActCard({ a }: { a: Atividade }) {
  const { db, toggleFavorito } = useStore(); const ui = useActUI();
  const fav = db.favoritos.includes(a.id); const ob = (a.objetivos || []).map(i => objOf(db, i)).filter(Boolean);
  return (<article className="card acard">
    <div className="row sp" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><h3>{a.nome}</h3>
      <button className="fav" aria-pressed={fav} aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} onClick={() => void toggleFavorito(a.id)}><StarIco on={fav} /></button></div>
    <div className="chips"><Chip cls="t">{a.faixas.join(' · ')}</Chip><Chip cls="k">{campoName(a.campo)}</Chip>{a.tempo ? <Chip cls="s">{a.tempo} min</Chip> : null}{a.nivel ? <Chip cls="l">{a.nivel}</Chip> : null}</div>
    <p>{(a.descricao || '').slice(0, 170)}{(a.descricao || '').length > 170 ? '…' : ''}</p>
    {a.categorias.length ? <div className="chips">{a.categorias.map(c => <Chip key={c}>{c}</Chip>)}</div> : null}
    <small className="hint">{ob.length ? `${ob.length} objetivo(s) vinculado(s)` : 'Sem objetivo vinculado'}{a.completa === false ? ' · ficha incompleta' : ''}</small>
    <div className="act">
      <button className="btn s" onClick={() => ui.view(a)}><Ico n="eye" />Ver</button>
      <button className="btn s" onClick={() => ui.edit(a)}><Ico n="edit" />Editar</button>
      <button className="btn s" onClick={() => void ui.dup(a)}><Ico n="copy" />Duplicar</button>
      <button className="btn s d" aria-label={`Excluir ${a.nome}`} onClick={() => ui.del(a)}><Ico n="trash" /></button>
    </div></article>);
}
