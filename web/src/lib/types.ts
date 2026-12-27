export type TipoProduto = "roda" | "calota" | "calotao";

export interface Produto {
  tipo: TipoProduto;
  data: string;
  fabricante: string;
  modelo: string;
  brutoModelo: string;
  sku: string;
  qtd: number;
  acabamento: string;
  material: string;
  precoAvista: number;
  precoMl: number;
  concorrencia: string;
  /** Somente para rodas */
  offset?: string;
  aro?: string;
  tala?: string;
  /** Somente para calotas e calotões */
  diametro?: string;
  formatDirname: string;
}

export interface ErroLinha {
  linha: number;
  mensagem: string;
}

export interface ResultadoValidacao {
  produtos: Produto[];
  erros: ErroLinha[];
  totalLinhas: number;
}

export interface OpcaoTipo {
  value: TipoProduto;
  label: string;
  descricao: string;
}
