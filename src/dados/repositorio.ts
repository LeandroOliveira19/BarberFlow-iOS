// #REPOSITORIO: único sítio que junta a API e os dados do telemóvel (os ecrãs só falam com este ficheiro).
import { api, type Resultado } from '../api';
import { armazenamento, type Pendente } from './armazenamento';
import { adicionarAoCalendario, cancelarTodosLembretes, esquecerEventos, pedirNotificacoes, reagendarLembretes, tirarDoCalendario } from './lembretes';
import { preferencias } from './preferencias';
import type { Barbearia, MarcacaoLocal } from './tipos';

let barbeariaEmMemoria: Barbearia | null = null;

/** Hora atual de Lisboa no formato da API ("2026-12-04 15:00:00"). */
export function agoraApi(): string {
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? '00';
  return `${v('year')}-${v('month')}-${v('day')} ${v('hour') === '24' ? '00' : v('hour')}:${v('minute')}:${v('second')}`;
}

export const repositorio = {
  /** Dados da barbearia (guardados em memória enquanto a app está aberta). */
  async barbearia(): Promise<Resultado<Barbearia>> {
    if (barbeariaEmMemoria) return { ok: true, dados: barbeariaEmMemoria };
    const r = await api.barbearia();
    if (r.ok) barbeariaEmMemoria = r.dados;
    return r;
  },

  /** Depois de confirmar o código: guarda a marcação com o token, inicia a sessão, agenda o lembrete e, se pedido, põe no Calendário. */
  async confirmar(p: Pendente, token: string): Promise<MarcacaoLocal> {
    const m: MarcacaoLocal = { ...p.resumo, token, estado: 'confirmada' };
    await armazenamento.guardarMarcacao(m);
    await armazenamento.marcarSessao(true);
    await armazenamento.limparPendente();
    const pref = await preferencias.ler();
    if (pref.lembrete) await pedirNotificacoes();
    await reagendarLembretes(await armazenamento.marcacoes(), pref, agoraApi());
    if (pref.calendario) await adicionarAoCalendario(m, barbeariaEmMemoria?.morada?.trim() || null);
    return m;
  },

  /** Depois de mudar as definições: volta a agendar os lembretes de todas as marcações. */
  async atualizarLembretes(): Promise<void> {
    await reagendarLembretes(await armazenamento.marcacoes(), await preferencias.ler(), agoraApi());
  },

  /** Pergunta à API o estado atual das marcações guardadas e atualiza a lista do telemóvel. */
  async sincronizar(): Promise<Resultado<MarcacaoLocal[]>> {
    const locais = await armazenamento.marcacoes();
    if (locais.length === 0) return { ok: true, dados: [] };
    const r = await api.marcacoes(locais.map((m) => ({ id: m.id, token: m.token })));
    if (!r.ok) return r;
    const atualizadas = locais.map((m) => {
      const s = r.dados.find((x) => x.id === m.id);
      return s ? { ...m, estado: s.estado, inicio: s.inicio, fim: s.fim, barbeiroNome: s.barbeiro_nome,
        servicoId: s.servico_id ?? m.servicoId, barbeiroId: s.barbeiro_id ?? m.barbeiroId } : m;
    });
    await armazenamento.guardarMarcacoes(atualizadas);
    await reagendarLembretes(atualizadas, await preferencias.ler(), agoraApi());
    return { ok: true, dados: atualizadas };
  },

  async cancelar(m: MarcacaoLocal): Promise<Resultado<MarcacaoLocal>> {
    const r = await api.cancelar(m.id, m.token);
    if (!r.ok) return r;
    const nova = { ...m, estado: r.dados.estado };
    await armazenamento.guardarMarcacao(nova);
    await reagendarLembretes(await armazenamento.marcacoes(), await preferencias.ler(), agoraApi());
    await tirarDoCalendario(m.id);
    return { ok: true, dados: nova };
  },

  /** Apaga os dados do cliente e os lembretes deste telemóvel (os eventos já criados no Calendário ficam lá). */
  // #LOGOUT
  async terminarSessao(): Promise<void> {
    await armazenamento.terminarSessao();
    await cancelarTodosLembretes();
    await esquecerEventos();
  },
};
