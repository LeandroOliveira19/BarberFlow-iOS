// Cabeçalho dos ecrãs que abrem por cima de outros (detalhe, dados, código): preto, com a seta de voltar dourada.
import { cores, letras } from './index';

export const opcoesCabecalho = {
  headerStyle: { backgroundColor: cores.fundo },
  headerTintColor: cores.dourado,
  headerTitleStyle: { fontFamily: letras.seminegrito, color: cores.texto },
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
  contentStyle: { backgroundColor: cores.fundo },
};
