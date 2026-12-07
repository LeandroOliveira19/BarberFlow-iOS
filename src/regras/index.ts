// #REGRAS: regras da app (as mesmas da Android), funções puras testadas com Jest.
import type { MarcacaoLocal } from '../dados/tipos';

/** "2026-11-24 15:00:00" → milissegundos (as duas datas comparadas estão na mesma hora de Lisboa). */
function ms(dataHora: string): number {
  const [d, h = '00:00:00'] = dataHora.split(' ');
  const [a, me, di] = d.split('-').map(Number);
  const [ho, mi, se = 0] = h.split(':').map(Number);
  return Date.UTC(a, me - 1, di, ho, mi, se);
}

/* ---------- Marcar ---------- */

export type DiaCarrossel = { data: string; aberto: boolean };

/** Dias de hoje até daqui a maxDias; os dias da semana (1 = segunda … 7 = domingo) fora de "abertos" ficam fechados. */
export function diasCarrossel(hoje: string, maxDias: number, abertos: number[]): DiaCarrossel[] {
  const base = ms(hoje);
  return Array.from({ length: Math.max(maxDias, 0) + 1 }, (_, i) => {
    const d = new Date(base + i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const diaSemana = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
    return { data: iso, aberto: abertos.includes(diaSemana) };
  });
}

/** O carrossel mostra uma semana (hoje e os 6 dias seguintes), ou menos se a barbearia não deixar marcar tão à frente. */
export const diasDaSemana = (hoje: string, maxDias: number, abertos: number[]): DiaCarrossel[] =>
  diasCarrossel(hoje, Math.min(maxDias, 6), abertos);

/** Data escolhida no calendário: 'ok', 'fechado' (dia sem atendimento) ou 'fora' (antes de hoje ou depois do prazo). */
export function avaliarData(data: string, hoje: string, maxDias: number, abertos: number[]): 'ok' | 'fechado' | 'fora' {
  const dias = Math.round((ms(data) - ms(hoje)) / 86_400_000);
  if (dias < 0 || dias > Math.max(maxDias, 0)) return 'fora';
  const d = new Date(ms(data)).getUTCDay();
  return abertos.includes(d === 0 ? 7 : d) ? 'ok' : 'fechado';
}

/** Horários da manhã (antes das 12:00) e da tarde. */
export function separarPorPeriodo(slots: string[]): [string[], string[]] {
  return [slots.filter((s) => s < '12:00'), slots.filter((s) => s >= '12:00')];
}

/** Início + minutos, no formato da API ("2026-12-07 10:00:00" + 45 → "2026-12-07 10:45:00"). */
export function somarMinutos(dataHora: string, minutos: number): string {
  return new Date(ms(dataHora) + minutos * 60_000).toISOString().slice(0, 19).replace('T', ' ');
}

/* ---------- Marcações ---------- */

/** Pode cancelar ou remarcar se estiver confirmada e faltarem pelo menos `horas` (o servidor volta a confirmar). */
export function podeAlterar(estado: string, inicio: string, agora: string, horas: number): boolean {
  return estado === 'confirmada' && ms(inicio) - ms(agora) >= horas * 3_600_000;
}

/** Contactar a barbearia faz sentido numa marcação confirmada que ainda não aconteceu. */
export const podeContactar = (m: MarcacaoLocal, agora: string): boolean => m.estado === 'confirmada' && m.inicio > agora;

/** "Marcar outra vez": numa marcação que já passou, se soubermos o serviço e o barbeiro. */
export const podeMarcarOutraVez = (m: MarcacaoLocal, agora: string): boolean =>
  m.servicoId != null && m.barbeiroId != null && !podeContactar(m, agora);

/** A próxima marcação do cliente (para o Início), ou null. */
export function proximaMarcacao(lista: MarcacaoLocal[], agora: string): MarcacaoLocal | null {
  const futuras = lista.filter((m) => podeContactar(m, agora)).sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
  return futuras[0] ?? null;
}

/** Dias de calendário entre hoje e a marcação: 0 = hoje, 1 = amanhã. */
export const diasAte = (inicio: string, agora: string): number =>
  Math.round((ms(inicio.slice(0, 10)) - ms(agora.slice(0, 10))) / 86_400_000);

/* ---------- Contactos e apresentação ---------- */

/** Número para o WhatsApp ("912 345 678" → "351912345678"); null se não for telemóvel português. */
export function numeroWhatsApp(telefone: string | null | undefined): string | null {
  const digitos = (telefone ?? '').replace(/[^\d+]/g, '');
  const nacional = digitos.replace(/^\+351/, '').replace(/^00351/, '');
  return /^9\d{8}$/.test(nacional) ? `351${nacional}` : null;
}

export type TipoServico = 'corte' | 'barba' | 'corte_barba' | 'tratamento' | 'outro';

/** Tipo de serviço pelo nome (escolhe o ícone). */
export function tipoServico(nome: string): TipoServico {
  const n = nome.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
  const tem = (palavras: string[]) => palavras.some((p) => n.includes(p));
  const corte = tem(['corte', 'cabelo', 'degrade', 'fade']);
  const barba = tem(['barba', 'barbo']);
  if (corte && barba) return 'corte_barba';
  if (barba) return 'barba';
  if (corte) return 'corte';
  if (tem(['alisamento', 'tratamento', 'coloracao', 'pintura', 'hidrata', 'madeixa', 'pigment'])) return 'tratamento';
  return 'outro';
}

/** "André Pinto Costa" → "AC" (primeiro e último nome). */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (partes[0][0] + ultima).toUpperCase();
}

const MESES: Record<string, string[]> = {
  pt: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
  en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
};

/** Dia do mês e mês abreviado para o bloco de data ("2026-11-28 14:30:00" → ["28", "NOV"]). */
export function diaEMes(inicio: string, idioma: string): [string, string] {
  const [, mes, dia] = inicio.slice(0, 10).split('-').map(Number);
  return [String(dia), (MESES[idioma] ?? MESES.pt)[mes - 1]];
}

/* ---------- Validação (só o formato; o servidor volta a validar) ---------- */

/** Telemóvel ou telefone português: aceita espaços, +351 e 00351 (igual à regra da API). */
export function telemovelValido(s: string): boolean {
  let d = s.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('351')) d = d.slice(3);
  if (d.length === 14 && d.startsWith('00351')) d = d.slice(5);
  return /^[239]\d{8}$/.test(d);
}

export const emailValido = (s: string): boolean => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());

export const nomeValido = (s: string): boolean => s.trim().length >= 2 && s.trim().length <= 120;

/** "Para quem é?": vazio ou igual ao nome de quem marca → null (é para o próprio). */
export function paraNomeEfetivo(paraNome: string, nomeCliente: string): string | null {
  const p = paraNome.trim().replace(/\s+/g, ' ');
  return p === '' || p.toLowerCase() === nomeCliente.trim().toLowerCase() ? null : p;
}

/* ---------- Mensagens de erro ---------- */

const ERROS_DA_APP = ['sem_internet', 'sem_ligacao', 'resposta_invalida'];
const CODIGOS_CONHECIDOS = [
  ...ERROS_DA_APP, 'barbearia_nao_encontrada', 'marcacao_nao_encontrada', 'barbeiro_nao_encontrado', 'servico_nao_encontrado',
  'token_invalido', 'estado_invalido', 'ja_confirmada', 'limite_marcacoes', 'slot_ocupado', 'expirada', 'codigo_errado',
  'codigo_invalido', 'dados_invalidos', 'data_invalida', 'sem_email', 'limite_reenvios', 'fora_do_prazo', 'parametros_invalidos',
];

/** Em português a mensagem do servidor é a mais completa; noutra língua traduz-se pelo código. */
export const usarMensagemDoServidor = (idioma: string, codigo: string | null): boolean =>
  idioma === 'pt' && !ERROS_DA_APP.includes(codigo ?? '');

/** Chave do texto traduzido para um código de erro. */
export const chaveErro = (codigo: string | null): string =>
  codigo && CODIGOS_CONHECIDOS.includes(codigo) ? `erro.${codigo}` : 'erro.generico';

/* ---------- Visual ---------- */

/** Altura de linha que não corta letras grandes (o iOS corta o topo quando a letra é maior do que a linha). */
export function alturaLinha(tamanho: number | undefined, altura: number | undefined): number | undefined {
  if (!tamanho) return altura;
  return altura && altura >= tamanho * 1.2 ? altura : Math.ceil(tamanho * 1.25);
}

/* ---------- Definições ---------- */

export type Preferencias = { lembrete: boolean; antecedencia: 60 | 120 | 1440; calendario: boolean; vibracao: boolean };
export const ANTECEDENCIAS = [60, 120, 1440] as const;
export const PREFERENCIAS_OMISSAO: Preferencias = { lembrete: true, antecedencia: 1440, calendario: false, vibracao: true };

/** Preferências guardadas (JSON) → valores válidos; o que faltar ou vier estragado fica com o valor por omissão. */
export function lerPreferencias(json: string | null): Preferencias {
  let v: unknown = null;
  try { v = json ? JSON.parse(json) : null; } catch { v = null; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { ...PREFERENCIAS_OMISSAO };
  const o = v as Record<string, unknown>;
  const bool = (k: 'lembrete' | 'calendario' | 'vibracao') => (typeof o[k] === 'boolean' ? (o[k] as boolean) : PREFERENCIAS_OMISSAO[k]);
  const ant = ANTECEDENCIAS.find((a) => a === o.antecedencia) ?? PREFERENCIAS_OMISSAO.antecedencia;
  return { lembrete: bool('lembrete'), antecedencia: ant, calendario: bool('calendario'), vibracao: bool('vibracao') };
}

/** Hora do lembrete (antecedência em minutos antes do início) ou null se essa hora já passou. */
export function momentoLembrete(inicio: string, antecedencia: number, agora: string): string | null {
  const quando = somarMinutos(inicio, -antecedencia);
  return quando > agora ? quando : null;
}

/** #CODIGO: o código só aparece no ecrã se o email não foi enviado (com email enviado, o cliente vai buscá-lo ao email). */
export const codigoParaMostrar = (codigoDev: string | null | undefined, emailEnviado: boolean): string | null =>
  codigoDev && codigoDev.trim() && !emailEnviado ? codigoDev : null;
