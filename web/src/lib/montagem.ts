import { stem } from "./format";

/**
 * Porte de utils/image_gen.py (criar_montagem) usando Canvas 2D.
 *
 * Regras preservadas:
 * - 1 imagem: repetida nos 4 quadrantes (2x2);
 * - 2 imagens: lado a lado (A B / A B), desde que tenham exatamente as mesmas dimensões;
 * - sem redimensionar, cortar ou alterar proporção;
 * - saída JPEG (qualidade 0.95), com o mesmo padrão de nome de arquivo.
 */

export class ErroMontagem extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroMontagem";
  }
}

export interface ImagemEntrada {
  nomeArquivo: string;
  largura: number;
  altura: number;
}

export interface PlanoMontagem {
  largura: number;
  altura: number;
  nomeArquivo: string;
}

export function planejarMontagem(imagens: ImagemEntrada[]): PlanoMontagem {
  if (imagens.length === 0) {
    throw new ErroMontagem("Selecione pelo menos uma imagem para montar.");
  }
  if (imagens.length > 2) {
    throw new ErroMontagem("A montagem aceita no máximo 2 imagens.");
  }

  const primeira = imagens[0];
  if (primeira.largura <= 0 || primeira.altura <= 0) {
    throw new ErroMontagem("Não foi possível identificar as dimensões da imagem.");
  }

  if (imagens.length === 1) {
    return {
      largura: primeira.largura * 2,
      altura: primeira.altura * 2,
      nomeArquivo: `quadrado_${stem(primeira.nomeArquivo)}.jpg`,
    };
  }

  const segunda = imagens[1];
  if (
    segunda.largura !== primeira.largura ||
    segunda.altura !== primeira.altura
  ) {
    throw new ErroMontagem(
      `As imagens precisam ter as mesmas dimensões. ` +
        `Imagem 1: ${primeira.largura}×${primeira.altura}px • ` +
        `Imagem 2: ${segunda.largura}×${segunda.altura}px.`,
    );
  }

  return {
    largura: primeira.largura * 2,
    altura: primeira.altura * 2,
    nomeArquivo: `quadrado_${stem(primeira.nomeArquivo)}_${stem(segunda.nomeArquivo)}.jpg`,
  };
}

export interface ImagemParaMontagem {
  nomeArquivo: string;
  fonte: CanvasImageSource;
  largura: number;
  altura: number;
}

export interface ResultadoMontagem {
  blob: Blob;
  nomeArquivo: string;
  largura: number;
  altura: number;
  larguraOriginal: number;
  alturaOriginal: number;
}

export async function gerarMontagemJpeg(
  imagens: ImagemParaMontagem[],
): Promise<ResultadoMontagem> {
  const plano = planejarMontagem(
    imagens.map((img) => ({
      nomeArquivo: img.nomeArquivo,
      largura: img.largura,
      altura: img.altura,
    })),
  );

  const canvas = document.createElement("canvas");
  canvas.width = plano.largura;
  canvas.height = plano.altura;

  const contexto = canvas.getContext("2d");
  if (!contexto) {
    throw new ErroMontagem(
      "Seu navegador não suporta o processamento de imagens necessário.",
    );
  }

  const [primeira, segunda] = imagens;
  const w = primeira.largura;
  const h = primeira.altura;

  contexto.imageSmoothingEnabled = true;
  contexto.imageSmoothingQuality = "high";

  if (segunda) {
    // IMAGEM 1 | IMAGEM 2
    // IMAGEM 1 | IMAGEM 2
    contexto.drawImage(primeira.fonte, 0, 0, w, h);
    contexto.drawImage(segunda.fonte, w, 0, w, h);
    contexto.drawImage(primeira.fonte, 0, h, w, h);
    contexto.drawImage(segunda.fonte, w, h, w, h);
  } else {
    contexto.drawImage(primeira.fonte, 0, 0, w, h);
    contexto.drawImage(primeira.fonte, w, 0, w, h);
    contexto.drawImage(primeira.fonte, 0, h, w, h);
    contexto.drawImage(primeira.fonte, w, h, w, h);
  }

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.95);
  });

  if (!blob) {
    throw new ErroMontagem("Não foi possível gerar o arquivo JPG da montagem.");
  }

  return {
    blob,
    nomeArquivo: plano.nomeArquivo,
    largura: plano.largura,
    altura: plano.altura,
    larguraOriginal: w,
    alturaOriginal: h,
  };
}
