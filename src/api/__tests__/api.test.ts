// #TESTES #JSON: os tokens das marcações vão no corpo do pedido, nunca no URL (ficariam nos registos do servidor).
import { afterEach, expect, jest, test } from '@jest/globals';
import { api } from '..';

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

test('marcacoes envia os tokens por POST, no corpo', async () => {
  const falso = jest.fn(async (_url: string, _opcoes: RequestInit) => ({ ok: true, status: 200, json: async () => [] }));
  globalThis.fetch = falso as unknown as typeof fetch;

  const r = await api.marcacoes([{ id: 7, token: 'segredo' }, { id: 8, token: 'outro' }]);

  expect(r).toEqual({ ok: true, dados: [] });
  const [url, opcoes] = falso.mock.calls[0];
  expect(url).not.toContain('segredo');
  expect(opcoes.method).toBe('POST');
  expect(JSON.parse(String(opcoes.body))).toEqual({ tokens: '7:segredo,8:outro' });
});
