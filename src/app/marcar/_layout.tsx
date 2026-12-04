// Pilha de ecrãs do Marcar: escolha → os teus dados → código e sucesso.
import { Stack } from 'expo-router';

import { t } from '@/i18n';
import { opcoesCabecalho } from '@/tema/cabecalho';

export default function MarcarLayout() {
  return (
    <Stack screenOptions={opcoesCabecalho}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="dados" options={{ title: t('dados.titulo') }} />
      <Stack.Screen name="verificar" options={{ title: t('verificar.titulo'), headerBackVisible: false, gestureEnabled: false }} />
    </Stack>
  );
}
