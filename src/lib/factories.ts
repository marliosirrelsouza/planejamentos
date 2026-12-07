import type { DB, Diario, Id } from './types';
import { uid, today } from './utils';
import { turmaOf } from './domain';
export function newDiario(db: DB, tid?: Id): Diario {
  const t = turmaOf(db, tid || db.turmas[0]?.id);
  return { id: uid(), tipo: 'diario', data: today(), turmaId: t?.id || '', faixa: t?.faixas[0] || '', tema: '', campo: 'CORPO', objetivoIds: [], objetivoAula: '', atividades: [], estrategias: '', adaptacoes: '', espaco: '', observacoes: '' };
}
