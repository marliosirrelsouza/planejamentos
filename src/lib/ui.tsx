import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface UI { toast: (msg: string) => void; confirm: (msg: string, onYes: () => void, label?: string) => void; }
const Ctx = createContext<UI | null>(null);
export const useUI = () => { const c = useContext(Ctx); if (!c) throw new Error('useUI fora do UIProvider'); return c; };

export function UIProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState(''); const t = useRef<number>(0);
  const [cf, setCf] = useState<{ msg: string; yes: () => void; label: string } | null>(null);
  const toast = useCallback((m: string) => { setMsg(m); window.clearTimeout(t.current); t.current = window.setTimeout(() => setMsg(''), 2800); }, []);
  const confirm = useCallback((m: string, yes: () => void, label = 'Excluir') => setCf({ msg: m, yes, label }), []);
  const v = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  return (<Ctx.Provider value={v}>{children}
    {msg && <div className="toast" role="status">{msg}</div>}
    {cf && <Modal onClose={() => setCf(null)}><h2>Confirmar</h2><p>{cf.msg}</p>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => setCf(null)}>Cancelar</button>
        <button className="btn d" onClick={() => { const y = cf.yes; setCf(null); y(); }}>{cf.label}</button></div></Modal>}
  </Ctx.Provider>);
}

export function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (<div className="modalbg" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div className="modal" role="dialog" aria-modal="true">{children}</div></div>);
}
