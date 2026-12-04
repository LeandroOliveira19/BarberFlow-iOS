// Início: saudação, próxima marcação, dados e contactos da barbearia e reviews do Google.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { armazenamento } from '@/dados/armazenamento';
import { agoraApi, repositorio } from '@/dados/repositorio';
import type { Barbearia, MarcacaoLocal, Review } from '@/dados/tipos';
import { idioma, t, textoErro } from '@/i18n';
import { diaEMes, diasAte, proximaMarcacao } from '@/regras';
import { AvisoErro, Botao, Cartao, cores, Ecra, letras, Texto } from '@/tema';

function rotuloDias(dias: number[]): string {
  const nomes = t('dias.curtos').split(',');
  const ord = [...dias].sort();
  if (ord.length === 0) return '';
  const seguidos = ord[ord.length - 1] - ord[0] === ord.length - 1;
  return seguidos && ord.length >= 3 ? `${nomes[ord[0] - 1]}–${nomes[ord[ord.length - 1] - 1]}` : ord.map((d) => nomes[d - 1]).join(', ');
}

function quandoProxima(m: MarcacaoLocal): string {
  const hora = m.inicio.slice(11, 16);
  const dias = diasAte(m.inicio, agoraApi());
  if (dias === 0) return t('inicio.hoje', { hora });
  if (dias === 1) return t('inicio.amanha', { hora });
  const data = new Date(`${m.inicio.slice(0, 10)}T12:00:00`);
  const dia = dias < 7
    ? data.toLocaleDateString(idioma === 'pt' ? 'pt-PT' : 'en-GB', { weekday: 'long' })
    : `${m.inicio.slice(8, 10)}/${m.inicio.slice(5, 7)}/${m.inicio.slice(0, 4)}`;
  return t('inicio.dia', { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora });
}

export default function Inicio() {
  const [barbearia, setBarbearia] = useState<Barbearia | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [proxima, setProxima] = useState<MarcacaoLocal | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    const [b, rv, cliente, sessao, lista] = await Promise.all([
      repositorio.barbearia(), api.reviews(), armazenamento.cliente(), armazenamento.sessaoAtiva(), armazenamento.marcacoes(),
    ]);
    if (b.ok) setBarbearia(b.dados); else setErro(textoErro(b));
    setReviews(rv.ok ? rv.dados : []);
    setNome(sessao && cliente ? cliente.nome.split(' ')[0] : null);
    setProxima(proximaMarcacao(lista, agoraApi()));
  }, []);

  // Volta a ler sempre que o separador aparece (ex.: depois de marcar ou de terminar a sessão)
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const morada = barbearia?.morada?.trim() || null;
  const telefone = barbearia?.telemovel_contacto?.trim() || null;

  return (
    <Ecra aoAtualizar={carregar}>
      <Texto v="titulo">{barbearia?.nome ?? 'RLBarber'}</Texto>
      {nome && <Texto v="subtitulo" estilo={{ fontSize: 24 }}>{t('inicio.ola', { nome })}</Texto>}
      {erro && <AvisoErro texto={erro} tentar={carregar} rotulo={t('comum.tentar_de_novo')} />}

      {proxima && (
        <Cartao destaque aoTocar={() => router.navigate('/marcacoes')}>
          <View style={estilos.linha}>
            <View style={estilos.data}>
              <Texto estilo={estilos.dia}>{diaEMes(proxima.inicio, idioma)[0]}</Texto>
              <Texto v="dourado">{diaEMes(proxima.inicio, idioma)[1]}</Texto>
            </View>
            <View style={{ flex: 1 }}>
              <Texto v="dourado">{t('inicio.proxima')}</Texto>
              <Texto v="subtitulo">{quandoProxima(proxima)}</Texto>
              <Texto v="secundario">{t('marcacoes.com', { servico: proxima.servicoNome, barbeiro: proxima.barbeiroNome })}</Texto>
            </View>
          </View>
        </Cartao>
      )}

      {barbearia && (
        <Cartao estilo={{ backgroundColor: '#2A221B', gap: 6 }}>
          <Texto v="marca">{barbearia.nome}</Texto>
          {morada && <Texto v="secundario">{morada}</Texto>}
          {barbearia.hora_abertura && barbearia.hora_fecho && (
            <Texto v="secundario">{t('inicio.horario', { dias: rotuloDias(barbearia.dias_funcionamento), abre: barbearia.hora_abertura, fecha: barbearia.hora_fecho })}</Texto>
          )}
          <View style={[estilos.linha, { marginTop: 10, gap: 8 }]}>
            {telefone && <Botao tipo="secundario" texto={t('inicio.ligar')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(`tel:${telefone.replace(/\s/g, '')}`)} />}
            {barbearia.email_contacto && <Botao tipo="secundario" texto={t('inicio.email')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(`mailto:${barbearia.email_contacto}`)} />}
            {morada && <Botao tipo="secundario" texto={t('inicio.mapa')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(`${barbearia.nome}, ${morada}`)}`)} />}
          </View>
        </Cartao>
      )}

      <Texto v="titulo" estilo={{ fontSize: 24, marginTop: 12 }}>{t('inicio.reviews')}</Texto>
      {reviews.length === 0 && <Texto v="secundario">{t('inicio.sem_reviews')}</Texto>}
      {reviews.map((r, i) => (
        <Cartao key={i} estilo={{ gap: 8 }}>
          <View style={estilos.linha}>
            <View style={estilos.avatar}><Texto v="subtitulo" estilo={{ color: cores.dourado }}>{r.autor.charAt(0)}</Texto></View>
            <View>
              <Texto v="subtitulo">{r.autor}</Texto>
              <Texto estilo={{ color: cores.dourado, letterSpacing: 2 }}>{'★'.repeat(r.estrelas)}</Texto>
            </View>
          </View>
          {r.texto && <Texto v="secundario">{r.texto}</Texto>}
        </Cartao>
      ))}
    </Ecra>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  data: { width: 58, height: 62, borderRadius: 16, backgroundColor: cores.douradoSuave, borderWidth: 1, borderColor: cores.douradoEscuro, alignItems: 'center', justifyContent: 'center' },
  dia: { fontFamily: letras.negrito, fontSize: 24, color: cores.texto },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: cores.douradoSuave, alignItems: 'center', justifyContent: 'center' },
});
