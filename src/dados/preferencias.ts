// Definições do cliente guardadas no telemóvel (lembrete, calendário, vibração), com uma cópia em memória para leitura imediata.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { lerPreferencias, type Preferencias } from '../regras';

const CHAVE = 'preferencias';
let atuais: Preferencias = lerPreferencias(null);

export const preferencias = {
  /** O que está em memória (para decisões rápidas, como vibrar ao tocar). */
  agora: () => atuais,

  async ler(): Promise<Preferencias> {
    try { atuais = lerPreferencias(await AsyncStorage.getItem(CHAVE)); } catch { /* fica o que está em memória */ }
    return atuais;
  },

  async guardar(p: Preferencias): Promise<void> {
    atuais = p;
    await AsyncStorage.setItem(CHAVE, JSON.stringify(p));
  },
};
