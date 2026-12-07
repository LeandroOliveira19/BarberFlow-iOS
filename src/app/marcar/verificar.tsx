// #LOGIN #MANTER_LOGIN: passo 3, o código de 6 dígitos; depois o ecrã de sucesso.
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { api } from '@/api';
import { armazenamento, type Pendente } from '@/dados/armazenamento';
import { repositorio } from '@/dados/repositorio';
import type { MarcacaoLocal } from '@/dados/tipos';
import { t, textoErro } from '@/i18n';
import { codigoParaMostrar } from '@/regras';
import { AvisoErro, Botao, Cartao, Ecra, letras, Texto, useEstilos, useTema, type Cores } from '@/tema';
import { Entrada, VistoSucesso } from '@/tema/animacoes';

/** Erros em que a marcação já não pode ser confirmada: volta-se ao início do Marcar. */
const TERMINAIS = ['expirada', 'token_invalido', 'marcacao_nao_encontrada', 'estado_invalido'];

export default function Verificar() {
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);
  const [confirmada, setConfirmada] = useState<MarcacaoLocal | null>(null);
  const { cores } = useTema();
  const estilos = useEstilos(criar);

  useFocusEffect(useCallback(() => {
    if (confirmada) return;
    Promise.all([armazenamento.pendente(), armazenamento.cliente()]).then(([p, c]) => {
      if (!p) { router.dismissTo('/marcar'); return; }
      setPendente(p);
      setEmail(c?.email ?? '');
    });
  }, [confirmada]));

  const voltarAoMarcar = async (mensagem: string) => {
    await armazenamento.limparPendente();
    setErro(mensagem);
    setTimeout(() => router.dismissTo('/marcar'), 1500);
  };

  // #LOGIN (2/2) + #MANTER_LOGIN: código certo → marcação confirmada e sessão guardada
  const confirmar = async () => {
    if (!pendente) return;
    const c = codigo.replace(/\D/g, '');
    if (c.length !== 6) { setErro(t('verificar.incompleto')); return; }
    setAEnviar(true);
    setErro(null);
    const r = await api.verificar(pendente.id, c, pendente.token);
    setAEnviar(false);
    if (r.ok) { setConfirmada(await repositorio.confirmar(pendente, r.dados.token)); return; }
    if (r.codigo === 'codigo_errado') setErro(t('verificar.restam', { erro: textoErro(r), n: r.tentativasRestantes ?? 0 }));
    else if (r.codigo && TERMINAIS.includes(r.codigo)) voltarAoMarcar(textoErro(r));
    else setErro(textoErro(r));
  };

  const reenviar = async () => {
    if (!pendente) return;
    setAEnviar(true);
    const r = await api.reenviar(pendente.id, pendente.token);
    setAEnviar(false);
    if (!r.ok) { setErro(textoErro(r)); return; }
    const novo = { ...pendente, expiraEm: r.dados.codigo_expira_em, codigoDev: r.dados.codigo_dev, emailEnviado: r.dados.email_enviado };
    await armazenamento.guardarPendente(novo);
    setPendente(novo);
    setInfo(r.dados.email_enviado ? t('verificar.reenviado') : t('verificar.email_falhou'));
  };

  if (confirmada) {
    return (
      <Ecra comCabecalho>
        <View style={estilos.sucesso}>
          <VistoSucesso estiloCirculo={estilos.circulo}>
            {/* Símbolo SF da Apple com o efeito nativo de ressalto */}
            <SymbolView name="checkmark" weight="bold" size={52} tintColor={cores.dourado}
              animationSpec={{ effect: { type: 'bounce', wholeSymbol: true, direction: 'up' }, speed: 0.8 }}
              fallback={<Texto estilo={{ fontSize: 48, color: cores.dourado }}>✓</Texto>} />
          </VistoSucesso>
          <Entrada indice={3}><Texto v="titulo" estilo={{ textAlign: 'center' }}>{t('verificar.sucesso')}</Texto></Entrada>
          <Entrada indice={4} estilo={{ alignSelf: 'stretch' }}><Cartao>
            <Texto estilo={{ textAlign: 'center' }}>
              {`${t('marcacoes.com', { servico: confirmada.servicoNome, barbeiro: confirmada.barbeiroNome })}\n${confirmada.inicio.slice(8, 10)}/${confirmada.inicio.slice(5, 7)}/${confirmada.inicio.slice(0, 4)} · ${confirmada.inicio.slice(11, 16)}`}
            </Texto>
          </Cartao></Entrada>
          <Botao texto={t('verificar.ver_marcacoes')} estilo={{ alignSelf: 'stretch' }}
            aoTocar={() => { router.dismissTo('/marcar'); router.navigate('/marcacoes'); }} />
        </View>
      </Ecra>
    );
  }

  const codigoNoEcra = codigoParaMostrar(pendente?.codigoDev, pendente?.emailEnviado ?? true);
  return (
    <Ecra comCabecalho>
      <Texto>{pendente?.emailEnviado === false ? t('verificar.email_falhou') : t('verificar.info', { email })}</Texto>
      {/* #CODIGO: só aparece se o email não foi enviado */}
      {codigoNoEcra ? <Texto estilo={{ color: cores.info }}>{t('verificar.codigo_dev', { codigo: codigoNoEcra })}</Texto> : null}
      <TextInput value={codigo} onChangeText={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad"
        textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} accessibilityLabel={t('verificar.codigo')}
        placeholder="000000" placeholderTextColor={cores.textoSecundario} style={estilos.codigo} />
      {erro && <AvisoErro texto={erro} rotulo="" />}
      {info && <Texto v="secundario">{info}</Texto>}
      <Botao texto={t('verificar.confirmar')} aoTocar={confirmar} aCarregar={aEnviar} />
      <Botao texto={t('verificar.reenviar')} tipo="texto" aoTocar={reenviar} desligado={aEnviar} />
    </Ecra>
  );
}

const criar = (cores: Cores) => StyleSheet.create({
  codigo: {
    minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: cores.contornoCampo, backgroundColor: cores.superficie,
    color: cores.texto, fontFamily: letras.seminegrito, fontSize: 28, letterSpacing: 12, textAlign: 'center',
  },
  sucesso: { alignItems: 'center', gap: 18, paddingTop: 24 },
  circulo: { width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: cores.dourado, backgroundColor: cores.douradoSuave, alignItems: 'center', justifyContent: 'center' },
});
