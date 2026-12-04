// Ícone do serviço pelo tipo (corte, barba, corte + barba, tratamento), com símbolos SF do iPhone.
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { tipoServico, type TipoServico } from '@/regras';
import { Texto, useEstilos, useTema, type Cores } from '@/tema';

const ICONE: Record<TipoServico, SymbolViewProps['name']> = {
  corte: 'scissors', barba: 'mustache', corte_barba: 'person.crop.circle', tratamento: 'drop', outro: 'sparkles',
};

export function IconeServico({ nome, tamanho = 48 }: { nome: string; tamanho?: number }) {
  const { cores } = useTema();
  const e = useEstilos(criar);
  return (
    <View style={[e.icone, { width: tamanho, height: tamanho, borderRadius: tamanho * 0.3 }]}>
      <SymbolView name={ICONE[tipoServico(nome)]} tintColor={cores.dourado} size={tamanho / 2} fallback={<Texto v="dourado">✂︎</Texto>} />
    </View>
  );
}

const criar = (c: Cores) => StyleSheet.create({
  icone: { backgroundColor: c.douradoSuave, borderWidth: 1, borderColor: c.douradoEscuro, alignItems: 'center', justifyContent: 'center' },
});
