// Raiz da app: carrega as fontes, aplica o tema escuro e mostra os 5 separadores nativos do iOS.
import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { preferencias } from '@/dados/preferencias';
import { t } from '@/i18n';
import { fontesParaCarregar, useTema } from '@/tema';

SplashScreen.preventAutoHideAsync();
// As Definições ficam em memória logo ao abrir (ex.: a vibração ao tocar)
preferencias.ler();

function Separadores() {
  const { cores } = useTema();
  const tema = { ...DarkTheme, colors: { ...DarkTheme.colors, background: cores.fundo, card: cores.fundo, primary: cores.dourado, text: cores.texto } };

  return (
    <ThemeProvider value={tema}>
      <StatusBar style="light" />
      <NativeTabs tintColor={cores.dourado}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>{t('tab.inicio')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="servicos">
          <NativeTabs.Trigger.Label>{t('tab.servicos')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="scissors" md="content_cut" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="equipa">
          <NativeTabs.Trigger.Label>{t('tab.equipa')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} md="group" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="marcar">
          <NativeTabs.Trigger.Label>{t('tab.marcar')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar.badge.plus" md="calendar_month" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="marcacoes">
          <NativeTabs.Trigger.Label>{t('tab.marcacoes')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="list.bullet" md="list" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}

export default function Raiz() {
  const [fontesProntas] = useFonts(fontesParaCarregar);
  useEffect(() => { if (fontesProntas) SplashScreen.hideAsync(); }, [fontesProntas]);
  if (!fontesProntas) return null;
  return <Separadores />;
}
