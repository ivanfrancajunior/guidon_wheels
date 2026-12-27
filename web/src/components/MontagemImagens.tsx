import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Image as ImageIcon,
  ImagePlus,
  Images,
  Info,
  Lightbulb,
  LoaderCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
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
import { EXTENSOES_IMAGEM } from "@/lib/constants";
import { extensaoDe, formatarTamanhoArquivo } from "@/lib/format";
import { ErroMontagem, gerarMontagemJpeg } from "@/lib/montagem";
import { cn } from "@/lib/utils";

interface ImagemSelecionada {
  arquivo: File;
  url: string;
  elemento: HTMLImageElement;
  largura: number;
  altura: number;
}

interface ResultadoTela {
  url: string;
  nomeArquivo: string;
  largura: number;
  altura: number;
  larguraOriginal: number;
  alturaOriginal: number;
  tamanho: number;
}

function carregarElementoImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const elemento = new Image();
    elemento.decoding = "async";
    elemento.onload = () => resolve(elemento);
    elemento.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    elemento.src = url;
  });
}

function extensaoImagemValida(nomeArquivo: string): boolean {
  return (EXTENSOES_IMAGEM as readonly string[]).includes(
    extensaoDe(nomeArquivo),
  );
}

function Stat({
  icone,
  rotulo,
  valor,
}: {
  icone: ReactNode;
  rotulo: string;
  valor: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface/70 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
        {icone}
        {rotulo}
      </div>
      <p className="mt-1 truncate font-display text-xl font-bold leading-none tracking-wide">
        {valor}
      </p>
    </div>
  );
}

interface SlotImagemProps {
  numero: 1 | 2;
  imagem: ImagemSelecionada | null;
  obrigatoria: boolean;
  desabilitado: boolean;
  onArquivo: (arquivo: File) => void;
  onRemover: () => void;
}

function SlotImagem({
  numero,
  imagem,
  obrigatoria,
  desabilitado,
  onArquivo,
  onRemover,
}: SlotImagemProps) {
  const [arrastando, setArrastando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function abrirSeletor() {
    if (!desabilitado) inputRef.current?.click();
  }

  function aoArrastarSobre(evento: ReactDragEvent<HTMLDivElement>) {
    evento.preventDefault();
    if (!desabilitado) setArrastando(true);
  }

  function aoSairDoArraste(evento: ReactDragEvent<HTMLDivElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
      setArrastando(false);
    }
  }

  function aoSoltar(evento: ReactDragEvent<HTMLDivElement>) {
    evento.preventDefault();
    setArrastando(false);
    if (desabilitado) return;
    const solta = evento.dataTransfer.files?.[0];
    if (solta) onArquivo(solta);
  }

  function aoTeclar(evento: ReactKeyboardEvent<HTMLDivElement>) {
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      abrirSeletor();
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="sr-only"
        aria-label={`Selecionar imagem ${numero}`}
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          if (arquivo) onArquivo(arquivo);
          evento.target.value = "";
        }}
      />

      {imagem ? (
        <div className="anim-pop overflow-hidden rounded-xl border border-line bg-white shadow-card">
          <div className="bg-checker relative flex aspect-[4/3] items-center justify-center p-2">
            <img
              src={imagem.url}
              alt={`Pré-visualização da imagem ${numero}`}
              className="max-h-full max-w-full rounded-md object-contain shadow-sm"
            />
            <span className="absolute left-2 top-2 rounded-md bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-brand">
              Imagem {numero}
            </span>
            <div className="absolute right-2 top-2 flex gap-1.5">
              <button
                type="button"
                onClick={abrirSeletor}
                disabled={desabilitado}
                title="Trocar imagem"
                aria-label={`Trocar imagem ${numero}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-ink shadow-sm transition-colors hover:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRemover}
                disabled={desabilitado}
                title="Remover imagem"
                aria-label={`Remover imagem ${numero}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 text-ink shadow-sm transition-colors hover:bg-danger hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2.5">
            <p className="min-w-0 truncate text-xs font-semibold text-ink">
              {imagem.arquivo.name}
            </p>
            <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted">
              {imagem.largura} × {imagem.altura} px
            </span>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={desabilitado ? -1 : 0}
          aria-label={`Escolher imagem ${numero}`}
          aria-disabled={desabilitado}
          onClick={abrirSeletor}
          onKeyDown={aoTeclar}
          onDragOver={aoArrastarSobre}
          onDragLeave={aoSairDoArraste}
          onDrop={aoSoltar}
          className={cn(
            "group flex min-h-[212px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-ink",
            desabilitado && "cursor-not-allowed opacity-60",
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
            <ImagePlus className="h-6 w-6" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-display text-lg font-bold uppercase leading-none tracking-wide">
              Imagem {numero}
            </span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                obrigatoria
                  ? "bg-brand text-ink"
                  : "bg-white text-muted ring-1 ring-line",
              )}
            >
              {obrigatoria ? "obrigatória" : "opcional"}
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-muted">
            {arrastando
              ? "Solte a imagem aqui"
              : "Arraste ou clique para escolher"}
          </p>
          <p className="mt-1 text-[11px] text-muted-2">JPG, PNG ou WEBP</p>
        </div>
      )}
    </div>
  );
}

export default function MontagemImagens() {
  const [imagens, setImagens] = useState<
    [ImagemSelecionada | null, ImagemSelecionada | null]
  >([null, null]);
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoTela | null>(null);

  const imagensRef = useRef(imagens);
  const resultadoUrlRef = useRef<string | null>(null);

  const aplicarImagens = useCallback(
    (proximas: [ImagemSelecionada | null, ImagemSelecionada | null]) => {
      imagensRef.current = proximas;
      setImagens(proximas);
    },
    [],
  );

  const limparResultado = useCallback(() => {
    if (resultadoUrlRef.current) {
      URL.revokeObjectURL(resultadoUrlRef.current);
      resultadoUrlRef.current = null;
    }
    setResultado(null);
  }, []);

  useEffect(() => {
    return () => {
      const atuais = imagensRef.current;
      atuais.forEach((imagem) => {
        if (imagem) URL.revokeObjectURL(imagem.url);
      });
      if (resultadoUrlRef.current) {
        URL.revokeObjectURL(resultadoUrlRef.current);
        resultadoUrlRef.current = null;
      }
    };
  }, []);

  async function receberArquivo(arquivo: File, slot: 0 | 1) {
    if (gerando) return;

    if (!extensaoImagemValida(arquivo.name)) {
      setErro("Formato não suportado. Envie uma imagem JPG, PNG ou WEBP.");
      return;
    }

    setErro(null);
    const url = URL.createObjectURL(arquivo);

    try {
      const elemento = await carregarElementoImagem(url);
      const largura = elemento.naturalWidth;
      const altura = elemento.naturalHeight;

      if (largura <= 0 || altura <= 0) {
        throw new Error("Dimensões inválidas.");
      }

      const anterior = imagensRef.current[slot];
      if (anterior) URL.revokeObjectURL(anterior.url);

      const proximas: [
        ImagemSelecionada | null,
        ImagemSelecionada | null,
      ] = [...imagensRef.current] as [
        ImagemSelecionada | null,
        ImagemSelecionada | null,
      ];
      proximas[slot] = { arquivo, url, elemento, largura, altura };
      aplicarImagens(proximas);
      limparResultado();
    } catch {
      URL.revokeObjectURL(url);
      setErro(
        "Não foi possível ler essa imagem. Verifique se o arquivo está íntegro e tente novamente.",
      );
    }
  }

  function removerImagem(slot: 0 | 1) {
    if (gerando) return;
    const atual = imagensRef.current[slot];
    if (atual) URL.revokeObjectURL(atual.url);

    const proximas: [ImagemSelecionada | null, ImagemSelecionada | null] = [
      ...imagensRef.current,
    ] as [ImagemSelecionada | null, ImagemSelecionada | null];
    proximas[slot] = null;
    aplicarImagens(proximas);
    setErro(null);
    limparResultado();
  }

  const [imagem1, imagem2] = imagens;
  const selecionadas = imagens.filter(
    (imagem): imagem is ImagemSelecionada => imagem !== null,
  );

  const dimensoesDiferentes =
    imagem1 !== null &&
    imagem2 !== null &&
    (imagem1.largura !== imagem2.largura ||
      imagem1.altura !== imagem2.altura);

  async function gerar() {
    if (gerando || selecionadas.length === 0 || dimensoesDiferentes) return;

    setGerando(true);
    setErro(null);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    try {
      const montagem = await gerarMontagemJpeg(
        selecionadas.map((imagem) => ({
          nomeArquivo: imagem.arquivo.name,
          fonte: imagem.elemento,
          largura: imagem.largura,
          altura: imagem.altura,
        })),
      );

      if (resultadoUrlRef.current) {
        URL.revokeObjectURL(resultadoUrlRef.current);
      }
      const url = URL.createObjectURL(montagem.blob);
      resultadoUrlRef.current = url;

      setResultado({
        url,
        nomeArquivo: montagem.nomeArquivo,
        largura: montagem.largura,
        altura: montagem.altura,
        larguraOriginal: montagem.larguraOriginal,
        alturaOriginal: montagem.alturaOriginal,
        tamanho: montagem.blob.size,
      });
    } catch (erroGeracao) {
      setErro(
        erroGeracao instanceof ErroMontagem
          ? erroGeracao.message
          : "Não foi possível gerar a montagem. Tente novamente.",
      );
    } finally {
      setGerando(false);
    }
  }

  const celulasMapa =
    selecionadas.length === 0
      ? [null, null, null, null]
      : selecionadas.length === 1
        ? ["A", "A", "A", "A"]
        : ["A", "B", "A", "B"];

  const legendaMapa =
    selecionadas.length === 0
      ? "Envie pelo menos uma imagem para começar."
      : selecionadas.length === 1
        ? "Com 1 imagem, ela é repetida nos 4 quadrantes — formando um quadrado 2×2."
        : "Com 2 imagens, a imagem 1 fica à esquerda e a imagem 2 à direita, nas duas linhas.";

  return (
    <div className="anim-fade-up">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted shadow-card">
            <span className="h-1.5 w-1.5 rounded-full bg-brand ring-4 ring-brand/30" />
            Ferramenta 02
          </div>
          <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight sm:text-6xl">
            Montagem de{" "}
            <span className="relative inline-block">
              Imagens
              <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-brand" />
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            Transforme uma ou duas fotos em uma composição quadrada 2×2 pronta
            para o anúncio — sem cortes, sem redimensionamento e sem sair do
            navegador.
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-xs font-medium text-muted shadow-card sm:flex">
          <ShieldCheck className="h-4 w-4 text-ok" />
          Imagens não saem do seu PC
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* PASSO 01 — IMAGENS */}
        <Card className="overflow-hidden">
          <CardHeader
            numero="01"
            titulo="Selecione as imagens"
            descricao="A primeira é obrigatória; a segunda é opcional."
          />

          <div className="space-y-5 p-5 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <SlotImagem
                numero={1}
                imagem={imagem1}
                obrigatoria
                desabilitado={gerando}
                onArquivo={(arquivo) => void receberArquivo(arquivo, 0)}
                onRemover={() => removerImagem(0)}
              />
              <SlotImagem
                numero={2}
                imagem={imagem2}
                obrigatoria={false}
                desabilitado={gerando}
                onArquivo={(arquivo) => void receberArquivo(arquivo, 1)}
                onRemover={() => removerImagem(1)}
              />
            </div>

            {dimensoesDiferentes && imagem1 && imagem2 ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    As duas imagens precisam ter as mesmas dimensões.
                  </p>
                  <p className="mt-0.5">
                    Imagem 1: {imagem1.largura}×{imagem1.altura} px · Imagem 2:{" "}
                    {imagem2.largura}×{imagem2.altura} px
                  </p>
                </div>
              </div>
            ) : null}

            {erro ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-xs font-medium leading-relaxed text-danger"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {erro}
              </div>
            ) : null}

            <div className="rounded-xl border border-line bg-surface/70 p-4">
              <div className="flex items-center gap-4">
                <div
                  className="grid h-[76px] w-[76px] shrink-0 grid-cols-2 gap-1 rounded-xl border border-line bg-white p-1 shadow-sm"
                  aria-hidden="true"
                >
                  {celulasMapa.map((celula, indice) => (
                    <div
                      key={indice}
                      className={cn(
                        "flex items-center justify-center rounded-md font-display text-sm font-bold leading-none",
                        celula === null
                          ? "border border-dashed border-line-strong bg-surface text-transparent"
                          : celula === "A"
                            ? "bg-brand text-ink"
                            : "bg-ink text-brand",
                      )}
                    >
                      {celula ?? "·"}
                    </div>
                  ))}
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-ink">
                    <Lightbulb className="h-3.5 w-3.5 text-muted-2" />
                    Como a montagem fica
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {legendaMapa}
                  </p>
                </div>
              </div>
              <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                <Info className="mr-1 inline h-3 w-3 -translate-y-px text-muted-2" />
                As imagens não são redimensionadas nem cortadas: a saída tem o
                dobro da largura e da altura originais.
              </p>
            </div>

            <div>
              <Button
                size="lg"
                className="w-full"
                onClick={() => void gerar()}
                disabled={
                  selecionadas.length === 0 || gerando || dimensoesDiferentes
                }
              >
                {gerando ? (
                  <>
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                    Gerando montagem…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Gerar montagem 2×2
                  </>
                )}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-2">
                <Lock className="h-3 w-3" />
                A imagem é gerada direto no seu navegador.
              </p>
            </div>
          </div>
        </Card>

        {/* PASSO 02 — PRÉVIA */}
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <CardHeader
            numero="02"
            titulo="Prévia da montagem"
            descricao={
              resultado
                ? "Sua composição está pronta para baixar."
                : "O resultado aparece aqui."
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
            {gerando && !resultado ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
                <LoaderCircle className="h-8 w-8 animate-spin text-ink" />
                <p className="mt-4 font-display text-2xl font-bold uppercase tracking-wide">
                  Gerando montagem…
                </p>
                <p className="mt-1.5 text-sm text-muted">
                  Organizando as imagens em 2×2.
                </p>
              </div>
            ) : !resultado ? (
              <div className="bg-dots flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center">
                <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-ink text-brand shadow-card">
                  <Images className="h-9 w-9" />
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-ink shadow-brand">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                  Sua montagem aparece aqui
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                  Envie uma ou duas imagens e clique em{" "}
                  <span className="font-semibold text-ink">
                    Gerar montagem 2×2
                  </span>
                  . Você confere o resultado antes de baixar.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-muted">
                  {["JPEG · qualidade 95%", "Sem cortes", "2× o tamanho original"].map(
                    (texto) => (
                      <span
                        key={texto}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1"
                      >
                        <ImageIcon className="h-3.5 w-3.5 text-muted-2" />
                        {texto}
                      </span>
                    ),
                  )}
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
                      <div className="min-w-0">
                        <p className="font-display text-3xl font-extrabold uppercase leading-none tracking-wide">
                          Montagem pronta
                        </p>
                        <p className="mt-2 truncate text-sm text-white/60">
                          {resultado.nomeArquivo}
                        </p>
                      </div>
                    </div>
                    <a
                      href={resultado.url}
                      download={resultado.nomeArquivo}
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-ink shadow-brand transition-all hover:bg-brand-strong active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                    >
                      <Download className="h-4 w-4" />
                      Baixar montagem (.jpg)
                    </a>
                  </div>
                </div>

                <div className="bg-checker mt-4 flex items-center justify-center rounded-xl border border-line p-4 sm:p-6">
                  <img
                    src={resultado.url}
                    alt={`Montagem 2×2 gerada: ${resultado.nomeArquivo}`}
                    className="max-h-[420px] w-auto max-w-full rounded-lg shadow-card"
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <Stat
                    icone={<ImageIcon className="h-3.5 w-3.5" />}
                    rotulo="Dimensão final"
                    valor={`${resultado.largura}×${resultado.altura}`}
                  />
                  <Stat
                    icone={<ImagePlus className="h-3.5 w-3.5" />}
                    rotulo="Original"
                    valor={`${resultado.larguraOriginal}×${resultado.alturaOriginal}`}
                  />
                  <Stat
                    icone={<Sparkles className="h-3.5 w-3.5" />}
                    rotulo="Formato"
                    valor="JPEG · 95%"
                  />
                  <Stat
                    icone={<Download className="h-3.5 w-3.5" />}
                    rotulo="Tamanho"
                    valor={formatarTamanhoArquivo(resultado.tamanho)}
                  />
                </div>

                <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Gostou do resultado? Clique em “Baixar montagem” para salvar o
                  arquivo JPEG no seu computador.
                </p>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
