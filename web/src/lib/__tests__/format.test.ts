import { describe, expect, it } from "vitest";

import {
  extensaoDe,
  formatarDecimal,
  formatarMoeda,
  formatarTamanhoArquivo,
  normalizarEspacos,
  stem,
  tituloPython,
} from "../format";

describe("formatadores", () => {
  it("formata números no padrão brasileiro", () => {
    expect(formatarDecimal(1234.5)).toBe("1.234,50");
    expect(formatarDecimal(0)).toBe("0,00");
    expect(formatarDecimal(1200000)).toBe("1.200.000,00");
    expect(formatarDecimal(-1234.5)).toBe("-1.234,50");
    expect(formatarDecimal(89.9)).toBe("89,90");
    expect(formatarMoeda(1200)).toBe("R$ 1.200,00");
  });

  it("replica o str.title() do Python", () => {
    expect(tituloPython("preto fosco")).toBe("Preto Fosco");
    expect(tituloPython("PREto")).toBe("Preto");
    expect(tituloPython("aço")).toBe("Aço");
    expect(tituloPython("liga leve")).toBe("Liga Leve");
    expect(tituloPython("plástico")).toBe("Plástico");
    expect(tituloPython("3m")).toBe("3M");
    expect(tituloPython("")).toBe("");
  });

  it("remove espaços nas pontas e colapsa espaços internos", () => {
    expect(normalizarEspacos("  Roda   Guidon  Jeep  ")).toBe(
      "Roda Guidon Jeep",
    );
    expect(normalizarEspacos("")).toBe("");
  });

  it("extrai extensão e nome sem extensão", () => {
    expect(extensaoDe("Planilha.XLSX")).toBe(".xlsx");
    expect(extensaoDe("arquivo")).toBe("");
    expect(stem("quadrado_foto.png")).toBe("quadrado_foto");
    expect(stem("foto")).toBe("foto");
  });

  it("formata tamanho de arquivo de forma legível", () => {
    expect(formatarTamanhoArquivo(0)).toBe("0 KB");
    expect(formatarTamanhoArquivo(900)).toBe("900 B");
    expect(formatarTamanhoArquivo(2048)).toBe("2 KB");
    expect(formatarTamanhoArquivo(1024 * 1024 * 2)).toMatch(/MB/);
  });
});
