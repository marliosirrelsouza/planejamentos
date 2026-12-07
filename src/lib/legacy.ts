import type { DB, Turma, Id } from './types';
import { emptyDB, COLL } from './types';
import { uid, nowIso, clone } from './utils';
import { snapOf } from './domain';

/** Converte dados no formato antigo (ids numéricos / 't1', siglas) em um DB com uuids. Serve para a carga inicial (seed) e para backups antigos. */
type Any = any;
const SIGLA_DEFAULT = ['t1', 't2', 't3', 't4'];

export function fromLegacy(old: Any): DB {
  const db = emptyDB();
  const map = { turma: new Map<string, Id>(), obj: new Map<string, Id>(), act: new Map<string, Id>() };
  const m = (k: keyof typeof map, v: Any): Id | '' => (v === undefined || v === null || v === '' ? '' : (map[k].get(String(v)) ?? ''));
  db.config = { professor: '', escola: '', projeto: '', eixo: '', ...(old.config || {}) };
  db.turmas = (old.turmas || []).map((t: Any): Turma => { const id = uid(); map.turma.set(String(t.id), id); map.turma.set('sigla:' + t.sigla, id); return { id, sigla: t.sigla, nome: t.nome, idade: t.idade || '', faixas: t.faixas || [], obs: t.obs || '' }; });
  db.objetivos = (old.objetivos || []).map((o: Any) => { const id = uid(); map.obj.set(String(o.id), id); return { id, codigo: o.codigo || '', campo: o.campo, faixa: o.faixa, descricao: o.descricao, original: o.original || '', palavras: o.palavras || [], relacaoEF: o.relacaoEF || '', habilidades: o.habilidades || '', fonte: o.fonte || '' }; });
  db.atividades = (old.atividades || []).map((a: Any) => { const id = uid(); map.act.set(String(a.id), id);
    return { id, nome: a.nome, faixas: a.faixas || [], categorias: a.categorias || [], habilidade: a.habilidade || '', campo: a.campo || '', objetivos: (a.objetivos || []).map((i: Any) => m('obj', i)).filter(Boolean) as Id[],
      descricao: a.descricao || '', objetivoPed: a.objetivoPed || '', materiais: a.materiais || [], espaco: a.espaco || '', desenvolvimento: a.desenvolvimento || '', adaptacoes: a.adaptacoes || '', seguranca: a.seguranca || '',
      tempo: +a.tempo || 15, nivel: a.nivel || '', formato: a.formato || '', origem: a.origem || '', completa: a.completa !== false }; });
  db.favoritos = (old.favoritos || []).map((i: Any) => m('act', i)).filter(Boolean) as Id[];
  const tid = (v: Any) => m('turma', v) as Id;
  const snap = (s: Any) => {
    if (!s) return null;
    if (s.nome !== undefined && s.desenvolvimento !== undefined) return { ...s, atividadeId: s.atividadeId != null ? (m('act', s.atividadeId) || null) : null, objetivoId: s.objetivoId != null ? (m('obj', s.objetivoId) || null) : null };
    const a = db.atividades.find(x => x.id === m('act', s.atividadeId)); return snapOf(db, a);
  };
  const snaps = (l: Any[]) => (l || []).map(snap).filter(Boolean) as any[];
  const stamp = (d: Any) => ({ criadoEm: d.criadoEm || nowIso(), atualizadoEm: d.atualizadoEm || d.criadoEm || nowIso() });
  db.planejamentos = (old.planejamentos || []).map((p: Any) => ({ ...p, id: uid(), ...stamp(p), turmaId: tid(p.turmaId ?? ('sigla:' + p.turma)) || tid('sigla:' + p.turma) || db.turmas[0]?.id || '', objetivoIds: (p.objetivoIds || []).map((i: Any) => m('obj', i)).filter(Boolean), atividades: snaps(p.atividades), estrategias: p.estrategias || '', adaptacoes: p.adaptacoes || '', espaco: p.espaco || '', turma: undefined }));
  db.semanais = (old.semanais || []).map((p: Any) => ({ ...p, id: uid(), ...stamp(p), turmaId: tid(p.turmaId), dias: (p.dias || []).map((d: Any) => ({ ...d, objetivoId: d.objetivoId ? m('obj', d.objetivoId) : '', atividades: snaps(d.atividades) })) }));
  db.mensais = (old.mensais || []).map((p: Any) => {
    const ids: Id[] = p.turmaIds?.length ? p.turmaIds.map((x: Any) => tid(x)).filter(Boolean) : (p.turmas || []).map((s: string) => tid('sigla:' + s)).filter(Boolean);
    return { ...p, id: uid(), ...stamp(p), turmaId: tid(p.turmaId) || ids[0] || '', turmaIds: ids, turmas: undefined, turmaRotulo: undefined, campos: p.campos || [], objetivosPrincipais: (p.objetivosPrincipais || []).map((i: Any) => m('obj', i)).filter(Boolean),
      semanas: (p.semanas || []).map((s: Any) => ({ ...s, atividades: snaps(s.atividades) })) };
  });
  db.relatorios = (old.relatorios || []).map((p: Any) => ({ ...p, id: uid(), ...stamp(p), turmaId: tid(p.turmaId) }));
  db.registros = (old.registros || []).map((p: Any) => ({ ...p, id: uid(), ...stamp(p), entradas: (p.entradas || []).map((e: Any) => ({ ...e, turmaId: tid(e.turmaId) || tid('sigla:' + e.rot) })) }));
  db.eventos = (old.eventos || []).map((e: Any) => ({ id: uid(), titulo: e.titulo, data: e.data, fim: e.fim || '', tipo: e.tipo || 'Data importante' }));
  db.relatorioImport = old.relatorioImport || [];
  db.seedImported = true;
  return db;
}

/** Dados iniciais: planilhas, planejamentos quinzenais e registro importados (seed.json), com as 4 turmas padrão. */
export function buildInitialDB(seed: Any): DB {
  const s = clone(seed);
  const turmas = [
    { id: 't1', sigla: 'B1', nome: 'Berçário 1', idade: '0 a 1 ano', faixas: ['0 a 6 meses', '7 a 12 meses'], obs: 'Bebês em diferentes etapas: 0 a 6 meses e 7 a 12 meses.' },
    { id: 't2', sigla: 'B2', nome: 'Berçário 2', idade: '1 a 2 anos', faixas: ['1 a 2 anos'], obs: '' },
    { id: 't3', sigla: 'M1', nome: 'Maternal 1', idade: '2 a 3 anos', faixas: ['2 a 3 anos'], obs: '' },
    { id: 't4', sigla: 'M2', nome: 'Maternal 2', idade: '2½ a 3 anos', faixas: ['2 a 3 anos'], obs: '' }
  ];
  void SIGLA_DEFAULT;
  return fromLegacy({
    config: { professor: 'MÁRLIO SIRREL DE SOUZA', escola: '', projeto: 'CORPO EM MOVIMENTO', eixo: 'COTIDIANO' }, turmas,
    objetivos: s.objetivos, atividades: s.atividades, favoritos: [],
    planejamentos: s.planejamentos.map((p: Any) => ({ ...p, turmaId: 't1', estrategias: '', adaptacoes: '', espaco: '' })),
    mensais: s.mensais.map((mm: Any) => ({ ...mm, turmaIds: mm.turmas.map((sg: string) => ({ B1: 't1', B2: 't2', M1: 't3', M2: 't4' } as Record<string, string>)[sg]).filter(Boolean),
      turmaId: ({ B1: 't1', M1: 't3' } as Record<string, string>)[mm.turmas[0]], campos: [], objetivosPrincipais: [] })),
    registros: s.registros, eventos: [{ id: 'e1', titulo: 'Dia Mundial do Brincar', data: '2026-05-28', tipo: 'Data importante' }], relatorioImport: s.relatorioImport
  });
}
void COLL;
