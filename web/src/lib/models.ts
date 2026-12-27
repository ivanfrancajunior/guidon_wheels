import { FURACOES_CONHECIDAS } from "./constants";
import { normalizarEspacos, tituloPython } from "./format";
import type { Produto, TipoProduto } from "./types";

/**
 * Porte das regras de validação/normalização de src/guidon/core/models.py.
 *
 * As células da planilha chegam como texto (equivalente ao
 * pd.read_excel(..., dtype=str).fillna("")), então os validadores trabalham
 * sobre strings exatamente como o Pydantic faz no fluxo original.
 */

const isMissing = (valor: unknown): boolean =>
  valor === null ||
  valor === undefined ||
  (typeof valor === "number" && Number.isNaN(valor));

/** Converte uma célula bruta da planilha em texto, imitando pandas dtype=str + fillna(""). */
export function textoCelula(valor: unknown): string {
  if (isMissing(valor)) return "";
  if (typeof valor === "number") return String(valor);
  if (typeof valor === "boolean") return valor ? "True" : "False";
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${valor.getFullYear()}-${pad(valor.getMonth() + 1)}-${pad(valor.getDate())} ${pad(valor.getHours())}:${pad(valor.getMinutes())}:${pad(valor.getSeconds())}`;
  }
  return String(valor);
}

/**
 * Normaliza o nome do fabricante: remove espaços extras, resolve apelidos
 * conhecidos e aplica Title Case no restante. Siglas curtas (2–3 letras,
 * todas maiúsculas, como BBS, MRW e BMW) são preservadas.
 */
export function normalizarFabricante(valor: string): string {
  const limpo = normalizarEspacos(valor);
  const upper = limpo.toUpperCase();

  if (upper === "VW" || upper === "VOLKS" || upper === "VOLKSWAGEN") {
    return "Volkswagen";
  }
  if (upper === "GM" || upper === "CHEVY" || upper === "CHEVROLET") {
    return "Chevrolet";
  }
  if (upper === "CITROEN") {
    return "Citroën";
  }
  if (/^[A-Z]{2,3}$/.test(limpo)) {
    return limpo;
  }
  return tituloPython(limpo);
}

/** Title Case com espaços colapsados, usado em acabamento, material e concorrência. */
function normalizarTextoDescritivo(valor: string): string {
  const limpo = normalizarEspacos(valor);
  if (limpo === "") return "";
  return tituloPython(limpo);
}

/** Converte preços em formatos BR/US, igual ao price_handler do Pydantic. */
export function parsePreco(valorBruto: string): number {
  if (valorBruto.trim() === "") return 0;

  const texto = valorBruto
    .replace(/\u00a0/g, "")
    .replace(/[^\d,.\-]/g, "");

  if (!texto) return 0;

  let normalizado = texto;
  const temVirgula = normalizado.includes(",");
  const temPonto = normalizado.includes(".");

  if (temVirgula && temPonto) {
    if (normalizado.lastIndexOf(",") > normalizado.lastIndexOf(".")) {
      // Formato BR: 1.200,00
      normalizado = normalizado.replace(/\./g, "").replace(/,/g, ".");
    } else {
      // Formato US: 1,200.00
      normalizado = normalizado.replace(/,/g, "");
    }
  } else if (temVirgula) {
    const partes = normalizado.split(",");
    if (partes.length === 2 && partes[1].length === 3) {
      // Vírgula única seguida de 3 dígitos = separador de milhar (1,200)
      normalizado = normalizado.replace(/,/g, "");
    } else {
      normalizado = normalizado.replace(/,/g, ".");
    }
  } else if (temPonto) {
    const partes = normalizado.split(".");
    // Vários pontos = milhares (1.200.000); ponto único com 3 dígitos depois também é milhar BR (1.200).
    if (partes.length > 2 || partes[1].length === 3) {
      normalizado = normalizado.replace(/\./g, "");
    }
  }

  const valor = Number(normalizado);
  return Number.isFinite(valor) ? valor : 0;
}

export function parseQuantidade(valor: unknown): number {
  if (isMissing(valor)) return 0;
  const texto = String(valor).trim();
  if (texto === "") return 0;

  // Aceita apenas notação decimal/científica (evita "0x10", "Infinity" etc.).
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(texto)) return 0;

  const numero = Number(texto);
  if (!Number.isFinite(numero)) return 0;
  return Math.trunc(numero);
}

/** str.isalnum() do Python para um caractere (inclui letras acentuadas). */
function isAlnumUnicode(caractere: string): boolean {
  return /[\p{L}\p{N}]/u.test(caractere);
}

/** Equivalente ao computed_field format_dirname do Pydantic. */
export function formatarDirname(fabricante: string, modelo: string): string {
  const bruto = `${fabricante}_${modelo}`;
  const limpo = Array.from(bruto)
    .filter(
      (c) => isAlnumUnicode(c) || c === " " || c === "_",
    )
    .join("")
    .trim();
  return limpo.replace(/ /g, "_");
}

/** Mesmo regex de Roda.extract_model_name. */
export function extrairModeloRoda(modeloBruto: string): string {
  const match = modeloBruto.match(/Roda\s+Guidon\s+(.+?)\s+(?=\d{2}[xX])/i);
  if (match) return match[1].trim();
  return modeloBruto;
}

export interface MedidasRoda {
  aro: string;
  tala: string;
  furacao: string;
}

/** Porte de ContentBuilder._extract_measures (regex de medidas e furação). */
export function extrairMedidas(texto: string): MedidasRoda {
  const extra: MedidasRoda = { aro: "?", tala: "?", furacao: "?" };
  if (!texto) return extra;

  // 1. Furação (ex: 5X100, 4X108, 5X114,3, 5x114.3)
  const matchFuracao = texto.match(/(\d)\s*[xX]\s*(\d{2,3}(?:[.,]\d)?)/);
  if (matchFuracao) {
    const qtdFuros = matchFuracao[1];
    const distancia = matchFuracao[2].replace(/,/g, ".");
    extra.furacao = `${qtdFuros}x${distancia}`;
  } else {
    const textoUpper = texto.toUpperCase();
    for (const furacao of FURACOES_CONHECIDAS) {
      if (textoUpper.includes(furacao.toUpperCase())) {
        extra.furacao = furacao.replace(/,/g, ".");
        break;
      }
    }
  }

  // 2. Aro e tala (ex: 16X6,5)
  const matchMedidas = texto.match(/(\d{2})\s*[xX]\s*(\d+(?:[.,]\d)?)/);
  if (matchMedidas) {
    extra.aro = matchMedidas[1];
    extra.tala = matchMedidas[2].replace(/\./g, ",");
  }

  return extra;
}

const temChave = (row: Record<string, string>, chave: string): boolean =>
  Object.prototype.hasOwnProperty.call(row, chave);

/**
 * Constrói um Produto a partir de uma linha já normalizada (todas as células
 * como texto, cabeçalhos em minúsculo). Lança Error quando faltam campos
 * obrigatórios, como o Pydantic faria.
 */
export function criarProduto(
  row: Record<string, string>,
  tipo: TipoProduto,
): Produto {
  if (!temChave(row, "fabricante")) {
    throw new Error('Coluna obrigatória "FABRICANTE" não encontrada.');
  }
  if (!temChave(row, "modelo")) {
    throw new Error('Coluna obrigatória "MODELO" não encontrada.');
  }

  const fabricante = normalizarFabricante(row.fabricante);

  const modeloOriginal = normalizarEspacos(row.modelo);
  const brutoModelo = temChave(row, "bruto_modelo")
    ? normalizarEspacos(row.bruto_modelo)
    : modeloOriginal;

  let modelo = modeloOriginal;
  if (tipo === "roda") {
    modelo = normalizarEspacos(extrairModeloRoda(row.modelo));
  }

  const sku = temChave(row, "sku") ? normalizarEspacos(row.sku) : "-";
  const data = temChave(row, "dt") ? normalizarEspacos(row.dt) : "";

  const acabamento = temChave(row, "acabamento")
    ? normalizarTextoDescritivo(row.acabamento)
    : "";
  const material = temChave(row, "material")
    ? normalizarTextoDescritivo(row.material)
    : "";
  const concorrencia = temChave(row, "concorrência")
    ? normalizarTextoDescritivo(row["concorrência"])
    : "";

  const qtd = temChave(row, "qtd") ? parseQuantidade(row.qtd) : 0;

  const precoAvista = temChave(row, "olx | face")
    ? parsePreco(row["olx | face"])
    : 0;
  const precoMl = temChave(row, "ml") ? parsePreco(row.ml) : 0;

  const base: Produto = {
    tipo,
    data,
    fabricante,
    modelo,
    brutoModelo,
    sku,
    qtd,
    acabamento,
    material,
    precoAvista,
    precoMl,
    concorrencia,
    formatDirname: formatarDirname(fabricante, modelo),
  };

  if (tipo === "roda") {
    base.offset = temChave(row, "et") ? normalizarEspacos(row.et) : "";
    base.aro = temChave(row, "aro") ? normalizarEspacos(row.aro) : "";
    base.tala = temChave(row, "tala") ? normalizarEspacos(row.tala) : "";
  } else if (tipo === "calota") {
    base.diametro = temChave(row, "diâmetro")
      ? normalizarEspacos(row["diâmetro"]).toUpperCase()
      : "";
  } else {
    // Calotão: valor vazio vira "X" (default continua "" quando a coluna nem existe).
    if (temChave(row, "diâmetro")) {
      const bruto = normalizarEspacos(row["diâmetro"]);
      base.diametro = bruto === "" ? "X" : bruto.toUpperCase();
    } else {
      base.diametro = "";
    }
  }

  return base;
}
