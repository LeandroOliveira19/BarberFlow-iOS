// Folha ao estilo Apple com todos os serviços: tocar escolhe (com visto ✓) e fecha a folha.
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { IconeServico } from '@/componentes/IconeServico';
import type { Servico } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { AvisoErro, letras, Texto, useEstilos, useTema, type Cores } from '@/tema';
import { Entrada, Tocavel } from '@/tema/animacoes';

const preco = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;

export default function EscolherServico() {
  const { atual } = useLocalSearchParams<{ atual?: string }>();
  const [lista, setLista] = useState<Servico[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const { cores } = useTema();
  const e = useEstilos(criar);

  useEffect(() => {
    api.servicos().then((r) => { if (r.ok) setLista(r.dados); else setErro(textoErro(r)); });
  }, []);

  const escolher = (id: number) => router.dismissTo({ pathname: '/marcar', params: { servico: id } });

  return (
    <ScrollView style={{ backgroundColor: cores.superficie }} contentContainerStyle={e.folha}>
      <Texto v="subtitulo" estilo={e.titulo}>{t('marcar.escolher_servico')}</Texto>
      {erro && <AvisoErro texto={erro} rotulo="" />}
      <View style={e.grupo}>
        {lista.map((s, i) => {
          const ativo = String(s.id) === atual;
          return (
            <Entrada key={s.id} indice={i}>
              <Tocavel aoTocar={() => escolher(s.id)} vibracao="escolha" escala={0.98} selecionado={ativo}
                rotulo={`${s.nome}, ${s.duracao_minutos} min, ${preco(s.preco)}`}
                estilo={[e.linha, i > 0 && e.separador]}>
                <IconeServico nome={s.nome} tamanho={40} />
                <View style={{ flex: 1 }}>
                  <Texto estilo={e.nome}>{s.nome}</Texto>
                  <Texto v="pequeno">{`${s.duracao_minutos} min · ${preco(s.preco)}`}</Texto>
                </View>
                {ativo && <SymbolView name="checkmark" tintColor={cores.dourado} size={20} fallback={<Texto v="dourado">✓</Texto>} />}
              </Tocavel>
            </Entrada>
          );
        })}
      </View>
    </ScrollView>
  );
}

const criar = (c: Cores) => StyleSheet.create({
  folha: { padding: 20, paddingTop: 28, gap: 14, paddingBottom: 48 },
  titulo: { textAlign: 'center' },
  grupo: { backgroundColor: c.fundo, borderRadius: 20, overflow: 'hidden' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.contornoForte },
  nome: { fontFamily: letras.seminegrito, fontSize: 16, color: c.texto },
});
