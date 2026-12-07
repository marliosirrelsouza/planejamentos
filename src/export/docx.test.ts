// @vitest-environment node
import { describe, it, expect } from 'vitest';
import * as docx from 'docx';
import JSZip from 'jszip';
import seed from '../data/seed.json';
import { buildInitialDB } from '../lib/legacy';
import { planModel } from './planModel';
import { buildPlanDocx } from './plan';
import type { Mensal } from '../lib/types';

describe('docx real', () => {
  it('gera zip válido com o texto das atividades', async () => {
    const db = buildInitialDB(seed);
    const mensal = db.mensais[0] as Mensal;
    const m = planModel(db, 'mensal', mensal);
    const buf = await docx.Packer.toBuffer(buildPlanDocx(docx, m, null));
    expect(String.fromCharCode(buf[0], buf[1])).toBe('PK');
    const xml = await (await JSZip.loadAsync(buf)).file('word/document.xml')!.async('string');
    expect(xml).toContain('Campos de experiência');
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const nome = mensal.semanas.flatMap(s => s.atividades)[0].nome;
    expect(xml).toContain(esc(nome));
  });
});

describe('pdf real', () => {
  it('gera PDF do mensal e do banco', async () => {
    const { jsPDF } = await import('jspdf'); const at: any = await import('jspdf-autotable'); const autoTable = at.default?.default ?? at.default ?? at.autoTable;
    const { buildPlanPdf } = await import('./plan'); const { W } = await import('./report'); const { fillBanco } = await import('./content');
    const db = buildInitialDB(seed); const L = { jsPDF, autoTable };
    const d1 = buildPlanPdf(L, planModel(db, 'mensal', db.mensais[0] as Mensal), null);
    expect(new TextDecoder().decode(new Uint8Array(d1.output('arraybuffer')).slice(0, 4))).toBe('%PDF');
    const w = new W(L, db.config, 'l'); fillBanco(w, db.atividades.slice(0, 5)); expect((await w.finish().arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });
});
