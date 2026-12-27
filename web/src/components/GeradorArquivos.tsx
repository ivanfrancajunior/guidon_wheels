import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { extensaoDe, formatarMoeda, formatarTamanhoArquivo } from "@/lib/format";
import { extrairMedidas } from "@/lib/models";
import {
  podeEscolherOndeSalvar,
  salvarArquivo,
} from "@/lib/salvarArquivo";
import type { ErroLinha, Produto, TipoProduto } from "@/lib/types";
import { cn } from "@/lib/utils";
// Leitor de planilhas e gerador de ZIP são carregados sob demanda (import dinâmico
// em processar()), para não pesar no carregamento inicial da página.

const TIPOS: Array<{ value: TipoProduto; label: string }> = [
  { value: "roda", label: "Roda" },
  { value: "calota", label: "Calota" },
  { value: "calotao", label: "Calotão" },
];

const DESCRICAO_TIPO: Record<TipoProduto, string> = {
  roda: "Gera descrição e texto de grupo.",
  calota: "Gera descrição e texto de grupo.",
  calotao: "Gera descrição e texto de grupo com os modelos de calota.",
};

const COLUNAS_ACEITAS = [
  "FABRICANTE",
  "MODELO",
  "SKU",
  "QTD",
  "ACABAMENTO",
  "MATERIAL",
  "OLX | FACE",
  "ML",
  "CONCORRÊNCIA",
  "ET",
  "ARO",
  "TALA",
  "DIÂMETRO",
  "DATA",
];

const MAX_PREVIEW = 80;

interface ResultadoTela {
  produtos: Produto[];
  erros: ErroLinha[];
  avisos: string[];
  qtdArquivos: number;
  zipTamanho: number;
  zipBlob: Blob;
  zipUrl: string;
  nomeZip: string;
}

function valoresRoda(produto: Produto) {
  const medidas = extrairMedidas(produto.brutoModelo);
  return {
    aro: produto.aro && produto.aro !== "?" ? produto.aro : medidas.aro,
    tala: produto.tala && produto.tala !== "?" ? produto.tala : medidas.tala,
    furacao: medidas.furacao,
  };
}

export default function GeradorArquivos() {
  const [tipo, setTipo] = useState<TipoProduto>("roda");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [erroProcesso, setErroProcesso] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoTela | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagemSalvo, setMensagemSalvo] = useState<string | null>(null);
  const [podeEscolher, setPodeEscolher] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropzoneRef = useRef<HTMLButtonElement>(null);
  const resultadoHeadingRef = useRef<HTMLHeadingElement>(null);
  const focarDropzoneRef = useRef(false);
  const urlAtualRef = useRef<string | null>(null);

  const aplicarResultado = useCallback((novo: ResultadoTela | null) => {
    if (urlAtualRef.current) {
      URL.revokeObjectURL(urlAtualRef.current);
      urlAtualRef.current = null;
    }
    if (novo) urlAtualRef.current = novo.zipUrl;
    setResultado(novo);
    setMensagemSalvo(null);
  }, []);

  useEffect(() => {
    return () => {
      if (urlAtualRef.current) {
        URL.revokeObjectURL(urlAtualRef.current);
        urlAtualRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    setPodeEscolher(podeEscolherOndeSalvar());
  }, []);

  useEffect(() => {
    if (resultado) resultadoHeadingRef.current?.focus();
  }, [resultado]);

  useEffect(() => {
    if (!arquivo && focarDropzoneRef.current) {
      focarDropzoneRef.current = false;
      dropzoneRef.current?.focus();
    }
  }, [arquivo]);

  function selecionarTipo(novo: TipoProduto) {
    if (novo === tipo || processando) return;
    setTipo(novo);
    setErroProcesso(null);
    aplicarResultado(null);
  }

  function aceitarArquivo(arquivoNovo: File | null | undefined) {
    if (!arquivoNovo || processando) return;

    const extensao = extensaoDe(arquivoNovo.name);
    if (extensao === ".xls") {
      setErroArquivo(
        "O formato .xls não é aceito. Salve a planilha como .xlsx e envie novamente.",
      );
      return;
    }
    if (extensao !== ".xlsx" && extensao !== ".csv") {
      setErroArquivo("Envie uma planilha .xlsx ou .csv.");
      return;
    }

    setErroArquivo(null);
    setErroProcesso(null);
    aplicarResultado(null);
    setArquivo(arquivoNovo);
  }

  function removerArquivo() {
    if (processando) return;
    focarDropzoneRef.current = true;
    setArquivo(null);
    setErroArquivo(null);
    setErroProcesso(null);
    aplicarResultado(null);
  }

  function abrirSeletor() {
    if (!processando) inputRef.current?.click();
  }

  function aoArrastarSobre(evento: ReactDragEvent<HTMLButtonElement>) {
    evento.preventDefault();
    if (!processando) setArrastando(true);
  }

  function aoSairDoArraste(evento: ReactDragEvent<HTMLButtonElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
      setArrastando(false);
    }
  }

  function aoSoltar(evento: ReactDragEvent<HTMLButtonElement>) {
    evento.preventDefault();
    setArrastando(false);
    const solto = evento.dataTransfer.files?.[0];
    if (solto) aceitarArquivo(solto);
  }

  async function processar() {
    if (processando) return;

    if (!arquivo) {
      setErroArquivo("Escolha uma planilha .xlsx ou .csv para processar.");
      setErroProcesso(null);
      aplicarResultado(null);
      dropzoneRef.current?.focus();
      return;
    }

    setProcessando(true);
    setErroProcesso(null);
    setErroArquivo(null);
    aplicarResultado(null);

    // Deixa o navegador pintar o estado de carregamento antes do processamento.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    try {
      const [{ lerEValidarPlanilha }, { NOME_ZIP, gerarZipDosProdutos }] =
        await Promise.all([
          import("@/lib/loader"),
          import("@/lib/arquivos"),
        ]);

      const validacao = await lerEValidarPlanilha(arquivo, tipo);

      if (validacao.produtos.length === 0) {
        setErroProcesso(
          "Nenhum produto válido foi encontrado. Confira se a planilha tem as colunas FABRICANTE e MODELO na primeira linha e tente novamente.",
        );
        return;
      }

      const { zip, avisos, totalArquivos } = gerarZipDosProdutos(
        validacao.produtos,
      );

      const blob = new Blob([zip as BlobPart], { type: "application/zip" });
      const zipUrl = URL.createObjectURL(blob);

      aplicarResultado({
        produtos: validacao.produtos,
        erros: validacao.erros,
        avisos,
        qtdArquivos: totalArquivos,
        zipTamanho: blob.size,
        zipBlob: blob,
        zipUrl,
        nomeZip: NOME_ZIP,
      });
    } catch (erro) {
      setErroProcesso(
        erro instanceof Error
          ? erro.message
          : "Não foi possível processar a planilha. Recarregue a página e tente novamente.",
      );
    } finally {
      setProcessando(false);
    }
  }

  async function salvarZip() {
    if (!resultado || salvando) return;

    setSalvando(true);
    try {
      const salvamento = await salvarArquivo(
        resultado.zipBlob,
        resultado.nomeZip,
        resultado.zipUrl,
        { descricao: "Arquivo ZIP", mime: "application/zip", extensao: ".zip" },
      );
      if (salvamento.status === "salvo") {
        setMensagemSalvo(`ZIP salvo como ${salvamento.nome}.`);
      } else if (salvamento.status === "cancelado") {
        setMensagemSalvo("Salvamento cancelado.");
      } else {
        setMensagemSalvo(
          "O download foi iniciado na pasta padrão do navegador.",
        );
      }
    } catch {
      setMensagemSalvo("Não foi possível salvar o arquivo. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  const previa = resultado ? resultado.produtos.slice(0, MAX_PREVIEW) : [];

  const statusAnuncio = processando
    ? "Processando planilha."
    : resultado
      ? `${resultado.produtos.length} ${
          resultado.produtos.length === 1
            ? "produto validado"
            : "produtos validados"
        }. ${resultado.qtdArquivos} arquivos no ZIP. Download disponível.`
      : "";

  return (
    <div>
      <p role="status" aria-live="polite" className="sr-only">
        {statusAnuncio}
      </p>

      <header className="mb-6">
        <h1 className="text-balance text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">
          Gerador de arquivos
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-pretty text-[15px] leading-relaxed text-muted">
          Envie a planilha de estoque e baixe um ZIP com uma pasta por produto:{" "}
          <span className="font-mono text-sm text-ink">descricao.txt</span> e{" "}
          <span className="font-mono text-sm text-ink">grupo.txt</span>.
        </p>
      </header>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)_auto] lg:gap-6">
          <fieldset
            disabled={processando}
            aria-describedby="tipo-ajuda"
            className="m-0 min-w-0 border-0 p-0"
          >
            <legend className="mb-2 text-[13px] font-semibold leading-5 text-ink">
              Tipo de produto
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {TIPOS.map((opcao) => {
                const id = `tipo-${opcao.value}`;
                return (
                  <div key={opcao.value} className="min-w-0">
                    <input
                      type="radio"
                      id={id}
                      name="tipo-produto"
                      value={opcao.value}
                      checked={tipo === opcao.value}
                      onChange={() => selecionarTipo(opcao.value)}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={id}
                      className={cn(
                        "flex h-10 w-full cursor-pointer items-center justify-center rounded-lg border border-line-strong bg-surface px-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-paper",
                        "peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white",
                        "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink",
                        "peer-disabled:cursor-not-allowed peer-disabled:opacity-60",
                      )}
                    >
                      {opcao.label}
                    </label>
                  </div>
                );
              })}
            </div>
            <p
              id="tipo-ajuda"
              className="mt-2 text-xs leading-relaxed text-muted"
            >
              {DESCRICAO_TIPO[tipo]}
            </p>
          </fieldset>

          <div className="min-w-0">
            <p className="mb-2 text-[13px] font-semibold leading-5 text-ink">
              Planilha
            </p>

            <input
              ref={inputRef}
              id="planilha-input"
              type="file"
              accept=".xlsx,.csv"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              onChange={(evento) => {
                aceitarArquivo(evento.target.files?.[0]);
                evento.target.value = "";
              }}
            />

            {arquivo ? (
              <div className="flex min-h-[52px] items-center gap-3 rounded-lg border border-line bg-paper/50 px-3 py-2">
                <FileSpreadsheet
                  className="h-5 w-5 shrink-0 text-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-medium leading-snug text-ink">
                    {arquivo.name}
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-muted">
                    {formatarTamanhoArquivo(arquivo.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={abrirSeletor}
                  disabled={processando}
                  aria-label="Trocar planilha"
                  title="Trocar planilha"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-50"
                >
                  <RefreshCw
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={removerArquivo}
                  disabled={processando}
                  aria-label="Remover planilha"
                  title="Remover planilha"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-50"
                >
                  <X
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              </div>
            ) : (
              <button
                ref={dropzoneRef}
                type="button"
                onClick={abrirSeletor}
                onDragOver={aoArrastarSobre}
                onDragLeave={aoSairDoArraste}
                onDrop={aoSoltar}
                className={cn(
                  "flex min-h-[52px] w-full items-center gap-3 rounded-lg border border-dashed px-3 py-2 text-left transition-colors duration-150",
                  arrastando
                    ? "border-ink bg-brand-soft"
                    : "border-line-strong bg-paper/40 hover:border-ink hover:bg-brand-soft/40",
                )}
              >
                <Upload
                  className="h-5 w-5 shrink-0 text-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">
                    {arrastando ? "Solte a planilha aqui" : "Escolher planilha"}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    ou arraste um arquivo .xlsx ou .csv
                  </span>
                </span>
              </button>
            )}

            {erroArquivo ? (
              <p
                role="alert"
                className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-danger"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{erroArquivo}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-col lg:min-w-[172px]">
            <span
              aria-hidden="true"
              className="mb-2 hidden h-5 lg:block"
            />
            <Button
              size="lg"
              variant={resultado ? "outline" : "primary"}
              onClick={() => void processar()}
              disabled={processando}
              className="w-full lg:w-auto"
            >
              {processando ? (
                <>
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  Processando…
                </>
              ) : (
                "Processar planilha"
              )}
            </Button>
          </div>
        </div>

        <details className="mt-5 border-t border-line pt-3">
          <summary className="w-fit text-[13px] font-medium text-muted transition-colors duration-150 hover:text-ink">
            Colunas aceitas na planilha
          </summary>
          <div className="mt-2 text-xs leading-relaxed text-muted">
            <p>
              Obrigatórias:{" "}
              <span className="font-mono text-ink">FABRICANTE</span> e{" "}
              <span className="font-mono text-ink">MODELO</span>. As demais são
              opcionais e preenchidas automaticamente quando possível.
            </p>
            <p className="mt-1.5 break-words font-mono leading-relaxed text-ink/80">
              {COLUNAS_ACEITAS.join(" · ")}
            </p>
          </div>
        </details>
      </Card>

      {erroProcesso ? (
        <div
          role="alert"
          className="anim-enter mt-6 flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p>{erroProcesso}</p>
        </div>
      ) : null}

      {processando ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-muted">
          <LoaderCircle
            className="h-4 w-4 animate-spin"
            strokeWidth={2}
            aria-hidden="true"
          />
          Lendo a planilha e gerando os arquivos…
        </p>
      ) : null}

      {!resultado && !processando && !erroProcesso ? (
        <section aria-labelledby="vazio-titulo" className="mt-8 max-w-[62ch]">
          <h2
            id="vazio-titulo"
            className="text-sm font-semibold text-ink"
          >
            Nenhum arquivo gerado ainda
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Envie uma planilha acima e clique em Processar planilha. O ZIP traz
            uma pasta por produto, com descricao.txt e grupo.txt.
          </p>
        </section>
      ) : null}

      {resultado ? (
        <section
          aria-labelledby="resultado-titulo"
          className="anim-enter mt-8 border-t border-line pt-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                ref={resultadoHeadingRef}
                id="resultado-titulo"
                tabIndex={-1}
                className="text-xl font-semibold leading-tight tracking-tight text-ink"
              >
                {resultado.produtos.length}{" "}
                {resultado.produtos.length === 1
                  ? "produto validado"
                  : "produtos validados"}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {resultado.erros.length === 0
                  ? "Todas as linhas foram lidas."
                  : `${resultado.erros.length} ${
                      resultado.erros.length === 1
                        ? "linha ignorada"
                        : "linhas ignoradas"
                    }.`}{" "}
                <span className="whitespace-nowrap tabular-nums">
                  {resultado.qtdArquivos} arquivos
                </span>{" "}
                ·{" "}
                <span className="whitespace-nowrap tabular-nums">
                  {formatarTamanhoArquivo(resultado.zipTamanho)}
                </span>
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end">
              <Button
                size="lg"
                onClick={() => void salvarZip()}
                disabled={salvando}
                className="w-full sm:w-auto"
              >
                {salvando ? (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <Download
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                {podeEscolher ? "Salvar ZIP como…" : "Baixar ZIP"}
              </Button>
              <p
                role="status"
                aria-live="polite"
                className="min-h-4 text-xs leading-4 text-muted sm:text-right"
              >
                {mensagemSalvo ?? ""}
              </p>
            </div>
          </div>

          {resultado.erros.length > 0 ? (
            <details className="mt-4 rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] text-warn">
              <summary className="font-medium">
                {resultado.erros.length}{" "}
                {resultado.erros.length === 1
                  ? "linha ignorada"
                  : "linhas ignoradas"}
              </summary>
              <ul className="scroll-slim mt-2 max-h-40 list-disc space-y-1 overflow-y-auto overscroll-contain pl-5 leading-relaxed">
                {resultado.erros.map((erro) => (
                  <li key={erro.linha}>
                    <span className="font-medium">Linha {erro.linha}:</span>{" "}
                    {erro.mensagem}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          {resultado.avisos.length > 0 ? (
            <div className="mt-4 rounded-lg border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] leading-relaxed text-warn">
              <p className="font-medium">Alguns textos não foram gerados</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {resultado.avisos.map((aviso, indice) => (
                  <li key={indice}>{aviso}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-ink">
              Pré-visualização
            </h3>
            <p className="text-xs tabular-nums text-muted">
              {previa.length} de {resultado.produtos.length}
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Pré-visualização dos produtos validados"
            className="scroll-slim mt-3 overflow-x-auto overscroll-contain rounded-xl border border-line bg-surface"
          >
            <table
              className={cn(
                "w-full border-collapse text-left text-sm",
                tipo === "roda" ? "min-w-[940px]" : "min-w-[700px]",
              )}
            >
              <caption className="sr-only">
                Produtos validados a partir da planilha enviada
              </caption>
              <thead>
                <tr className="border-b border-line bg-paper/60">
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    #
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    Fabricante
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    Modelo
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    SKU
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    Qtd
                  </th>
                  {tipo === "roda" ? (
                    <>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                      >
                        Aro
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                      >
                        Tala
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                      >
                        Furação
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                      >
                        ET
                      </th>
                    </>
                  ) : (
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                    >
                      Diâmetro
                    </th>
                  )}
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    Acabamento
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    OLX / Face
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-[0.05em] text-muted"
                  >
                    Mercado Livre
                  </th>
                </tr>
              </thead>
              <tbody>
                {previa.map((produto, indice) => {
                  const medidas =
                    tipo === "roda" ? valoresRoda(produto) : null;
                  return (
                    <tr
                      key={`${indice}-${produto.sku}`}
                      className="border-t border-line transition-colors duration-150 hover:bg-paper/60"
                    >
                      <td className="px-4 py-2.5 text-xs tabular-nums text-muted">
                        {indice + 1}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-ink">
                        {produto.fabricante || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-ink">
                        {produto.modelo || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted">
                        {produto.sku || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink">
                        {produto.qtd}
                      </td>
                      {tipo === "roda" && medidas ? (
                        <>
                          <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink">
                            {medidas.aro}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink">
                            {medidas.tala}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-ink">
                            {medidas.furacao}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink">
                            {produto.offset || "?"}
                          </td>
                        </>
                      ) : (
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink">
                          {produto.diametro || "—"}
                        </td>
                      )}
                      <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                        {produto.acabamento || "—"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums text-ink">
                        {formatarMoeda(produto.precoAvista)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums text-ink">
                        {formatarMoeda(produto.precoMl)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-muted md:hidden">
            Deslize a tabela para o lado para ver as demais colunas.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            O ZIP contém uma pasta numerada por produto, na mesma ordem da
            tabela.
          </p>
        </section>
      ) : null}
    </div>
  );
}
