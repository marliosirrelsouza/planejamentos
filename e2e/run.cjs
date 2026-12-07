const { chromium } = require('playwright'); const install = require('./mock.cjs'); const fs = require('fs');
const BASE = 'https://mock.supabase.co';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_TUNNEL|ERR_FAILED|ERR_NAME/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  const mock = install(p, BASE); fs.mkdirSync('e2e/out', { recursive: true });
  const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FAIL ') + msg); if (!c) process.exitCode = 1; };
  await p.goto('http://localhost:4173/'); await p.waitForSelector('#em');
  await p.fill('#em', 'prof@teste.com'); await p.fill('#pw', 'senha123'); await p.click('button:has-text("Entrar")');
  await p.waitForSelector('text=Carregar dados iniciais'); ok(true, 'login e tela de primeiro acesso');
  await p.click('text=Carregar dados iniciais'); await p.waitForSelector('text=Olá, professor', { timeout: 30000 });
  ok(mock.T.objetivos.length === 277 && mock.T.atividades.length === 44, `seed gravado (${mock.T.objetivos.length} objetivos, ${mock.T.atividades.length} atividades, ${mock.T.planejamentos.length} planos, ${mock.T.documentos.length} docs, ${mock.T.turmas.length} turmas)`);
  ok(mock.T.planejamentos.every(x => x.data && !x.data.id), 'planos guardam o documento em data');
  await p.screenshot({ path: 'e2e/out/inicio.png' });
  // Atividades + busca
  await p.click('nav a:has-text("Banco de atividades")'); await p.waitForSelector('text=Busca inteligente');
  await p.fill('#q', 'bebês de 6 a 12 meses bola'); await p.waitForTimeout(300);
  const n = await p.locator('.acard').count(); ok(n > 0 && n < 44, `busca inteligente retorna ${n} atividades`);
  await p.screenshot({ path: 'e2e/out/atividades.png' });
  // nova atividade
  await p.click('button:has-text("Nova atividade")'); await p.fill('#a_nome', 'Atividade de Teste'); await p.check('label:has-text("1 a 2 anos") input'); await p.fill('#a_desc', 'Descrição de teste'); await p.click('button:has-text("Salvar atividade")');
  await p.waitForTimeout(500); ok(mock.T.atividades.length === 45 && mock.T.atividades.some(a => a.nome === 'Atividade de Teste'), 'criar atividade grava no banco');
  // favoritar
  await p.fill('#q', 'Atividade de Teste'); await p.waitForTimeout(300); await p.click('.acard .fav'); await p.waitForTimeout(400); ok(mock.T.favoritos.length === 1, 'favorito gravado');
  // excluir
  await p.click('.acard button.d'); await p.click('.modal button.d'); await p.waitForTimeout(500); ok(mock.T.atividades.length === 44 && mock.T.favoritos.length === 0, 'excluir atividade remove (e favorito)');
  // Objetivos
  await p.click('nav a:has-text("Objetivos da BNCC")'); await p.waitForSelector('text=Os textos vieram'); await p.click('button:has-text("Novo objetivo")'); await p.fill('#o_d', 'Objetivo de teste'); await p.click('button:has-text("Salvar objetivo")'); await p.waitForTimeout(400);
  ok(mock.T.objetivos.length === 278, 'criar objetivo');
  // Turmas
  await p.click('nav a:has-text("Cadastro de turmas")'); await p.waitForSelector('text=Berçário 1'); ok(await p.locator('.acard').count() === 4, '4 turmas');
  // Diário: novo
  await p.click('nav a:has-text("Planejamento diário")'); await p.waitForSelector('button:has-text("Novo")', { timeout: 5000 }).catch(() => {});
  await p.screenshot({ path: 'e2e/out/diario-lista.png' });
  const btnNovo = p.locator('button', { hasText: /Novo planejamento|Novo diário|Novo/ }).first(); await btnNovo.click(); await p.waitForTimeout(400);
  await p.screenshot({ path: 'e2e/out/diario-editor.png' });
  // Mensal do seed: abrir e exportar docx
  await p.click('nav a:has-text("Planejamento mensal")'); await p.waitForTimeout(500);
  const abrir = p.locator('button:has-text("Abrir"), button:has-text("Editar")').first(); await abrir.click(); await p.waitForTimeout(500);
  await p.screenshot({ path: 'e2e/out/mensal-editor.png', fullPage: true });
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.locator('button:has-text("Word")').first().click()]);
  const path = await dl.path(); const buf = fs.readFileSync(path); ok(buf.slice(0, 2).toString() === 'PK', `exportou ${dl.suggestedFilename()} (${buf.length} bytes)`);
  const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.locator('button:has-text("PDF")').first().click()]);
  ok(fs.readFileSync(await dl2.path()).slice(0, 4).toString() === '%PDF', `exportou ${dl2.suggestedFilename()}`);
  // Relatórios, calendário, config
  await p.click('nav a:has-text("Relatórios e pareceres")'); await p.waitForTimeout(400); await p.screenshot({ path: 'e2e/out/relatorios.png' });
  await p.click('nav a:has-text("Calendário")'); await p.waitForTimeout(400); await p.screenshot({ path: 'e2e/out/calendario.png' });
  await p.click('nav a:has-text("Configurações")'); await p.waitForSelector('text=Backup dos dados'); await p.screenshot({ path: 'e2e/out/config.png' });
  // mobile
  console.log('erros:', errs.length ? errs : 'nenhum'); console.log('chamadas:', mock.log.length);
  await b.close();
})().catch(e => { console.error('ERRO', e); process.exit(1); });
