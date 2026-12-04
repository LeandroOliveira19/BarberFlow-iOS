// Serviços: lista vinda da API (FlatList, o equivalente ao RecyclerView) com ícone por tipo, duração e preço.
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { api } from '@/api';
import type { Servico } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { tipoServico, type TipoServico } from '@/regras';
import { AvisoErro, Botao, Cartao, cores, letras, Texto, useMargemTopo } from '@/tema';

const ICONE: Record<TipoServico, SymbolViewProps['name']> = {
  corte: 'scissors', barba: 'mustache', corte_barba: 'person.crop.circle', tratamento: 'drop', outro: 'sparkles',
};

export default function Servicos() {
  const [lista, setLista] = useState<Servico[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const margem = useMargemTopo();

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
      contentContainerStyle={[estilos.lista, { paddingTop: margem }]}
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
      renderItem={({ item }) => (
        <Cartao estilo={{ gap: 10 }}>
          <View style={estilos.linha}>
            <View style={estilos.icone}>
              <SymbolView name={ICONE[tipoServico(item.nome)]} tintColor={cores.dourado} size={24} fallback={<Texto v="dourado">✂︎</Texto>} />
            </View>
            <View style={{ flex: 1 }}>
              <Texto v="subtitulo">{item.nome}</Texto>
              {item.descricao ? <Texto v="secundario" linhas={2}>{item.descricao}</Texto> : null}
            </View>
          </View>
          <View style={[estilos.linha, { justifyContent: 'space-between' }]}>
            <View>
              <Texto estilo={estilos.preco}>{item.preco.toFixed(2).replace('.', ',')} €</Texto>
              <Texto v="pequeno">{item.duracao_minutos} min</Texto>
            </View>
            <Botao texto={t('servicos.marcar')} aoTocar={() => router.navigate({ pathname: '/marcar', params: { servico: item.id } })} />
          </View>
        </Cartao>
      )}
    />
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 120, gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icone: { width: 48, height: 48, borderRadius: 14, backgroundColor: cores.douradoSuave, borderWidth: 1, borderColor: cores.douradoEscuro, alignItems: 'center', justifyContent: 'center' },
  preco: { fontFamily: letras.negrito, fontSize: 24, color: cores.texto },
});
