import { strToU8, zipSync } from "fflate";

import { gerarConteudo } from "./contentBuilder";
import { formatarMoeda } from "./format";
import type { Produto } from "./types";

export const NOME_ZIP = "Arquivos_Guidon_Rodas.zip";

/**
 * Porte de formatar_nome_pasta do app.py.
 * Ex.: 1_Volkswagen_Gol_g5_Aro_15
 */
export function formatarNomePasta(indice: number, produto: Produto): string {
  const base = produto.formatDirname || `${produto.fabricante}_${produto.modelo}`;

  const detalhes: string[] = [];
  // No Python o aro só existe em Roda (getattr(produto, "aro", "")).
  if (produto.tipo === "roda" && produto.aro) {
    detalhes.push(`Aro_${produto.aro}`);
  }

  const sufixo = detalhes.length > 0 ? `_${detalhes.join("_")}` : "";
  const cru = `${indice}_${base}${sufixo}`;

  return Array.from(cru)
    .filter((c) => /[\p{L}\p{N}_-]/u.test(c))
    .join("")
    .replace(/^_+|_+$/g, "");
}

/** Porte da gravação de dados.txt do app.py. */
export function gerarDadosTxt(indice: number, produto: Produto): string {
  return (
    [
      `Item: #${indice}`,
      `Fabricante: ${produto.fabricante}`,
      `Modelo: ${produto.modelo}`,
      `SKU: ${produto.sku}`,
      `Quantidade: ${produto.qtd}`,
      `Preço ML: ${formatarMoeda(produto.precoMl)}`,
      `Preço À Vista: ${formatarMoeda(produto.precoAvista)}`,
    ].join("\n") + "\n"
  );
}

export interface PacoteGerado {
  arquivos: Record<string, Uint8Array>;
  avisos: string[];
}

/** Monta em memória a mesma árvore de pastas/arquivos que o Streamlit gerava antes de zipar. */
export function gerarArquivosDosProdutos(produtos: Produto[]): PacoteGerado {
  const arquivos: Record<string, Uint8Array> = {};
  const avisos: string[] = [];

  produtos.forEach((produto, i) => {
    const indice = i + 1;
    const pasta = formatarNomePasta(indice, produto);

    try {
      const conteudo = gerarConteudo(produto);
      if (conteudo.descricao !== undefined) {
        arquivos[`${pasta}/descricao.txt`] = strToU8(conteudo.descricao);
      }
      if (conteudo.grupo !== undefined) {
        arquivos[`${pasta}/grupo.txt`] = strToU8(conteudo.grupo);
      }
    } catch (erro) {
      avisos.push(
        `Item ${indice} (${produto.sku}): ${
          erro instanceof Error ? erro.message : String(erro)
        }`,
      );
    }

    arquivos[`${pasta}/dados.txt`] = strToU8(gerarDadosTxt(indice, produto));
  });

  return { arquivos, avisos };
}

export interface ZipGerado {
  zip: Uint8Array;
  avisos: string[];
  totalArquivos: number;
}

export function gerarZipDosProdutos(produtos: Produto[]): ZipGerado {
  const { arquivos, avisos } = gerarArquivosDosProdutos(produtos);
  return {
    zip: zipSync(arquivos, { level: 6 }),
    avisos,
    totalArquivos: Object.keys(arquivos).length,
  };
}
