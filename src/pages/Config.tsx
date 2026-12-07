import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useUI } from '../lib/ui';
import { PageHead, Btn } from '../components/common';
import { today } from '../lib/utils';
import { download } from '../export/download';
import { fromLegacy } from '../lib/legacy';
import { emptyDB, type DB, type Config as Cfg } from '../lib/types';

let deferred: any = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;

export default function Config() {
  const { db, saveConfig, replaceAll, loadInitialData } = useStore(); const ui = useUI();
  const [c, setC] = useState<Cfg>(db.config); const [canInstall, setCan] = useState(!!deferred); const t = useRef(0); const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); deferred = e; setCan(true); };
    window.addEventListener('beforeinstallprompt', h); return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const edit = (k: keyof Cfg, v: string) => { const n = { ...c, [k]: v }; setC(n); window.clearTimeout(t.current); t.current = window.setTimeout(() => void saveConfig(n), 700); };
  const exportBackup = () => download(`movimento-na-infancia-backup-${today()}.json`, new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
  const importBackup = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text()); let next: DB;
      if (raw && Array.isArray(raw.turmas) && 'seedImported' in raw) next = { ...emptyDB(), ...raw };
      else if (raw && Array.isArray(raw.turmas) && Array.isArray(raw.atividades)) next = fromLegacy(raw);
      else { ui.toast('Arquivo de backup não reconhecido.'); return; }
      ui.confirm(`Importar o backup? Os dados atuais serão substituídos (${next.atividades.length} atividades, ${next.turmas.length} turmas).`, async () => { if (await replaceAll(next)) ui.toast('Backup importado.'); }, 'Importar');
    } catch { ui.toast('Não foi possível ler o arquivo.'); }
  };
  return (<>
    <PageHead title="Configurações" sub="Dados do cabeçalho dos documentos, conta, backup e relatório de importação." />
    <section className="card"><h2>Cabeçalho dos documentos</h2><div className="form" style={{ marginTop: 10 }}>
      <div className="fld"><label htmlFor="c_p">Professor(a)</label><input type="text" id="c_p" value={c.professor} onChange={e => edit('professor', e.target.value)} /></div>
      <div className="fld"><label htmlFor="c_e">Escola / CEI</label><input type="text" id="c_e" value={c.escola} onChange={e => edit('escola', e.target.value)} /></div>
      <div className="fld"><label htmlFor="c_j">Projeto</label><input type="text" id="c_j" value={c.projeto} onChange={e => edit('projeto', e.target.value)} /></div>
      <div className="fld"><label htmlFor="c_x">Eixo central do currículo</label><input type="text" id="c_x" value={c.eixo} onChange={e => edit('eixo', e.target.value)} /></div></div><p className="hint">Salvo automaticamente.</p></section>
    {isStandalone() ? <section className="card"><h2>Aplicativo instalado</h2><p className="hint">Você está usando o app instalado. Seus dados ficam na sua conta e sincronizam entre aparelhos.</p></section>
      : <section className="card"><h2>Instalar como aplicativo</h2>
        {canInstall && <div className="row" style={{ margin: '8px 0' }}><Btn icon="down" cls="p" onClick={async () => { deferred?.prompt(); try { await deferred?.userChoice; } catch { /* cancelado */ } deferred = null; setCan(false); }}>Instalar agora</Btn></div>}
        <ul style={{ paddingLeft: 18, margin: '6px 0' }}><li><b>iPhone e iPad (Safari):</b> toque em Compartilhar e depois em “Adicionar à Tela de Início”.</li><li><b>Android (Chrome):</b> menu ⋮ e depois “Instalar aplicativo”.</li><li><b>Mac (Safari 17 ou mais novo):</b> menu Arquivo e depois “Adicionar ao Dock”.</li><li><b>Mac ou Windows (Chrome ou Edge):</b> ícone de instalar na barra de endereço.</li></ul></section>}
    <section className="card"><h2>Backup dos dados</h2>
      <p className="hint">Seus dados ficam na sua conta (Supabase) e aparecem em qualquer aparelho em que você entrar. Baixe uma cópia de tempos em tempos.</p>
      <div className="row"><Btn icon="down" cls="p" onClick={exportBackup}>Exportar backup (.json)</Btn>
        <Btn icon="up" onClick={() => file.current?.click()}>Importar backup</Btn><input ref={file} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) void importBackup(f); e.target.value = ''; }} />
        <Btn icon="trash" cls="d" onClick={() => ui.confirm('Restaurar os dados iniciais? Tudo o que você cadastrou será apagado da sua conta. Exporte um backup antes.', async () => { if (await loadInitialData()) ui.toast('Dados iniciais restaurados.'); }, 'Restaurar')}>Restaurar dados iniciais</Btn></div></section>
    <section className="card"><h2>Relatório de importação</h2><p className="hint">Inconsistências encontradas nos arquivos enviados. Os dados originais foram preservados; nada foi alterado em silêncio.</p>
      <details><summary style={{ cursor: 'pointer', fontWeight: 700 }}>Ver {db.relatorioImport.length} ocorrência(s)</summary><ul style={{ paddingLeft: 18 }}>{db.relatorioImport.map((r, i) => <li key={i}>{r}</li>)}</ul></details></section>
  </>);
}
