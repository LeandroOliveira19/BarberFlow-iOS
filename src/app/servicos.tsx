// Serviços: lista vinda da API (FlatList, o equivalente ao RecyclerView) com ícone por tipo, duração e preço.
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { IconeServico } from '@/componentes/IconeServico';
import type { Servico } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { AvisoErro, Botao, Cartao, letras, Texto, useEstilos, useMargemTopo, useTema, type Cores } from '@/tema';
import { Entrada } from '@/tema/animacoes';

export default function Servicos() {
  const [lista, setLista] = useState<Servico[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const margem = useMargemTopo();
  const { cores } = useTema();
  const e = useEstilos(criar);

  const carregar = useCallback(() => api.servicos().then((r) => {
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
      data={lista}
      keyExtractor={(s) => String(s.id)}
      refreshControl={<RefreshControl refreshing={aCarregar} onRefresh={atualizar} tintColor={cores.dourado} />}
      ListHeaderComponent={
        <View style={{ gap: 6, marginBottom: 4 }}>
          <Texto v="titulo">{t('tab.servicos')}</Texto>
          <Texto v="secundario">{t('servicos.subtitulo')}</Texto>
          {erro && <AvisoErro texto={erro} tentar={atualizar} rotulo={t('comum.tentar_de_novo')} />}
        </View>
      }
      renderItem={({ item, index }) => (
        <Entrada indice={index}>
          <Cartao estilo={{ gap: 10 }}>
            <View style={e.linha}>
              <IconeServico nome={item.nome} />
              <View style={{ flex: 1 }}>
                <Texto v="subtitulo">{item.nome}</Texto>
                {item.descricao ? <Texto v="secundario" linhas={2}>{item.descricao}</Texto> : null}
              </View>
            </View>
            <View style={[e.linha, { justifyContent: 'space-between' }]}>
              <View>
                <Texto estilo={e.preco}>{item.preco.toFixed(2).replace('.', ',')} €</Texto>
                <Texto v="pequeno">{item.duracao_minutos} min</Texto>
              </View>
              <Botao texto={t('servicos.marcar')} aoTocar={() => router.navigate({ pathname: '/marcar', params: { servico: item.id } })} />
            </View>
          </Cartao>
        </Entrada>
      )}
    />
  );
}

const criar = (c: Cores) => StyleSheet.create({
  lista: { padding: 16, paddingBottom: 120, gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  preco: { fontFamily: letras.negrito, fontSize: 24, lineHeight: 30, color: c.texto },
});
