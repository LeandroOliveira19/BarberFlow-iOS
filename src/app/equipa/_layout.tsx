// #NAVEGACAO: pilha da Equipa (lista → detalhe, com botão de voltar).
import { Stack } from 'expo-router';

import { useOpcoesCabecalho } from '@/tema/cabecalho';

export default function EquipaLayout() {
  return (
    <Stack screenOptions={useOpcoesCabecalho()}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: '' }} />
    </Stack>
  );
}
