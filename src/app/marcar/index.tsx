// Marcar, passo 1: serviço, barbeiro, carrossel de dias e horários livres (Manhã / Tarde).
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api';
import { agoraApi, repositorio } from '@/dados/repositorio';
import type { Barbearia, Barbeiro, Servico } from '@/dados/tipos';
import { idioma, t, textoErro } from '@/i18n';
import { diasCarrossel, separarPorPeriodo } from '@/regras';
import { AvisoErro, Botao, cores, Ecra, letras, Texto } from '@/tema';

const nomeDia = (data: string, formato: Intl.DateTimeFormatOptions) =>
  new Date(`${data}T12:00:00`).toLocaleDateString(idioma === 'pt' ? 'pt-PT' : 'en-GB', formato);

function Escolha({ texto, ativo, aoTocar, desligado }: { texto: string; ativo: boolean; aoTocar: () => void; desligado?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: ativo, disabled: desligado }} disabled={desligado} onPress={aoTocar}
      style={[estilos.escolha, ativo && estilos.escolhaAtiva, desligado && { opacity: 0.35 }]}>
      <Texto estilo={[estilos.textoEscolha, ativo && { color: cores.fundo }]}>{texto}</Texto>
    </Pressable>
  );
}

export default function Marcar() {
  const params = useLocalSearchParams<{ servico?: string; barbeiro?: string }>();
  const [barbearia, setBarbearia] = useState<Barbearia | null>(null);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servico, setServico] = useState<number | null>(null);
  const [barbeiro, setBarbeiro] = useState<number | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const [horarios, setHorarios] = useState<{ chave: string; slots: string[] } | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => Promise.all([repositorio.barbearia(), api.servicos(), api.equipa()]).then(([b, s, e]) => {
    const falhou = [b, s, e].find((r) => !r.ok);
    if (falhou && !falhou.ok) { setErro(textoErro(falhou)); return; }
    setErro(null);
    if (b.ok) setBarbearia(b.dados);
    if (s.ok) { setServicos(s.dados); setServico((atual) => atual ?? s.dados[0]?.id ?? null); }
    if (e.ok) { setBarbeiros(e.dados); setBarbeiro((atual) => atual ?? e.dados[0]?.id ?? null); }
  }), []);
  useEffect(() => { carregar(); }, [carregar]);

  // Vindo dos Serviços ou do detalhe do barbeiro: já escolhido (ajustado durante a renderização, como recomenda o React)
  const [vindo, setVindo] = useState({ servico: params.servico, barbeiro: params.barbeiro });
  if (vindo.servico !== params.servico || vindo.barbeiro !== params.barbeiro) {
    setVindo({ servico: params.servico, barbeiro: params.barbeiro });
    if (params.servico) setServico(Number(params.servico));
    if (params.barbeiro) setBarbeiro(Number(params.barbeiro));
    setHora(null);
  }
  if (params.servico && servico === null) setServico(Number(params.servico));
  if (params.barbeiro && barbeiro === null) setBarbeiro(Number(params.barbeiro));

  const dias = useMemo(
    () => (barbearia ? diasCarrossel(agoraApi().slice(0, 10), barbearia.max_dias, barbearia.dias_funcionamento) : []),
    [barbearia],
  );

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
      <View style={estilos.grupo}>
        {servicos.map((x) => (
          <Escolha key={x.id} ativo={x.id === servico} aoTocar={() => { setServico(x.id); setHora(null); }}
            texto={`${x.nome} · ${x.duracao_minutos} min · ${x.preco.toFixed(2).replace('.', ',')} €`} />
        ))}
      </View>

      <Texto v="pequeno">{t('marcar.barbeiro')}</Texto>
      <View style={estilos.grupo}>
        {barbeiros.map((x) => <Escolha key={x.id} ativo={x.id === barbeiro} aoTocar={() => { setBarbeiro(x.id); setHora(null); }} texto={x.nome} />)}
      </View>

      <Texto v="pequeno">{t('marcar.dia')}</Texto>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={dias}
        keyExtractor={(d) => d.data}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item }) => {
          const ativo = item.data === dia;
          return (
            <Pressable disabled={!item.aberto} onPress={() => { setDia(item.data); setHora(null); }} accessibilityRole="button"
              accessibilityLabel={nomeDia(item.data, { weekday: 'long', day: 'numeric', month: 'long' })}
              style={[estilos.dia, ativo && estilos.escolhaAtiva, !item.aberto && { opacity: 0.35 }]}>
              <Texto v="pequeno" estilo={ativo && { color: cores.fundo }}>{nomeDia(item.data, { weekday: 'short' }).replace('.', '').slice(0, 3).toUpperCase()}</Texto>
              <Texto estilo={[estilos.numeroDia, ativo && { color: cores.fundo }]}>{Number(item.data.slice(8, 10))}</Texto>
              <Texto v="pequeno" estilo={ativo && { color: cores.fundo }}>{nomeDia(item.data, { month: 'short' }).replace('.', '').toUpperCase()}</Texto>
            </Pressable>
          );
        }}
      />

      <Texto v="subtitulo" estilo={{ marginTop: 8 }}>{t('marcar.horarios')}</Texto>
      {!dia && <Texto v="secundario">{t('marcar.escolher_dia')}</Texto>}
      {dia && slots?.length === 0 && <Texto v="secundario">{t('marcar.sem_horarios')}</Texto>}
      {[[t('marcar.manha'), manha], [t('marcar.tarde'), tarde]].map(([titulo, lista]) =>
        (lista as string[]).length > 0 ? (
          <View key={titulo as string} style={{ gap: 8 }}>
            <Texto v="dourado">{titulo as string}</Texto>
            <View style={estilos.grupo}>
              {(lista as string[]).map((h) => <Escolha key={h} texto={h} ativo={h === hora} aoTocar={() => setHora(h)} />)}
            </View>
          </View>
        ) : null,
      )}

      <Botao texto={t('marcar.continuar')} desligado={!s || !b || !dia || !hora} aoTocar={continuar} estilo={{ marginTop: 12 }} />
    </Ecra>
  );
}

const estilos = StyleSheet.create({
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  escolha: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.contornoForte },
  escolhaAtiva: { backgroundColor: cores.dourado, borderColor: cores.dourado },
  textoEscolha: { fontFamily: letras.media, fontSize: 14, color: cores.texto },
  dia: { width: 68, paddingVertical: 12, borderRadius: 20, alignItems: 'center', gap: 2, backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.contornoForte },
  numeroDia: { fontFamily: letras.negrito, fontSize: 22, color: cores.texto },
});
