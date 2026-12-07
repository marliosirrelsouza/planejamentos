import type { DB } from './types';
import { addDays, pad, parse } from './utils';
import { tnome, turmaOf } from './domain';

export const PER: [string, string][] = [['mes', 'Mês inteiro'], ['q1', '1ª quinzena (01 a 15)'], ['q2', '2ª quinzena (16 ao fim)']];
export type CalClass = 'dia' | 'sem' | 'mes' | 'ev';
export interface CalItem { c: CalClass; t: string; k: 'diario' | 'semanal' | 'mensal' | 'evento'; id: string; }

export const mTurmas = (db: DB, p: { turmaId?: string; turmaNome?: string; turmaIds?: string[] }) =>
  p.turmaIds && p.turmaIds.length > 1 ? p.turmaIds.map(i => turmaOf(db, i)?.nome).filter(Boolean).join(' e ') : tnome(db, p);

/** Itens do calendário indexados por data (YYYY-MM-DD). */
export function calItems(db: DB): Map<string, CalItem[]> {
  const m = new Map<string, CalItem[]>();
  const add = (dt: string, o: CalItem) => { const l = m.get(dt); if (l) l.push(o); else m.set(dt, [o]); };
  db.planejamentos.forEach(p => add(p.data, { c: 'dia', t: `${tnome(db, p)} · ${p.tema || 'Diário'}`, k: 'diario', id: p.id }));
  db.semanais.forEach(p => { for (let i = 0; i < 5; i++) add(addDays(p.inicio, i), { c: 'sem', t: `Semana · ${tnome(db, p)}`, k: 'semanal', id: p.id }); });
  db.mensais.forEach(p => {
    const w = p.semanas.filter(s => s.inicio);
    if (!w.length) { add(`${p.ano}-${pad(p.mes)}-01`, { c: 'mes', t: `${PER.find(x => x[0] === p.periodo)?.[1].split(' (')[0]} · ${mTurmas(db, p)}`, k: 'mensal', id: p.id }); return; }
    const a = w[0].inicio!, b = w[w.length - 1].fim!;
    for (let s = a; s <= b; s = addDays(s, 1)) { const dw = parse(s).getDay(); if (dw > 0 && dw < 6) add(s, { c: 'mes', t: `Mensal · ${mTurmas(db, p)}`, k: 'mensal', id: p.id }); }
  });
  db.eventos.forEach(e => { const end = e.fim && e.fim >= e.data ? e.fim : e.data; for (let s = e.data, n = 0; s <= end && n < 60; s = addDays(s, 1), n++) add(s, { c: 'ev', t: e.titulo, k: 'evento', id: e.id }); });
  return m;
}
