import type { DB, Atividade, AtividadeSnap, Diario, Semanal, Mensal, Registro, Id } from '../lib/types';
import { campoName, DIAS, MESES } from '../lib/constants';
import { addDays, br, dateLong, pad, parse } from '../lib/utils';
import { norm } from '../lib/utils';
import { actOf, objOf, turmaOf, tnome } from '../lib/domain';

export const REG_TXT = 'O registro é organizado semanalmente e deve estar relacionado ao cotidiano (rotinas), estabelecendo conexão com o planejamento e oferecendo subsídios para os pareceres e para a documentação pedagógica. A visibilidade desse processo pode ser dada por meio de textos narrativos, com ou sem registros fotográficos, e/ou mini-histórias.';

export const slug = (s: string) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const matsOf = (list: { materiais?: string[] }[]) => [...new Set(list.flatMap(a => a.materiais || []))];
export const perLabel = (p: string) => (p === 'mes' ? 'mensal' : 'quinzenal');
export function cronoAuto(p: { ano: number; mes: number; periodo: string }) {
  const last = new Date(p.ano, p.mes, 0).getDate(), m = pad(p.mes);
  return p.periodo === 'q2' ? `16/${m} A ${last}/${m}` : p.periodo === 'q1' ? `01/${m} A 15/${m}` : `01/${m} A ${last}/${m}`;
}
const dd = (s: string) => br(s).slice(0, 5);
const sigla = (db: DB, ids: Id[]) => ids.map(i => turmaOf(db, i)?.sigla).filter(Boolean).join(' e ');

export function objTexts(db: DB, ids: Id[]) {
  return ids.map(i => objOf(db, i)).filter(Boolean).map(o => `${o!.codigo ? o!.codigo + ' · ' : ''}${o!.descricao} (${o!.faixa})`);
}

export function shortDesc(db: DB, a: AtividadeSnap, full: boolean): string {
  const b = actOf(db, a.atividadeId);
  let t = full ? (a.desenvolvimento || b?.descricao || '') : (b?.descricao || a.desenvolvimento || '');
  if (!full) t = t.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  return t.trim();
}

export interface GroupItem { campo: string; obj: string; title: string; desc: string; mats?: string[]; }
export interface PlanRow { campo: string; obj: string; props: { t: string; d: string }[]; rec: string; }
export function groupRows(items: GroupItem[]): PlanRow[] {
  const rows: { k: string; campo: string; obj: string; props: { t: string; d: string }[]; mats: string[] }[] = [];
  items.forEach(it => {
    const k = (it.campo || '') + '|' + (it.obj || '');
    let r = rows.find(x => x.k === k);
    if (!r) { r = { k, campo: campoName(it.campo).toUpperCase(), obj: it.obj || '', props: [], mats: [] }; rows.push(r); }
    if (!r.props.some(x => x.t === it.title)) r.props.push({ t: it.title, d: it.desc });
    (it.mats || []).forEach(m => { if (!r!.mats.includes(m)) r!.mats.push(m); });
  });
  return rows.map(r => ({ campo: r.campo, obj: r.obj, props: r.props, rec: r.mats.join(', ') }));
}

export interface PlanModel {
  proj: string; prof: string; eixo: string; turma: string; crono: string; rows: PlanRow[];
  rodape: { t: string; lab?: string; shade: boolean }[]; file: string;
}

export function planModel(db: DB, kind: 'diario' | 'semanal' | 'mensal', p: Diario | Semanal | Mensal): PlanModel {
  const m: PlanModel = { proj: (p as Mensal).projeto || db.config.projeto || 'Educação Física', prof: (p as Mensal).professor || db.config.professor || '', eixo: (p as Mensal).eixo || db.config.eixo || 'COTIDIANO', turma: '', crono: '', rows: [], rodape: [], file: '' };
  const objT = (ids: Id[]) => ids.map(i => objOf(db, i)).filter(Boolean).map(o => (o!.codigo ? o!.codigo + ' · ' : '') + o!.descricao);
  const tn = (x: { turmaId?: Id; turmaNome?: string }) => tnome(db, x);
  if (kind === 'diario') {
    const d = p as Diario;
    m.turma = turmaOf(db, d.turmaId)?.sigla || tn(d); m.crono = `Dia da vivência: ${dateLong(d.data)}`;
    const ot = objT(d.objetivoIds || []); let obj_ = ot.join('\n');
    if (d.objetivoAula) obj_ = obj_ ? obj_ + '\nObjetivo da aula: ' + d.objetivoAula : d.objetivoAula;
    m.rows = [{ campo: campoName(d.campo).toUpperCase(), obj: obj_, props: d.atividades.map(a => ({ t: a.nome + (a.tempo ? ` (${a.tempo} min)` : ''), d: [shortDesc(db, a, true), (a.espaco || d.espaco) && 'Organização do espaço: ' + (a.espaco || d.espaco), a.adaptacoes && 'Adaptações: ' + a.adaptacoes].filter(Boolean).join('\n') })), rec: matsOf(d.atividades).join(', ') }];
    const extra = [d.estrategias && 'Estratégias do professor: ' + d.estrategias, d.adaptacoes && 'Adaptações: ' + d.adaptacoes, 'Observações: ' + (d.observacoes || '—')].filter(Boolean) as string[];
    m.rodape = extra.map(t => ({ t, shade: false }));
    m.file = `planejamento-diario-${d.data}-${slug(tn(d))}`;
  } else if (kind === 'semanal') {
    const s = p as Semanal;
    m.turma = turmaOf(db, s.turmaId)?.sigla || tn(s); m.crono = `Cronograma semanal: ${dd(s.inicio)} A ${dd(addDays(s.inicio, 4))}`;
    const items: GroupItem[] = [];
    s.dias.forEach(x => {
      const o = objOf(db, x.objetivoId || null);
      x.atividades.forEach(a => items.push({ campo: a.campo, obj: o ? (o.codigo ? o.codigo + ' · ' : '') + o.descricao : a.objetivoTexto, title: `${a.nome} (${DIAS[parse(x.data).getDay()].slice(0, 3)} ${dd(x.data)})`, desc: shortDesc(db, a, false), mats: a.materiais }));
    });
    m.rows = groupRows(items);
    if (s.observacoes) m.rodape.push({ t: 'Observações: ' + s.observacoes, shade: false });
    m.rodape.push({ lab: 'Registro semanal:', t: REG_TXT, shade: true });
    m.file = `planejamento-semanal-${s.inicio}-${slug(tn(s))}`;
  } else {
    const q = p as Mensal & { turmaRotulo?: string };
    m.turma = q.turmaRotulo ? q.turmaRotulo : q.turmaIds && q.turmaIds.length > 1 ? sigla(db, q.turmaIds) : (turmaOf(db, q.turmaId)?.sigla || tn(q));
    const w = q.semanas, f = w[0], l = w[w.length - 1]; const rot = q.periodo === 'mes' ? 'mensal' : 'quinzenal';
    m.crono = `Cronograma ${rot}: ${f?.inicio ? dd(f.inicio) + ' A ' + dd(l.fim || '') : (f?.rotulo || MESES[q.mes - 1] + ' de ' + q.ano)}`.replace(/ a (\d\d\/\d\d)$/, ' A $1');
    m.rows = groupRows(w.flatMap(s => s.atividades.map(a => ({ campo: a.campo, obj: a.objetivoTexto, title: a.nome, desc: shortDesc(db, a, false), mats: a.materiais }))));
    const op = objT(q.objetivosPrincipais || []); if (op.length) m.rodape.push({ t: 'Objetivos principais do período: ' + op.join(' | '), shade: false });
    if (q.observacoes && !/^Importado do documento/.test(q.observacoes)) m.rodape.push({ t: 'Observações: ' + q.observacoes, shade: false });
    m.rodape.push({ lab: 'Registro semanal:', t: REG_TXT, shade: true });
    m.file = `planejamento-${rot}-${q.ano}-${pad(q.mes)}-${slug(m.turma)}`;
  }
  return m;
}

export interface RegModel { proj: string; prof: string; turma: string; crono: string; lab: string; reg: string; paras: string[]; file: string; }
export function regModel(db: DB, p: Registro): RegModel {
  const es = p.entradas.filter(x => x.texto.trim());
  return {
    proj: p.projeto || db.config.projeto, prof: p.professor || db.config.professor, turma: es.map(x => x.rot).filter(Boolean).join(', '),
    crono: `Cronograma ${perLabel(p.periodo)}: ${p.crono || cronoAuto(p)}`, lab: `Registro ${p.periodo === ('mes' as string) ? 'Mensal' : 'Quinzenal'}:`, reg: REG_TXT,
    paras: es.map(x => (x.rot ? x.rot + ' – ' : '') + x.texto.trim()),
    file: `registro-${perLabel(p.periodo)}-${p.ano}-${pad(p.mes)}-${slug(p.entradas.filter(x => x.texto.trim()).map(x => x.rot).join('-') || 'turmas')}`
  };
}
export type { Atividade };
