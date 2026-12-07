import type { DB, DocKind, AnyDoc, Relatorio, Atividade, Diario, Semanal, Mensal, Registro } from '../lib/types';
import { tnome } from '../lib/domain';
import { today } from '../lib/utils';
import { download } from './download';
import { loadLogo } from './logo';
import { planModel, regModel, slug } from './planModel';
import { buildPlanDocx, buildPlanPdf, buildRegistroDocx, buildRegistroPdf, type PdfLibs } from './plan';
import { W, WD } from './report';
import { fillBanco, fillRelatorios } from './content';

export { planModel, groupRows, regModel } from './planModel';
export type Fmt = 'pdf' | 'docx';
type Toast = (m: string) => void;

async function pdfLibs(toast: Toast): Promise<PdfLibs | null> {
  try { const [{ jsPDF }, at] = await Promise.all([import('jspdf'), import('jspdf-autotable')]); return { jsPDF, autoTable: ((at as any).default?.default ?? (at as any).default ?? (at as any).autoTable) }; }
  catch { toast('Biblioteca de PDF não carregou. Verifique a conexão e tente de novo.'); return null; }
}
async function docxLib(toast: Toast) {
  try { return await import('docx'); }
  catch { toast('Biblioteca do Word não carregou. Verifique a conexão e tente de novo.'); return null; }
}

export async function exportDoc(kind: DocKind, doc: AnyDoc, fmt: Fmt, db: DB, toast: Toast): Promise<void> {
  if (kind === 'relatorio') {
    const r = doc as Relatorio;
    return exportRelatorios(db, [r], `relatorio-${slug(r.crianca || tnome(db, r))}.pdf`, fmt, toast);
  }
  const logo = await loadLogo();
  if (kind === 'registro') {
    const m = regModel(db, doc as Registro);
    if (fmt === 'docx') { const D = await docxLib(toast); if (!D) return; return download(m.file + '.docx', await D.Packer.toBlob(buildRegistroDocx(D, m, logo)), toast); }
    const L = await pdfLibs(toast); if (!L) return;
    return download(m.file + '.pdf', buildRegistroPdf(L, m, logo).output('blob'), toast);
  }
  const m = planModel(db, kind, doc as Diario | Semanal | Mensal);
  if (fmt === 'docx') { const D = await docxLib(toast); if (!D) return; return download(m.file + '.docx', await D.Packer.toBlob(buildPlanDocx(D, m, logo)), toast); }
  const L = await pdfLibs(toast); if (!L) return;
  return download(m.file + '.pdf', buildPlanPdf(L, m, logo).output('blob'), toast);
}

async function generic(db: DB, name: string, fmt: Fmt, toast: Toast, orient: 'p' | 'l', fill: (w: W | WD) => void) {
  if (fmt === 'docx') {
    const D = await docxLib(toast); if (!D) return;
    const w = new WD(D, db.config, orient); fill(w);
    return download(name.replace(/\.pdf$/, '.docx'), await D.Packer.toBlob(w.build(name)), toast);
  }
  const L = await pdfLibs(toast); if (!L) return;
  const w = new W(L, db.config, orient); fill(w);
  return download(name, w.finish(), toast);
}

export async function exportRelatorios(db: DB, list: Relatorio[], name: string, fmt: Fmt, toast: Toast): Promise<void> {
  return generic(db, name, fmt, toast, 'p', w => fillRelatorios(w, db, list));
}

/** `filtros`: descrição opcional dos filtros ativos (aparece no cabeçalho), como no original. */
export async function exportBanco(db: DB, atividades: Atividade[], fmt: Fmt, toast: Toast, filtros = ''): Promise<void> {
  if (!atividades.length) { toast('Não há atividades para exportar com estes filtros.'); return; }
  return generic(db, `banco-de-atividades-${today()}.pdf`, fmt, toast, 'l', w => fillBanco(w, atividades, filtros));
}
