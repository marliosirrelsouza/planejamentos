import { describe, it, expect } from 'vitest';
import { calItems } from './calendar';
import { emptyDB } from './types';

describe('calItems', () => {
  it('eventos multi-dia, semanal 5 dias, mensal sem semanas', () => {
    const db: any = emptyDB();
    db.turmas = [{ id: 't', nome: 'B1', sigla: 'B1', faixas: [] }];
    db.eventos = [{ id: 'e', titulo: 'Projeto', data: '2026-03-02', fim: '2026-03-04', tipo: 'x' }];
    db.semanais = [{ id: 's', turmaId: 't', inicio: '2026-03-02' }];
    db.mensais = [{ id: 'm', turmaId: 't', mes: 3, ano: 2026, periodo: 'q1', semanas: [] }];
    db.planejamentos = [{ id: 'd', turmaId: 't', data: '2026-03-03', tema: '' }];
    const m = calItems(db);
    expect(m.get('2026-03-03')!.map(i => i.t)).toEqual(['B1 · Diário', 'Semana · B1', 'Projeto']);
    expect(m.get('2026-03-06')!.length).toBe(1);
    expect(m.get('2026-03-07')).toBeUndefined();
    expect(m.get('2026-03-01')![0].t).toBe('1ª quinzena · B1');
  });
});
