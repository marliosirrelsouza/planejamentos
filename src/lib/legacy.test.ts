import { describe, it, expect } from 'vitest';
import seed from '../data/seed.json';
import { buildInitialDB } from './legacy';

describe('buildInitialDB', () => {
  const db = buildInitialDB(seed);
  it('importa todos os dados originais sem inventar códigos BNCC', () => {
    expect(db.objetivos).toHaveLength(277); expect(db.atividades).toHaveLength(44); expect(db.turmas).toHaveLength(4);
    expect(db.objetivos.every(o => o.codigo === '')).toBe(true);
  });
  it('todas as referências usam uuids existentes', () => {
    const objs = new Set(db.objetivos.map(o => o.id)), acts = new Set(db.atividades.map(a => a.id)), turmas = new Set(db.turmas.map(t => t.id));
    db.atividades.forEach(a => a.objetivos.forEach(i => expect(objs.has(i)).toBe(true)));
    db.mensais.forEach(m => { m.turmaIds!.forEach(t => expect(turmas.has(t)).toBe(true)); m.semanas.forEach(s => s.atividades.forEach(a => { if (a.atividadeId) expect(acts.has(a.atividadeId)).toBe(true); })); });
    db.registros.forEach(r => r.entradas.forEach(e => expect(turmas.has(e.turmaId)).toBe(true)));
    db.planejamentos.forEach(p => expect(turmas.has(p.turmaId)).toBe(true));
  });
  it('preserva o texto original dos planejamentos quinzenais', () => {
    expect(db.mensais.map(m => m.periodo)).toEqual(['q1', 'q1']);
    expect(db.mensais[0].semanas[0].atividades.map(a => a.nome)).toContain('Passa a Bola');
  });
});
