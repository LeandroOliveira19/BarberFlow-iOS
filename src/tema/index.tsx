// Visual igual ao da app Android, do site e da gestão: preto, dourado e branco-pérola; letras Inter e Cinzel.
import { useMemo, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator, Platform, RefreshControl, ScrollView, StyleSheet, Text, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';

import { alturaLinha } from '@/regras';
import { Tocavel } from './animacoes';

const escuro = {
  fundo: '#000000',
  superficie: '#161617',
  superficieAlta: '#1D1D1F',
  dourado: '#CDA47C',
  douradoEscuro: '#8F6E4E',
  douradoSuave: 'rgba(205,164,124,0.14)',
  sobreDourado: '#000000',
  cartaoMarca: '#2A221B',
  texto: '#F5F5F7',
  textoSecundario: '#86868B',
  contorno: 'rgba(255,255,255,0.08)',
  contornoForte: 'rgba(255,255,255,0.12)',
  contornoCampo: 'rgba(255,255,255,0.28)',
  erro: '#FF453A',
  sucesso: '#30D158',
  aviso: '#FFD60A',
  info: '#64D2FF',
};

export type Cores = typeof escuro;

/** As cores da app (sempre o tema escuro: preto e dourado, as cores da barbearia). */
export const useTema = () => ({ cores: escuro });

/** Estilos que usam as cores, criados uma vez por componente. */
export function useEstilos<T>(criar: (c: Cores) => T): T {
  return useMemo(() => criar(escuro), [criar]);
}

/** Nomes com que as fontes são carregadas em _layout.tsx. */
export const letras = {
  normal: 'Inter',
  media: 'Inter-Medium',
  seminegrito: 'Inter-SemiBold',
  negrito: 'Inter-Bold',
  marca: 'Cinzel',
};

export const fontesParaCarregar = {
  Inter: require('../../assets/fonts/inter_regular.ttf'),
  'Inter-Medium': require('../../assets/fonts/inter_medium.ttf'),
  'Inter-SemiBold': require('../../assets/fonts/inter_semibold.ttf'),
  'Inter-Bold': require('../../assets/fonts/inter_bold.ttf'),
  Cinzel: require('../../assets/fonts/cinzel_semibold.ttf'),
};

/** No iPhone o sistema já afasta o conteúdo da barra de estado; no Android soma-se a altura dela. */
export function useMargemTopo(): number {
  const { top } = useSafeAreaInsets();
  return Platform.OS === 'android' ? top + 8 : 16;
}

type Variante = 'titulo' | 'marca' | 'subtitulo' | 'corpo' | 'secundario' | 'pequeno' | 'dourado';

const estilosTexto = (c: Cores): Record<Variante, TextStyle> => ({
  titulo: { fontFamily: letras.negrito, fontSize: 30, color: c.texto, letterSpacing: -0.6 },
  marca: { fontFamily: letras.marca, fontSize: 26, color: c.dourado, letterSpacing: 1 },
  subtitulo: { fontFamily: letras.seminegrito, fontSize: 18, color: c.texto },
  corpo: { fontFamily: letras.normal, fontSize: 16, color: c.texto, lineHeight: 22 },
  secundario: { fontFamily: letras.normal, fontSize: 15, color: c.textoSecundario, lineHeight: 21 },
  pequeno: { fontFamily: letras.media, fontSize: 13, color: c.textoSecundario },
  dourado: { fontFamily: letras.seminegrito, fontSize: 13, color: c.dourado },
});

export function Texto({ v = 'corpo', estilo, children, linhas }: { v?: Variante; estilo?: StyleProp<TextStyle>; children: ReactNode; linhas?: number }) {
  const variantes = useEstilos(estilosTexto);
  const final = StyleSheet.flatten([variantes[v], estilo]) ?? {};
  return <Text style={[final, { lineHeight: alturaLinha(final.fontSize, final.lineHeight) }]} numberOfLines={linhas}>{children}</Text>;
}

export function Cartao({ children, estilo, destaque, aoTocar }: { children: ReactNode; estilo?: StyleProp<ViewStyle>; destaque?: boolean; aoTocar?: () => void }) {
  const e = useEstilos(criarBase);
  const { cores } = useTema();
  const corpo = <View style={[e.cartao, destaque && { borderColor: cores.douradoEscuro }, estilo]}>{children}</View>;
  return aoTocar ? <Tocavel aoTocar={aoTocar} escala={0.97}>{corpo}</Tocavel> : corpo;
}

type TipoBotao = 'principal' | 'secundario' | 'texto' | 'perigo';

export function Botao({ texto, aoTocar, tipo = 'principal', desligado, aCarregar, estilo }: {
  texto: string; aoTocar: () => void; tipo?: TipoBotao; desligado?: boolean; aCarregar?: boolean; estilo?: StyleProp<ViewStyle>;
}) {
  const e = useEstilos(criarBase);
  const { cores } = useTema();
  const principal = tipo === 'principal';
  return (
    <Tocavel
      aoTocar={aoTocar}
      desligado={desligado || aCarregar}
      vibracao={principal ? 'media' : 'leve'}
      estilo={[
        e.botao,
        principal && { backgroundColor: cores.dourado },
        tipo === 'secundario' && { backgroundColor: cores.superficieAlta },
        (tipo === 'texto' || tipo === 'perigo') && { backgroundColor: 'transparent' },
        desligado && { opacity: 0.4 },
        estilo,
      ]}>
      {aCarregar ? <ActivityIndicator color={principal ? cores.sobreDourado : cores.dourado} /> : (
        <Text style={[e.textoBotao, { color: principal ? cores.sobreDourado : tipo === 'perigo' ? cores.erro : cores.dourado }]}>{texto}</Text>
      )}
    </Tocavel>
  );
}

/** Ecrã com scroll, fundo do tema e margens; o conteúdo fica livre da barra de baixo. */
export function Ecra({ children, aoAtualizar, aAtualizar, comCabecalho }: { children: ReactNode; aoAtualizar?: () => void; aAtualizar?: boolean; comCabecalho?: boolean }) {
  const topo = useMargemTopo();
  const e = useEstilos(criarBase);
  const { cores } = useTema();
  const margem = comCabecalho ? 16 : topo;
  return (
    <ScrollView
      style={{ backgroundColor: cores.fundo }}
      contentContainerStyle={[e.ecra, { paddingTop: margem }]}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={aoAtualizar ? <RefreshControl refreshing={!!aAtualizar} onRefresh={aoAtualizar} tintColor={cores.dourado} /> : undefined}>
      {children}
    </ScrollView>
  );
}

/** Aviso de erro com "Tentar de novo". */
export function AvisoErro({ texto, tentar, rotulo }: { texto: string; tentar?: () => void; rotulo: string }) {
  const e = useEstilos(criarBase);
  return (
    <View style={e.aviso} accessibilityRole="alert">
      <Texto estilo={{ flex: 1 }}>{texto}</Texto>
      {tentar && <Botao texto={rotulo} tipo="texto" aoTocar={tentar} estilo={{ paddingHorizontal: 8 }} />}
    </View>
  );
}

export const criarBase = (c: Cores) => StyleSheet.create({
  ecra: { padding: 16, paddingBottom: 120, gap: 12 },
  cartao: { backgroundColor: c.superficie, borderRadius: 24, borderWidth: 1, borderColor: c.contorno, padding: 16 },
  botao: { minHeight: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  textoBotao: { fontFamily: letras.seminegrito, fontSize: 16 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.superficieAlta, borderRadius: 16, padding: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
