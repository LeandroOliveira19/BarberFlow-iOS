// #TESTES #DEFINICOES: preferências guardadas e hora do lembrete.
import { describe, expect, test } from '@jest/globals';
import { codigoParaMostrar, lerPreferencias, momentoLembrete, PREFERENCIAS_OMISSAO } from '..';

describe('preferências guardadas', () => {
  test('sem nada guardado: lembrete 1 dia antes, sem calendário, com vibração', () => {
    expect(lerPreferencias(null)).toEqual({ lembrete: true, antecedencia: 1440, calendario: false, vibracao: true });
    expect(PREFERENCIAS_OMISSAO.antecedencia).toBe(1440);
  });
  test('lê o que foi guardado', () => {
    expect(lerPreferencias('{"lembrete":false,"antecedencia":60,"calendario":true,"vibracao":false}'))
      .toEqual({ lembrete: false, antecedencia: 60, calendario: true, vibracao: false });
  });
  test('valores estranhos ou JSON estragado voltam ao valor por omissão', () => {
    expect(lerPreferencias('{"lembrete":"sim","antecedencia":45,"vibracao":0}')).toEqual(PREFERENCIAS_OMISSAO);
    expect(lerPreferencias('{isto não é json')).toEqual(PREFERENCIAS_OMISSAO);
    expect(lerPreferencias('[1,2]')).toEqual(PREFERENCIAS_OMISSAO);
  });
});

describe('hora do lembrete', () => {
  const agora = '2026-12-04 10:00:00';
  test('1 dia, 2 horas ou 1 hora antes do início', () => {
    expect(momentoLembrete('2026-12-07 15:30:00', 1440, agora)).toBe('2026-12-06 15:30:00');
    expect(momentoLembrete('2026-12-07 15:30:00', 120, agora)).toBe('2026-12-07 13:30:00');
    expect(momentoLembrete('2026-12-07 00:30:00', 60, agora)).toBe('2026-12-06 23:30:00');
  });
  test('se a hora do lembrete já passou, não há lembrete', () => {
    expect(momentoLembrete('2026-12-04 18:00:00', 1440, agora)).toBeNull();
    expect(momentoLembrete('2026-12-04 11:00:00', 60, agora)).toBeNull(); // exatamente agora
    expect(momentoLembrete('2026-12-04 09:00:00', 60, agora)).toBeNull(); // marcação já passou
  });
});

describe('#CODIGO no ecrã de confirmação', () => {
  test('aparece só se o email não foi enviado', () => {
    expect(codigoParaMostrar('123456', false)).toBe('123456');
    expect(codigoParaMostrar('123456', true)).toBeNull();
  });
  test('sem código do servidor (ou vazio) não mostra nada', () => {
    expect(codigoParaMostrar(null, false)).toBeNull();
    expect(codigoParaMostrar('  ', false)).toBeNull();
  });
});
