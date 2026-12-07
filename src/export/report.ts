/* Escritores genéricos (PDF e Word) para relatórios e banco de atividades: cabeçalho, títulos, parágrafos, tabelas e assinatura. */
import type { jsPDF as JsPDF } from 'jspdf';
import type * as DocxNS from 'docx';
import type { Config } from '../lib/types';
import type { PdfLibs } from './plan';

type Docx = typeof DocxNS;
const TEAL: [number, number, number] = [27, 127, 140];
export interface TableOpts { cols?: Record<number, { cellWidth: number }>; fs?: number; }
export interface PO { b?: boolean; s?: number; i?: number; g?: number; color?: string; before?: number; border?: unknown; }

export interface Writer {
  doc: { addPage: () => void };
  head(title: string, lines?: string[]): void;
  h(t: string): void;
  p(t: string, o?: PO): void;
  list(a: string[], o?: PO): void;
  table(head: string[], body: string[][], o?: TableOpts): void;
  sign(name: string): void;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export class W implements Writer {
  doc: JsPDF; pw: number; ph: number; m = 15; y = 0;
  constructor(private L: PdfLibs, private cfg: Config, orient: 'p' | 'l' = 'p') {
    this.doc = new L.jsPDF({ orientation: orient, unit: 'mm', format: 'a4' });
    this.pw = this.doc.internal.pageSize.getWidth(); this.ph = this.doc.internal.pageSize.getHeight();
  }
  head(title: string, lines: string[] = []) {
    const d = this.doc; d.setFillColor(...TEAL); d.rect(0, 0, this.pw, 20, 'F'); d.setTextColor(255); d.setFont('helvetica', 'bold'); d.setFontSize(14); d.text('MOVIMENTO NA INFÂNCIA', this.m, 12.5);
    d.setFont('helvetica', 'normal'); d.setFontSize(9); if (this.cfg.escola) d.text(this.cfg.escola, this.pw - this.m, 12.5, { align: 'right' });
    d.setTextColor(30, 40, 50); d.setFont('helvetica', 'bold'); d.setFontSize(15); this.y = 31; d.text(title, this.m, this.y);
    d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(80, 95, 105); lines.filter(Boolean).forEach(l => { this.y += 5.5; d.text(l, this.m, this.y); }); this.y += 8; d.setTextColor(30, 40, 50);
  }
  need(h: number) { if (this.y + h > this.ph - 18) { this.doc.addPage(); this.y = 18; } }
  h(t: string) { this.need(14); const d = this.doc; this.y += 3; d.setFont('helvetica', 'bold'); d.setFontSize(10.5); d.setTextColor(...TEAL); d.text(t.toUpperCase(), this.m, this.y); d.setDrawColor(...TEAL); d.setLineWidth(0.4); d.line(this.m, this.y + 1.6, this.pw - this.m, this.y + 1.6); d.setTextColor(30, 40, 50); this.y += 7; }
  p(t: string, o: PO = {}) {
    const d = this.doc; d.setFont('helvetica', o.b ? 'bold' : 'normal'); d.setFontSize(o.s || 10);
    const lines: string[] = d.splitTextToSize(String(t), this.pw - 2 * this.m - (o.i || 0));
    lines.forEach(l => { this.need(5.2); d.text(l, this.m + (o.i || 0), this.y); this.y += 5; }); this.y += o.g ?? 1.5;
  }
  list(a: string[], o: PO = {}) { a.forEach(x => this.p('•  ' + x, { i: 3, ...o })); }
  table(head: string[], body: string[][], o: TableOpts = {}) {
    this.L.autoTable(this.doc, { startY: this.y, head: [head], body, theme: 'grid', margin: { left: this.m, right: this.m, bottom: 16 }, styles: { fontSize: o.fs || 9, cellPadding: 2, valign: 'top', lineColor: [200, 215, 220], textColor: [30, 40, 50] }, headStyles: { fillColor: TEAL, textColor: 255 }, columnStyles: o.cols || {} });
    this.y = (this.doc as any).lastAutoTable.finalY + 6;
  }
  sign(name: string) { this.y += 12; this.need(16); this.doc.setDrawColor(120); this.doc.line(this.m, this.y, this.m + 70, this.y); this.y += 5; this.p(name, { s: 9 }); }
  finish(): Blob {
    const d = this.doc, n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i); d.setFontSize(8); d.setTextColor(120, 130, 140); d.setDrawColor(210, 220, 225); d.setLineWidth(0.2); d.line(this.m, this.ph - 11, this.pw - this.m, this.ph - 11);
      d.text(`Movimento na Infância${this.cfg.professor ? ' · ' + this.cfg.professor : ''}`, this.m, this.ph - 7); d.text(`Página ${i} de ${n}`, this.pw - this.m, this.ph - 7, { align: 'right' });
    }
    return d.output('blob');
  }
}

export class WD implements Writer {
  c: (DocxNS.Paragraph | DocxNS.Table)[] = []; pb = false; usable: number; doc = { addPage: () => { this.pb = true; } };
  constructor(private X: Docx, private cfg: Config, private o: 'p' | 'l' = 'p') { this.usable = o === 'l' ? 267 : 180; }
  mm(n: number) { return Math.round(n * 56.7); }
  runs(t: string, o: PO = {}) { const { TextRun } = this.X; return String(t).split('\n').map((l, i) => new TextRun({ text: l, break: i ? 1 : 0, bold: !!o.b, size: Math.round((o.s || 10) * 2), color: o.color, font: 'Calibri' })); }
  para(t: string, o: PO = {}) {
    const { Paragraph } = this.X;
    this.c.push(new Paragraph({ children: this.runs(t, o), spacing: { before: o.before || 0, after: Math.round((o.g ?? 1.5) * 60) }, indent: o.i ? { left: this.mm(o.i) } : undefined, pageBreakBefore: this.pb, border: o.border as any })); this.pb = false;
  }
  head(title: string, lines: string[] = []) {
    const { Paragraph, TextRun } = this.X;
    this.c.push(new Paragraph({ children: [new TextRun({ text: 'MOVIMENTO NA INFÂNCIA', bold: true, size: 28, color: '1B7F8C', font: 'Calibri' }), ...(this.cfg.escola ? [new TextRun({ text: '   ' + this.cfg.escola, size: 18, color: '596B75', font: 'Calibri' })] : [])], pageBreakBefore: this.pb, spacing: { after: 160 }, border: { bottom: { style: this.X.BorderStyle.SINGLE, size: 12, color: '1B7F8C', space: 4 } } })); this.pb = false;
    this.para(title, { b: true, s: 15, g: 1 });
    lines.filter(Boolean).forEach(l => this.para(l, { s: 10, color: '596B75', g: .5 }));
    this.para('', { g: 2 });
  }
  h(t: string) { this.para(t.toUpperCase(), { b: true, s: 10.5, color: '1B7F8C', before: 200, g: 2, border: { bottom: { style: this.X.BorderStyle.SINGLE, size: 6, color: '1B7F8C', space: 2 } } }); }
  p(t: string, o: PO = {}) { this.para(t, o); }
  list(a: string[], o: PO = {}) { a.forEach(x => this.para('•  ' + x, { i: 3, ...o })); }
  sign(name: string) { this.para('', { g: 8 }); this.para('______________________________', { s: 10, g: 0 }); this.para(name, { s: 9 }); }
  table(head: string[], body: string[][], o: TableOpts = {}) {
    const { Table, TableRow, TableCell, Paragraph, WidthType, ShadingType, BorderStyle } = this.X;
    const n = head.length, fixed = o.cols || {}; const fixedSum = Object.values(fixed).reduce((a, x) => a + x.cellWidth, 0); const free = n - Object.keys(fixed).length;
    const sc = fixedSum > this.usable * 0.8 ? this.usable * 0.8 / fixedSum : 1;
    const widths = head.map((_, i) => this.mm(fixed[i] ? fixed[i].cellWidth * sc : (this.usable - fixedSum * sc) / free));
    const bd = { style: BorderStyle.SINGLE, size: 4, color: 'C8D7DC' }; const borders = { top: bd, bottom: bd, left: bd, right: bd };
    const cell = (t: string, i: number, hd: boolean) => new TableCell({ width: { size: widths[i], type: WidthType.DXA }, borders, margins: { top: 60, bottom: 60, left: 90, right: 90 }, shading: hd ? { type: ShadingType.CLEAR, fill: '1B7F8C', color: 'auto' } : undefined,
      children: String(t ?? '').split('\n\n').map(blk => new Paragraph({ children: this.runs(blk, { s: o.fs ? Math.max(8, o.fs) : 9, b: hd, color: hd ? 'FFFFFF' : undefined }), spacing: { after: 60 } })) });
    this.c.push(new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows: [new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, i, true)) }), ...body.map(r => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false)) }))] }));
    this.para('', { g: 3 });
  }
  /** Monta o Document (sem empacotar) — usado pela exportação e pelos testes. */
  build(name: string): DocxNS.Document {
    const { Document, Footer, Paragraph, TextRun, PageNumber, AlignmentType, PageOrientation } = this.X;
    const gr = { size: 16, color: '78828C', font: 'Calibri' };
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `Movimento na Infância${this.cfg.professor ? ' · ' + this.cfg.professor : ''}  ·  Página `, ...gr }), new TextRun({ children: [PageNumber.CURRENT], ...gr }), new TextRun({ text: ' de ', ...gr }), new TextRun({ children: [PageNumber.TOTAL_PAGES], ...gr })] })] });
    return new Document({ creator: 'Movimento na Infância', title: name.replace(/\.\w+$/, ''), sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: this.o === 'l' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } }, footers: { default: footer }, children: this.c }] });
  }
}
