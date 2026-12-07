import type { ReactNode } from 'react';
import { Ico } from '../lib/icons';
import { CAMPOS } from '../lib/constants';
import type { DB } from '../lib/types';

/** Cabeçalho de página: título, subtítulo e ações à direita. */
export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return <div className="top"><div className="t"><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div><div className="row">{right}</div></div>;
}
/** Botão padrão. cls: '' | 'p' (primário) | 's' (pequeno) | 'd' (perigo). */
export function Btn({ icon, cls = '', children, ...rest }: { icon?: string; cls?: string; children?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`btn ${cls}`.trim()}>{icon ? <Ico n={icon} /> : null}{children}</button>;
}
/** <option>s a partir de strings ou pares [valor, rótulo]. */
export function Opts({ items, empty }: { items: (string | number | [string | number, string])[]; empty?: string }) {
  return <>{empty !== undefined ? <option value="">{empty}</option> : null}{items.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={String(v)} value={v}>{l}</option>; })}</>;
}
export const CampoOpts = ({ empty }: { empty?: string }) => <Opts items={Object.entries(CAMPOS)} empty={empty} />;
export const TurmaOpts = ({ db, empty }: { db: DB; empty?: string }) => <Opts items={db.turmas.map(t => [t.id, t.nome] as [string, string])} empty={empty} />;
export const Chip = ({ cls = '', children }: { cls?: string; children: ReactNode }) => <span className={`chip ${cls}`.trim()}>{children}</span>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const Banner = ({ children, warn }: { children: ReactNode; warn?: boolean }) => <div className="banner" style={warn ? { background: 'var(--sun-soft)', borderColor: 'var(--sun)' } : undefined}>{children}</div>;

/** Marca campos [data-req] vazios; devolve false se algum estiver vazio. */
export function reqCheck(root: HTMLElement | null, toast: (m: string) => void): boolean {
  if (!root) return true; let ok = true;
  root.querySelectorAll<HTMLInputElement>('[data-req]').forEach(el => { const bad = !String(el.value).trim(); el.classList.toggle('bad', bad); if (bad) ok = false; });
  if (!ok) toast('Preencha os campos obrigatórios destacados.');
  return ok;
}
/** Texto de lista: "a, b\nc" -> ['a','b','c'] */
export const splitList = (v: string) => v.split(/[\n,]+/).map(x => x.trim()).filter(Boolean);
