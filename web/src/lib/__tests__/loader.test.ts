import { readFileSync } from "node:fs";

import { readSheet } from "read-excel-file/node";
import { describe, expect, it } from "vitest";

import { ErroPlanilha, decodificarTexto, matrizDeCsv, parseProdutosDaMatriz } from "../loader";

const fixture = (nome: string) =>
  new URL(`../../../tests/fixtures/${nome}`, import.meta.url);

describe("leitura de CSV", () => {
  it("detecta ponto e vírgula e respeita aspas", () => {
    const matriz = matrizDeCsv(
      'FABRICANTE;MODELO;OLX | FACE\nFiat;"Calota; Uno";"R$ 89,90"\n',
    );
    expect(matriz).toEqual([
      ["FABRICANTE", "MODELO", "OLX | FACE"],
      ["Fiat", "Calota; Uno", "R$ 89,90"],
    ]);
  });

  it("remove BOM e detecta vírgula", () => {
    const matriz = matrizDeCsv("\uFEFFFABRICANTE,MODELO\nFiat,Uno\n");
    expect(matriz[0]).toEqual(["FABRICANTE", "MODELO"]);
  });

  it("decodifica UTF-8 e cai para Windows-1252 quando necessário", () => {
    const utf8 = new TextEncoder().encode("Calota Aço").buffer;
    expect(decodificarTexto(utf8)).toBe("Calota Aço");

    // "Aço" em Windows-1252: A, 0xE7, o (0xE7 é inválido em UTF-8 isolado)
    const bytes = new Uint8Array([0x41, 0xe7, 0x6f]).buffer;
    expect(decodificarTexto(bytes)).toBe("Aço");
  });
});

describe("parseProdutosDaMatriz", () => {
  it("valida linhas CSV, ignora linhas em branco e normaliza dados", () => {
    const matriz = matrizDeCsv(
      [
        "FABRICANTE;MODELO;SKU;QTD;ACABAMENTO;MATERIAL;OLX | FACE;ML;ET;ARO;TALA",
        "volks;Roda Guidon BBS RS 17x7 5x114,3;123;2;preto fosco;liga leve;R$ 1.200,00;1.350,50;40;;",
        ";;;;;;;;;;",
        "GM;Roda Guidon Opala 15x6 5x100;SKU-2;3;PRETO;Aço;1.200;R$ 99,90;;15;6",
      ].join("\n"),
    );

    const resultado = parseProdutosDaMatriz(matriz, "roda");

    expect(resultado.totalLinhas).toBe(2);
    expect(resultado.erros).toEqual([]);
    expect(resultado.produtos).toHaveLength(2);
    expect(resultado.produtos[0]).toMatchObject({
      fabricante: "Volkswagen",
      modelo: "BBS RS",
      sku: "123",
      qtd: 2,
      acabamento: "Preto Fosco",
      precoAvista: 1200,
      precoMl: 1350.5,
      offset: "40",
      formatDirname: "Volkswagen_BBS_RS",
    });
    expect(resultado.produtos[1]).toMatchObject({
      fabricante: "Chevrolet",
      modelo: "Opala",
      material: "Aço",
      precoAvista: 1200,
      precoMl: 99.9,
      aro: "15",
      tala: "6",
    });
  });

  it("aceita planilha só com as colunas obrigatórias", () => {
    const resultado = parseProdutosDaMatriz(
      [
        ["FABRICANTE", "MODELO"],
        ["Fiat", "Uno"],
      ],
      "calota",
    );
    expect(resultado.produtos).toHaveLength(1);
    expect(resultado.produtos[0].sku).toBe("-");
    expect(resultado.produtos[0].diametro).toBe("");
  });

  it("explica quando faltam colunas obrigatórias", () => {
    expect(() =>
      parseProdutosDaMatriz([["FABRICANTE", "SKU"], ["Fiat", "1"]], "roda"),
    ).toThrow(ErroPlanilha);
    expect(() =>
      parseProdutosDaMatriz([["FABRICANTE", "SKU"], ["Fiat", "1"]], "roda"),
    ).toThrow(/FABRICANTE e MODELO/);
  });

  it("rejeita planilha vazia", () => {
    expect(() => parseProdutosDaMatriz([], "roda")).toThrow(/vazia/);
  });
});

describe("leitura de .xlsx", () => {
  it("lê a primeira aba do arquivo Excel real", async () => {
    const buffer = readFileSync(fixture("rodas.xlsx"));
    const linhas = await readSheet(buffer);
    const resultado = parseProdutosDaMatriz(linhas as unknown[][], "roda");

    expect(resultado.erros).toEqual([]);
    expect(resultado.produtos).toHaveLength(3);
    expect(resultado.produtos.map((p) => p.modelo)).toEqual([
      "BBS RS",
      "Opala",
      "Uno",
    ]);
    expect(resultado.produtos[0].precoAvista).toBe(1200);
    expect(resultado.produtos[2].sku).toBe("");
  });
});
