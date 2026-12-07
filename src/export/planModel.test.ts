import { describe, it, expect } from 'vitest';
import seed from '../data/seed.json';
import { buildInitialDB } from '../lib/legacy';
import { planModel, groupRows, regModel, slug, cronoAuto } from './planModel';
import type { Mensal, Registro } from '../lib/types';

const db = buildInitialDB(seed);

describe('groupRows', () => {
  it('agrupa por campo+objetivo, deduplica propostas e une materiais', () => {
    const rows = groupRows([
      { campo: 'CORPO', obj: 'X', title: 'A', desc: 'd1', mats: ['bola', 'cone'] },
      { campo: 'CORPO', obj: 'X', title: 'A', desc: 'd1', mats: ['bola'] },
      { campo: 'CORPO', obj: 'X', title: 'B', desc: 'd2', mats: ['arco'] },
      { campo: 'O EU', obj: 'Y', title: 'C', desc: 'd3' }
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0].campo).toBe('CORPO, GESTOS E MOVIMENTOS');
    expect(rows[0].props.map(p => p.t)).toEqual(['A', 'B']);
    expect(rows[0].rec).toBe('bola, cone, arco');
    expect(rows[1].rec).toBe('');
  });
});

describe('planModel (mensal do seed)', () => {
  const mensal = db.mensais[0] as Mensal;
  it('existe mensal no seed', () => expect(mensal).toBeTruthy());
  it('monta o modelo de 4 colunas', () => {
    const m = planModel(db, 'mensal', mensal);
    expect(m.crono).toMatch(/^Cronograma (mensal|quinzenal): /);
    expect(m.file).toMatch(/^planejamento-(mensal|quinzenal)-\d{4}-\d{2}-/);
    expect(m.rows.length).toBeGreaterThan(0);
    expect(m.rodape.at(-1)).toMatchObject({ lab: 'Registro semanal:', shade: true });
    const nomes = mensal.semanas.flatMap(s => s.atividades.map(a => a.nome));
    const props = m.rows.flatMap(r => r.props.map(p => p.t));
    nomes.forEach(n => expect(props).toContain(n));
  });
  it('slug sem acentos', () => expect(slug('Berçário 1 / Ñ')).toBe('bercario-1-n'));
  it('cronoAuto', () => { expect(cronoAuto({ ano: 2025, mes: 2, periodo: 'mes' })).toBe('01/02 A 28/02'); expect(cronoAuto({ ano: 2025, mes: 3, periodo: 'q2' })).toBe('16/03 A 31/03'); });
});

describe('regModel', () => {
  it('ignora entradas vazias e prefixa a turma', () => {
    const r = { id: '1', tipo: 'registro', projeto: '', professor: '', mes: 3, ano: 2025, periodo: 'q1', crono: '', criadoEm: '', entradas: [{ rot: 'B1', turmaId: '', texto: ' Olá ' }, { rot: 'B2', turmaId: '', texto: '  ' }] } as unknown as Registro;
    const m = regModel(db, r);
    expect(m.paras).toEqual(['B1 – Olá']); expect(m.turma).toBe('B1');
    expect(m.crono).toBe('Cronograma quinzenal: 01/03 A 15/03'); expect(m.file).toBe('registro-quinzenal-2025-03-b1');
  });
});
