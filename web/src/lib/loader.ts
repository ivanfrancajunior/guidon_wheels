import Papa from "papaparse";
import { readSheet } from "read-excel-file/browser";

import { extensaoDe } from "./format";
import { criarProduto, textoCelula } from "./models";
import type { ErroLinha, Produto, ResultadoValidacao, TipoProduto } from "./types";

export class ErroPlanilha extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroPlanilha";
  }
}

/** Lê o arquivo como UTF-8 e, se não for UTF-8 válido, tenta Windows-1252 (comum em CSV do Excel BR). */
export function decodificarTexto(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

/** Converte texto CSV em matriz de células (detecta , ou ; automaticamente). */
export function matrizDeCsv(texto: string): string[][] {
  const semBom = texto.replace(/^\uFEFF/, "");
  const resultado = Papa.parse<string[]>(semBom, {
    delimiter: "",
    skipEmptyLines: "greedy",
  });
  return resultado.data.map((linha) => linha.map((celula) => celula ?? ""));
}

/** Lê a primeira aba de um .xlsx como matriz de células (valores brutos). */
export async function matrizDeXlsx(arquivo: File | Blob): Promise<unknown[][]> {
  const linhas = await readSheet(arquivo);
  return linhas as unknown as unknown[][];
}

export async function lerMatrizPlanilha(arquivo: File): Promise<unknown[][]> {
  const extensao = extensaoDe(arquivo.name);

  if (extensao === ".csv") {
    const buffer = await arquivo.arrayBuffer();
    return matrizDeCsv(decodificarTexto(buffer));
  }

  if (extensao === ".xlsx") {
    return matrizDeXlsx(arquivo);
  }

  if (extensao === ".xls") {
    throw new ErroPlanilha(
      'O formato antigo ".xls" não é suportado. Abra a planilha no Excel e salve como ".xlsx".',
    );
  }

  throw new ErroPlanilha(
    `Formato "${extensao || "desconhecido"}" não suportado. Envie um arquivo .xlsx ou .csv.`,
  );
}

/**
 * Valida e normaliza as linhas da planilha.
 * Porte de loader.load_products + modelos Pydantic, mas devolvendo também os
 * erros de cada linha para exibição na interface (antes iam só para o console).
 */
export function parseProdutosDaMatriz(
  matriz: unknown[][],
  tipo: TipoProduto,
): ResultadoValidacao {
  if (!matriz.length) {
    throw new ErroPlanilha("A planilha está vazia.");
  }

  const cabecalhoBruto = matriz[0] ?? [];
  const cabecalhos = cabecalhoBruto.map((valor) =>
    textoCelula(valor).trim().toLowerCase(),
  );

  const obrigatorias = ["fabricante", "modelo"];
  const faltando = obrigatorias.filter((coluna) => !cabecalhos.includes(coluna));

  if (faltando.length > 0) {
    const encontradas = cabecalhos.filter(Boolean).join(", ") || "nenhuma";
    throw new ErroPlanilha(
      `A planilha precisa das colunas FABRICANTE e MODELO. ` +
        `Colunas encontradas: ${encontradas}.`,
    );
  }

  const produtos: Produto[] = [];
  const erros: ErroLinha[] = [];
  let totalLinhas = 0;

  for (let i = 1; i < matriz.length; i += 1) {
    const linha = matriz[i] ?? [];
    const registro: Record<string, string> = {};

    cabecalhos.forEach((cabecalho, indice) => {
      if (!cabecalho) return;
      registro[cabecalho] = textoCelula(linha[indice]);
    });

    const vazia = Object.values(registro).every((valor) => valor.trim() === "");
    if (vazia) continue;

    totalLinhas += 1;

    try {
      produtos.push(criarProduto(registro, tipo));
    } catch (erro) {
      erros.push({
        linha: i + 2,
        mensagem: erro instanceof Error ? erro.message : String(erro),
      });
    }
  }

  return { produtos, erros, totalLinhas };
}

export async function lerEValidarPlanilha(
  arquivo: File,
  tipo: TipoProduto,
): Promise<ResultadoValidacao> {
  if (arquivo.size === 0) {
    throw new ErroPlanilha("O arquivo está vazio.");
  }

  let matriz: unknown[][];
  try {
    matriz = await lerMatrizPlanilha(arquivo);
  } catch (erro) {
    if (erro instanceof ErroPlanilha) throw erro;
    throw new ErroPlanilha(
      "Não foi possível ler a planilha. Verifique se o arquivo está íntegro e tente novamente.",
    );
  }

  return parseProdutosDaMatriz(matriz, tipo);
}
