import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { unzipSync } from "fflate";
import { readSheet } from "read-excel-file/node";
import { describe, expect, it } from "vitest";

import { gerarArquivosDosProdutos, gerarZipDosProdutos } from "../arquivos";
import { parseProdutosDaMatriz } from "../loader";
import type { TipoProduto } from "../types";

/**
 * Teste de paridade: compara a saída do porte TypeScript com os arquivos
 * gerados pelo Python original (hash SHA-256 do conteúdo normalizado).
 * Fixtures e expected.json foram gerados pelo pipeline Python do projeto.
 */

const fixture = (nome: string) =>
  new URL(`../../../tests/fixtures/${nome}`, import.meta.url);

const casos: Array<{ arquivo: string; tipo: TipoProduto }> = [
  { arquivo: "rodas.xlsx", tipo: "roda" },
  { arquivo: "calotas.xlsx", tipo: "calota" },
];

const esperado = JSON.parse(
  readFileSync(fixture("expected.json"), "utf8"),
) as Record<string, Record<string, string>>;

async function gerarArquivosDoFixture(arquivo: string, tipo: TipoProduto) {
  const buffer = readFileSync(fixture(arquivo));
  const linhas = await readSheet(buffer);
  const resultado = parseProdutosDaMatriz(linhas as unknown[][], tipo);
  expect(resultado.erros).toEqual([]);
  expect(resultado.produtos).toHaveLength(3);
  return resultado.produtos;
}

describe.each(casos)(
  "paridade com o Python ($arquivo / $tipo)",
  ({ arquivo, tipo }) => {
    it("gera as mesmas pastas, arquivos e conteúdos", async () => {
      const produtos = await gerarArquivosDoFixture(arquivo, tipo);
      const { arquivos, avisos } = gerarArquivosDosProdutos(produtos);
      expect(avisos).toEqual([]);

      const hashes: Record<string, string> = {};
      for (const [caminho, bytes] of Object.entries(arquivos)) {
        const texto = new TextDecoder()
          .decode(bytes)
          .replace(/\r\n/g, "\n");
        hashes[caminho] = createHash("sha256")
          .update(texto, "utf8")
          .digest("hex");
      }

      expect(hashes).toEqual(esperado[tipo]);
    });

    it("empacota o ZIP com os mesmos caminhos de arquivo", async () => {
      const produtos = await gerarArquivosDoFixture(arquivo, tipo);
      const { zip } = gerarZipDosProdutos(produtos);
      const descompactado = unzipSync(zip);
      expect(Object.keys(descompactado).sort()).toEqual(
        Object.keys(esperado[tipo]).sort(),
      );
    });
  },
);
