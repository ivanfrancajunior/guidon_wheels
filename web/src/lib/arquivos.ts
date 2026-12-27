import { strToU8, zipSync } from "fflate";

import { gerarConteudo } from "./contentBuilder";
import type { Produto } from "./types";

export const NOME_ZIP = "Arquivos_Guidon_Rodas.zip";

/**
 * Nome da pasta de cada produto.
 * Ex.: 1_Volkswagen_BBS_RS_Aro_17
 */
export function formatarNomePasta(indice: number, produto: Produto): string {
  const base = produto.formatDirname || `${produto.fabricante}_${produto.modelo}`;

  const detalhes: string[] = [];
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

export interface PacoteGerado {
  arquivos: Record<string, Uint8Array>;
  avisos: string[];
}

/** Monta em memória a árvore de pastas/arquivos (somente descricao.txt e grupo.txt). */
export function gerarArquivosDosProdutos(produtos: Produto[]): PacoteGerado {
  const arquivos: Record<string, Uint8Array> = {};
  const avisos: string[] = [];

  produtos.forEach((produto, indice) => {
    const numero = indice + 1;
    const pasta = formatarNomePasta(numero, produto);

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
        `Item ${numero} (${produto.sku}): ${
          erro instanceof Error ? erro.message : String(erro)
        }`,
      );
    }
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
