// Visual igual ao da app Android, do site e da gestão: preto, dourado e branco-pérola; letras Inter e Cinzel.
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

export const cores = {
  fundo: '#000000',
  superficie: '#161617',
  superficieAlta: '#1D1D1F',
  dourado: '#CDA47C',
  douradoEscuro: '#8F6E4E',
  douradoSuave: 'rgba(205,164,124,0.14)',
  texto: '#F5F5F7',
  textoSecundario: '#86868B',
  contorno: 'rgba(255,255,255,0.08)',
  contornoForte: 'rgba(255,255,255,0.12)',
  erro: '#FF453A',
  sucesso: '#30D158',
  aviso: '#FFD60A',
};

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

const estilosTexto: Record<Variante, TextStyle> = {
  titulo: { fontFamily: letras.negrito, fontSize: 30, color: cores.texto, letterSpacing: -0.6 },
  marca: { fontFamily: letras.marca, fontSize: 26, color: cores.dourado, letterSpacing: 1 },
  subtitulo: { fontFamily: letras.seminegrito, fontSize: 18, color: cores.texto },
  corpo: { fontFamily: letras.normal, fontSize: 16, color: cores.texto, lineHeight: 22 },
  secundario: { fontFamily: letras.normal, fontSize: 15, color: cores.textoSecundario, lineHeight: 21 },
  pequeno: { fontFamily: letras.media, fontSize: 13, color: cores.textoSecundario },
  dourado: { fontFamily: letras.seminegrito, fontSize: 13, color: cores.dourado },
};

export function Texto({ v = 'corpo', estilo, children, linhas }: { v?: Variante; estilo?: StyleProp<TextStyle>; children: ReactNode; linhas?: number }) {
  return <Text style={[estilosTexto[v], estilo]} numberOfLines={linhas}>{children}</Text>;
}

export function Cartao({ children, estilo, destaque, aoTocar }: { children: ReactNode; estilo?: StyleProp<ViewStyle>; destaque?: boolean; aoTocar?: () => void }) {
  const corpo = <View style={[base.cartao, destaque && { borderColor: cores.douradoEscuro }, estilo]}>{children}</View>;
  return aoTocar ? <Pressable onPress={aoTocar} style={({ pressed }) => pressed && { opacity: 0.8 }}>{corpo}</Pressable> : corpo;
}

type TipoBotao = 'principal' | 'secundario' | 'texto' | 'perigo';

export function Botao({ texto, aoTocar, tipo = 'principal', desligado, aCarregar, estilo }: {
  texto: string; aoTocar: () => void; tipo?: TipoBotao; desligado?: boolean; aCarregar?: boolean; estilo?: StyleProp<ViewStyle>;
}) {
  const principal = tipo === 'principal';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desligado || aCarregar }}
      disabled={desligado || aCarregar}
      onPress={aoTocar}
      style={({ pressed }) => [
        base.botao,
        principal && { backgroundColor: cores.dourado },
        tipo === 'secundario' && { backgroundColor: cores.superficieAlta },
        (tipo === 'texto' || tipo === 'perigo') && { backgroundColor: 'transparent' },
        (desligado || pressed) && { opacity: desligado ? 0.4 : 0.8 },
        estilo,
      ]}>
      {aCarregar ? <ActivityIndicator color={principal ? cores.fundo : cores.dourado} /> : (
        <Text style={[base.textoBotao, { color: principal ? cores.fundo : tipo === 'perigo' ? cores.erro : cores.dourado }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

/** Ecrã com scroll, fundo preto e margens; o conteúdo fica livre da barra de baixo. */
export function Ecra({ children, aoAtualizar, aAtualizar, comCabecalho }: { children: ReactNode; aoAtualizar?: () => void; aAtualizar?: boolean; comCabecalho?: boolean }) {
  const topo = useMargemTopo();
  const margem = comCabecalho ? 16 : topo;
  return (
    <ScrollView
      style={{ backgroundColor: cores.fundo }}
      contentContainerStyle={[base.ecra, { paddingTop: margem }]}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={aoAtualizar ? <RefreshControl refreshing={!!aAtualizar} onRefresh={aoAtualizar} tintColor={cores.dourado} /> : undefined}>
      {children}
    </ScrollView>
  );
}

/** Aviso de erro com "Tentar de novo". */
export function AvisoErro({ texto, tentar, rotulo }: { texto: string; tentar?: () => void; rotulo: string }) {
  return (
    <View style={base.aviso} accessibilityRole="alert">
      <Text style={[estilosTexto.corpo, { flex: 1 }]}>{texto}</Text>
      {tentar && <Botao texto={rotulo} tipo="texto" aoTocar={tentar} estilo={{ paddingHorizontal: 8 }} />}
    </View>
  );
}

export const base = StyleSheet.create({
  ecra: { padding: 16, paddingBottom: 120, gap: 12 },
  cartao: { backgroundColor: cores.superficie, borderRadius: 24, borderWidth: 1, borderColor: cores.contorno, padding: 16 },
  botao: { minHeight: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  textoBotao: { fontFamily: letras.seminegrito, fontSize: 16 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: cores.superficieAlta, borderRadius: 16, padding: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
