import { formatarDecimal, normalizarEspacos } from "./format";
import { extrairMedidas } from "./models";
import { TEMPLATES } from "./templates";
import type { Produto } from "./types";

/**
 * Porte de src/guidon/services/content_builder.py, com as regras da nova
 * interface: título completo do anúncio na 1ª linha do grupo, normalização
 * de espaços/caixa e Calotão usando os mesmos templates da Calota.
 */

/** Equivalente ao str.format(**contexto) usado nos templates (placeholders {campo}). */
export function formatarTemplate(
  template: string,
  contexto: Record<string, string>,
): string {
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (_trecho, chave: string) => {
    if (!Object.prototype.hasOwnProperty.call(contexto, chave)) {
      throw new Error(
        `O template pede {${chave}}, mas esse campo não está disponível.`,
      );
    }
    return contexto[chave];
  });
}

export function prepararContexto(produto: Produto): Record<string, string> {
  const contexto: Record<string, string> = {
    data: produto.data,
    fabricante: produto.fabricante,
    modelo: produto.modelo,
    bruto_modelo: produto.brutoModelo,
    titulo: normalizarEspacos(produto.brutoModelo || produto.modelo),
    sku: produto.sku,
    qtd: String(produto.qtd),
    acabamento: produto.acabamento,
    material: produto.material,
    preco_avista: formatarDecimal(produto.precoAvista),
    preco_ml: formatarDecimal(produto.precoMl),
    concorrencia: produto.concorrencia,
    format_dirname: produto.formatDirname,
  };

  if (produto.tipo === "roda") {
    const offset = produto.offset ?? "";
    const aro = produto.aro ?? "";
    const tala = produto.tala ?? "";
    const medidas = extrairMedidas(produto.brutoModelo);

    contexto.offset = offset;
    contexto.aro = aro && aro !== "?" ? aro : medidas.aro;
    contexto.tala = tala && tala !== "?" ? tala : medidas.tala;
    contexto.furacao = medidas.furacao;
    contexto.et = offset || "?";
  } else {
    contexto.diametro = produto.diametro ?? "";
  }

  contexto.cor = produto.acabamento;
  contexto.numero_peça = produto.sku;
  contexto.Modelo = produto.modelo;
  contexto.Material = produto.material;
  if (produto.tipo !== "roda") {
    contexto.Diametro = contexto.diametro;
  }

  return contexto;
}

export interface ConteudoProduto {
  descricao?: string;
  grupo?: string;
}

/**
 * Gera descricao.txt e grupo.txt conforme o tipo do produto.
 * Calota e Calotão compartilham os mesmos templates.
 */
export function gerarConteudo(produto: Produto): ConteudoProduto {
  const contexto = prepararContexto(produto);

  if (produto.tipo === "calota" || produto.tipo === "calotao") {
    return {
      descricao: formatarTemplate(TEMPLATES.descricaoCalota, contexto),
      grupo: formatarTemplate(TEMPLATES.descricaoGrupoCalotas, contexto),
    };
  }

  return {
    descricao: formatarTemplate(TEMPLATES.descricaoRodaFerro, contexto),
    grupo: formatarTemplate(TEMPLATES.descricaoGrupoRodas, contexto),
  };
}
