/** Formata número no padrão brasileiro: 1234.5 -> "1.234,50" (equivalente ao f"{valor:,.2f}"). */
export function formatarDecimal(valor: number, casas = 2): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  const fixo = seguro.toFixed(casas);
  const [inteiroOriginal, decimal = ""] = fixo.split(".");
  const negativo = inteiroOriginal.startsWith("-");
  const inteiro = (negativo ? inteiroOriginal.slice(1) : inteiroOriginal).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ".",
  );
  return `${negativo ? "-" : ""}${inteiro}${casas > 0 ? `,${decimal}` : ""}`;
}

/** Equivalente ao formatar_moeda do app.py: 1200 -> "R$ 1.200,00". */
export function formatarMoeda(valor: number): string {
  return `R$ ${formatarDecimal(valor)}`;
}

/** Remove espaços nas pontas e colapsa espaços internos repetidos. */
export function normalizarEspacos(texto: string): string {
  return texto.replace(/\s+/g, " ").trim();
}

/** Equivalente ao str.title() do Python (capitaliza após qualquer caractere que não seja letra). */
export function tituloPython(texto: string): string {
  return texto.replace(/\p{L}+/gu, (palavra) => {
    const primeira = palavra.charAt(0).toLocaleUpperCase("pt-BR");
    const resto = palavra.slice(1).toLocaleLowerCase("pt-BR");
    return `${primeira}${resto}`;
  });
}

/** Extensão do arquivo em minúsculas, incluindo o ponto (ex.: ".xlsx"). */
export function extensaoDe(nomeArquivo: string): string {
  const indice = nomeArquivo.lastIndexOf(".");
  return indice >= 0 ? nomeArquivo.slice(indice).toLowerCase() : "";
}

/** Nome do arquivo sem a extensão (equivalente ao Path(name).stem). */
export function stem(nomeArquivo: string): string {
  return nomeArquivo.replace(/\.[^./\\]+$/, "");
}

export function formatarTamanhoArquivo(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB`;
  const mb = kb / 1024;
  return `${mb.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} MB`;
}
