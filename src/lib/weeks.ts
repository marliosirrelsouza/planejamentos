import type { PeriodoMensal, SemanaMensal } from './types';
import { iso, pad } from './utils';

/** Semanas (seg-sex) de um mês ou quinzena. Porta fiel de weeksOf do app original. */
export function weeksOf(mes: number, ano: number, per: PeriodoMensal | string): SemanaMensal[] {
  const last = new Date(ano, mes, 0).getDate(); const a = per === 'q2' ? 16 : 1, b = per === 'q1' ? 15 : last;
  const out: SemanaMensal[] = []; let cur = new Date(ano, mes - 1, a); const end = new Date(ano, mes - 1, b);
  while (cur <= end) {
    const ini = new Date(cur); const fim = new Date(cur);
    while (fim.getDay() !== 5 && fim.getDay() !== 0 && new Date(fim.getTime() + 864e5) <= end) fim.setDate(fim.getDate() + 1);
    if (fim.getDay() === 6) fim.setDate(fim.getDate() - 1);
    const next = new Date(fim); next.setDate(next.getDate() + 1); while (next.getDay() === 6 || next.getDay() === 0) next.setDate(next.getDate() + 1);
    out.push({ rotulo: `Semana ${out.length + 1} (${pad(ini.getDate())}/${pad(ini.getMonth() + 1)} a ${pad(fim.getDate())}/${pad(fim.getMonth() + 1)})`, inicio: iso(ini), fim: iso(fim), atividades: [] });
    cur = next; if (out.length > 6) break;
  }
  return out;
}
