/** Tipos de domínio. Os documentos (planejamentos, relatórios, registros) são guardados como JSONB no Supabase. */
export type Id = string;
export type CampoKey = 'O EU' | 'CORPO' | 'TRAÇOS' | 'ESCUTA' | 'ESPAÇOS';

export interface Config { professor: string; escola: string; projeto: string; eixo: string; }

export interface Turma { id: Id; sigla: string; nome: string; idade: string; faixas: string[]; obs: string; turmaNome?: never; }

export interface Objetivo {
  id: Id; codigo: string; campo: string; faixa: string; descricao: string; original: string;
  palavras: string[]; relacaoEF: string; habilidades: string; fonte: string;
}

export interface Atividade {
  id: Id; nome: string; faixas: string[]; categorias: string[]; habilidade: string; campo: string; objetivos: Id[];
  descricao: string; objetivoPed: string; materiais: string[]; espaco: string; desenvolvimento: string;
  adaptacoes: string; seguranca: string; tempo: number; nivel: string; formato: string; origem: string; completa: boolean;
}

/** Cópia (snapshot) de uma atividade dentro de um planejamento: editar o banco não altera planos antigos. */
export interface AtividadeSnap {
  atividadeId: Id | null; nome: string; campo: string; materiais: string[]; espaco: string; desenvolvimento: string;
  adaptacoes: string; seguranca: string; tempo: number; objetivoTexto: string; objetivoId: Id | null;
}

export interface Evento { id: Id; titulo: string; data: string; fim?: string | null; tipo: string; }

interface DocBase { id: Id; criadoEm?: string; atualizadoEm?: string; turmaId: Id; turmaNome?: string; }

export interface Diario extends DocBase {
  tipo: 'diario'; data: string; faixa: string; tema: string; campo: string; objetivoIds: Id[]; objetivoAula: string;
  atividades: AtividadeSnap[]; estrategias: string; adaptacoes: string; espaco: string; observacoes: string;
}
export interface DiaSemana { data: string; objetivoId: Id | ''; atividades: AtividadeSnap[]; obs: string; }
export interface Semanal extends DocBase { tipo: 'semanal'; inicio: string; tema: string; observacoes: string; dias: DiaSemana[]; }
export interface SemanaMensal { rotulo: string; inicio?: string; fim?: string; atividades: AtividadeSnap[]; }
export type PeriodoMensal = 'mes' | 'q1' | 'q2';
export interface Mensal extends DocBase {
  tipo: 'mensal'; turmaIds?: Id[]; mes: number; ano: number; periodo: PeriodoMensal; projeto: string; eixo: string; professor: string;
  campos: string[]; objetivosPrincipais: Id[]; observacoes: string; semanas: SemanaMensal[];
}
export interface Relatorio extends DocBase {
  tipo: 'relatorio'; periodo: string; ini: string; fim: string; crianca: string; experiencias: string; avancos: string; motores: string;
  sensoriais: string; social: string; participacao: string; autonomia: string; observacoes: string; texto: string;
}
export interface RegistroEntrada { rot: string; turmaId: Id; texto: string; }
export interface Registro {
  id: Id; tipo: 'registro'; projeto: string; professor: string; mes: number; ano: number; periodo: 'q1' | 'q2'; crono: string;
  entradas: RegistroEntrada[]; criadoEm?: string; atualizadoEm?: string;
}

export type Plano = Diario | Semanal | Mensal;
export type DocKind = 'diario' | 'semanal' | 'mensal' | 'relatorio' | 'registro';
export type AnyDoc = Plano | Relatorio | Registro;

/** Nome da coleção no estado ("db") para cada tipo de documento. */
export const COLL = { diario: 'planejamentos', semanal: 'semanais', mensal: 'mensais', relatorio: 'relatorios', registro: 'registros' } as const;
export type Coll = (typeof COLL)[DocKind];

export interface DB {
  config: Config; turmas: Turma[]; objetivos: Objetivo[]; atividades: Atividade[]; favoritos: Id[];
  planejamentos: Diario[]; semanais: Semanal[]; mensais: Mensal[]; relatorios: Relatorio[]; registros: Registro[];
  eventos: Evento[]; relatorioImport: string[]; seedImported: boolean;
}

export const emptyDB = (): DB => ({
  config: { professor: '', escola: '', projeto: '', eixo: '' }, turmas: [], objetivos: [], atividades: [], favoritos: [],
  planejamentos: [], semanais: [], mensais: [], relatorios: [], registros: [], eventos: [], relatorioImport: [], seedImported: false
});
