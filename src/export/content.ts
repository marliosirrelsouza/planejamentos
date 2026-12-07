/* Conteúdo dos relatórios e do banco de atividades, independente do formato (PDF/Word). */
import type { DB, Relatorio, Atividade } from '../lib/types';
import { tnome } from '../lib/domain';
import { campoName } from '../lib/constants';
import { br, today } from '../lib/utils';
import type { Writer } from './report';

export function fillRelatorios(w: Writer, db: DB, list: Relatorio[]) {
  list.forEach((r, i) => {
    if (i) w.doc.addPage();
    w.head(r.crianca ? 'Parecer descritivo' : 'Relatório da turma', [`Turma: ${tnome(db, r)}`, `Período avaliado: ${r.periodo}`, r.crianca ? `Criança: ${r.crianca}` : '', 'Área: Educação Física · Movimento na Infância']);
    r.texto.split(/\n{2,}/).forEach(par => w.p(par, { g: 3 }));
    w.sign(db.config.professor || 'Professor(a)');
  });
}

export function fillBanco(w: Writer, l: Atividade[], filtros = '') {
  w.head('Banco de atividades', [`${l.length} atividade(s)${filtros ? ' · Filtros: ' + filtros : ''}`, `Gerado em ${br(today())}`]);
  w.table(['Atividade', 'Faixa / min', 'Campo', 'Materiais', 'Descrição e desenvolvimento'],
    l.map(a => [a.nome, `${a.faixas.join('\n')}\n${a.tempo || '?'} min${a.nivel ? '\n' + a.nivel : ''}`, campoName(a.campo), (a.materiais || []).join(', '), (a.desenvolvimento || a.descricao || '') + (a.seguranca ? '\nSegurança: ' + a.seguranca : '')]),
    { cols: { 0: { cellWidth: 38 }, 1: { cellWidth: 28 }, 2: { cellWidth: 36 }, 3: { cellWidth: 48 } }, fs: 8 });
}
