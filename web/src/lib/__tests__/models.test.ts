import { describe, expect, it } from "vitest";

import {
  criarProduto,
  extrairMedidas,
  extrairModeloRoda,
  formatarDirname,
  normalizarFabricante,
  parsePreco,
  parseQuantidade,
} from "../models";

describe("parsePreco (formatos BR e US)", () => {
  it.each([
    ["1.200,00", 1200],
    ["R$ 1.250,50", 1250.5],
    ["1,200.00", 1200],
    ["1,200", 1200],
    ["10,50", 10.5],
    ["300.0", 300],
    ["1.200.000", 1200000],
    ["1.200", 1200],
    ["1200", 1200],
    ["R$ 89,90", 89.9],
    ["R$\u00a0123,45", 123.45],
    ["", 0],
    ["abc", 0],
    ["R$", 0],
    ["0", 0],
  ])("converte %s em %d", (entrada, esperado) => {
    expect(parsePreco(entrada)).toBe(esperado);
  });
});

describe("parseQuantidade", () => {
  it("converte quantidades como o Pydantic", () => {
    expect(parseQuantidade("2")).toBe(2);
    expect(parseQuantidade("2.9")).toBe(2);
    expect(parseQuantidade(" 4 ")).toBe(4);
    expect(parseQuantidade("1e1")).toBe(10);
    expect(parseQuantidade("")).toBe(0);
    expect(parseQuantidade("abc")).toBe(0);
    expect(parseQuantidade("0x10")).toBe(0);
    expect(parseQuantidade(null)).toBe(0);
  });
});

describe("normalização de fabricante", () => {
  it("mapeia apelidos e mantém os demais como no Python", () => {
    expect(normalizarFabricante("volks")).toBe("Volkswagen");
    expect(normalizarFabricante(" VW ")).toBe("Volkswagen");
    expect(normalizarFabricante("gm")).toBe("Chevrolet");
    expect(normalizarFabricante("chevrolet")).toBe("Chevrolet");
    expect(normalizarFabricante("Fiat")).toBe("Fiat");
    expect(normalizarFabricante("fiat")).toBe("Fiat");
    expect(normalizarFabricante("FIAT")).toBe("Fiat");
    expect(normalizarFabricante("citroen")).toBe("Citroën");
    // Siglas curtas em caixa alta são preservadas
    expect(normalizarFabricante("BBS")).toBe("BBS");
    expect(normalizarFabricante("  BBS  ")).toBe("BBS");
  });
});

describe("extração de modelo e medidas de rodas", () => {
  it("extrai o nome do modelo em 'Roda Guidon ...'", () => {
    expect(extrairModeloRoda("Roda Guidon BBS RS 17x7")).toBe("BBS RS");
    expect(extrairModeloRoda("Roda guidon Opala 15x6 5x100")).toBe("Opala");
    expect(extrairModeloRoda("Gol G5")).toBe("Gol G5");
  });

  it("extrai aro, tala e furação", () => {
    expect(extrairMedidas("Roda Guidon BBS RS 17x7 5x114,3")).toEqual({
      aro: "17",
      tala: "7",
      furacao: "5x114.3",
    });
    expect(extrairMedidas("Roda Guidon Uno 14x5,5 4x98")).toEqual({
      aro: "14",
      tala: "5,5",
      furacao: "4x98",
    });
    expect(extrairMedidas("Roda Guidon Gol 15X6 5X100")).toEqual({
      aro: "15",
      tala: "6",
      furacao: "5x100",
    });
    expect(extrairMedidas("")).toEqual({
      aro: "?",
      tala: "?",
      furacao: "?",
    });
  });

  it("não confunde a medida 16x6,5 com furação", () => {
    expect(extrairMedidas("Roda Guidon 16x6,5")).toEqual({
      aro: "16",
      tala: "6,5",
      furacao: "?",
    });
  });
});

describe("formatarDirname", () => {
  it("remove caracteres especiais e troca espaços por _", () => {
    expect(formatarDirname("Volkswagen", "Gol g5")).toBe("Volkswagen_Gol_g5");
    expect(formatarDirname("Volkswagen", "Gol-1000 (G2)")).toBe(
      "Volkswagen_Gol1000_G2",
    );
    expect(formatarDirname("Citroën", "C3 Aircross")).toBe("Citroën_C3_Aircross");
  });
});

describe("criarProduto", () => {
  it("cria uma Roda com as mesmas regras do modelo Python", () => {
    const produto = criarProduto(
      {
        fabricante: "volks",
        modelo: "Roda Guidon BBS RS 17x7 5x114,3",
        sku: " 123 ",
        qtd: "2",
        acabamento: "preto fosco",
        material: "liga leve",
        "olx | face": "R$ 1.200,00",
        ml: "1.350,50",
        concorrência: "mercado livre",
        et: "40",
        aro: "",
        tala: "",
        "diâmetro": "",
      },
      "roda",
    );

    expect(produto).toMatchObject({
      tipo: "roda",
      data: "",
      fabricante: "Volkswagen",
      modelo: "BBS RS",
      brutoModelo: "Roda Guidon BBS RS 17x7 5x114,3",
      sku: "123",
      qtd: 2,
      acabamento: "Preto Fosco",
      material: "Liga Leve",
      precoAvista: 1200,
      precoMl: 1350.5,
      concorrencia: "Mercado Livre",
      offset: "40",
      aro: "",
      tala: "",
      formatDirname: "Volkswagen_BBS_RS",
    });
  });

  it("aplica defaults quando colunas opcionais não existem", () => {
    const produto = criarProduto(
      { fabricante: "Fiat", modelo: "Gol G5" },
      "roda",
    );
    expect(produto).toMatchObject({
      fabricante: "Fiat",
      modelo: "Gol G5",
      sku: "-",
      qtd: 0,
      acabamento: "",
      material: "",
      precoAvista: 0,
      precoMl: 0,
      offset: "",
      aro: "",
      tala: "",
      formatDirname: "Fiat_Gol_G5",
    });
  });

  it("cria Calota com diâmetro em maiúsculas", () => {
    const produto = criarProduto(
      {
        fabricante: "fiat",
        modelo: "Calota Uno",
        sku: "",
        qtd: "4",
        acabamento: "prata",
        material: "plástico",
        "olx | face": "89,90",
        ml: "99,90",
        "diâmetro": " 14 ",
      },
      "calota",
    );
    expect(produto).toMatchObject({
      tipo: "calota",
      fabricante: "Fiat",
      diametro: "14",
      acabamento: "Prata",
      material: "Plástico",
      sku: "",
      qtd: 4,
      precoAvista: 89.9,
      precoMl: 99.9,
      formatDirname: "Fiat_Calota_Uno",
    });
  });

  it("replica o comportamento do Calotão para diâmetro vazio/ausente", () => {
    const vazio = criarProduto(
      { fabricante: "Fiat", modelo: "Calotão", "diâmetro": "" },
      "calotao",
    );
    expect(vazio.diametro).toBe("X");

    const ausente = criarProduto(
      { fabricante: "Fiat", modelo: "Calotão" },
      "calotao",
    );
    expect(ausente.diametro).toBe("");

    const numerico = criarProduto(
      { fabricante: "Fiat", modelo: "Calotão", "diâmetro": " 15 " },
      "calotao",
    );
    expect(numerico.diametro).toBe("15");
  });

  it("falha se faltar coluna obrigatória", () => {
    expect(() =>
      criarProduto({ modelo: "Gol" }, "roda"),
    ).toThrow(/FABRICANTE/);
    expect(() =>
      criarProduto({ fabricante: "Fiat" }, "roda"),
    ).toThrow(/MODELO/);
  });
});
