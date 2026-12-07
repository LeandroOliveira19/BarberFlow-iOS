// #DETALHE: detalhe do barbeiro (foto, especialidades, "Sobre", Instagram e "Marcar com …").
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { FotoOuIniciais } from '@/componentes/FotoOuIniciais';
import type { Barbeiro } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { AvisoErro, Botao, Cartao, Ecra, Texto, useEstilos, type Cores } from '@/tema';
import { Entrada } from '@/tema/animacoes';

/** "@andre" → "https://instagram.com/andre"; ligações completas ficam iguais. */
const urlInstagram = (v: string) => (/^https?:\/\//.test(v.trim()) ? v.trim() : `https://instagram.com/${v.trim().replace(/^@/, '')}`);

export default function DetalheBarbeiro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [b, setB] = useState<Barbeiro | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const e = useEstilos(criar);

  const carregar = useCallback(() => api.equipa().then((r) => {
    if (r.ok) { setB(r.dados.find((x) => String(x.id) === id) ?? null); setErro(null); } else setErro(textoErro(r));
  }), [id]);
  useEffect(() => { carregar(); }, [carregar]);

  if (erro) return <Ecra comCabecalho><AvisoErro texto={erro} tentar={carregar} rotulo={t('comum.tentar_de_novo')} /></Ecra>;
  // A foto é o alvo do zoom do iOS (já existe enquanto os dados carregam)
  if (!b) return <Ecra comCabecalho><Link.AppleZoomTarget><View style={e.foto} /></Link.AppleZoomTarget></Ecra>;

  const especialidades = (b.especialidades ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return (
    <Ecra comCabecalho>
      <Link.AppleZoomTarget><View style={e.foto}><FotoOuIniciais barbeiro={b} tamanho={72} /></View></Link.AppleZoomTarget>
      <Entrada indice={1}><Texto v="titulo">{b.nome}</Texto></Entrada>
      {especialidades.length > 0 && (
        <Entrada indice={2} estilo={e.chips}>
          {especialidades.map((x) => <View key={x} style={e.chip}><Texto v="dourado">{x}</Texto></View>)}
        </Entrada>
      )}
      {b.bio ? (
        <Entrada indice={3}>
          <Cartao estilo={{ gap: 6 }}>
            <Texto v="subtitulo">{t('equipa.sobre')}</Texto>
            <Texto v="secundario">{b.bio}</Texto>
          </Cartao>
        </Entrada>
      ) : null}
      {b.instagram ? <Botao tipo="secundario" texto="Instagram" aoTocar={() => Linking.openURL(urlInstagram(b.instagram!))} /> : null}
      <Botao texto={t('equipa.marcar_com', { nome: b.nome.split(' ')[0] })}
        aoTocar={() => router.navigate({ pathname: '/marcar', params: { barbeiro: b.id } })} />
    </Ecra>
  );
}

const criar = (c: Cores) => StyleSheet.create({
  foto: { height: 320, borderRadius: 28, overflow: 'hidden', backgroundColor: c.superficie },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: c.douradoEscuro, backgroundColor: c.douradoSuave },
});
