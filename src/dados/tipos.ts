// Dados da API (os mesmos campos JSON que a app Android lê) e da marcação guardada no telemóvel.

export type Barbearia = {
  id: number;
  nome: string;
  slug: string;
  morada: string | null;
  email_contacto: string | null;
  telemovel_contacto: string | null;
  dias_funcionamento: number[];
  hora_abertura: string | null;
  hora_fecho: string | null;
  max_dias: number;
  codigo_validade_min: number;
  antecedencia_alteracao_horas?: number | null;
};

export type Servico = { id: number; nome: string; descricao: string | null; duracao_minutos: number; preco: number };

export type Barbeiro = {
  id: number;
  nome: string;
  foto_url: string | null;
  especialidades: string | null;
  bio: string | null;
  instagram: string | null;
};

export type Review = { autor: string; foto_url: string | null; estrelas: number; texto: string | null; data: string | null };

/** Marcação feita neste telemóvel (a lista funciona sem rede). As datas vêm da API em hora de Lisboa. */
export type MarcacaoLocal = {
  id: number;
  token: string;
  servicoNome: string;
  barbeiroNome: string;
  inicio: string;
  fim: string;
  estado: string;
  paraNome: string | null;
  servicoId: number | null;
  barbeiroId: number | null;
};
