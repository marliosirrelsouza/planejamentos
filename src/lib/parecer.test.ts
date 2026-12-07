import { describe, it, expect } from 'vitest';
import { genTexto, lowerStart, endDot } from './parecer';

const base = { crianca: '', experiencias: '', avancos: '', motores: '', sensoriais: '', social: '', participacao: '', autonomia: '', observacoes: '' };

describe('genTexto', () => {
  it('vazio quando nada informado', () => expect(genTexto(base, ['1 a 2 anos'])).toBe(''));
  it('usa só o informado, com grupo e fecho', () => {
    const x = genTexto({ ...base, motores: 'Engatinha com segurança' }, ['2 a 3 anos']);
    const p = x.split('\n\n');
    expect(p).toHaveLength(3);
    expect(p[0]).toContain('participou das brincadeiras, dos circuitos');
    expect(p[1]).toBe('Nos aspectos motores, engatinha com segurança.');
    expect(p[2]).toBe('Seguimos acompanhando e apoiando o desenvolvimento do grupo, valorizando cada conquista no seu tempo.');
    expect(x).not.toContain('sensoriais');
  });
  it('bebês e criança nomeada', () => {
    const x = genTexto({ ...base, crianca: 'Ana Lima', experiencias: 'rolar, texturas.' }, ['0 a 6 meses']);
    expect(x).toContain('Durante este período, Ana Lima participou das vivências');
    expect(x).toContain('destacam-se: rolar, texturas.');
    expect(x).toContain('desenvolvimento de Ana Lima');
  });
  it('1 a 2 anos sem 2 a 3', () => expect(genTexto({ ...base, avancos: 'x' }, ['1 a 2 anos'])).toContain('no seu próprio ritmo'));
});
describe('helpers', () => {
  it('lowerStart preserva o nome', () => { expect(lowerStart('Ana corre', 'Ana Lima')).toBe('Ana corre'); expect(lowerStart('Corre bem', 'Ana')).toBe('corre bem'); });
  it('endDot', () => { expect(endDot('a ')).toBe('a.'); expect(endDot('a!')).toBe('a!'); });
});
