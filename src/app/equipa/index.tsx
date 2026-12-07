// Equipa: grelha de barbeiros (foto ou iniciais, com o nome por cima); tocar abre o detalhe com o zoom do iOS.
import { Link } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import type { Barbeiro } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { FotoOuIniciais } from '@/componentes/FotoOuIniciais';
import { AvisoErro, Texto, useEstilos, useMargemTopo, useTema, type Cores } from '@/tema';
import { Entrada, vibrar } from '@/tema/animacoes';

export default function Equipa() {
  const [lista, setLista] = useState<Barbeiro[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const margem = useMargemTopo();
  const { cores } = useTema();
  const e = useEstilos(criar);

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
      contentContainerStyle={[e.lista, { paddingTop: margem }]}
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
      renderItem={({ item, index }) => (
        <Entrada indice={index} estilo={{ flex: 1 }}>
          {/* Zoom do iOS 18+: o cartão cresce até ao ecrã de detalhe e encolhe de volta ao voltar */}
          <Link href={{ pathname: '/equipa/[id]', params: { id: item.id } }} asChild>
            <Link.AppleZoom>
              <Pressable style={e.cartao} accessibilityRole="button" accessibilityLabel={item.nome} onPressIn={() => vibrar('leve')}>
                <FotoOuIniciais barbeiro={item} tamanho={44} />
                <View style={e.rodape}>
                  <Texto v="subtitulo" linhas={1} estilo={{ color: '#FFFFFF' }}>{item.nome}</Texto>
                  {item.especialidades ? <Texto v="pequeno" linhas={1} estilo={{ color: 'rgba(255,255,255,0.75)' }}>{item.especialidades}</Texto> : null}
                </View>
              </Pressable>
            </Link.AppleZoom>
          </Link>
        </Entrada>
      )}
    />
  );
}

const criar = (c: Cores) => StyleSheet.create({
  lista: { padding: 16, paddingBottom: 120, gap: 12 },
  cartao: { aspectRatio: 0.8, borderRadius: 24, overflow: 'hidden', backgroundColor: c.superficie, borderWidth: 1, borderColor: c.contorno, justifyContent: 'flex-end' },
  rodape: { padding: 12, backgroundColor: 'rgba(0,0,0,0.55)' },
});
