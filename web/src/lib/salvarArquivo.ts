/**
 * Salvamento de arquivos gerados no navegador.
 *
 * Em navegadores compatíveis (Chrome/Edge/Opera/Brave no desktop) usa a
 * File System Access API para abrir o diálogo nativo "Salvar como" e deixar
 * o usuário escolher pasta e nome. Nos demais (Firefox, Safari, mobile),
 * mantém o download tradicional para a pasta padrão do navegador.
 */

interface ArquivoGravavel {
  write(dados: Blob): Promise<void>;
  close(): Promise<void>;
}

interface HandleArquivoSalvo {
  name: string;
  createWritable(): Promise<ArquivoGravavel>;
}

interface OpcoesSeletorArquivo {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

type SeletorArquivo = (opcoes?: OpcoesSeletorArquivo) => Promise<HandleArquivoSalvo>;

interface JanelaComSeletor extends Window {
  showSaveFilePicker?: SeletorArquivo;
}

export interface OpcoesSalvarArquivo {
  descricao: string;
  mime: string;
  extensao: string;
}

export type ResultadoSalvar =
  | { status: "salvo"; nome: string }
  | { status: "cancelado" }
  | { status: "fallback" };

export function podeEscolherOndeSalvar(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as JanelaComSeletor).showSaveFilePicker === "function"
  );
}

function ehCancelamento(erro: unknown): boolean {
  return (
    typeof erro === "object" &&
    erro !== null &&
    "name" in erro &&
    (erro as { name?: unknown }).name === "AbortError"
  );
}

function baixarComAncora(url: string, nomeArquivo: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function salvarArquivo(
  blob: Blob,
  nomeSugerido: string,
  urlFallback: string,
  opcoes: OpcoesSalvarArquivo,
): Promise<ResultadoSalvar> {
  const seletor =
    typeof window !== "undefined"
      ? (window as JanelaComSeletor).showSaveFilePicker
      : undefined;

  if (typeof seletor === "function") {
    try {
      const handle = await seletor.call(window, {
        suggestedName: nomeSugerido,
        types: [
          {
            description: opcoes.descricao,
            accept: { [opcoes.mime]: [opcoes.extensao] },
          },
        ],
      });

      const gravavel = await handle.createWritable();
      await gravavel.write(blob);
      await gravavel.close();
      return { status: "salvo", nome: handle.name };
    } catch (erro) {
      if (ehCancelamento(erro)) return { status: "cancelado" };
      // Se o seletor falhar por outro motivo, garante o download tradicional.
      baixarComAncora(urlFallback, nomeSugerido);
      return { status: "fallback" };
    }
  }

  baixarComAncora(urlFallback, nomeSugerido);
  return { status: "fallback" };
}
