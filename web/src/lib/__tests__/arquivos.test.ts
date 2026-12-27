import { readFileSync } from "node:fs";

import { unzipSync } from "fflate";
import { readSheet } from "read-excel-file/node";
import { describe, expect, it } from "vitest";

import {
  formatarNomePasta,
  gerarArquivosDosProdutos,
  gerarZipDosProdutos,
} from "../arquivos";
import { gerarConteudo } from "../contentBuilder";
import { parseProdutosDaMatriz } from "../loader";
import { criarProduto } from "../models";
import type { Produto, TipoProduto } from "../types";

const fixture = (nome: string) =>
  new URL(`../../../tests/fixtures/${nome}`, import.meta.url);

async function carregar(nome: string, tipo: TipoProduto): Promise<Produto[]> {
  const buffer = readFileSync(fixture(nome));
  const linhas = await readSheet(buffer);
  const resultado = parseProdutosDaMatriz(linhas as unknown[][], tipo);
  expect(resultado.erros).toEqual([]);
  return resultado.produtos;
}

function produtoRoda(extra: Record<string, string> = {}): Produto {
  return criarProduto(
    {
      fabricante: "volks",
      modelo: "Roda Guidon Jeep Willians 16x5 5x139 Un Fia A",
      sku: "123",
      qtd: "2",
      acabamento: "PRETO  FOSCO",
      material: "LIGA LEVE",
      "olx | face": "R$ 1.200,00",
      ml: "1.350,50",
      concorrência: "mercado livre",
      et: "40",
      ...extra,
    },
    "roda",
  );
}

function produtoCalota(tipo: "calota" | "calotao", modelo: string): Produto {
  return criarProduto(
    {
      fabricante: "fiat",
      modelo,
      sku: "CL-1",
      qtd: "4",
      acabamento: "PRATA",
      material: "PLÁSTICO",
      "olx | face": "89,90",
      ml: "99,90",
      concorrência: "concorrente",
      "diâmetro": "14",
    },
    tipo,
  );
}

function texto(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

describe("título e normalização dos textos", () => {
  it("mantém o título completo na 1ª linha do grupo e o modelo limpo na descrição", () => {
    const produto = produtoRoda();
    expect(produto.fabricante).toBe("Volkswagen");
    expect(produto.modelo).toBe("Jeep Willians");
    expect(produto.brutoModelo).toBe(
      "Roda Guidon Jeep Willians 16x5 5x139 Un Fia A",
    );
    expect(produto.acabamento).toBe("Preto Fosco");
    expect(produto.material).toBe("Liga Leve");
    expect(produto.concorrencia).toBe("Mercado Livre");

    const conteudo = gerarConteudo(produto);
    const descricao = conteudo.descricao ?? "";
    const grupo = conteudo.grupo ?? "";

    expect(grupo.split("\n")[0]).toBe(
      "Roda Guidon Jeep Willians 16x5 5x139 Un Fia A",
    );
    expect(descricao).toContain("Modelo: Jeep Willians");
    expect(descricao).toContain("Tamanho: Aro 16");
    expect(descricao).toContain("Largura: Tala 5");
    expect(descricao).toContain("Furação: 5x139");
    expect(descricao).toContain("Acabamento: Preto Fosco");
    expect(descricao).toContain("Material: Liga Leve");
    expect(grupo).toContain("Acabamento: Preto Fosco");
    expect(grupo).toContain("Preço OLX / Facebook: 1.200,00");
    expect(grupo).toContain("Mercado Livre: 1.350,50");
    expect(formatarNomePasta(1, produto)).toContain("1_Volkswagen_Jeep_Willians");
  });

  it("não deixa títulos fixos em caixa alta na descrição", () => {
    const roda = gerarConteudo(produtoRoda()).descricao ?? "";
    expect(roda).toContain("Calotas vendidas separadamente");
    expect(roda).toContain("Por que comprar com a Guidon Rodas?");
    expect(roda).toContain("Perguntas frequentes");
    expect(roda).toContain("Diferenciais da Guidon");
    expect(roda).not.toMatch(
      /POR QUE COMPRAR|PERGUNTAS FREQUENTES|CALOTAS VENDIDAS|DIFERENCIAIS DA GUIDON/,
    );

    const calota = gerarConteudo(produtoCalota("calota", "Calota Uno")).descricao ?? "";
    expect(calota).toContain("**Informações importantes:**");
    expect(calota).toContain("**Somos mercado líder**");
    expect(calota).not.toMatch(
      /INFORMAÇÕES IMPORTANTES|SOMOS MERCADO LÍDER|MAIOR ACERVO|VALOR REFERE/,
    );
  });
});

describe("Calotão usa os mesmos textos de Calota", () => {
  it("gera descrição e grupo com os templates de calota", () => {
    const calotao = produtoCalota("calotao", "Calotão Uno");
    expect(calotao.fabricante).toBe("Fiat");
    expect(calotao.diametro).toBe("14");

    const conteudo = gerarConteudo(calotao);
    const descricao = conteudo.descricao ?? "";
    const grupo = conteudo.grupo ?? "";

    expect(descricao.startsWith("Guidon Rodas traz para você")).toBe(true);
    expect(descricao).toContain("Modelo: Calotão Uno");
    expect(descricao).toContain("Diâmetro: 14 cm");
    expect(descricao).toContain("Acabamento/Cor: Prata");
    expect(descricao).toContain("Material: Plástico");
    expect(grupo.split("\n")[0]).toBe("*Calotão Uno - Prata*");
    expect(grupo).toContain("Quantidade: 4");
    expect(grupo).toContain("Concorrência: Concorrente");
  });
});

describe("pacote de arquivos", () => {
  it("gera apenas descricao.txt e grupo.txt, sem dados.txt, para rodas", async () => {
    const produtos = await carregar("rodas.xlsx", "roda");
    const { arquivos, avisos } = gerarArquivosDosProdutos(produtos);

    expect(avisos).toEqual([]);
    const chaves = Object.keys(arquivos).sort();
    expect(chaves).toHaveLength(produtos.length * 2);
    expect(chaves.every((k) => /\/descricao\.txt$|\/grupo\.txt$/.test(k))).toBe(
      true,
    );
    expect(chaves.some((k) => k.includes("dados.txt"))).toBe(false);

    // 1ª linha do grupo = título completo da planilha
    expect(texto(arquivos["1_Volkswagen_BBS_RS/grupo.txt"]).split("\n")[0]).toBe(
      "Roda Guidon BBS RS 17x7 5x114,3",
    );
    expect(texto(arquivos["2_Chevrolet_Opala_Aro_15/descricao.txt"])).toContain(
      "Modelo: Opala",
    );

    const { zip, totalArquivos } = gerarZipDosProdutos(produtos);
    expect(totalArquivos).toBe(6);
    expect(Object.keys(unzipSync(zip)).sort()).toEqual(chaves);
  });

  it("normaliza fabricante e não inclui dados.txt para calotas", async () => {
    const produtos = await carregar("calotas.xlsx", "calota");
    const { arquivos } = gerarArquivosDosProdutos(produtos);
    const chaves = Object.keys(arquivos).sort();

    expect(chaves).toContain("1_Fiat_Calota_Uno/descricao.txt");
    expect(chaves).toContain("1_Fiat_Calota_Uno/grupo.txt");
    expect(chaves.some((k) => k.includes("dados.txt"))).toBe(false);
    expect(texto(arquivos["1_Fiat_Calota_Uno/grupo.txt"]).split("\n")[0]).toBe(
      "*Calota Uno - Prata*",
    );
    expect(texto(arquivos["1_Fiat_Calota_Uno/descricao.txt"])).toContain(
      "Diâmetro: 14 cm",
    );
  });
});
