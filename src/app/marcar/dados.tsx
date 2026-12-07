// #MARCAR #LOGIN: passo 2, os dados do cliente; pede a marcação e o envio do código.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';

import { api } from '@/api';
import { armazenamento } from '@/dados/armazenamento';
import { t, textoErro } from '@/i18n';
import { emailValido, nomeValido, paraNomeEfetivo, somarMinutos, telemovelValido } from '@/regras';
import { AvisoErro, Botao, Ecra, letras, Texto, useEstilos, useTema, type Cores } from '@/tema';

function Campo({ rotulo, valor, aoMudar, erro, ajuda, teclado, auto }: {
  rotulo: string; valor: string; aoMudar: (v: string) => void; erro?: string | null; ajuda?: string;
  teclado?: 'default' | 'phone-pad' | 'email-address'; auto?: 'name' | 'tel' | 'email' | 'off';
}) {
  const { cores } = useTema();
  const estilos = useEstilos(criar);
  return (
    <View style={{ gap: 6 }}>
      <Texto v="pequeno">{rotulo}</Texto>
      <TextInput value={valor} onChangeText={aoMudar} keyboardType={teclado} autoComplete={auto} accessibilityLabel={rotulo}
        autoCapitalize={teclado === 'email-address' ? 'none' : 'words'} placeholderTextColor={cores.textoSecundario}
        style={[estilos.campo, erro ? { borderColor: cores.erro } : null]} />
      {erro ? <Texto estilo={{ color: cores.erro, fontSize: 13 }}>{erro}</Texto> : ajuda ? <Texto v="pequeno">{ajuda}</Texto> : null}
    </View>
  );
}

export default function Dados() {
  const p = useLocalSearchParams<{ servico: string; servicoNome: string; duracao: string; barbeiro: string; barbeiroNome: string; data: string; hora: string }>();
  const [nome, setNome] = useState('');
  const [para, setPara] = useState('');
  const [tel, setTel] = useState('');
  const [email, setEmail] = useState('');
  const [erros, setErros] = useState<Record<string, string | null>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);

  // Dados da última marcação neste telemóvel
  useEffect(() => {
    armazenamento.cliente().then((c) => { if (c) { setNome(c.nome); setTel(c.telemovel); setEmail(c.email); } });
  }, []);

  // #LOGIN (1/2): valida os dados e pede a marcação; a API envia o código de 6 dígitos
  const enviar = async () => {
    const e = {
      nome: nomeValido(nome) ? null : t('dados.erro_nome'),
      tel: telemovelValido(tel) ? null : t('dados.erro_telemovel'),
      email: emailValido(email) ? null : t('dados.erro_email'),
    };
    setErros(e);
    if (e.nome || e.tel || e.email) return;

    setAEnviar(true);
    setErro(null);
    const paraNome = paraNomeEfetivo(para, nome);
    const r = await api.criarMarcacao({
      servico_id: Number(p.servico), barbeiro_id: Number(p.barbeiro), data: p.data, hora: p.hora,
      nome: nome.trim(), telemovel: tel.trim(), email: email.trim(), para_nome: paraNome,
    });
    setAEnviar(false);
    if (!r.ok) { setErro(textoErro(r)); return; }

    const inicio = `${p.data} ${p.hora}:00`;
    await armazenamento.guardarCliente({ nome: nome.trim(), telemovel: tel.trim(), email: email.trim() });
    await armazenamento.guardarPendente({
      id: r.dados.marcacao_id, token: r.dados.token_pendente, expiraEm: r.dados.codigo_expira_em,
      codigoDev: r.dados.codigo_dev, emailEnviado: r.dados.email_enviado,
      resumo: {
        id: r.dados.marcacao_id, token: '', servicoNome: p.servicoNome, barbeiroNome: p.barbeiroNome, inicio,
        fim: somarMinutos(inicio, Number(p.duracao)), estado: 'pendente_verificacao', paraNome,
        servicoId: Number(p.servico), barbeiroId: Number(p.barbeiro),
      },
    });
    router.push('/marcar/verificar');
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Ecra comCabecalho>
        <Texto v="secundario">{`${p.servicoNome} · ${p.barbeiroNome}\n${p.data.split('-').reverse().join('/')} · ${p.hora}`}</Texto>
        {erro && <AvisoErro texto={erro} rotulo="" />}
        <Campo rotulo={t('dados.nome')} valor={nome} aoMudar={setNome} erro={erros.nome} auto="name" />
        <Campo rotulo={t('dados.para_quem')} valor={para} aoMudar={setPara} auto="off" />
        <Campo rotulo={t('dados.telemovel')} valor={tel} aoMudar={setTel} erro={erros.tel} teclado="phone-pad" auto="tel" />
        <Campo rotulo={t('dados.email')} valor={email} aoMudar={setEmail} erro={erros.email} teclado="email-address" auto="email" ajuda={t('dados.ajuda_email')} />
        <Botao texto={t('dados.receber_codigo')} aoTocar={enviar} aCarregar={aEnviar} estilo={{ marginTop: 8 }} />
      </Ecra>
    </KeyboardAvoidingView>
  );
}

const criar = (cores: Cores) => StyleSheet.create({
  campo: {
    minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: cores.contornoCampo, paddingHorizontal: 14,
    color: cores.texto, fontFamily: letras.normal, fontSize: 16, backgroundColor: cores.superficie,
  },
});
