import type { DB, Atividade, AtividadeSnap, Objetivo, Turma, Id } from './types';
import { norm } from './utils';
import { campoName } from './constants';

export const turmaOf = (db: DB, id?: Id | null): Turma | undefined => db.turmas.find(t => t.id === id);
export const objOf = (db: DB, id?: Id | null): Objetivo | undefined => db.objetivos.find(o => o.id === id);
export const actOf = (db: DB, id?: Id | null): Atividade | undefined => db.atividades.find(a => a.id === id);
export const turmaFaixas = (db: DB, tid?: Id | null): string[] => turmaOf(db, tid)?.faixas || [];
export function activitiesFor(db: DB, tid?: Id | null): Atividade[] {
  const f = turmaFaixas(db, tid); return db.atividades.filter(a => !f.length || a.faixas.some(x => f.includes(x)));
}
export const tnome = (db: DB, p: { turmaId?: Id; turmaNome?: string }) => turmaOf(db, p.turmaId)?.nome || p.turmaNome || '—';
export function turmasDeAtiv(db: DB, a: Atividade): string[] { return db.turmas.filter(t => t.faixas.some(f => a.faixas.includes(f))).map(t => t.sigla); }

/** Copia a atividade para dentro do planejamento (snapshot). */
export function snapOf(db: DB, a?: Atividade | null): AtividadeSnap | null {
  if (!a) return null;
  const o = (a.objetivos || []).map(i => objOf(db, i)).filter(Boolean)[0];
  return { atividadeId: a.id, nome: a.nome, campo: a.campo, materiais: [...(a.materiais || [])], espaco: a.espaco || '', desenvolvimento: a.desenvolvimento || a.descricao || '',
    adaptacoes: a.adaptacoes || '', seguranca: a.seguranca || '', tempo: a.tempo || 15, objetivoTexto: o ? o.descricao : '', objetivoId: o ? o.id : null };
}

/* ---- busca inteligente ---- */
const STOP = new Set(['de','da','do','das','dos','para','com','em','a','o','as','os','e','um','uma','que','no','na','atividades','atividade','brincadeiras','brincadeira','propostas','proposta','relacionadas','relacionado','objetivo','desenvolver','trabalhar']);
const SYN: Record<string, string[]> = { bebes: ['bebe', 'bebes'], bola: ['bola', 'bolas'], bolas: ['bola', 'bolas'], equilibrio: ['equilibrio'], circuito: ['circuito', 'circuitos'], circuitos: ['circuito', 'circuitos'], coordenacao: ['coordenacao'], salto: ['salt', 'pul'], saltar: ['salt', 'pul'], correr: ['corr'], musica: ['music', 'ritm', 'som', 'danc'], som: ['som', 'sonor'] };

export interface ParsedQuery { turma: Id | null; faixa: string[] | null; codigo: string | null; termos: string[]; }
export function parseQuery(db: DB, q: string): ParsedQuery {
  const raw = norm(q); const f: ParsedQuery = { turma: null, faixa: null, codigo: null, termos: [] };
  let rest = raw;
  const mc = rest.match(/ei0\d[a-z]{2}\d{2}/); if (mc) { f.codigo = mc[0]; rest = rest.replace(mc[0], ' '); }
  const mf = rest.match(/(\d+)\s*(?:a|ate|-)\s*(\d+)\s*(meses|mes|anos|ano)/);
  if (mf) {
    const a = +mf[1], b = +mf[2], un = mf[3].startsWith('mes') ? 'm' : 'a';
    f.faixa = un === 'm' ? (b <= 6 ? ['0 a 6 meses'] : a >= 6 ? ['7 a 12 meses'] : ['0 a 6 meses', '7 a 12 meses']) : (a >= 2 ? ['2 a 3 anos'] : ['1 a 2 anos']);
    rest = rest.replace(mf[0], ' ');
  }
  for (const t of db.turmas) {
    const n = norm(t.nome), s = norm(t.sigla);
    if (rest.includes(n)) { f.turma = t.id; rest = rest.replace(n, ' '); }
    else if (new RegExp('\\b' + s + '\\b').test(rest)) { f.turma = t.id; rest = rest.replace(new RegExp('\\b' + s + '\\b'), ' '); }
  }
  f.termos = rest.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w));
  return f;
}
export function actText(db: DB, a: Atividade): string {
  return norm([a.nome, a.descricao, a.habilidade, (a.categorias || []).join(' '), (a.materiais || []).join(' '), a.desenvolvimento, campoName(a.campo),
    (a.objetivos || []).map(i => { const o = objOf(db, i); return o ? (o.codigo + ' ' + o.descricao + ' ' + (o.palavras || []).join(' ')) : ''; }).join(' ')].join(' '));
}
export function searchActs(db: DB, q: string): Atividade[] {
  const f = parseQuery(db, q); const res: [Atividade, number][] = [];
  for (const a of db.atividades) {
    let sc = 0;
    if (f.turma && !a.faixas.some(x => turmaFaixas(db, f.turma).includes(x))) continue;
    if (f.faixa && !a.faixas.some(x => f.faixa!.includes(x))) continue;
    const txt = actText(db, a);
    if (f.codigo) { if (!(a.objetivos || []).some(i => norm(objOf(db, i)?.codigo).includes(f.codigo!))) continue; sc += 5; }
    let miss = false;
    for (const t of f.termos) {
      const variants = SYN[t] || [t.replace(/s$/, '')];
      const hitName = variants.some(v => norm(a.nome).includes(v)), hit = variants.some(v => txt.includes(v));
      if (!hit) { miss = true; break; }
      sc += hitName ? 4 : 1.5;
    }
    if (miss) continue;
    res.push([a, sc]);
  }
  return res.sort((x, y) => y[1] - x[1]).map(x => x[0]);
}
