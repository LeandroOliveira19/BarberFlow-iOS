// #JSON: pedidos à API (a mesma da app Android), index.php?r=<rota>; as respostas vêm em JSON.
import type { Barbearia, Barbeiro, Review, Servico } from '../dados/tipos';

/** Servidor da UA por omissão; para testar com o XAMPP do PC: EXPO_PUBLIC_API_BASE=http://10.0.2.2:8080/projeto/projeto/api/v1/index.php */
export const API_BASE = process.env.EXPO_PUBLIC_API_BASE ?? 'https://esan-tesp-ds-paw.web.ua.pt/tesp-ds-g9/projeto/api/v1/index.php';
export const SLUG = 'rlbarber';

export type Resultado<T> =
  | { ok: true; dados: T }
  | { ok: false; mensagem: string; codigo: string | null; tentativasRestantes?: number };

export type MarcacaoApi = {
  id: number; estado: string; inicio: string; fim: string; servico_nome: string; barbeiro_nome: string;
  para_nome?: string | null; servico_id?: number | null; barbeiro_id?: number | null;
};
export type NovaMarcacao = {
  marcacao_id: number; estado: string; codigo_expira_em: string | null; email_enviado: boolean; token_pendente: string; codigo_dev: string | null;
};
export type Verificacao = { marcacao_id: number; estado: string; token: string };
export type Reenvio = { codigo_expira_em: string; email_enviado: boolean; codigo_dev: string | null };

/** Faz o pedido e converte tudo (sucesso, erro da API, falha de rede) num Resultado. */
// #JSON: faz o pedido e converte a resposta JSON (ou o erro) num Resultado
async function pedido<T>(rota: string, opcoes: { query?: Record<string, string | number | undefined>; corpo?: object } = {}): Promise<Resultado<T>> {
  const qs = new URLSearchParams({ r: rota });
  for (const [k, v] of Object.entries(opcoes.query ?? {})) if (v !== undefined) qs.set(k, String(v));
  let resp: Response;
  try {
    resp = await fetch(`${API_BASE}?${qs.toString()}`, {
      method: opcoes.corpo ? 'POST' : 'GET',
      headers: { Accept: 'application/json', ...(opcoes.corpo ? { 'Content-Type': 'application/json' } : {}) },
      body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
    });
  } catch {
    return { ok: false, mensagem: 'Não foi possível contactar o servidor.', codigo: 'sem_ligacao' };
  }
  let json: any = null;
  try { json = await resp.json(); } catch { /* ex.: HTML de erro do servidor */ }
  if (resp.ok && json !== null) return { ok: true, dados: json as T };
  const erro = json?.erro;
  if (erro?.mensagem) return { ok: false, mensagem: erro.mensagem, codigo: erro.codigo ?? null, tentativasRestantes: erro.tentativas_restantes };
  return json === null && resp.ok
    ? { ok: false, mensagem: 'Resposta inesperada do servidor. Tenta de novo.', codigo: 'resposta_invalida' }
    : { ok: false, mensagem: `Ocorreu um erro no servidor (${resp.status}). Tenta de novo.`, codigo: null };
}

export const api = {
  barbearia: () => pedido<Barbearia>(`barbearias/${SLUG}`),
  servicos: () => pedido<Servico[]>(`barbearias/${SLUG}/servicos`),
  equipa: () => pedido<Barbeiro[]>(`barbearias/${SLUG}/equipa`),
  reviews: () => pedido<Review[]>(`barbearias/${SLUG}/reviews`),
  disponibilidade: (servicoId: number, barbeiroId: number, data: string) =>
    pedido<{ data: string; slots: string[] }>(`barbearias/${SLUG}/disponibilidade`, { query: { servico_id: servicoId, barbeiro_id: barbeiroId, data } }),
  criarMarcacao: (p: { servico_id: number; barbeiro_id: number; data: string; hora: string; nome: string; telemovel: string; email: string; para_nome: string | null }) =>
    pedido<NovaMarcacao>(`barbearias/${SLUG}/marcacoes`, { corpo: p }),
  verificar: (id: number, codigo: string, tokenPendente: string) =>
    pedido<Verificacao>(`marcacoes/${id}/verificar`, { corpo: { codigo, token_pendente: tokenPendente } }),
  reenviar: (id: number, tokenPendente: string) => pedido<Reenvio>(`marcacoes/${id}/reenviar`, { corpo: { token_pendente: tokenPendente } }),
  marcacoes: (pares: { id: number; token: string }[]) =>
    // No corpo, para os tokens não ficarem no URL (nem nos registos do servidor)
    pedido<MarcacaoApi[]>('marcacoes', { corpo: { tokens: pares.map((p) => `${p.id}:${p.token}`).join(',') } }),
  cancelar: (id: number, token: string) => pedido<MarcacaoApi>(`marcacoes/${id}/cancelar`, { corpo: { token } }),
};
