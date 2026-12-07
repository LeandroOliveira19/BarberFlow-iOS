// #MARCAR: passo 1 (serviço, barbeiro, uma semana de dias + "Outra data" e horários livres).
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { api } from '@/api';
import { IconeServico } from '@/componentes/IconeServico';
import { agoraApi, repositorio } from '@/dados/repositorio';
import type { Barbearia, Barbeiro, Servico } from '@/dados/tipos';
import { idioma, t, textoErro } from '@/i18n';
import { avaliarData, diasDaSemana, separarPorPeriodo, type DiaCarrossel } from '@/regras';
import { AvisoErro, Botao, Ecra, letras, Texto, useEstilos, useTema, type Cores } from '@/tema';
import { Tocavel, vibrar } from '@/tema/animacoes';

const localidade = idioma === 'pt' ? 'pt-PT' : 'en-GB';
const nomeDia = (data: string, formato: Intl.DateTimeFormatOptions) => new Date(`${data}T12:00:00`).toLocaleDateString(localidade, formato);
const curto = (data: string, formato: Intl.DateTimeFormatOptions) => nomeDia(data, formato).replace('.', '').slice(0, 3).toUpperCase();
const preco = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;
/** Date do calendário (hora local) → "AAAA-MM-DD". */
const paraIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Escolha({ texto, ativo, aoTocar, desligado }: { texto: string; ativo: boolean; aoTocar: () => void; desligado?: boolean }) {
  const e = useEstilos(criar);
  return (
    <Tocavel aoTocar={aoTocar} desligado={desligado} selecionado={ativo} vibracao="escolha"
      estilo={[e.escolha, ativo && e.escolhaAtiva, desligado && { opacity: 0.35 }]}>
      <Texto estilo={[e.textoEscolha, ativo && e.textoAtivo]}>{texto}</Texto>
    </Tocavel>
  );
}

function Dia({ dia, ativo, aoTocar }: { dia: DiaCarrossel; ativo: boolean; aoTocar: () => void }) {
  const e = useEstilos(criar);
  return (
    <Tocavel aoTocar={aoTocar} desligado={!dia.aberto} selecionado={ativo} vibracao="escolha" escala={0.92}
      rotulo={nomeDia(dia.data, { weekday: 'long', day: 'numeric', month: 'long' })}
      estilo={[e.dia, ativo && e.escolhaAtiva, !dia.aberto && { opacity: 0.35 }]}>
      <Texto v="pequeno" estilo={ativo && e.textoAtivo}>{curto(dia.data, { weekday: 'short' })}</Texto>
      <Texto estilo={[e.numeroDia, ativo && e.textoAtivo]}>{Number(dia.data.slice(8, 10))}</Texto>
      <Texto v="pequeno" estilo={ativo && e.textoAtivo}>{curto(dia.data, { month: 'short' })}</Texto>
    </Tocavel>
  );
}

export default function Marcar() {
  const params = useLocalSearchParams<{ servico?: string; barbeiro?: string }>();
  const { cores } = useTema();
  const e = useEstilos(criar);
  const parado = useReducedMotion();
  const [barbearia, setBarbearia] = useState<Barbearia | null>(null);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servico, setServico] = useState<number | null>(null);
  const [barbeiro, setBarbeiro] = useState<number | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const [horarios, setHorarios] = useState<{ chave: string; slots: string[] } | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [calendario, setCalendario] = useState(false);
  const [avisoData, setAvisoData] = useState<string | null>(null);

  const carregar = useCallback(() => Promise.all([repositorio.barbearia(), api.servicos(), api.equipa()]).then(([b, s, eq]) => {
    const falhou = [b, s, eq].find((r) => !r.ok);
    if (falhou && !falhou.ok) { setErro(textoErro(falhou)); return; }
    setErro(null);
    if (b.ok) setBarbearia(b.dados);
    if (s.ok) { setServicos(s.dados); setServico((atual) => atual ?? s.dados[0]?.id ?? null); }
    if (eq.ok) { setBarbeiros(eq.dados); setBarbeiro((atual) => atual ?? eq.dados[0]?.id ?? null); }
  }), []);
  useEffect(() => { carregar(); }, [carregar]);

  // Vindo dos Serviços, da folha de serviços ou do detalhe do barbeiro: já escolhido (ajustado durante a renderização, como recomenda o React)
  const [vindo, setVindo] = useState({ servico: params.servico, barbeiro: params.barbeiro });
  if (vindo.servico !== params.servico || vindo.barbeiro !== params.barbeiro) {
    setVindo({ servico: params.servico, barbeiro: params.barbeiro });
    if (params.servico) setServico(Number(params.servico));
    if (params.barbeiro) setBarbeiro(Number(params.barbeiro));
    setHora(null);
  }
  if (params.servico && servico === null) setServico(Number(params.servico));
  if (params.barbeiro && barbeiro === null) setBarbeiro(Number(params.barbeiro));

  const hoje = agoraApi().slice(0, 10);
  const semana = useMemo(
    () => (barbearia ? diasDaSemana(hoje, barbearia.max_dias, barbearia.dias_funcionamento) : []),
    [barbearia, hoje],
  );
  // Uma data escolhida no calendário fora desta semana aparece no fim do carrossel
  const dias = dia && semana.length > 0 && !semana.some((d) => d.data === dia) ? [...semana, { data: dia, aberto: true }] : semana;

  // Horários livres sempre que muda o serviço, o barbeiro ou o dia (só conta a resposta da escolha atual)
  const chave = servico && barbeiro && dia ? `${servico}|${barbeiro}|${dia}` : null;
  useEffect(() => {
    if (!servico || !barbeiro || !dia) return;
    let ativo = true;
    api.disponibilidade(servico, barbeiro, dia).then((r) => {
      if (!ativo) return;
      if (r.ok) setHorarios({ chave: `${servico}|${barbeiro}|${dia}`, slots: r.dados.slots });
      else { setErro(textoErro(r)); setHorarios({ chave: `${servico}|${barbeiro}|${dia}`, slots: [] }); }
    });
    return () => { ativo = false; };
  }, [servico, barbeiro, dia]);
  const slots = horarios && horarios.chave === chave ? horarios.slots : null;

  const [manha, tarde] = separarPorPeriodo(slots ?? []);
  const s = servicos.find((x) => x.id === servico);
  const b = barbeiros.find((x) => x.id === barbeiro);

  // #CALENDARIO: "Outra data" no calendário do iPhone
  const escolherData = (d?: Date) => {
    if (!d || !barbearia) return;
    const iso = paraIso(d);
    if (avaliarData(iso, hoje, barbearia.max_dias, barbearia.dias_funcionamento) !== 'ok') {
      vibrar('leve');
      setAvisoData(t('marcar.dia_fechado'));
      return;
    }
    vibrar('escolha');
    setAvisoData(null);
    setDia(iso);
    setHora(null);
    setCalendario(false);
  };

  const continuar = () => {
    if (!s || !b || !dia || !hora) return;
    router.push({
      pathname: '/marcar/dados',
      params: { servico: s.id, servicoNome: s.nome, duracao: s.duracao_minutos, barbeiro: b.id, barbeiroNome: b.nome, data: dia, hora },
    });
  };

  return (
    <Ecra>
      <Texto v="titulo">{t('tab.marcar')}</Texto>
      {erro && <AvisoErro texto={erro} tentar={carregar} rotulo={t('comum.tentar_de_novo')} />}

      <Texto v="pequeno">{t('marcar.servico')}</Texto>
      <Tocavel aoTocar={() => router.push({ pathname: '/marcar/servico', params: { atual: servico ?? '' } })} escala={0.97}
        rotulo={s ? `${t('marcar.servico')}: ${s.nome}` : t('marcar.escolher_servico')} estilo={e.seletor}>
        {s ? <IconeServico nome={s.nome} tamanho={40} /> : null}
        <View style={{ flex: 1 }}>
          <Texto estilo={e.nomeServico}>{s ? s.nome : t('marcar.escolher_servico')}</Texto>
          {s && <Texto v="pequeno">{`${s.duracao_minutos} min · ${preco(s.preco)}`}</Texto>}
        </View>
        <SymbolView name="chevron.up.chevron.down" tintColor={cores.textoSecundario} size={16} fallback={<Texto v="pequeno">›</Texto>} />
      </Tocavel>

      <Texto v="pequeno">{t('marcar.barbeiro')}</Texto>
      <View style={e.grupo}>
        {barbeiros.map((x) => <Escolha key={x.id} ativo={x.id === barbeiro} aoTocar={() => { setBarbeiro(x.id); setHora(null); }} texto={x.nome} />)}
      </View>

      <Texto v="pequeno">{t('marcar.dia')}</Texto>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={dias}
        keyExtractor={(d) => d.data}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item }) => <Dia dia={item} ativo={item.data === dia} aoTocar={() => { setDia(item.data); setHora(null); }} />}
        ListFooterComponent={barbearia ? (
          <Tocavel aoTocar={() => { setAvisoData(null); setCalendario(true); }} escala={0.92} rotulo={t('marcar.outra_data')} estilo={[e.dia, e.outraData]}>
            <SymbolView name="calendar" tintColor={cores.dourado} size={22} fallback={<Texto v="dourado">📅</Texto>} />
            <Texto v="dourado" estilo={{ textAlign: 'center' }}>{t('marcar.outra_data')}</Texto>
          </Tocavel>
        ) : undefined}
      />

      <Texto v="subtitulo" estilo={{ marginTop: 8 }}>{t('marcar.horarios')}</Texto>
      {!dia && <Texto v="secundario">{t('marcar.escolher_dia')}</Texto>}
      {dia && slots?.length === 0 && <Texto v="secundario">{t('marcar.sem_horarios')}</Texto>}
      {([[t('marcar.manha'), manha], [t('marcar.tarde'), tarde]] as const).map(([titulo, lista]) =>
        lista.length > 0 ? (
          <Animated.View key={`${titulo}-${chave}`} style={{ gap: 8 }} entering={parado ? undefined : FadeIn.duration(260)} layout={parado ? undefined : LinearTransition.springify()}>
            <Texto v="dourado">{titulo}</Texto>
            <View style={e.grupo}>
              {lista.map((h) => <Escolha key={h} texto={h} ativo={h === hora} aoTocar={() => setHora(h)} />)}
            </View>
          </Animated.View>
        ) : null,
      )}

      <Botao texto={t('marcar.continuar')} desligado={!s || !b || !dia || !hora} aoTocar={continuar} estilo={{ marginTop: 12 }} />

      <Modal visible={calendario} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCalendario(false)}>
        <View style={e.folhaCalendario}>
          <View style={e.cabecalhoFolha}>
            <Botao tipo="texto" texto={t('comum.cancelar')} aoTocar={() => setCalendario(false)} estilo={{ paddingHorizontal: 0 }} />
            <Texto v="subtitulo">{t('marcar.escolher_data')}</Texto>
            <View style={{ width: 70 }} />
          </View>
          {barbearia && (
            <DateTimePicker
              mode="date"
              display="inline"
              value={new Date(`${dia ?? hoje}T12:00:00`)}
              minimumDate={new Date(`${hoje}T00:00:00`)}
              maximumDate={new Date(new Date(`${hoje}T12:00:00`).getTime() + barbearia.max_dias * 86_400_000)}
              onChange={(_, d) => escolherData(d)}
              accentColor={cores.dourado}
              themeVariant="dark"
              locale={localidade}
            />
          )}
          {avisoData && <AvisoErro texto={avisoData} rotulo="" />}
        </View>
      </Modal>
    </Ecra>
  );
}

const criar = (c: Cores) => StyleSheet.create({
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  escolha: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.contornoForte },
  escolhaAtiva: { backgroundColor: c.dourado, borderColor: c.dourado },
  textoEscolha: { fontFamily: letras.media, fontSize: 14, color: c.texto },
  textoAtivo: { color: c.sobreDourado },
  seletor: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 20, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.contornoForte },
  nomeServico: { fontFamily: letras.seminegrito, fontSize: 16, color: c.texto },
  dia: { width: 68, paddingVertical: 12, borderRadius: 20, alignItems: 'center', gap: 2, backgroundColor: c.superficie, borderWidth: 1, borderColor: c.contornoForte },
  outraData: { marginLeft: 10, justifyContent: 'center', gap: 6, borderStyle: 'dashed', borderColor: c.douradoEscuro, backgroundColor: c.douradoSuave },
  numeroDia: { fontFamily: letras.negrito, fontSize: 22, color: c.texto },
  folhaCalendario: { flex: 1, backgroundColor: c.fundo, padding: 16, gap: 12 },
  cabecalhoFolha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
