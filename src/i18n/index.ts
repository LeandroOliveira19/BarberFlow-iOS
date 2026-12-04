// Textos da app em português e inglês; a língua é a do telemóvel (inglês para qualquer língua que não seja português).
import { getLocales } from 'expo-localization';

import { chaveErro, usarMensagemDoServidor } from '../regras';
import { en } from './en';
import { pt } from './pt';

export type Textos = typeof pt;

export const idioma: 'pt' | 'en' = getLocales()[0]?.languageCode === 'pt' ? 'pt' : 'en';
const textos: Record<string, string> = idioma === 'pt' ? pt : en;

/** Texto traduzido; {nome} é trocado pelos valores dados. */
export function t(chave: keyof Textos, valores: Record<string, string | number> = {}): string {
  const base = textos[chave] ?? pt[chave] ?? String(chave);
  return base.replace(/\{(\w+)\}/g, (_, k) => String(valores[k] ?? ''));
}

/** Mensagem de erro a mostrar: em português a do servidor; noutra língua a tradução pelo código. */
export function textoErro(erro: { mensagem: string; codigo: string | null }): string {
  if (usarMensagemDoServidor(idioma, erro.codigo)) return erro.mensagem;
  return t(chaveErro(erro.codigo) as keyof Textos);
}
