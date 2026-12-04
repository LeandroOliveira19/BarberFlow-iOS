// Equipa: grelha de barbeiros (foto ou iniciais, com o nome por cima); tocar abre o detalhe.
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import type { Barbeiro } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { FotoOuIniciais } from '@/componentes/FotoOuIniciais';
import { AvisoErro, cores, Texto, useMargemTopo } from '@/tema';

export default function Equipa() {
  const [lista, setLista] = useState<Barbeiro[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const margem = useMargemTopo();

  const carregar = useCallback(() => api.equipa().then((r) => {
    setACarregar(false);
    if (r.ok) { setLista(r.dados); setErro(null); } else setErro(textoErro(r));
  }), []);
  useEffect(() => { carregar(); }, [carregar]);
  const atualizar = () => { setACarregar(true); carregar(); };

  return (
    <FlatList
      style={{ backgroundColor: cores.fundo }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[estilos.lista, { paddingTop: margem }]}
      columnWrapperStyle={{ gap: 12 }}
      numColumns={2}
      data={lista}
      keyExtractor={(b) => String(b.id)}
      refreshControl={<RefreshControl refreshing={aCarregar} onRefresh={atualizar} tintColor={cores.dourado} />}
      ListHeaderComponent={
        <View style={{ gap: 6, marginBottom: 4 }}>
          <Texto v="titulo">{t('tab.equipa')}</Texto>
          <Texto v="secundario">{t('equipa.subtitulo')}</Texto>
          {erro && <AvisoErro texto={erro} tentar={atualizar} rotulo={t('comum.tentar_de_novo')} />}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable style={estilos.cartao} accessibilityRole="button" accessibilityLabel={item.nome}
          onPress={() => router.push({ pathname: '/equipa/[id]', params: { id: item.id } })}>
          <FotoOuIniciais barbeiro={item} tamanho={44} />
          <View style={estilos.rodape}>
            <Texto v="subtitulo" linhas={1}>{item.nome}</Texto>
            {item.especialidades ? <Texto v="pequeno" linhas={1}>{item.especialidades}</Texto> : null}
          </View>
        </Pressable>
      )}
    />
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 120, gap: 12 },
  cartao: { flex: 1, aspectRatio: 0.8, borderRadius: 24, overflow: 'hidden', backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.contorno, justifyContent: 'flex-end' },
  rodape: { padding: 12, backgroundColor: 'rgba(0,0,0,0.55)' },
});
