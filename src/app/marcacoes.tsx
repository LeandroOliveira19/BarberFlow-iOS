// #LISTA #LOGOUT: as marcações guardadas no telemóvel (sem rede), atualizar, cancelar, contactar e terminar sessão.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, RefreshControl, StyleSheet, View } from 'react-native';

import { armazenamento } from '@/dados/armazenamento';
import { agoraApi, repositorio } from '@/dados/repositorio';
import type { Barbearia, MarcacaoLocal } from '@/dados/tipos';
import { idioma, t, textoErro } from '@/i18n';
import { diaEMes, numeroWhatsApp, podeAlterar, podeContactar, podeMarcarOutraVez } from '@/regras';
import { AvisoErro, Botao, Cartao, letras, Texto, useEstilos, useMargemTopo, useTema, type Cores } from '@/tema';
import { Entrada } from '@/tema/animacoes';

const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

export default function Marcacoes() {
  const [lista, setLista] = useState<MarcacaoLocal[]>([]);
  const [barbearia, setBarbearia] = useState<Barbearia | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [aAtualizar, setAAtualizar] = useState(false);
  const margem = useMargemTopo();
  const { cores } = useTema();
  const estilos = useEstilos(criar);
  const COR_ESTADO: Record<string, string> = { confirmada: cores.sucesso, cancelada: cores.erro, expirada: cores.textoSecundario, concluida: cores.dourado };

  const ler = useCallback(async () => {
    const [l, sessao, c] = await Promise.all([armazenamento.marcacoes(), armazenamento.sessaoAtiva(), armazenamento.cliente()]);
    setLista(l);
    setNome(sessao && c ? c.nome : null);
    const b = await repositorio.barbearia();
    if (b.ok) setBarbearia(b.dados);
  }, []);
  useFocusEffect(useCallback(() => { ler(); }, [ler]));

  const atualizar = async () => {
    setAAtualizar(true);
    const r = await repositorio.sincronizar();
    setAAtualizar(false);
    if (r.ok) { setLista(r.dados); setAviso(null); } else setAviso(textoErro(r));
  };

  const cancelar = (m: MarcacaoLocal) =>
    Alert.alert(t('marcacoes.cancelar_titulo'), t('marcacoes.cancelar_texto', { quando: `${dataCurta(m.inicio)} · ${m.inicio.slice(11, 16)}` }), [
      { text: t('marcacoes.manter'), style: 'cancel' },
      {
        text: t('marcacoes.cancelar_sim'), style: 'destructive', onPress: async () => {
          const r = await repositorio.cancelar(m);
          if (r.ok) { setAviso(t('marcacoes.cancelada')); ler(); } else { setAviso(textoErro(r)); atualizar(); }
        },
      },
    ]);

  // #LOGOUT: botão "Terminar sessão" nas Marcações
  const terminarSessao = () =>
    Alert.alert(t('sessao.terminar_titulo'), t('sessao.terminar_texto'), [
      { text: t('comum.cancelar'), style: 'cancel' },
      { text: t('sessao.terminar'), style: 'destructive', onPress: async () => { await repositorio.terminarSessao(); ler(); } },
    ]);

  const agora = agoraApi();
  const horas = barbearia?.antecedencia_alteracao_horas ?? 24;
  const tel = barbearia?.telemovel_contacto?.trim() || null;
  const morada = barbearia?.morada?.trim() || null;

  return (
    <FlatList
      style={{ backgroundColor: cores.fundo }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[estilos.lista, { paddingTop: margem }]}
      data={lista}
      keyExtractor={(m) => String(m.id)}
      refreshControl={<RefreshControl refreshing={aAtualizar} onRefresh={atualizar} tintColor={cores.dourado} />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Texto v="titulo">{t('tab.marcacoes')}</Texto>
          <Cartao estilo={[estilos.linha, { justifyContent: 'space-between' }]}>
            <Texto estilo={{ flex: 1 }}>{nome ? t('sessao.identificado', { nome }) : t('sessao.nao_identificado')}</Texto>
            {nome && <Botao tipo="secundario" texto={t('sessao.terminar')} aoTocar={terminarSessao} />}
          </Cartao>
          {aviso && <AvisoErro texto={aviso} rotulo="" />}
        </View>
      }
      ListEmptyComponent={
        <View style={{ gap: 12, alignItems: 'center', paddingTop: 40 }}>
          <Texto v="secundario" estilo={{ textAlign: 'center' }}>{t('marcacoes.vazio')}</Texto>
          <Botao texto={t('marcacoes.marcar_agora')} aoTocar={() => router.navigate('/marcar')} />
        </View>
      }
      renderItem={({ item: m, index }) => {
        const [dia, mes] = diaEMes(m.inicio, idioma);
        const ativa = m.estado !== 'cancelada' && m.estado !== 'expirada';
        const pode = podeAlterar(m.estado, m.inicio, agora, horas);
        const contactar = podeContactar(m, agora);
        const wa = numeroWhatsApp(tel);
        return (
          <Entrada indice={index}>
          <Cartao estilo={{ gap: 12 }}>
            <View style={[estilos.linha, !ativa && { opacity: 0.55 }]}>
              <View style={estilos.data}>
                <Texto estilo={estilos.dia}>{dia}</Texto>
                <Texto v="dourado">{mes}</Texto>
              </View>
              <View style={{ flex: 1 }}>
                <Texto v="subtitulo">{m.inicio.slice(11, 16)}</Texto>
                <Texto v="secundario">{(m.paraNome ? `${t('marcacoes.para', { nome: m.paraNome })} · ` : '') + t('marcacoes.com', { servico: m.servicoNome, barbeiro: m.barbeiroNome })}</Texto>
              </View>
              <View style={[estilos.estado, { borderColor: COR_ESTADO[m.estado] ?? cores.textoSecundario }]}>
                <Texto estilo={{ color: COR_ESTADO[m.estado] ?? cores.textoSecundario, fontFamily: letras.seminegrito, fontSize: 12 }}>
                  {t(`estado.${m.estado}` as 'estado.confirmada')}
                </Texto>
              </View>
            </View>

            {pode && <Botao tipo="perigo" texto={t('marcacoes.cancelar')} aoTocar={() => cancelar(m)} />}
            {!pode && contactar && <Texto v="pequeno">{t('marcacoes.fora_prazo')}</Texto>}

            {contactar && (tel || morada) && (
              <View style={{ gap: 8 }}>
                <Texto v="pequeno">{t('marcacoes.contactar')}</Texto>
                <View style={[estilos.linha, { gap: 8 }]}>
                  {tel && <Botao tipo="secundario" texto={t('inicio.ligar')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(`tel:${tel.replace(/\s/g, '')}`)} />}
                  {wa && <Botao tipo="secundario" texto={t('marcacoes.whatsapp')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(
                    `https://wa.me/${wa}?text=${encodeURIComponent(t('marcacoes.whatsapp_texto', { data: dataCurta(m.inicio), hora: m.inicio.slice(11, 16), servico: m.servicoNome, barbeiro: m.barbeiroNome }))}`)} />}
                  {morada && <Botao tipo="secundario" texto={t('inicio.mapa')} estilo={{ flex: 1 }} aoTocar={() => Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(`${barbearia?.nome}, ${morada}`)}`)} />}
                </View>
              </View>
            )}

            {podeMarcarOutraVez(m, agora) && (
              <Botao tipo="secundario" texto={t('marcacoes.marcar_agora')}
                aoTocar={() => router.navigate({ pathname: '/marcar', params: { servico: m.servicoId!, barbeiro: m.barbeiroId! } })} />
            )}
          </Cartao>
          </Entrada>
        );
      }}
    />
  );
}

const criar = (cores: Cores) => StyleSheet.create({
  lista: { padding: 16, paddingBottom: 120, gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  data: { width: 58, height: 62, borderRadius: 16, backgroundColor: cores.douradoSuave, borderWidth: 1, borderColor: cores.douradoEscuro, alignItems: 'center', justifyContent: 'center' },
  dia: { fontFamily: letras.negrito, fontSize: 24, color: cores.texto },
  estado: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
