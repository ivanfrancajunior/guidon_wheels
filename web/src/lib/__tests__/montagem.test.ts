import { describe, expect, it } from "vitest";

import { ErroMontagem, planejarMontagem } from "../montagem";

describe("planejarMontagem", () => {
  it("repete uma única imagem nos 4 quadrantes (2x2)", () => {
    expect(
      planejarMontagem([{ nomeArquivo: "foto.png", largura: 1000, altura: 800 }]),
    ).toEqual({
      largura: 2000,
      altura: 1600,
      nomeArquivo: "quadrado_foto.jpg",
    });
  });

  it("monta duas imagens lado a lado nas duas linhas", () => {
    expect(
      planejarMontagem([
        { nomeArquivo: "frente.jpg", largura: 1200, altura: 900 },
        { nomeArquivo: "lado.jpeg", largura: 1200, altura: 900 },
      ]),
    ).toEqual({
      largura: 2400,
      altura: 1800,
      nomeArquivo: "quadrado_frente_lado.jpg",
    });
  });

  it("recusa duas imagens com dimensões diferentes", () => {
    expect(() =>
      planejarMontagem([
        { nomeArquivo: "a.jpg", largura: 1000, altura: 1000 },
        { nomeArquivo: "b.jpg", largura: 1200, altura: 1000 },
      ]),
    ).toThrow(ErroMontagem);
  });

  it("recusa zero ou mais de duas imagens", () => {
    expect(() => planejarMontagem([])).toThrow(/pelo menos uma/);
    expect(() =>
      planejarMontagem([
        { nomeArquivo: "a.jpg", largura: 10, altura: 10 },
        { nomeArquivo: "b.jpg", largura: 10, altura: 10 },
        { nomeArquivo: "c.jpg", largura: 10, altura: 10 },
      ]),
    ).toThrow(/no máximo 2/);
  });
});
