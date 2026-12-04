// As mesmas regras e casos da app Android (testes JVM), para as duas apps se comportarem igual.
import { describe, expect, test } from '@jest/globals';
import {
  diasCarrossel, separarPorPeriodo, podeAlterar, podeContactar, podeMarcarOutraVez,
  proximaMarcacao, diasAte, numeroWhatsApp, tipoServico, iniciais, diaEMes,
  telemovelValido, emailValido, nomeValido, usarMensagemDoServidor, chaveErro, somarMinutos,
} from '..';
import type { MarcacaoLocal } from '../../dados/tipos';

const m = (id: number, inicio: string, estado = 'confirmada', servicoId: number | null = 1, barbeiroId: number | null = 2): MarcacaoLocal => ({
  id, token: 't', servicoNome: 'Corte', barbeiroNome: 'André', inicio, fim: inicio, estado, paraNome: null, servicoId, barbeiroId,
});

describe('carrossel e horários', () => {
  test('dias de hoje até max, com os fechados marcados', () => {
    const dias = diasCarrossel('2026-11-23', 6, [1, 2, 3, 4, 5, 6]); // 23/11 é segunda
    expect(dias).toHaveLength(7);
    expect(dias[0]).toEqual({ data: '2026-11-23', aberto: true });
    expect(dias[6]).toEqual({ data: '2026-11-29', aberto: false }); // domingo
  });
  test('max negativo dá só hoje', () => {
    expect(diasCarrossel('2026-11-23', -3, [1])).toHaveLength(1);
  });
  test('manhã antes das 12:00 e tarde a partir das 12:00', () => {
    expect(separarPorPeriodo(['09:00', '11:45', '12:00', '15:30'])).toEqual([['09:00', '11:45'], ['12:00', '15:30']]);
  });
});

describe('prazo e atalhos', () => {
  const agora = '2026-11-12 10:00:00';
  test('no limite exato ainda pode alterar', () => {
    expect(podeAlterar('confirmada', '2026-11-13 10:00:00', agora, 24)).toBe(true);
  });
  test('um minuto antes do limite já não pode', () => {
    expect(podeAlterar('confirmada', '2026-11-13 09:59:00', agora, 24)).toBe(false);
  });
  test('só confirmadas', () => {
    expect(podeAlterar('cancelada', '2026-11-20 10:00:00', agora, 24)).toBe(false);
  });
  test('contactar só em confirmada futura', () => {
    expect(podeContactar(m(1, '2026-11-12 15:00:00'), agora)).toBe(true);
    expect(podeContactar(m(1, '2026-11-11 15:00:00'), agora)).toBe(false);
    expect(podeContactar(m(1, '2026-11-13 15:00:00', 'cancelada'), agora)).toBe(false);
  });
  test('marcar outra vez nas passadas ou canceladas com serviço e barbeiro', () => {
    expect(podeMarcarOutraVez(m(1, '2026-11-10 15:00:00', 'concluida'), agora)).toBe(true);
    expect(podeMarcarOutraVez(m(1, '2026-11-20 15:00:00', 'confirmada'), agora)).toBe(false);
    expect(podeMarcarOutraVez(m(1, '2026-11-10 15:00:00', 'concluida', null), agora)).toBe(false);
  });
  test('próxima é a confirmada futura mais cedo', () => {
    const lista = [m(1, '2026-11-20 10:00:00'), m(2, '2026-11-13 09:00:00', 'cancelada'), m(3, '2026-11-14 16:30:00'), m(4, '2026-11-01 10:00:00')];
    expect(proximaMarcacao(lista, agora)?.id).toBe(3);
    expect(proximaMarcacao([], agora)).toBeNull();
  });
  test('dias de calendário até à marcação', () => {
    expect(diasAte('2026-11-12 23:30:00', agora)).toBe(0);
    expect(diasAte('2026-11-13 08:00:00', '2026-11-12 23:59:00')).toBe(1);
    expect(diasAte('2026-11-18 10:00:00', agora)).toBe(6);
  });
});

describe('contactos e apresentação', () => {
  test('WhatsApp só para telemóveis portugueses', () => {
    expect(numeroWhatsApp('912 345 678')).toBe('351912345678');
    expect(numeroWhatsApp('+351 912345678')).toBe('351912345678');
    expect(numeroWhatsApp('00351932345678')).toBe('351932345678');
    expect(numeroWhatsApp('234 567 890')).toBeNull();
    expect(numeroWhatsApp('9xxxxxxxx')).toBeNull();
    expect(numeroWhatsApp(null)).toBeNull();
  });
  test('tipo de serviço pelo nome', () => {
    expect(tipoServico('Corte Cabelo Degradê')).toBe('corte');
    expect(tipoServico('Barboterapia')).toBe('barba');
    expect(tipoServico('Corte + Barba')).toBe('corte_barba');
    expect(tipoServico('Alisamento')).toBe('tratamento');
    expect(tipoServico('Sobrancelha')).toBe('outro');
  });
  test('iniciais do primeiro e do último nome', () => {
    expect(iniciais('Luis Paulo')).toBe('LP');
    expect(iniciais('André Pinto Costa')).toBe('AC');
    expect(iniciais('Rui')).toBe('R');
    expect(iniciais('  ')).toBe('');
  });
  test('dia e mês da marcação', () => {
    expect(diaEMes('2026-11-28 14:30:00', 'pt')).toEqual(['28', 'NOV']);
    expect(diaEMes('2026-12-03 10:00:00', 'en')).toEqual(['3', 'DEC']);
  });
});

describe('validação dos dados', () => {
  test('telemóvel português', () => {
    expect(telemovelValido('912 345 678')).toBe(true);
    expect(telemovelValido('+351912345678')).toBe(true);
    expect(telemovelValido('812345678')).toBe(false);
    expect(telemovelValido('91234')).toBe(false);
  });
  test('email', () => {
    expect(emailValido('ana@exemplo.pt')).toBe(true);
    expect(emailValido('ana@')).toBe(false);
  });
  test('nome com 2 a 120 caracteres', () => {
    expect(nomeValido('Zé')).toBe(true);
    expect(nomeValido('A')).toBe(false);
    expect(nomeValido('x'.repeat(121))).toBe(false);
  });
});

describe('mensagens de erro', () => {
  test('em português usa a mensagem do servidor; noutra língua traduz', () => {
    expect(usarMensagemDoServidor('pt', 'slot_ocupado')).toBe(true);
    expect(usarMensagemDoServidor('en', 'slot_ocupado')).toBe(false);
    expect(usarMensagemDoServidor('pt', 'sem_internet')).toBe(false);
  });
  test('cada código tem a sua chave de texto', () => {
    expect(chaveErro('codigo_errado')).toBe('erro.codigo_errado');
    expect(chaveErro('sem_internet')).toBe('erro.sem_internet');
    expect(chaveErro('inventado')).toBe('erro.generico');
    expect(chaveErro(null)).toBe('erro.generico');
  });
});

describe('hora de fim', () => {
  test('soma a duração ao início', () => {
    expect(somarMinutos('2026-12-07 10:00:00', 45)).toBe('2026-12-07 10:45:00');
    expect(somarMinutos('2026-12-07 23:30:00', 45)).toBe('2026-12-08 00:15:00');
  });
});
