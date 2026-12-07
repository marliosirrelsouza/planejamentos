import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import { emptyDB, COLL, type DB, type Turma, type Objetivo, type Atividade, type Evento, type Config, type DocKind, type AnyDoc, type Id } from './types';
import { turmaFromRow, turmaToRow, objFromRow, objToRow, actFromRow, actToRow, evFromRow, evToRow } from './mappers';
import { nowIso, clone } from './utils';
import { turmaOf } from './domain';
import { useUI } from './ui';
import { useAuth } from './auth';

const PLAN_KINDS: DocKind[] = ['diario', 'semanal', 'mensal'];
const tableOf = (k: DocKind) => (PLAN_KINDS.includes(k) ? 'planejamentos' : 'documentos');
const chunk = <T,>(a: T[], n = 200) => { const o: T[][] = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

export interface Store {
  db: DB; status: 'loading' | 'ready' | 'error'; error: string;
  reload: () => Promise<void>;
  saveTurma: (t: Turma) => Promise<boolean>; deleteTurma: (id: Id) => Promise<boolean>;
  saveObjetivo: (o: Objetivo) => Promise<boolean>; deleteObjetivo: (id: Id) => Promise<boolean>;
  saveAtividade: (a: Atividade) => Promise<boolean>; deleteAtividade: (id: Id) => Promise<boolean>;
  toggleFavorito: (id: Id) => Promise<void>;
  /** Salva (insere ou atualiza) um documento. Carimba atualizadoEm/criadoEm/turmaNome. */
  saveDoc: <T extends AnyDoc>(kind: DocKind, doc: T) => Promise<boolean>;
  deleteDoc: (kind: DocKind, id: Id) => Promise<boolean>;
  saveEvento: (e: Evento) => Promise<boolean>; deleteEvento: (id: Id) => Promise<boolean>;
  saveConfig: (c: Partial<Config>) => Promise<void>;
  /** Substitui todos os dados do usuário (backup/dados iniciais). */
  replaceAll: (next: DB) => Promise<boolean>;
  loadInitialData: () => Promise<boolean>;
  startEmpty: () => Promise<void>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('useStore fora do DataProvider'); return s; };

function must<T>(r: { data: T; error: { message: string } | null }, what: string): T { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; }

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth(); const ui = useUI();
  const [db, setDb] = useState<DB>(emptyDB());
  const [status, setStatus] = useState<Store['status']>('loading'); const [error, setError] = useState('');
  const dbRef = useRef(db); dbRef.current = db;
  const uidRef = useRef<string>(''); uidRef.current = user?.id || '';

  const reload = useCallback(async () => {
    if (!uidRef.current) return;
    setStatus('loading');
    try {
      const [cfg, tur, obj, act, fav, pl, dc, ev] = await Promise.all([
        supabase.from('config').select('*').maybeSingle(), supabase.from('turmas').select('*').order('nome'),
        supabase.from('objetivos').select('*').order('created_at').range(0, 4999), supabase.from('atividades').select('*').order('created_at').range(0, 4999),
        supabase.from('favoritos').select('atividade_id'), supabase.from('planejamentos').select('*').order('updated_at', { ascending: false }),
        supabase.from('documentos').select('*').order('updated_at', { ascending: false }), supabase.from('eventos').select('*').order('data')
      ]);
      const c = must(cfg, 'config') as any; const next = emptyDB();
      if (c) { next.config = { professor: c.professor, escola: c.escola, projeto: c.projeto, eixo: c.eixo }; next.relatorioImport = c.relatorio_importacao || []; next.seedImported = !!c.seed_imported; }
      next.turmas = (must(tur, 'turmas') as any[]).map(turmaFromRow); next.objetivos = (must(obj, 'objetivos') as any[]).map(objFromRow);
      next.atividades = (must(act, 'atividades') as any[]).map(actFromRow); next.favoritos = (must(fav, 'favoritos') as any[]).map(r => r.atividade_id);
      for (const r of must(pl, 'planejamentos') as any[]) { const d = { ...r.data, id: r.id }; (next[COLL[r.kind as DocKind] as 'planejamentos'] as any[]).push(d); }
      for (const r of must(dc, 'documentos') as any[]) { const d = { ...r.data, id: r.id }; (next[COLL[r.kind as DocKind] as 'relatorios'] as any[]).push(d); }
      next.eventos = (must(ev, 'eventos') as any[]).map(evFromRow);
      setDb(next); setStatus('ready'); setError('');
    } catch (e: any) { setStatus('error'); setError(e.message || String(e)); }
  }, []);
  useEffect(() => { if (user) void reload(); else { setDb(emptyDB()); setStatus('loading'); } }, [user?.id, reload]);

  /** Executa a gravação; em caso de erro, desfaz a mudança otimista e avisa. */
  const run = useCallback(async (optimistic: (d: DB) => DB, remote: () => Promise<void>, okMsg?: string): Promise<boolean> => {
    const before = dbRef.current; setDb(optimistic(clone(before)));
    try { await remote(); if (okMsg) ui.toast(okMsg); return true; }
    catch (e: any) { setDb(before); ui.toast('Não foi possível salvar: ' + (e.message || e)); return false; }
  }, [ui]);
  const upsertById = <T extends { id: Id }>(l: T[], x: T) => { const i = l.findIndex(y => y.id === x.id); if (i >= 0) l[i] = x; else l.push(x); return l; };
  const U = () => uidRef.current;

  const store: Store = useMemo(() => ({
    db, status, error, reload,
    saveTurma: t => run(d => { upsertById(d.turmas, t); return d; }, async () => { must(await supabase.from('turmas').upsert({ ...turmaToRow(t), user_id: U() }), 'turma'); }, 'Turma salva.'),
    deleteTurma: id => run(d => {
      const t = turmaOf(d, id);
      (['planejamentos', 'semanais', 'mensais', 'relatorios'] as const).forEach(k => (d[k] as any[]).forEach(p => { if (p.turmaId === id && t) p.turmaNome = t.nome; }));
      d.turmas = d.turmas.filter(x => x.id !== id); return d;
    }, async () => {
      const cur = dbRef.current; const t = turmaOf(cur, id);
      if (t) for (const k of ['diario', 'semanal', 'mensal', 'relatorio'] as DocKind[]) for (const p of (cur[COLL[k]] as any[]).filter(p => p.turmaId === id))
        must(await supabase.from(tableOf(k)).update({ data: { ...p, turmaNome: t.nome } }).eq('id', p.id), 'documento');
      must(await supabase.from('turmas').delete().eq('id', id), 'turma');
    }, 'Turma excluída.'),
    saveObjetivo: o => run(d => { upsertById(d.objetivos, o); return d; }, async () => { must(await supabase.from('objetivos').upsert({ ...objToRow(o), user_id: U() }), 'objetivo'); }, 'Objetivo salvo.'),
    deleteObjetivo: id => run(d => { d.objetivos = d.objetivos.filter(x => x.id !== id); d.atividades.forEach(a => { a.objetivos = a.objetivos.filter(i => i !== id); }); return d; }, async () => {
      const aff = dbRef.current.atividades.filter(a => a.objetivos.includes(id));
      for (const a of aff) must(await supabase.from('atividades').update({ objetivo_ids: a.objetivos.filter(i => i !== id) }).eq('id', a.id), 'atividade');
      must(await supabase.from('objetivos').delete().eq('id', id), 'objetivo');
    }, 'Objetivo excluído.'),
    saveAtividade: a => run(d => { upsertById(d.atividades, a); return d; }, async () => { must(await supabase.from('atividades').upsert({ ...actToRow(a), user_id: U() }), 'atividade'); }, 'Atividade salva.'),
    deleteAtividade: id => run(d => { d.atividades = d.atividades.filter(x => x.id !== id); d.favoritos = d.favoritos.filter(x => x !== id); return d; }, async () => { must(await supabase.from('atividades').delete().eq('id', id), 'atividade'); }, 'Atividade excluída.'),
    toggleFavorito: async id => {
      const on = dbRef.current.favoritos.includes(id);
      await run(d => { d.favoritos = on ? d.favoritos.filter(x => x !== id) : [...d.favoritos, id]; return d; }, async () => {
        if (on) must(await supabase.from('favoritos').delete().eq('atividade_id', id), 'favorito'); else must(await supabase.from('favoritos').insert({ atividade_id: id, user_id: U() }), 'favorito');
      });
    },
    saveDoc: <T extends AnyDoc>(kind: DocKind, doc: T) => {
      const d2: any = { ...clone(doc), atualizadoEm: nowIso() }; if (!d2.criadoEm) d2.criadoEm = d2.atualizadoEm;
      const t = turmaOf(dbRef.current, d2.turmaId); if (t) d2.turmaNome = t.nome;
      return run(d => { const l = d[COLL[kind]] as any[]; const i = l.findIndex(x => x.id === d2.id); if (i >= 0) l[i] = d2; else l.unshift(d2); return d; },
        async () => { const { id, ...data } = d2; must(await supabase.from(tableOf(kind)).upsert({ id, kind, data, user_id: U() }), 'documento'); });
    },
    deleteDoc: (kind, id) => run(d => { (d as any)[COLL[kind]] = ((d as any)[COLL[kind]] as any[]).filter(x => x.id !== id); return d; }, async () => { must(await supabase.from(tableOf(kind)).delete().eq('id', id), 'documento'); }),
    saveEvento: e => run(d => { upsertById(d.eventos, e); return d; }, async () => { must(await supabase.from('eventos').upsert({ ...evToRow(e), user_id: U() }), 'evento'); }, 'Salvo no calendário.'),
    deleteEvento: id => run(d => { d.eventos = d.eventos.filter(x => x.id !== id); return d; }, async () => { must(await supabase.from('eventos').delete().eq('id', id), 'evento'); }),
    saveConfig: async c => { await run(d => { d.config = { ...d.config, ...c }; return d; }, async () => { const cfg = dbRef.current.config; must(await supabase.from('config').upsert({ user_id: U(), ...cfg, seed_imported: dbRef.current.seedImported, relatorio_importacao: dbRef.current.relatorioImport }), 'config'); }); },
    replaceAll: async next => {
      const u = U(); setStatus('loading');
      try {
        for (const t of ['favoritos', 'planejamentos', 'documentos', 'eventos', 'atividades', 'objetivos', 'turmas'])
          must(await supabase.from(t).delete().eq('user_id', u), t);
        const ins = async (t: string, rows: any[]) => { for (const c of chunk(rows)) must(await supabase.from(t).insert(c.map(r => ({ ...r, user_id: u }))), t); };
        await ins('turmas', next.turmas.map(turmaToRow)); await ins('objetivos', next.objetivos.map(objToRow)); await ins('atividades', next.atividades.map(actToRow));
        await ins('favoritos', next.favoritos.map(id => ({ atividade_id: id })));
        const docRows = (kinds: DocKind[]) => kinds.flatMap(k => (next[COLL[k]] as any[]).map(({ id, ...data }) => ({ id, kind: k, data })));
        await ins('planejamentos', docRows(['diario', 'semanal', 'mensal'])); await ins('documentos', docRows(['relatorio', 'registro']));
        await ins('eventos', next.eventos.map(evToRow));
        must(await supabase.from('config').upsert({ user_id: u, ...next.config, seed_imported: true, relatorio_importacao: next.relatorioImport }), 'config');
        await reload(); return true;
      } catch (e: any) { ui.toast('Falha ao gravar os dados: ' + (e.message || e)); await reload(); return false; }
    },
    startEmpty: async () => { setDb(d => ({ ...d, seedImported: true })); dbRef.current = { ...dbRef.current, seedImported: true }; try { must(await supabase.from('config').upsert({ user_id: U(), ...dbRef.current.config, seed_imported: true, relatorio_importacao: [] }), 'config'); } catch (e: any) { ui.toast('Falha: ' + (e.message || e)); } },
    loadInitialData: async () => { const [{ buildInitialDB }, seed] = await Promise.all([import('./legacy'), import('../data/seed.json')]); return store.replaceAll(buildInitialDB((seed as any).default)); }
  }), [db, status, error, reload, run]);
  // loadInitialData referencia "store" para chamar replaceAll
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
