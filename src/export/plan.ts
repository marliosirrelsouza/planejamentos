/* Planejamentos (formato da rede: tabela de 4 colunas) e registro quinzenal/mensal. */
import type { jsPDF as JsPDF } from 'jspdf';
import type autoTableFn from 'jspdf-autotable';
import type * as DocxNS from 'docx';
import type { PlanModel, RegModel } from './planModel';
import type { Logo } from './logo';

type Docx = typeof DocxNS;
export interface PdfLibs { jsPDF: typeof JsPDF; autoTable: typeof autoTableFn; }

export const HDR4 = [['Campos de experiência', '(BNCC)'], ['Objetivos de aprendizagem', '(o que se deseja que a criança alcance)'], ['Propostas e contextos', '(organização das vivências e espaços)'],
  ['Recursos', '(Materiais e demais recursos que potencializam as propostas.', 'OBS* Atentar para o uso da TV somente para fins pedagógicos relatados na tabela abaixo. Optar por materiais mais naturalizados)']];
export const PW = [2760, 3796, 4529, 4665];

function pageParts(D: Docx, logo: Logo | null) {
  const { Paragraph, TextRun, ImageRun, Header, Footer, AlignmentType, PageNumber, PageOrientation } = D;
  const gr = { size: 16, font: 'Arial', color: '78828C' };
  const header = new Header({ children: [new Paragraph({ children: logo ? [new ImageRun({ data: logo.bytes, transformation: { width: 100, height: 100 } })] : [] })] });
  const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'Página ', ...gr }), new TextRun({ children: [PageNumber.CURRENT], ...gr }), new TextRun({ text: ' de ', ...gr }), new TextRun({ children: [PageNumber.TOTAL_PAGES], ...gr })] })] });
  const page = { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 820, right: 566, bottom: 500, left: 425, header: 400, footer: 250 } };
  return { header, footer, page };
}

export function buildPlanDocx(D: Docx, m: PlanModel, logo: Logo | null) {
  const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, VerticalAlign, BorderStyle, ShadingType } = D;
  const bd = { style: BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: bd, bottom: bd, left: bd, right: bd };
  type O = { b?: boolean; i?: boolean; sz?: number; f?: string; shade?: boolean; al?: (typeof AlignmentType)[keyof typeof AlignmentType]; after?: number };
  const run = (t: string, o: O = {}) => new TextRun({ text: t, bold: !!o.b, italics: !!o.i, size: o.sz || 24, font: o.f || 'Arial', shading: o.shade ? { type: ShadingType.CLEAR, fill: '6D9EEB', color: 'auto' } : undefined });
  const par = (t: string, o: O = {}) => new Paragraph({ alignment: o.al || AlignmentType.CENTER, spacing: { after: o.after ?? 40 }, children: [run(t, o)] });
  const paras = (t: string | undefined, o: O = {}) => String(t || '—').split('\n').map(x => par(x, o));
  const cell = (children: DocxNS.Paragraph[], o: { span?: number; w?: number } = {}) => new TableCell({ children, borders, columnSpan: o.span, width: { size: o.w || 15750, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 60, bottom: 60, left: 100, right: 100 } });
  const full = (children: DocxNS.Paragraph[]) => new TableRow({ children: [cell(children, { span: 4 })] });
  const L = AlignmentType.LEFT;
  const rows = [
    full([par(`Projeto: “${m.proj}”`, { b: true, al: L })]),
    full([par(`Professor: ${m.prof}`, { b: true, al: L, after: 0 }), par(`Turma: ${m.turma}`, { b: true, al: L, after: 0 })]),
    full([par(m.crono, { b: true, al: L, after: 0 })]),
    full([par('EIXO CENTRAL DO CURRÍCULO: ' + m.eixo.toUpperCase(), { b: true, after: 0 })]),
    new TableRow({ tableHeader: true, children: HDR4.map((h, i) => cell([par(h[0], { after: 0 }), ...h.slice(1).map(x => par(x, { i: true, sz: i === 3 ? 20 : 24, after: 0 }))], { w: PW[i] })) }),
    ...m.rows.map(r => new TableRow({ cantSplit: true, children: [cell(paras(r.campo), { w: PW[0] }), cell(paras(r.obj), { w: PW[1] }),
      cell(r.props.flatMap(pr => [par('“' + pr.t + '”', { b: true, after: 0 }), ...paras(pr.d, { after: 0 }), par('', { after: 60 })]), { w: PW[2] }), cell(paras(r.rec), { w: PW[3] })] })),
    ...m.rodape.map(r => new TableRow({ children: [cell([new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 0 }, children: r.lab ? [run(r.lab + ' ', { b: true, f: 'Times New Roman' }), run(r.t, { b: true, f: 'Times New Roman', shade: true })] : [run(r.t, { b: true, f: 'Times New Roman' })] })], { span: 4 })] }))
  ];
  const { header, footer, page } = pageParts(D, logo);
  return new Document({ creator: 'Movimento na Infância', title: m.file, sections: [{ properties: { page }, headers: { default: header }, footers: { default: footer }, children: [new Table({ width: { size: 15750, type: WidthType.DXA }, columnWidths: PW, rows })] }] });
}

export function buildRegistroDocx(D: Docx, m: RegModel, logo: Logo | null) {
  const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType } = D;
  const bd = { style: BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: bd, bottom: bd, left: bd, right: bd };
  const run = (t: string, o: { b?: boolean; sz?: number; f?: string; shade?: boolean } = {}) => new TextRun({ text: t, bold: !!o.b, size: o.sz || 24, font: o.f || 'Arial', shading: o.shade ? { type: ShadingType.CLEAR, fill: '6D9EEB', color: 'auto' } : undefined });
  const row = (ch: DocxNS.Paragraph[]) => new TableRow({ children: [new TableCell({ children: ch, borders, width: { size: 15750, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 100, right: 100 } })] });
  const lp = (t: string) => new Paragraph({ spacing: { after: 0 }, children: [run(t, { b: true })] });
  const table = new Table({ width: { size: 15750, type: WidthType.DXA }, columnWidths: [15750], rows: [row([lp(`Projeto: “${m.proj}”`)]), row([lp(`Professor: ${m.prof}`), lp(`Turma: ${m.turma}`)]), row([lp(m.crono)]),
    row([new Paragraph({ alignment: AlignmentType.JUSTIFIED, children: [run(m.lab + ' ', { b: true, f: 'Times New Roman' }), run(m.reg, { b: true, f: 'Times New Roman', shade: true })] })])] });
  const body = m.paras.flatMap(t => t.split('\n').map((x, k, arr) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: k === arr.length - 1 ? 200 : 0 }, children: [run(x)] })));
  const { header, footer, page } = pageParts(D, logo);
  return new Document({ creator: 'Movimento na Infância', title: m.file, sections: [{ properties: { page }, headers: { default: header }, footers: { default: footer }, children: [table, new Paragraph({ spacing: { after: 160 }, children: [] }), ...body] }] });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const ML = 7.5, MR = 10, TW = 297 - ML - MR;
const logoDraw = (doc: JsPDF, logo: Logo | null, x = 15, y = 7, w = 30) => { try { if (logo) doc.addImage(logo.dataUrl, 'PNG', x, y, w, w); } catch { /* sem logo */ } };
function pageNumbers(doc: JsPDF) {
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120, 130, 140); doc.text(`Página ${i} de ${n}`, 297 - MR, 205, { align: 'right' }); }
}

export function buildPlanPdf(L: PdfLibs, m: PlanModel, logo: Logo | null): JsPDF {
  const doc = new L.jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' }); const cw = PW.map(x => x * TW / 15750);
  const FS = 10.5; doc.setFontSize(FS); const lh = FS * 1.15 * 0.3528;
  const full = (t: string, st: Record<string, unknown> = {}) => [{ content: t, colSpan: 4, styles: { halign: 'left', fontStyle: 'bold', ...st } }];
  const body: any[] = [full(`Projeto: “${m.proj}”`), full(`Professor: ${m.prof}\nTurma: ${m.turma}`), full(m.crono), full('EIXO CENTRAL DO CURRÍCULO: ' + m.eixo.toUpperCase(), { halign: 'center' }),
    HDR4.map(h => ({ content: h.join('\n'), styles: { fontStyle: 'normal' } }))];
  m.rows.forEach(r => {
    const lines: { t: string; b: boolean }[] = []; const wtxt = cw[2] - 4;
    r.props.forEach(pr => {
      doc.setFont('helvetica', 'bold'); doc.splitTextToSize('“' + pr.t + '”', wtxt).forEach((t: string) => lines.push({ t, b: true }));
      doc.setFont('helvetica', 'normal'); String(pr.d || '').split('\n').forEach(par => doc.splitTextToSize(par, wtxt).forEach((t: string) => lines.push({ t, b: false })));
      lines.push({ t: ' ', b: false });
    });
    body.push([{ content: r.campo, styles: { valign: 'middle' } }, { content: r.obj || '—' }, { content: lines.map(l => l.t).join('\n'), lines, styles: { valign: 'top' } }, { content: r.rec || '—' }]);
  });
  m.rodape.forEach(r => body.push([{ content: (r.lab ? r.lab + ' ' : '') + r.t, colSpan: 4, styles: { halign: 'justify', fontStyle: 'bold', fillColor: r.shade ? [109, 158, 235] : [255, 255, 255] } }]));
  L.autoTable(doc, { startY: 42, margin: { left: ML, right: MR, top: 42, bottom: 12 }, body, theme: 'plain', rowPageBreak: 'avoid', columnStyles: { 0: { cellWidth: cw[0] }, 1: { cellWidth: cw[1] }, 2: { cellWidth: cw[2] }, 3: { cellWidth: cw[3] } },
    styles: { font: 'helvetica', fontSize: FS, textColor: 0, lineColor: 0, lineWidth: 0.2, halign: 'center', valign: 'middle', cellPadding: 2 },
    didParseCell: (d: any) => { if (d.section === 'body' && d.column.index === 2 && d.cell.raw && d.cell.raw.lines) d.cell.styles.textColor = [255, 255, 255]; },
    didDrawCell: (d: any) => {
      const Ls = d.section === 'body' && d.column.index === 2 && d.cell.raw && d.cell.raw.lines; if (!Ls) return;
      doc.setTextColor(0); let y = d.cell.y + 2 + lh * 0.8;
      Ls.forEach((l: { t: string; b: boolean }) => { doc.setFont('helvetica', l.b ? 'bold' : 'normal'); doc.setFontSize(FS); doc.text(l.t, d.cell.x + d.cell.width / 2, y, { align: 'center' }); y += lh; });
    },
    didDrawPage: () => logoDraw(doc, logo) });
  pageNumbers(doc);
  return doc;
}

export function buildRegistroPdf(L: PdfLibs, m: RegModel, logo: Logo | null): JsPDF {
  const doc = new L.jsPDF({ orientation: 'l', unit: 'mm', format: 'a4' });
  const full = (t: string, st: Record<string, unknown> = {}) => [{ content: t, styles: { halign: 'left', fontStyle: 'bold', ...st } }];
  L.autoTable(doc, { startY: 42, margin: { left: ML, right: MR, top: 42, bottom: 12 }, theme: 'plain', styles: { font: 'helvetica', fontSize: 10.5, textColor: 0, lineColor: 0, lineWidth: 0.2, cellPadding: 2 }, didDrawPage: () => logoDraw(doc, logo),
    body: [full(`Projeto: “${m.proj}”`), full(`Professor: ${m.prof}\nTurma: ${m.turma}`), full(m.crono), [{ content: m.lab + ' ' + m.reg, styles: { halign: 'justify', fontStyle: 'bold', fillColor: [109, 158, 235] } }]] as any });
  let y = (doc as any).lastAutoTable.finalY + 7; const lh = 6.3; doc.setFontSize(10.5);
  m.paras.forEach(p => p.split('\n').forEach((par, k, arr) => {
    doc.setFont('helvetica', 'normal'); doc.setTextColor(0);
    doc.splitTextToSize(par, TW - 4).forEach((l: string) => { if (y > 198) { doc.addPage(); logoDraw(doc, logo); y = 44; } doc.text(l, ML + 2, y); y += lh; });
    if (k === arr.length - 1) y += 4;
  }));
  pageNumbers(doc);
  return doc;
}
