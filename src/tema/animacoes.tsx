// Animações próprias da app iOS: toque com mola e vibração, entradas suaves, texto que sobe palavra a palavra,
// brilho dourado que atravessa o cartão da barbearia e o visto do sucesso. Com "Reduzir movimento" ligado, ficam paradas.
import * as Haptics from 'expo-haptics';

import { preferencias } from '@/dados/preferencias';
import { useEffect, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeInUp, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence,
  withSpring, withTiming, ZoomIn,
} from 'react-native-reanimated';

type Vibracao = 'leve' | 'media' | 'escolha' | 'sucesso' | 'nenhuma';

/** Vibração curta do iPhone (Taptic Engine), se o cliente não a desligou nas Definições; falhas são ignoradas. */
export function vibrar(tipo: Vibracao) {
  if (Platform.OS === 'web' || tipo === 'nenhuma' || !preferencias.agora().vibracao) return;
  const p =
    tipo === 'sucesso' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : tipo === 'escolha' ? Haptics.selectionAsync()
        : Haptics.impactAsync(tipo === 'media' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  p.catch(() => {});
}

const PressableAnimado = Animated.createAnimatedComponent(Pressable);
const MOLA = { damping: 15, stiffness: 320, mass: 0.6 };

/** Área tocável que encolhe com mola ao carregar e vibra ao tocar. */
export function Tocavel({ children, aoTocar, desligado, estilo, escala = 0.95, vibracao = 'leve', rotulo, selecionado }: {
  children: ReactNode; aoTocar: () => void; desligado?: boolean; estilo?: StyleProp<ViewStyle>; escala?: number;
  vibracao?: Vibracao; rotulo?: string; selecionado?: boolean;
}) {
  const s = useSharedValue(1);
  const parado = useReducedMotion();
  const animado = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <PressableAnimado
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: !!desligado, selected: selecionado }}
      disabled={desligado}
      onPressIn={() => { if (!parado) s.set(withSpring(escala, MOLA)); }}
      onPressOut={() => { s.set(withSpring(1, MOLA)); }}
      onPress={() => { vibrar(vibracao); aoTocar(); }}
      style={[estilo, animado]}>
      {children}
    </PressableAnimado>
  );
}

/** Entrada ao estilo Apple: cada elemento aparece com um esbatimento e um deslize curto e suave (sem mola nem ressalto). */
const entradaSuave = (indice: number) =>
  FadeInDown.delay(Math.min(indice, 6) * 45).duration(420).easing(Easing.out(Easing.cubic))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 10 }] });

export function Entrada({ children, indice = 0, estilo }: { children: ReactNode; indice?: number; estilo?: StyleProp<ViewStyle> }) {
  const parado = useReducedMotion();
  return (
    <Animated.View style={estilo} entering={parado ? undefined : entradaSuave(indice)}>
      {children}
    </Animated.View>
  );
}

/** Texto que sobe palavra a palavra (o "olá" e o nome da barbearia). */
export function PalavrasAnimadas({ texto, estilo, atraso = 0 }: { texto: string; estilo: StyleProp<TextStyle>; atraso?: number }) {
  const parado = useReducedMotion();
  return (
    <View style={estilos.palavras} accessible accessibilityLabel={texto}>
      {texto.split(' ').map((p, i) => (
        <Animated.Text key={`${p}-${i}`} style={estilo}
          entering={parado ? undefined : FadeInUp.delay(atraso + i * 110).springify().damping(14)}>
          {p}{' '}
        </Animated.Text>
      ))}
    </View>
  );
}

/** Faixa de luz dourada que atravessa o cartão de tempos a tempos (pôr dentro de um cartão com overflow hidden). */
export function BrilhoDourado({ cor }: { cor: string }) {
  const x = useSharedValue(0);
  const parado = useReducedMotion();
  useEffect(() => {
    if (parado) return;
    x.set(withRepeat(withSequence(
      withDelay(2200, withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.cubic) })),
      withTiming(0, { duration: 0 }),
    ), -1));
  }, [parado, x]);
  const animado = useAnimatedStyle(() => ({ transform: [{ translateX: -160 + x.value * 640 }, { rotate: '18deg' }] }));
  if (parado) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[estilos.faixa, { backgroundColor: cor }, animado]} />
      <Animated.View style={[estilos.faixaFina, { backgroundColor: cor }, animado]} />
    </View>
  );
}

/** Círculo do sucesso: cresce com mola e o visto (símbolo SF) aparece logo a seguir, com a vibração de sucesso. */
export function VistoSucesso({ estiloCirculo, children }: { estiloCirculo: StyleProp<ViewStyle>; children: ReactNode }) {
  const parado = useReducedMotion();
  useEffect(() => { vibrar('sucesso'); }, []);
  return (
    <Animated.View style={estiloCirculo} entering={parado ? undefined : ZoomIn.springify().damping(11)}>
      <Animated.View entering={parado ? undefined : FadeIn.delay(200).duration(250)}>{children}</Animated.View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  palavras: { flexDirection: 'row', flexWrap: 'wrap' },
  faixa: { position: 'absolute', top: -60, bottom: -60, width: 70, opacity: 0.16 },
  faixaFina: { position: 'absolute', top: -60, bottom: -60, width: 14, marginLeft: 90, opacity: 0.12 },
});
