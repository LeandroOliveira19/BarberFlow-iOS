// Regras novas da app iOS: carrossel de uma semana, data do calendário e texto sem cortes.
import { describe, expect, test } from '@jest/globals';
import { alturaLinha, avaliarData, diasDaSemana } from '..';

describe('dias do carrossel e outra data', () => {
  const abertos = [1, 2, 3, 4, 5, 6];
  test('o carrossel mostra só uma semana (hoje e os 6 dias seguintes)', () => {
    const dias = diasDaSemana('2026-11-23', 30, abertos);
    expect(dias).toHaveLength(7);
    expect(dias[6]).toEqual({ data: '2026-11-29', aberto: false });
  });
  test('se a barbearia só deixa marcar 3 dias à frente, mostra só esses', () => {
    expect(diasDaSemana('2026-11-23', 3, abertos)).toHaveLength(4);
  });
  test('data do calendário: aberta, fechada ou fora do prazo', () => {
    expect(avaliarData('2026-12-01', '2026-11-23', 30, abertos)).toBe('ok'); // terça
    expect(avaliarData('2026-11-29', '2026-11-23', 30, abertos)).toBe('fechado'); // domingo
    expect(avaliarData('2026-12-24', '2026-11-23', 30, abertos)).toBe('fora'); // 31 dias depois
    expect(avaliarData('2026-11-22', '2026-11-23', 30, abertos)).toBe('fora'); // ontem
    expect(avaliarData('2026-11-23', '2026-11-23', 0, abertos)).toBe('ok'); // hoje, com prazo 0
  });
});

describe('texto sem cortes', () => {
  test('letra maior do que a altura da linha ganha altura suficiente', () => {
    expect(alturaLinha(24, 22)).toBe(30);
    expect(alturaLinha(24, undefined)).toBe(30);
  });
  test('altura já folgada ou sem tamanho fica igual', () => {
    expect(alturaLinha(16, 22)).toBe(22);
    expect(alturaLinha(undefined, 22)).toBe(22);
    expect(alturaLinha(undefined, undefined)).toBeUndefined();
  });
});
