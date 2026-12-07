// #NAVEGACAO #MARCAR: pilha do Marcar (escolha → dados → código e sucesso); os serviços abrem numa folha.
import { Stack } from 'expo-router';

import { t } from '@/i18n';
import { useOpcoesCabecalho } from '@/tema/cabecalho';

export default function MarcarLayout() {
  return (
    <Stack screenOptions={useOpcoesCabecalho()}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="servico" options={{
        presentation: 'formSheet', title: t('marcar.servico'), sheetAllowedDetents: [0.6, 1], sheetGrabberVisible: true,
        sheetCornerRadius: 28, headerShown: false,
      }} />
      <Stack.Screen name="dados" options={{ title: t('dados.titulo') }} />
      <Stack.Screen name="verificar" options={{ title: t('verificar.titulo'), headerBackVisible: false, gestureEnabled: false }} />
    </Stack>
  );
}
