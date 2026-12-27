import { afterEach, describe, expect, it, vi } from "vitest";

import {
  podeEscolherOndeSalvar,
  salvarArquivo,
  type OpcoesSalvarArquivo,
} from "../salvarArquivo";

const opcoesZip: OpcoesSalvarArquivo = {
  descricao: "Arquivo ZIP",
  mime: "application/zip",
  extensao: ".zip",
};

function mockDocumento() {
  const link = {
    href: "",
    download: "",
    rel: "",
    style: {} as Record<string, string>,
    click: vi.fn(),
    remove: vi.fn(),
  };
  const appendChild = vi.fn();
  vi.stubGlobal("document", {
    createElement: vi.fn(() => link),
    body: { appendChild },
  });
  return { link, appendChild };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("salvarArquivo", () => {
  it("usa o diálogo 'Salvar como' quando showSaveFilePicker existe", async () => {
    mockDocumento();
    const blob = new Blob(["conteudo"]);
    const write = vi.fn().mockResolvedValue(undefined);
    const close = vi.fn().mockResolvedValue(undefined);
    const showSaveFilePicker = vi.fn().mockResolvedValue({
      name: "meu_pacote.zip",
      createWritable: vi.fn().mockResolvedValue({ write, close }),
    });
    vi.stubGlobal("window", { showSaveFilePicker });

    expect(podeEscolherOndeSalvar()).toBe(true);
    const resultado = await salvarArquivo(
      blob,
      "Arquivos_Guidon_Rodas.zip",
      "blob:url",
      opcoesZip,
    );

    expect(resultado).toEqual({ status: "salvo", nome: "meu_pacote.zip" });
    expect(showSaveFilePicker).toHaveBeenCalledWith({
      suggestedName: "Arquivos_Guidon_Rodas.zip",
      types: [
        {
          description: "Arquivo ZIP",
          accept: { "application/zip": [".zip"] },
        },
      ],
    });
    expect(write).toHaveBeenCalledWith(blob);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("cancelar o seletor não inicia download", async () => {
    const { link } = mockDocumento();
    const cancelado = Object.assign(new Error("cancelado"), {
      name: "AbortError",
    });
    vi.stubGlobal("window", {
      showSaveFilePicker: vi.fn().mockRejectedValue(cancelado),
    });

    const resultado = await salvarArquivo(
      new Blob(["x"]),
      "Arquivos_Guidon_Rodas.zip",
      "blob:url",
      opcoesZip,
    );

    expect(resultado).toEqual({ status: "cancelado" });
    expect(link.click).not.toHaveBeenCalled();
  });

  it("sem suporte no navegador, cai no download tradicional", async () => {
    const { link, appendChild } = mockDocumento();
    vi.stubGlobal("window", {});

    expect(podeEscolherOndeSalvar()).toBe(false);
    const resultado = await salvarArquivo(
      new Blob(["x"]),
      "Arquivos_Guidon_Rodas.zip",
      "blob:url",
      opcoesZip,
    );

    expect(resultado).toEqual({ status: "fallback" });
    expect(appendChild).toHaveBeenCalledWith(link);
    expect(link.href).toBe("blob:url");
    expect(link.download).toBe("Arquivos_Guidon_Rodas.zip");
    expect(link.click).toHaveBeenCalledTimes(1);
    expect(link.remove).toHaveBeenCalledTimes(1);
  });

  it("erro inesperado do seletor cai no download tradicional", async () => {
    const { link } = mockDocumento();
    vi.stubGlobal("window", {
      showSaveFilePicker: vi.fn().mockRejectedValue(new Error("sem permissão")),
    });

    const resultado = await salvarArquivo(
      new Blob(["x"]),
      "Arquivos_Guidon_Rodas.zip",
      "blob:url",
      opcoesZip,
    );

    expect(resultado).toEqual({ status: "fallback" });
    expect(link.click).toHaveBeenCalledTimes(1);
  });
});
