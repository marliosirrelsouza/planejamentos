/** Salva um arquivo gerado: no iPhone/iPad usa a folha de compartilhamento; nos demais, uma âncora de download. */
export async function download(filename: string, blob: Blob, toast?: (m: string) => void): Promise<void> {
  try {
    const f = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: filename }); return; } catch (e) { if ((e as { name?: string })?.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  } catch {
    toast?.('Não foi possível salvar o arquivo neste ambiente.');
  }
}
