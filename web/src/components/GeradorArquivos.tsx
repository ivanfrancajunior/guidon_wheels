import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CircleDot,
  Clock,
  Disc3,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Info,
  Layers,
  LoaderCircle,
  Lock,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { NOME_ZIP, gerarZipDosProdutos } from "@/lib/arquivos";
import { extensaoDe, formatarMoeda, formatarTamanhoArquivo } from "@/lib/format";
import { lerEValidarPlanilha } from "@/lib/loader";
import { extrairMedidas } from "@/lib/models";
import type { ErroLinha, Produto, TipoProduto } from "@/lib/types";
import { cn } from "@/lib/utils";

const TIPOS: Array<{
  value: TipoProduto;
  label: string;
  Icone: LucideIcon;
}> = [
  { value: "roda", label: "Roda", Icone: Disc3 },
  { value: "calota", label: "Calota", Icone: CircleDot },
  { value: "calotao", label: "Calotão", Icone: Circle },
];

const DESCRICAO_TIPO: Record<TipoProduto, string> = {
  roda: "Gera descricao.txt com a ficha técnica, grupo.txt para divulgação e dados.txt com o resumo.",
  calota:
    "Gera descricao.txt com a ficha técnica, grupo.txt para divulgação e dados.txt com o resumo.",
  calotao:
    "Gera apenas dados.txt com o resumo do produto — não há templates de descrição para calotão.",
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
  totalLinhas: number;
  avisos: string[];
  qtdArquivos: number;
  zipTamanho: number;
  zipUrl: string;
  nomeZip: string;
}

function Stat({
  icone,
  rotulo,
  valor,
  destaque = false,
}: {
  icone: ReactNode;
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5",
        destaque
          ? "border-warn/20 bg-warn-soft text-warn"
          : "border-line bg-surface/70 text-ink",
      )}
    >
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] opacity-60">
        {icone}
        {rotulo}
      </div>
      <p className="mt-1 font-display text-2xl font-bold leading-none tracking-wide">
        {valor}
      </p>
    </div>
  );
}

function valoresRoda(produto: Produto) {
  const medidas = extrairMedidas(produto.brutoModelo);
  return {
    aro:
      produto.aro && produto.aro !== "?" ? produto.aro : medidas.aro,
    tala:
      produto.tala && produto.tala !== "?" ? produto.tala : medidas.tala,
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

  const inputRef = useRef<HTMLInputElement>(null);
  const urlAtualRef = useRef<string | null>(null);

  const aplicarResultado = useCallback((novo: ResultadoTela | null) => {
    if (urlAtualRef.current) {
      URL.revokeObjectURL(urlAtualRef.current);
      urlAtualRef.current = null;
    }
    if (novo) urlAtualRef.current = novo.zipUrl;
    setResultado(novo);
  }, []);

  useEffect(() => {
    return () => {
      if (urlAtualRef.current) {
        URL.revokeObjectURL(urlAtualRef.current);
        urlAtualRef.current = null;
      }
    };
  }, []);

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
        'O formato antigo ".xls" não é suportado. Abra a planilha no Excel e salve como ".xlsx".',
      );
      return;
    }
    if (extensao !== ".xlsx" && extensao !== ".csv") {
      setErroArquivo(
        "Formato não suportado. Envie um arquivo Excel (.xlsx) ou CSV (.csv).",
      );
      return;
    }

    setErroArquivo(null);
    setErroProcesso(null);
    aplicarResultado(null);
    setArquivo(arquivoNovo);
  }

  function removerArquivo() {
    if (processando) return;
    setArquivo(null);
    setErroArquivo(null);
    setErroProcesso(null);
    aplicarResultado(null);
  }

  function aoArrastarSobre(evento: ReactDragEvent<HTMLDivElement>) {
    evento.preventDefault();
    if (!processando) setArrastando(true);
  }

  function aoSairDoArraste(evento: ReactDragEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
      setArrastando(false);
    }
  }

  function aoSoltar(evento: ReactDragEvent<HTMLDivElement>) {
    evento.preventDefault();
    setArrastando(false);
    const solto = evento.dataTransfer.files?.[0];
    if (solto) aceitarArquivo(solto);
  }

  function abrirSeletor() {
    if (!processando) inputRef.current?.click();
  }

  function aoTeclarNaZona(evento: ReactKeyboardEvent<HTMLDivElement>) {
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      abrirSeletor();
    }
  }

  async function processar() {
    if (!arquivo || processando) return;

    setProcessando(true);
    setErroProcesso(null);
    aplicarResultado(null);

    // Deixa o navegador pintar o estado de carregamento antes do processamento.
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    try {
      const validacao = await lerEValidarPlanilha(arquivo, tipo);

      if (validacao.produtos.length === 0) {
        const detalhe =
          validacao.erros.length > 0
            ? ` ${validacao.erros.length} linha(s) apresentaram problema — confira se a planilha segue o modelo.`
            : "";
        setErroProcesso(
          `Nenhum produto válido foi encontrado na planilha.${detalhe}`,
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
        totalLinhas: validacao.totalLinhas,
        avisos,
        qtdArquivos: totalArquivos,
        zipTamanho: blob.size,
        zipUrl,
        nomeZip: NOME_ZIP,
      });
    } catch (erro) {
      setErroProcesso(
        erro instanceof Error
          ? erro.message
          : "Não foi possível processar a planilha.",
      );
    } finally {
      setProcessando(false);
    }
  }

  const previa = resultado
    ? resultado.produtos.slice(0, MAX_PREVIEW)
    : [];

  return (
    <div className="anim-fade-up">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted shadow-card">
            <span className="h-1.5 w-1.5 rounded-full bg-brand ring-4 ring-brand/30" />
            Ferramenta 01
          </div>
          <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight sm:text-6xl">
            Gerador de{" "}
            <span className="relative inline-block">
              Arquivos
              <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-brand" />
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            Envie a planilha de estoque, valide os dados e baixe um ZIP com uma
            pasta por produto — cada uma com{" "}
            <strong className="font-semibold text-ink">descricao.txt</strong>,{" "}
            <strong className="font-semibold text-ink">grupo.txt</strong> e{" "}
            <strong className="font-semibold text-ink">dados.txt</strong>.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-xs font-medium text-muted shadow-card sm:flex">
          <ShieldCheck className="h-4 w-4 text-ok" />
          Processamento local
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        {/* PASSO 01 — CONFIGURAÇÃO */}
        <Card className="overflow-hidden">
          <CardHeader
            numero="01"
            titulo="Configure o lote"
            descricao="Escolha o tipo de produto e envie a planilha."
          />

          <div className="space-y-6 p-5 sm:p-6">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                Tipo de produto
              </p>
              <div
                role="radiogroup"
                aria-label="Tipo de produto"
                className="grid grid-cols-3 gap-2"
              >
                {TIPOS.map(({ value, label, Icone }) => {
                  const ativo = tipo === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={ativo}
                      disabled={processando}
                      onClick={() => selecionarTipo(value)}
                      className={cn(
                        "group flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-60",
                        ativo
                          ? "border-ink bg-ink text-white shadow-[0_12px_24px_-14px_rgba(13,13,12,0.8)]"
                          : "border-line bg-surface text-muted hover:border-ink/30 hover:bg-white hover:text-ink",
                      )}
                    >
                      <Icone
                        className={cn(
                          "h-5 w-5 transition-colors",
                          ativo
                            ? "text-brand"
                            : "text-muted-2 group-hover:text-ink",
                        )}
                      />
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-2" />
                {DESCRICAO_TIPO[tipo]}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="input-planilha"
                  className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted"
                >
                  Planilha de produtos
                </label>
                <span className="text-[11px] font-medium text-muted-2">
                  .xlsx ou .csv
                </span>
              </div>

              <input
                ref={inputRef}
                id="input-planilha"
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                onChange={(evento) => {
                  aceitarArquivo(evento.target.files?.[0]);
                  evento.target.value = "";
                }}
              />

              {arquivo ? (
                <div className="anim-pop flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand/30 text-ink">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {arquivo.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatarTamanhoArquivo(arquivo.size)} · pronto para
                      processar
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={abrirSeletor}
                    disabled={processando}
                    title="Trocar arquivo"
                    aria-label="Trocar arquivo"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={removerArquivo}
                    disabled={processando}
                    title="Remover arquivo"
                    aria-label="Remover arquivo"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Escolher planilha de produtos"
                  onClick={abrirSeletor}
                  onKeyDown={aoTeclarNaZona}
                  onDragOver={aoArrastarSobre}
                  onDragLeave={aoSairDoArraste}
                  onDrop={aoSoltar}
                  className={cn(
                    "group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-ink",
                    arrastando
                      ? "border-ink bg-brand/25"
                      : "border-line-strong bg-surface hover:border-ink/40 hover:bg-brand/10",
                  )}
                >
                  <div
                    className={cn(
                      "mb-3 flex h-12 w-12 items-center justify-center rounded-xl transition-all group-hover:-translate-y-0.5",
                      arrastando
                        ? "bg-ink text-brand"
                        : "bg-white text-ink shadow-sm",
                    )}
                  >
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold">
                    {arrastando
                      ? "Solte a planilha aqui"
                      : "Arraste a planilha ou clique para escolher"}
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
                    Excel (.xlsx) ou CSV. A primeira linha deve conter os
                    cabeçalhos.
                  </p>
                </div>
              )}

              {erroArquivo ? (
                <p
                  role="alert"
                  className="mt-2.5 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium leading-relaxed text-danger"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {erroArquivo}
                </p>
              ) : null}
            </div>

            <details className="group rounded-xl border border-line bg-surface/60 px-4 py-3 text-xs text-muted">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink">
                Ver colunas aceitas na planilha
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {COLUNAS_ACEITAS.map((coluna) => (
                  <code
                    key={coluna}
                    className="rounded-md border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-muted"
                  >
                    {coluna}
                  </code>
                ))}
              </div>
              <p className="mt-2.5 leading-relaxed">
                Apenas <strong className="text-ink">FABRICANTE</strong> e{" "}
                <strong className="text-ink">MODELO</strong> são obrigatórias.
                As demais são opcionais e preenchidas automaticamente quando
                possível (medidas e furação são extraídas do modelo da roda).
              </p>
            </details>

            <div>
              <Button
                size="lg"
                className="w-full"
                onClick={processar}
                disabled={!arquivo || processando}
              >
                {processando ? (
                  <>
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    Processando planilha…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Processar e gerar arquivos
                  </>
                )}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-2">
                <Lock className="h-3 w-3" />
                Nada é enviado para a internet.
              </p>
            </div>
          </div>
        </Card>

        {/* PASSO 02 — RESULTADO */}
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <CardHeader
            numero="02"
            titulo="Resultado"
            descricao={
              resultado
                ? "Confira os dados e baixe o pacote."
                : "Os anúncios gerados aparecerão aqui."
            }
            acao={
              resultado ? (
                <Badge variant="ok">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Pronto
                </Badge>
              ) : (
                <Badge variant="outline">
                  <Clock className="h-3.5 w-3.5" />
                  Aguardando
                </Badge>
              )
            }
          />

          <div className="flex flex-1 flex-col p-5 sm:p-6">
            {erroProcesso ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Não foi possível processar a planilha
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                    {erroProcesso}
                  </p>
                </div>
              </div>
            ) : null}

            {!resultado ? (
              <div className="bg-dots flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
                <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-ink text-brand shadow-card">
                  <PackageOpen className="h-9 w-9" />
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-ink shadow-brand">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                  Tudo pronto para começar
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                  Escolha o tipo de produto, envie a planilha e clique em{" "}
                  <span className="font-semibold text-ink">Processar</span>. Em
                  segundos os anúncios estarão prontos para baixar.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-muted">
                  {["descricao.txt", "grupo.txt", "dados.txt"].map((nome) => (
                    <span
                      key={nome}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-muted-2" />
                      {nome}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="anim-fade-up relative overflow-hidden rounded-2xl bg-ink p-5 text-white sm:p-6">
                  <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand/15 blur-2xl" />
                  <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-ink">
                        <Check className="h-6 w-6" strokeWidth={3} />
                      </div>
                      <div>
                        <p className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide">
                          {resultado.produtos.length}{" "}
                          {resultado.produtos.length === 1
                            ? "produto validado"
                            : "produtos validados"}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-white/60">
                          {resultado.erros.length === 0
                            ? "Todas as linhas foram processadas com sucesso."
                            : `${resultado.erros.length} ${
                                resultado.erros.length === 1
                                  ? "linha foi ignorada"
                                  : "linhas foram ignoradas"
                              } — veja os detalhes abaixo.`}
                        </p>
                      </div>
                    </div>
                    <a
                      href={resultado.zipUrl}
                      download={resultado.nomeZip}
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-ink shadow-brand transition-all hover:bg-brand-strong active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      <Download className="h-4 w-4" />
                      Baixar pacote (.zip)
                    </a>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <Stat
                    icone={<Layers className="h-3.5 w-3.5" />}
                    rotulo="Produtos"
                    valor={String(resultado.produtos.length)}
                  />
                  <Stat
                    icone={<FolderArchive className="h-3.5 w-3.5" />}
                    rotulo="Arquivos"
                    valor={String(resultado.qtdArquivos)}
                  />
                  <Stat
                    icone={<Download className="h-3.5 w-3.5" />}
                    rotulo="Tamanho"
                    valor={formatarTamanhoArquivo(resultado.zipTamanho)}
                  />
                  <Stat
                    icone={<AlertTriangle className="h-3.5 w-3.5" />}
                    rotulo="Ignoradas"
                    valor={String(resultado.erros.length)}
                    destaque={resultado.erros.length > 0}
                  />
                </div>

                {resultado.erros.length > 0 ? (
                  <details className="group mt-4 rounded-xl border border-warn/20 bg-warn-soft px-4 py-3 text-xs text-warn">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {resultado.erros.length}{" "}
                        {resultado.erros.length === 1
                          ? "linha ignorada"
                          : "linhas ignoradas"}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <ul className="scroll-slim mt-2 max-h-36 space-y-1 overflow-y-auto pr-1 leading-relaxed">
                      {resultado.erros.map((erro) => (
                        <li key={erro.linha}>
                          <span className="font-semibold">
                            Linha {erro.linha}:
                          </span>{" "}
                          {erro.mensagem}
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}

                {resultado.avisos.length > 0 ? (
                  <div className="mt-4 rounded-xl border border-warn/20 bg-warn-soft px-4 py-3 text-xs leading-relaxed text-warn">
                    <p className="flex items-center gap-2 font-semibold">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Alguns textos não puderam ser gerados
                    </p>
                    <ul className="mt-1 list-inside list-disc space-y-0.5">
                      {resultado.avisos.map((aviso, indice) => (
                        <li key={indice}>{aviso}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="mt-6">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-bold uppercase leading-none tracking-wide">
                        Pré-visualização
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">
                        {resultado.produtos.length > MAX_PREVIEW
                          ? `Mostrando os primeiros ${MAX_PREVIEW} de ${resultado.produtos.length} produtos — todos vão para o ZIP.`
                          : "Confira os dados normalizados antes de baixar."}
                      </p>
                    </div>
                    <Badge variant="neutral">
                      {resultado.produtos.length}{" "}
                      {resultado.produtos.length === 1 ? "item" : "itens"}
                    </Badge>
                  </div>

                  <div className="scroll-slim overflow-x-auto rounded-xl border border-line">
                    <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-surface text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                          <th className="px-3 py-2.5 text-center">#</th>
                          <th className="px-3 py-2.5">Fabricante</th>
                          <th className="px-3 py-2.5">Modelo</th>
                          <th className="px-3 py-2.5">SKU</th>
                          <th className="px-3 py-2.5 text-center">Qtd</th>
                          {tipo === "roda" ? (
                            <>
                              <th className="px-3 py-2.5">Aro</th>
                              <th className="px-3 py-2.5">Tala</th>
                              <th className="px-3 py-2.5">Furação</th>
                              <th className="px-3 py-2.5">ET</th>
                            </>
                          ) : (
                            <th className="px-3 py-2.5">Diâmetro</th>
                          )}
                          <th className="px-3 py-2.5">Acabamento</th>
                          <th className="px-3 py-2.5 text-right">OLX / Face</th>
                          <th className="px-3 py-2.5 text-right">
                            Mercado Livre
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {previa.map((produto, indice) => (
                          <tr
                            key={`${indice}-${produto.sku}`}
                            className="bg-white transition-colors hover:bg-brand/[0.08]"
                          >
                            <td className="px-3 py-2.5 text-center text-xs font-semibold text-muted-2">
                              {indice + 1}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 font-medium">
                              {produto.fabricante || "—"}
                            </td>
                            <td className="px-3 py-2.5 font-semibold">
                              {produto.modelo || "—"}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted">
                              {produto.sku || "—"}
                            </td>
                            <td className="px-3 py-2.5 text-center tabular-nums">
                              {produto.qtd}
                            </td>
                            {tipo === "roda" ? (
                              (() => {
                                const valores = valoresRoda(produto);
                                return (
                                  <>
                                    <td className="whitespace-nowrap px-3 py-2.5">
                                      {valores.aro}
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-2.5">
                                      {valores.tala}
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-2.5">
                                      {valores.furacao}
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-2.5">
                                      {produto.offset || "?"}
                                    </td>
                                  </>
                                );
                              })()
                            ) : (
                              <td className="whitespace-nowrap px-3 py-2.5">
                                {produto.diametro || "—"}
                              </td>
                            )}
                            <td className="whitespace-nowrap px-3 py-2.5 text-muted">
                              {produto.acabamento || "—"}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">
                              {formatarMoeda(produto.precoAvista)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">
                              {formatarMoeda(produto.precoMl)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-muted-2">
                    O ZIP contém uma pasta numerada por produto, na mesma ordem
                    da pré-visualização.
                  </p>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
