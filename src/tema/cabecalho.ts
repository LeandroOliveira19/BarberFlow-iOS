// Cabeçalho dos ecrãs que abrem por cima de outros (detalhe, dados, código): fundo do tema, com a seta de voltar dourada.
import { useMemo } from 'react';

import { letras, useTema } from './index';

export function useOpcoesCabecalho() {
  const { cores } = useTema();
  return useMemo(() => ({
    headerStyle: { backgroundColor: cores.fundo },
    headerTintColor: cores.dourado,
    headerTitleStyle: { fontFamily: letras.seminegrito, color: cores.texto },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: { backgroundColor: cores.fundo },
  }), [cores]);
}
