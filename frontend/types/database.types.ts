// Tipos manuais espelhando supabase/schema.sql.
// Para manter isso 100% sincronizado com o banco, gere via Supabase CLI:
//   npx supabase gen types typescript --project-id SEU_PROJECT_ID > types/database.types.ts

// Vocabulário livre, definido pela operação (não é um enum fixo no banco).
export type StatusVeiculo = string;

export type Operacao = 'Mercado Livre' | 'Casas Bahia';
export type TipoProprioLocado = 'Próprio' | 'Locado';
export type EletricoCombustao = 'Elétrico' | 'Combustão' | 'Híbrido';

export type TipoManutencao = 'Preventiva' | 'Corretiva' | 'Sinistro' | 'Pneu' | 'Outro';
export type StatusOS = 'Aberta' | 'Em andamento' | 'Aguardando peça' | 'Concluída' | 'Cancelada';

export type PosicaoPneu =
  | 'Dianteiro Esquerdo'
  | 'Dianteiro Direito'
  | 'Traseiro Esquerdo'
  | 'Traseiro Direito'
  | 'Estepe';
export type StatusPneu = 'Bom' | 'Alerta' | 'Crítico' | 'Trocado';

export type Role = 'admin' | 'dispatcher';

export type Veiculo = {
  placa: string;
  fixa_propria: string | null;
  operacao: Operacao;
  svc: string | null;
  status_atual: StatusVeiculo;
  categoria_veiculo: string | null;
  marca: string | null;
  tipo_proprio_locado: TipoProprioLocado | null;
  eletrico_combustao: EletricoCombustao | null;
  tipo_combustivel: string | null;
  modelo: string | null;
  locadora: string | null;
  seguros: string | null;
  preventiva_corretiva: string | null;
  chassi: string | null;
  renavam: string | null;
  ano: number | null;
  data_ultimo_bip: string | null;
  created_at: string;
  updated_at: string;
}

export type OrdemServico = {
  id: string;
  created_at: string;
  updated_at: string;
  placa: string;
  nome_dispatcher: string;
  tipo_manutencao: TipoManutencao | null;
  descricao: string | null;
  urls_arquivos: string[];
  base: string | null;
  categoria_problema: string | null;
  apto_operacao: boolean;
  km_atual: number | null;
  oficina: string | null;
  previsao_saida: string | null;
  status_os: StatusOS;
}

export type Pneu = {
  id: string;
  placa: string;
  posicao: PosicaoPneu;
  medicao_sulco: number | null;
  status: StatusPneu | null;
  medido_em: string;
  created_at: string;
}

export type Profile = {
  id: string;
  nome: string;
  email: string | null;
  role: Role;
  base: string | null;
  created_at: string;
  updated_at: string;
}

export type VeiculoDashboard = Veiculo & {
  dias_sem_bipar: number | null;
  ultimo_status_os: StatusOS | null;
};

// Tipo mínimo compatível com o client tipado do supabase-js.
// Substitua pelo tipo `Database` gerado pela CLI quando possível:
//   npx supabase gen types typescript --project-id SEU_PROJECT_ID > types/database.types.ts
export type Database = {
  public: {
    Tables: {
      veiculos: {
        Row: Veiculo;
        Insert: Partial<Veiculo> & { placa: string; operacao: Operacao };
        Update: Partial<Veiculo>;
        Relationships: [];
      };
      ordens_servico: {
        Row: OrdemServico;
        Insert: Partial<OrdemServico> & { placa: string; nome_dispatcher: string };
        Update: Partial<OrdemServico>;
        Relationships: [];
      };
      pneus: {
        Row: Pneu;
        Insert: Partial<Pneu> & { placa: string; posicao: PosicaoPneu };
        Update: Partial<Pneu>;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string; nome: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
    };
    Views: {
      vw_veiculos_dashboard: {
        Row: VeiculoDashboard;
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
