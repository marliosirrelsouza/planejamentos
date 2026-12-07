import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, type NavigateFunction } from 'react-router-dom';
import { useStore } from './store';
import type { AnyDoc, DocKind } from './types';
import { clone } from './utils';

export const ROUTE_OF: Record<DocKind, string> = { diario: '/diario', semanal: '/semanal', mensal: '/mensal', relatorio: '/relatorios', registro: '/relatorios' };
const DKEY = 'mni_draft_v1';
export interface Draft { kind: DocKind; d: AnyDoc }
export const readDraft = (kind: DocKind): Draft | null => { try { const x = JSON.parse(localStorage.getItem(DKEY) || 'null'); return x && x.kind === kind ? x : null; } catch { return null; } };
export const clearDraft = () => { try { localStorage.removeItem(DKEY); } catch { /* sem storage */ } };

/** Abre um documento no editor da página correspondente (navega se preciso). */
export function openEditorNav(navigate: NavigateFunction, kind: DocKind, doc: AnyDoc, saved: boolean) {
  navigate(ROUTE_OF[kind], { state: { open: { kind, doc: clone(doc), saved } } });
}

export interface EditorApi<T extends AnyDoc> {
  /** Documento em edição (null = mostrar a lista). */
  d: T | null; saved: boolean; autosaveMsg: string;
  open: (doc: T, saved: boolean) => void;
  /** Altera o documento (recebe um clone mutável) e dispara autosave/rascunho. */
  patch: (fn: (d: T) => void) => void;
  /** Grava na nuvem (insere ou atualiza). Depois disso o documento passa a ser "salvo". */
  save: () => Promise<boolean>;
  close: () => void;
  draft: Draft | null; discardDraft: () => void;
}

/**
 * Estado de edição de um tipo de documento: autosave (documento já salvo, 700 ms) ou rascunho local (documento novo).
 * Também abre documentos vindos de outras telas via openEditorNav (location.state.open).
 */
export function useDocEditor<T extends AnyDoc>(kind: DocKind): EditorApi<T> {
  const store = useStore(); const loc = useLocation(); const nav = useNavigate();
  const [ed, setEd] = useState<{ d: T; saved: boolean } | null>(null);
  const [msg, setMsg] = useState(''); const [draft, setDraft] = useState<Draft | null>(() => readDraft(kind));
  const timer = useRef<number>(0); const edRef = useRef(ed); edRef.current = ed;
  const saveDoc = store.saveDoc;

  useEffect(() => {
    const o = (loc.state as any)?.open;
    if (o && o.kind === kind) { setEd({ d: o.doc as T, saved: !!o.saved }); setMsg(''); nav(loc.pathname, { replace: true, state: null }); }
  }, [loc.state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const open = useCallback((doc: T, saved: boolean) => { setEd({ d: clone(doc), saved }); setMsg(''); }, []);
  const patch = useCallback((fn: (d: T) => void) => {
    const cur = edRef.current; if (!cur) return;
    const d = clone(cur.d); fn(d); const next = { ...cur, d }; edRef.current = next; setEd(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const e = edRef.current; if (!e) return;
      if (e.saved) { const ok = await saveDoc(kind, e.d); setMsg(ok ? 'Alterações salvas automaticamente.' : 'Não foi possível salvar. Tente de novo.'); }
      else { try { localStorage.setItem(DKEY, JSON.stringify({ kind, d: e.d })); } catch { /* sem storage */ } setMsg('Rascunho guardado automaticamente (ainda não salvo na lista).'); }
    }, 700);
  }, [kind, saveDoc]);
  const save = useCallback(async () => {
    const e = edRef.current; if (!e) return false; window.clearTimeout(timer.current);
    const ok = await saveDoc(kind, e.d); if (ok) { clearDraft(); setDraft(null); const n = { ...e, saved: true }; edRef.current = n; setEd(n); setMsg('Alterações salvas automaticamente.'); }
    return ok;
  }, [kind, saveDoc]);
  const close = useCallback(() => { window.clearTimeout(timer.current); setEd(null); setDraft(readDraft(kind)); }, [kind]);
  const discardDraft = useCallback(() => { clearDraft(); setDraft(null); }, []);
  return { d: ed ? ed.d : null, saved: ed?.saved ?? false, autosaveMsg: msg, open, patch, save, close, draft, discardDraft };
}
