// Foto do barbeiro ou, sem foto, as iniciais em Cinzel (como na app Android).
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { Barbeiro } from '@/dados/tipos';
import { iniciais } from '@/regras';
import { letras, Texto, useTema } from '@/tema';

export function FotoOuIniciais({ barbeiro, tamanho }: { barbeiro: Barbeiro; tamanho: number }) {
  const { cores } = useTema();
  if (barbeiro.foto_url) return <Image source={{ uri: barbeiro.foto_url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />;
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: cores.cartaoMarca }]}>
      <Texto estilo={{ fontFamily: letras.marca, fontSize: tamanho, lineHeight: tamanho * 1.4, paddingHorizontal: tamanho * 0.2, color: cores.dourado }}>{iniciais(barbeiro.nome)}</Texto>
    </View>
  );
}
