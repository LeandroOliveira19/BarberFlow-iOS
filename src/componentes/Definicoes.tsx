// #DEFINICOES #MENU: lembretes, calendário, os meus dados, vibração, idioma e terminar sessão (#LOGOUT).
import Constants from 'expo-constants';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Linking, Modal, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { armazenamento } from '@/dados/armazenamento';
import { pedirCalendario, pedirNotificacoes } from '@/dados/lembretes';
import { preferencias } from '@/dados/preferencias';
import { repositorio } from '@/dados/repositorio';
import { t } from '@/i18n';
import { ANTECEDENCIAS, emailValido, nomeValido, PREFERENCIAS_OMISSAO, telemovelValido, type Preferencias } from '@/regras';
import { Botao, letras, Texto, useEstilos, useTema, type Cores } from '@/tema';
import { Tocavel, vibrar } from '@/tema/animacoes';

function Grupo({ titulo, ajuda, children }: { titulo: string; ajuda?: string | null; children: ReactNode }) {
  const e = useEstilos(criar);
  return (
    <View style={{ gap: 6 }}>
      <Texto v="pequeno" estilo={e.tituloGrupo}>{titulo.toUpperCase()}</Texto>
      <View style={e.grupo}>{children}</View>
      {ajuda ? <Texto v="pequeno" estilo={{ paddingHorizontal: 16 }}>{ajuda}</Texto> : null}
    </View>
  );
}

function Linha({ texto, valor, aoMudar, primeira }: { texto: string; valor: boolean; aoMudar: (v: boolean) => void; primeira?: boolean }) {
  const { cores } = useTema();
  const e = useEstilos(criar);
  return (
    <View style={[e.linha, !primeira && e.separador]}>
      <Texto estilo={{ flex: 1 }}>{texto}</Texto>
      <Switch value={valor} onValueChange={aoMudar} trackColor={{ true: cores.dourado, false: cores.superficieAlta }} accessibilityLabel={texto} />
    </View>
  );
}

export function Definicoes({ visivel, aoFechar, aoTerminarSessao }: { visivel: boolean; aoFechar: () => void; aoTerminarSessao: () => void }) {
  const { cores } = useTema();
  const e = useEstilos(criar);
  const [pref, setPref] = useState<Preferencias>(PREFERENCIAS_OMISSAO);
  const [aviso, setAviso] = useState<string | null>(null);
  const [sessao, setSessao] = useState(false);
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [email, setEmail] = useState('');
  const [erroDados, setErroDados] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    if (!visivel) return;
    preferencias.ler().then(setPref);
    Promise.all([armazenamento.cliente(), armazenamento.sessaoAtiva()]).then(([c, s]) => {
      setSessao(s);
      setNome(c?.nome ?? ''); setTel(c?.telemovel ?? ''); setEmail(c?.email ?? '');
    });
  }, [visivel]);

  const mudar = async (novas: Partial<Preferencias>) => {
    let p = { ...pref, ...novas };
    setAviso(null);
    if (novas.lembrete && !(await pedirNotificacoes())) { p = { ...p, lembrete: false }; setAviso(t('definicoes.sem_notificacoes')); }
    if (novas.calendario && !(await pedirCalendario())) { p = { ...p, calendario: false }; setAviso(t('definicoes.sem_calendario')); }
    setPref(p);
    await preferencias.guardar(p);
    vibrar('escolha');
    await repositorio.atualizarLembretes();
  };

  const guardarDados = async () => {
    const erro = !nomeValido(nome) ? t('dados.erro_nome') : !telemovelValido(tel) ? t('dados.erro_telemovel') : !emailValido(email) ? t('dados.erro_email') : null;
    setErroDados(erro);
    setGuardado(false);
    if (erro) return;
    await armazenamento.guardarCliente({ nome: nome.trim(), telemovel: tel.trim(), email: email.trim() });
    setGuardado(true);
    vibrar('sucesso');
  };

  // #LOGOUT: "Terminar sessão" nas Definições
  const terminar = () => Alert.alert(t('sessao.terminar_titulo'), t('sessao.terminar_texto'), [
    { text: t('comum.cancelar'), style: 'cancel' },
    { text: t('sessao.terminar'), style: 'destructive', onPress: async () => { await repositorio.terminarSessao(); aoTerminarSessao(); aoFechar(); } },
  ]);

  const campo = (rotulo: string, valor: string, aoMudar: (v: string) => void, extra: object, primeira?: boolean) => (
    <TextInput value={valor} onChangeText={(v) => { aoMudar(v); setGuardado(false); }} placeholder={rotulo} accessibilityLabel={rotulo}
      placeholderTextColor={cores.textoSecundario} style={[e.campo, !primeira && e.separador]} {...extra} />
  );

  return (
    <Modal visible={visivel} animationType="slide" presentationStyle="pageSheet" onRequestClose={aoFechar}>
      <View style={{ flex: 1, backgroundColor: cores.fundo }}>
        <View style={e.cabecalho}>
          <View style={{ width: 70 }} />
          <Texto v="subtitulo">{t('definicoes.titulo')}</Texto>
          <Botao tipo="texto" texto={t('definicoes.fechar')} aoTocar={aoFechar} estilo={{ paddingHorizontal: 0, width: 70 }} />
        </View>
        <ScrollView contentContainerStyle={e.conteudo} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {aviso && (
            <View style={e.aviso}>
              <Texto estilo={{ flex: 1 }}>{aviso}</Texto>
              <Botao tipo="texto" texto={t('definicoes.abrir_ajustes')} aoTocar={() => Linking.openSettings()} estilo={{ paddingHorizontal: 8 }} />
            </View>
          )}

          <Grupo titulo={t('definicoes.lembretes')} ajuda={pref.calendario ? t('definicoes.calendario_ajuda') : null}>
            <Linha primeira texto={t('definicoes.lembrar')} valor={pref.lembrete} aoMudar={(v) => mudar({ lembrete: v })} />
            {pref.lembrete && (
              <View style={[e.linha, e.separador, { flexWrap: 'wrap' }]}>
                <Texto estilo={{ flex: 1, minWidth: 70 }}>{t('definicoes.quando')}</Texto>
                <View style={e.segmentos}>
                  {ANTECEDENCIAS.map((a) => (
                    <Tocavel key={a} aoTocar={() => mudar({ antecedencia: a })} selecionado={pref.antecedencia === a} vibracao="nenhuma"
                      estilo={[e.segmento, pref.antecedencia === a && e.segmentoAtivo]}>
                      <Texto estilo={[e.textoSegmento, pref.antecedencia === a && { color: cores.sobreDourado }]}>{t(`definicoes.antes_${a}`)}</Texto>
                    </Tocavel>
                  ))}
                </View>
              </View>
            )}
            <Linha texto={t('definicoes.calendario')} valor={pref.calendario} aoMudar={(v) => mudar({ calendario: v })} />
          </Grupo>

          <Grupo titulo={t('definicoes.dados')} ajuda={erroDados ?? (guardado ? t('definicoes.guardado') : t('definicoes.dados_ajuda'))}>
            {campo(t('dados.nome'), nome, setNome, { autoComplete: 'name', autoCapitalize: 'words' }, true)}
            {campo(t('dados.telemovel'), tel, setTel, { autoComplete: 'tel', keyboardType: 'phone-pad' })}
            {campo(t('dados.email'), email, setEmail, { autoComplete: 'email', keyboardType: 'email-address', autoCapitalize: 'none' })}
          </Grupo>
          <Botao tipo="secundario" texto={t('definicoes.guardar')} aoTocar={guardarDados} />

          <Grupo titulo={t('definicoes.app')} ajuda={t('definicoes.idioma_ajuda')}>
            <Linha primeira texto={t('definicoes.vibracao')} valor={pref.vibracao} aoMudar={(v) => mudar({ vibracao: v })} />
            <Tocavel aoTocar={() => Linking.openSettings()} escala={0.98} estilo={[e.linha, e.separador]}>
              <Texto estilo={{ flex: 1 }}>{t('definicoes.idioma')}</Texto>
              <Texto v="pequeno">{t('definicoes.abrir_ajustes')} ›</Texto>
            </Tocavel>
          </Grupo>

          {sessao && (
            <Grupo titulo={t('definicoes.sessao')}>
              <Tocavel aoTocar={terminar} escala={0.98} estilo={e.linha}>
                <Texto estilo={{ color: cores.erro, flex: 1 }}>{t('sessao.terminar')}</Texto>
              </Tocavel>
            </Grupo>
          )}

          <Texto v="pequeno" estilo={{ textAlign: 'center', marginTop: 8 }}>
            {t('definicoes.versao', { versao: Constants.expoConfig?.version ?? '1.0.0' })}
          </Texto>
        </ScrollView>
      </View>
    </Modal>
  );
}

const criar = (c: Cores) => StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  conteudo: { padding: 16, gap: 22, paddingBottom: 60 },
  tituloGrupo: { paddingHorizontal: 16, letterSpacing: 0.6 },
  grupo: { backgroundColor: c.superficie, borderRadius: 16, overflow: 'hidden' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 50, paddingVertical: 8 },
  separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.contornoForte },
  segmentos: { flexDirection: 'row', backgroundColor: c.superficieAlta, borderRadius: 10, padding: 2, gap: 2 },
  segmento: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  segmentoAtivo: { backgroundColor: c.dourado },
  textoSegmento: { fontFamily: letras.media, fontSize: 13, color: c.texto },
  campo: { minHeight: 50, paddingHorizontal: 16, color: c.texto, fontFamily: letras.normal, fontSize: 16 },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.superficieAlta, borderRadius: 16, padding: 12 },
});
