import type { Relatorio } from './types';

export const RFIELDS: [keyof Relatorio, string][] = [['experiencias', 'Experiências trabalhadas'], ['avancos', 'Avanços observados'], ['motores', 'Aspectos motores'], ['sensoriais', 'Aspectos sensoriais'], ['social', 'Interação social'], ['participacao', 'Participação nas propostas'], ['autonomia', 'Autonomia'], ['observacoes', 'Observações do professor']];
export const RCHIPS: Record<string, string[]> = {
  motores: ['rolar', 'engatinhar', 'rastejar', 'sentar', 'ficar em pé com apoio', 'caminhar', 'correr', 'saltar', 'equilibrar-se'],
  sensoriais: ['texturas', 'sons', 'cores', 'cheiros', 'materiais naturais'],
  social: ['interage com os colegas', 'busca o adulto de referência', 'compartilha materiais'],
  participacao: ['participa com curiosidade', 'observa antes de participar', 'escolhe as brincadeiras'],
  autonomia: ['escolhe materiais', 'explora o espaço com segurança', 'pede ajuda quando precisa']
};

export const endDot = (s: string) => { s = s.trim(); return /[.!?]$/.test(s) ? s : s + '.'; };
export const lowerStart = (s: string, nome?: string) => {
  s = s.trim(); const first = (nome || '').split(' ')[0]; if (first && s.startsWith(first)) return s;
  return /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
};

type Campos = Pick<Relatorio, 'crianca' | 'experiencias' | 'avancos' | 'motores' | 'sensoriais' | 'social' | 'participacao' | 'autonomia' | 'observacoes'>;

/** Monta o parecer só com o que o professor informou. `fx` = faixas etárias da turma. */
export function genTexto(d: Campos, fx: string[]): string {
  const nome = d.crianca.trim(), suj = nome || 'o grupo', de = nome ? 'de ' + nome : 'do grupo';
  const filled = RFIELDS.some(([k]) => String(d[k as keyof Campos] ?? '').trim()); if (!filled) return '';
  let intro: string;
  if (fx.includes('0 a 6 meses') || fx.includes('7 a 12 meses')) intro = `Durante este período, ${suj} participou das vivências de movimento, que acontecem por meio do contato, das brincadeiras e das interações, respeitando o tempo e as possibilidades de cada bebê.`;
  else if (fx.includes('1 a 2 anos') && !fx.includes('2 a 3 anos')) intro = `Durante este período, ${suj} participou das brincadeiras e experiências de movimento, explorando o corpo, os objetos e os espaços no seu próprio ritmo.`;
  else intro = `Durante este período, ${suj} participou das brincadeiras, dos circuitos e das vivências de movimento, ampliando as possibilidades de expressão e de exploração do corpo.`;
  const P = [intro], t = (k: keyof Campos) => d[k].trim();
  if (t('experiencias')) P.push(`Entre as experiências vividas, destacam-se: ${t('experiencias').replace(/[.\s]+$/, '')}.`);
  if (t('motores')) P.push(`Nos aspectos motores, ${endDot(lowerStart(t('motores'), nome))}`);
  if (t('sensoriais')) P.push(`Nas explorações sensoriais, ${endDot(lowerStart(t('sensoriais'), nome))}`);
  if (t('social')) P.push(`Na interação com os colegas e os adultos, ${endDot(lowerStart(t('social'), nome))}`);
  if (t('participacao')) P.push(`Em relação à participação nas propostas, ${endDot(lowerStart(t('participacao'), nome))}`);
  if (t('autonomia')) P.push(`Quanto à autonomia, ${endDot(lowerStart(t('autonomia'), nome))}`);
  if (t('avancos')) P.push(`Entre os avanços observados, ${endDot(lowerStart(t('avancos'), nome))}`);
  if (t('observacoes')) P.push(endDot(t('observacoes').replace(/^./, c => c.toUpperCase())));
  P.push(`Seguimos acompanhando e apoiando o desenvolvimento ${de}, valorizando cada conquista no seu tempo.`);
  return P.join('\n\n');
}
