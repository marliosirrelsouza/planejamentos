import logoUrl from '../lib/logo.png';

export interface Logo { bytes: Uint8Array; dataUrl: string; }
let cache: Promise<Logo | null> | null = null;

/** Carrega o logo (PNG) uma única vez; devolve null se não for possível (a exportação segue sem logo). */
export function loadLogo(): Promise<Logo | null> {
  return cache ||= (async () => {
    try {
      const r = await fetch(logoUrl); if (!r.ok) return null;
      const bytes = new Uint8Array(await r.arrayBuffer());
      let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { bytes, dataUrl: 'data:image/png;base64,' + btoa(bin) };
    } catch { return null; }
  })();
}
