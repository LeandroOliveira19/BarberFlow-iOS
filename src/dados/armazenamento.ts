// #MANTER_LOGIN: dados guardados no telemóvel (AsyncStorage): cliente, sessão, marcações e marcação por confirmar.
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MarcacaoLocal } from './tipos';

export type Cliente = { nome: string; telemovel: string; email: string };
/** Marcação criada mas ainda por confirmar com o código (para voltar ao ecrã do código). */
export type Pendente = { id: number; token: string; expiraEm: string | null; codigoDev: string | null; emailEnviado: boolean; resumo: MarcacaoLocal };

const CHAVES = { cliente: 'cliente', sessao: 'sessao_ativa', marcacoes: 'marcacoes', pendente: 'pendente' } as const;

async function ler<T>(chave: string, omissao: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(chave);
    return v === null ? omissao : (JSON.parse(v) as T);
  } catch {
    return omissao;
  }
}
const escrever = (chave: string, valor: unknown) => AsyncStorage.setItem(chave, JSON.stringify(valor));

export const armazenamento = {
  cliente: () => ler<Cliente | null>(CHAVES.cliente, null),
  guardarCliente: (c: Cliente) => escrever(CHAVES.cliente, c),

  // #MANTER_LOGIN: a sessão fica no AsyncStorage e continua depois de fechar a app
  sessaoAtiva: () => ler<boolean>(CHAVES.sessao, false),
  marcarSessao: (ativa: boolean) => escrever(CHAVES.sessao, ativa),

  /** Mais recentes primeiro. */
  marcacoes: async () => (await ler<MarcacaoLocal[]>(CHAVES.marcacoes, [])).sort((a, b) => (a.inicio < b.inicio ? 1 : -1)),
  guardarMarcacoes: (lista: MarcacaoLocal[]) => escrever(CHAVES.marcacoes, lista),
  async guardarMarcacao(m: MarcacaoLocal) {
    const lista = (await ler<MarcacaoLocal[]>(CHAVES.marcacoes, [])).filter((x) => x.id !== m.id);
    await escrever(CHAVES.marcacoes, [...lista, m]);
  },

  pendente: () => ler<Pendente | null>(CHAVES.pendente, null),
  guardarPendente: (p: Pendente) => escrever(CHAVES.pendente, p),
  limparPendente: () => AsyncStorage.removeItem(CHAVES.pendente),

  /** Terminar sessão: apaga tudo o que é do cliente neste telemóvel (as marcações continuam válidas na barbearia). */
  terminarSessao: () => AsyncStorage.multiRemove([CHAVES.cliente, CHAVES.sessao, CHAVES.marcacoes, CHAVES.pendente]),
};
