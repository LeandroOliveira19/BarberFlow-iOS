// Detalhe do barbeiro: foto grande, especialidades, "Sobre", Instagram e "Marcar com …".
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { FotoOuIniciais } from '@/componentes/FotoOuIniciais';
import type { Barbeiro } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { AvisoErro, Botao, Cartao, cores, Ecra, Texto } from '@/tema';

/** "@andre" → "https://instagram.com/andre"; ligações completas ficam iguais. */
const urlInstagram = (v: string) => (/^https?:\/\//.test(v.trim()) ? v.trim() : `https://instagram.com/${v.trim().replace(/^@/, '')}`);

export default function DetalheBarbeiro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [b, setB] = useState<Barbeiro | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => api.equipa().then((r) => {
    if (r.ok) { setB(r.dados.find((x) => String(x.id) === id) ?? null); setErro(null); } else setErro(textoErro(r));
  }), [id]);
  useEffect(() => { carregar(); }, [carregar]);

  if (erro) return <Ecra comCabecalho><AvisoErro texto={erro} tentar={carregar} rotulo={t('comum.tentar_de_novo')} /></Ecra>;
  if (!b) return <Ecra comCabecalho><Texto v="secundario">{t('comum.a_carregar')}</Texto></Ecra>;

  const especialidades = (b.especialidades ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return (
    <Ecra comCabecalho>
      <View style={estilos.foto}><FotoOuIniciais barbeiro={b} tamanho={72} /></View>
      <Texto v="titulo">{b.nome}</Texto>
      {especialidades.length > 0 && (
        <View style={estilos.chips}>
          {especialidades.map((e) => <View key={e} style={estilos.chip}><Texto v="dourado">{e}</Texto></View>)}
        </View>
      )}
      {b.bio ? (
        <Cartao estilo={{ gap: 6 }}>
          <Texto v="subtitulo">{t('equipa.sobre')}</Texto>
          <Texto v="secundario">{b.bio}</Texto>
        </Cartao>
      ) : null}
      {b.instagram ? <Botao tipo="secundario" texto="Instagram" aoTocar={() => Linking.openURL(urlInstagram(b.instagram!))} /> : null}
      <Botao texto={t('equipa.marcar_com', { nome: b.nome.split(' ')[0] })}
        aoTocar={() => router.navigate({ pathname: '/marcar', params: { barbeiro: b.id } })} />
    </Ecra>
  );
}

const estilos = StyleSheet.create({
  foto: { height: 320, borderRadius: 28, overflow: 'hidden', backgroundColor: cores.superficie },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: cores.douradoEscuro, backgroundColor: cores.douradoSuave },
});
