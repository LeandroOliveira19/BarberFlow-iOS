// #LEMBRETE #CALENDARIO: notificações locais das marcações (sem rede) e eventos no Calendário do iPhone.
import * as Calendar from 'expo-calendar/legacy';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { t } from '../i18n';
import { momentoLembrete, podeContactar, type Preferencias } from '../regras';
import type { MarcacaoLocal } from './tipos';

const CHAVE_EVENTOS = 'eventos_calendario';

// Com a app aberta, o lembrete aparece na mesma como faixa
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** "2026-12-07 15:30:00" (hora de Lisboa, a do telemóvel do cliente) → Date. */
const paraData = (s: string) => new Date(s.replace(' ', 'T'));

/** Pede autorização para notificações; devolve se ficou autorizado. */
export async function pedirNotificacoes(): Promise<boolean> {
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Volta a agendar os lembretes de todas as marcações confirmadas que ainda não aconteceram. */
export async function reagendarLembretes(lista: MarcacaoLocal[], p: Preferencias, agora: string): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!p.lembrete || !(await Notifications.getPermissionsAsync()).granted) return;
    for (const m of lista.filter((x) => podeContactar(x, agora))) {
      const quando = momentoLembrete(m.inicio, p.antecedencia, agora);
      if (!quando) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `marcacao-${m.id}`,
        content: {
          title: t('lembrete.titulo'),
          body: t('lembrete.texto', { servico: m.servicoNome, barbeiro: m.barbeiroNome, hora: m.inicio.slice(11, 16), data: `${m.inicio.slice(8, 10)}/${m.inicio.slice(5, 7)}` }),
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: paraData(quando) },
      });
    }
  } catch {
    // Sem lembretes não se perde a marcação: o erro não chega ao cliente
  }
}

export const cancelarTodosLembretes = () => Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});

async function eventos(): Promise<Record<string, string>> {
  try { return JSON.parse((await AsyncStorage.getItem(CHAVE_EVENTOS)) ?? '{}'); } catch { return {}; }
}

/** Pede autorização para o Calendário; devolve se ficou autorizado. */
export async function pedirCalendario(): Promise<boolean> {
  try { return (await Calendar.requestCalendarPermissionsAsync()).granted; } catch { return false; }
}

/** Põe a marcação no calendário por omissão do iPhone (com alerta 1 hora antes). Devolve se conseguiu. */
export async function adicionarAoCalendario(m: MarcacaoLocal, morada: string | null): Promise<boolean> {
  try {
    if (!(await pedirCalendario())) return false;
    const calendario = await Calendar.getDefaultCalendarAsync();
    const id = await Calendar.createEventAsync(calendario.id, {
      title: t('lembrete.evento', { servico: m.servicoNome }),
      startDate: paraData(m.inicio),
      endDate: paraData(m.fim),
      location: morada ?? undefined,
      notes: t('marcacoes.com', { servico: m.servicoNome, barbeiro: m.barbeiroNome }),
      alarms: [{ relativeOffset: -60 }],
      timeZone: 'Europe/Lisbon',
    });
    await AsyncStorage.setItem(CHAVE_EVENTOS, JSON.stringify({ ...(await eventos()), [m.id]: id }));
    return true;
  } catch {
    return false;
  }
}

/** Tira do calendário o evento de uma marcação cancelada (se a app o tiver criado). */
export async function tirarDoCalendario(id: number): Promise<void> {
  const todos = await eventos();
  if (!todos[id]) return;
  try { await Calendar.deleteEventAsync(todos[id]); } catch { /* o cliente pode já o ter apagado */ }
  delete todos[id];
  await AsyncStorage.setItem(CHAVE_EVENTOS, JSON.stringify(todos));
}

export const esquecerEventos = () => AsyncStorage.removeItem(CHAVE_EVENTOS);
