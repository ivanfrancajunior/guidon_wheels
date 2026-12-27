import { AlertTriangle, Download, ImagePlus, LoaderCircle, RefreshCw, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EXTENSOES_IMAGEM } from "@/lib/constants";
import { extensaoDe, formatarTamanhoArquivo } from "@/lib/format";
import { ErroMontagem, gerarMontagemJpeg } from "@/lib/montagem";
import { podeEscolherOndeSalvar, salvarArquivo } from "@/lib/salvarArquivo";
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
  blob: Blob;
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

interface SlotImagemProps {
  numero: 1 | 2;
  imagem: ImagemSelecionada | null;
  desabilitado: boolean;
  onArquivo: (arquivo: File) => void;
  onRemover: () => void;
}

function SlotImagem({
  numero,
  imagem,
  desabilitado,
  onArquivo,
  onRemover,
}: SlotImagemProps) {
  const [arrastando, setArrastando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function abrirSeletor() {
    if (!desabilitado) inputRef.current?.click();
  }

  function aoArrastarSobre(evento: ReactDragEvent<HTMLButtonElement>) {
    evento.preventDefault();
    if (!desabilitado) setArrastando(true);
  }

  function aoSairDoArraste(evento: ReactDragEvent<HTMLButtonElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
      setArrastando(false);
    }
  }

  function aoSoltar(evento: ReactDragEvent<HTMLButtonElement>) {
    evento.preventDefault();
    setArrastando(false);
    if (desabilitado) return;
    const solta = evento.dataTransfer.files?.[0];
    if (solta) onArquivo(solta);
  }

  return (
    <div className="min-w-0">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          if (arquivo) onArquivo(arquivo);
          evento.target.value = "";
        }}
      />

      {imagem ? (
        <div>
          <div className="relative overflow-hidden rounded-lg border border-line bg-paper">
            <div className="flex aspect-square items-center justify-center p-2">
              <img
                src={imagem.url}
                alt={`Pré-visualização da imagem ${numero}: ${imagem.arquivo.name}`}
                className="max-h-full max-w-full rounded-md object-contain"
              />
            </div>
            <div className="absolute right-2 top-2 flex gap-1.5">
              <button
                type="button"
                onClick={abrirSeletor}
                disabled={desabilitado}
                title={`Trocar imagem ${numero}`}
                aria-label={`Trocar imagem ${numero}`}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors duration-150 hover:bg-paper disabled:pointer-events-none disabled:opacity-50"
              >
                <RefreshCw
                  className="h-3.5 w-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={onRemover}
                disabled={desabilitado}
                title={`Remover imagem ${numero}`}
                aria-label={`Remover imagem ${numero}`}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors duration-150 hover:bg-paper disabled:pointer-events-none disabled:opacity-50"
              >
                <X
                  className="h-3.5 w-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
          <p className="mt-2 break-words text-[13px] font-medium leading-snug text-ink">
            {imagem.arquivo.name}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-muted">
            {imagem.largura} × {imagem.altura} px
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={abrirSeletor}
          onDragOver={aoArrastarSobre}
          onDragLeave={aoSairDoArraste}
          onDrop={aoSoltar}
          disabled={desabilitado}
          aria-label={`Escolher imagem ${numero}${numero === 2 ? " (opcional)" : ""}`}
          className={cn(
            "flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-center transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60",
            arrastando
              ? "border-ink bg-brand-soft"
              : "border-line-strong bg-paper/40 hover:border-ink hover:bg-brand-soft/40",
          )}
        >
          <ImagePlus
            className="h-5 w-5 text-muted"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="text-[13px] font-medium leading-snug text-ink">
            {arrastando ? "Solte a imagem aqui" : `Imagem ${numero}`}
            {numero === 2 && !arrastando ? (
              <span className="font-normal text-muted"> (opcional)</span>
            ) : null}
          </span>
          <span className="text-xs text-muted">Escolher ou arrastar</span>
        </button>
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
  const [salvando, setSalvando] = useState(false);
  const [mensagemSalvo, setMensagemSalvo] = useState<string | null>(null);
  const [podeEscolher, setPodeEscolher] = useState(false);

  const imagensRef = useRef(imagens);
  const resultadoUrlRef = useRef<string | null>(null);
  const erroRef = useRef<HTMLDivElement>(null);
  const avisoDimensoesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (erro) erroRef.current?.focus();
  }, [erro]);

  useEffect(() => {
    setPodeEscolher(podeEscolherOndeSalvar());
  }, []);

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
    setMensagemSalvo(null);
  }, []);

  useEffect(() => {
    return () => {
      imagensRef.current.forEach((imagem) => {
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
      setErro("Envie uma imagem JPG, PNG ou WEBP.");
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

      const proximas = [
        ...imagensRef.current,
      ] as [ImagemSelecionada | null, ImagemSelecionada | null];
      proximas[slot] = { arquivo, url, elemento, largura, altura };
      aplicarImagens(proximas);
      limparResultado();
    } catch {
      URL.revokeObjectURL(url);
      setErro(
        "Não foi possível ler esta imagem. Salve-a novamente como JPG ou PNG e tente outra vez.",
      );
    }
  }

  function removerImagem(slot: 0 | 1) {
    if (gerando) return;
    const atual = imagensRef.current[slot];
    if (atual) URL.revokeObjectURL(atual.url);

    const proximas = [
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
    if (gerando) return;

    if (selecionadas.length === 0) {
      setErro("Selecione ao menos uma imagem para gerar a montagem.");
      return;
    }

    if (dimensoesDiferentes) {
      setErro(null);
      avisoDimensoesRef.current?.focus();
      return;
    }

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
        blob: montagem.blob,
        nomeArquivo: montagem.nomeArquivo,
        largura: montagem.largura,
        altura: montagem.altura,
        larguraOriginal: montagem.larguraOriginal,
        alturaOriginal: montagem.alturaOriginal,
        tamanho: montagem.blob.size,
      });
      setMensagemSalvo(null);
    } catch (erroGeracao) {
      setErro(
        erroGeracao instanceof ErroMontagem
          ? erroGeracao.message
          : "Não foi possível gerar a montagem. Recarregue a página e tente novamente.",
      );
    } finally {
      setGerando(false);
    }
  }

  async function salvarMontagem() {
    if (!resultado || salvando) return;

    setSalvando(true);
    try {
      const salvamento = await salvarArquivo(
        resultado.blob,
        resultado.nomeArquivo,
        resultado.url,
        { descricao: "Imagem JPG", mime: "image/jpeg", extensao: ".jpg" },
      );
      if (salvamento.status === "salvo") {
        setMensagemSalvo(`JPG salvo como ${salvamento.nome}.`);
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

  const statusAnuncio = gerando
    ? "Gerando a montagem."
    : dimensoesDiferentes
      ? "As duas imagens precisam ter o mesmo tamanho para gerar a montagem."
      : resultado
        ? `Montagem pronta: ${resultado.nomeArquivo}. Download disponível.`
        : "";

  return (
    <div>
      <p role="status" aria-live="polite" className="sr-only">
        {statusAnuncio}
      </p>

      <header className="mb-6">
        <h1 className="text-balance text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">
          Montagem de imagens
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-pretty text-[15px] leading-relaxed text-muted">
          Monte uma composição 2×2 a partir de uma ou duas fotos. O JPG gerado
          tem o dobro do tamanho original, sem cortes nem redimensionamento.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold leading-tight text-ink">
            Imagens
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Envie uma ou duas fotos (JPG, PNG ou WEBP). A segunda é opcional;
            com duas, ambas precisam ter o mesmo tamanho.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <SlotImagem
              numero={1}
              imagem={imagem1}
              desabilitado={gerando}
              onArquivo={(arquivo) => void receberArquivo(arquivo, 0)}
              onRemover={() => removerImagem(0)}
            />
            <SlotImagem
              numero={2}
              imagem={imagem2}
              desabilitado={gerando}
              onArquivo={(arquivo) => void receberArquivo(arquivo, 1)}
              onRemover={() => removerImagem(1)}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted">
            Com duas imagens, a 1 fica à esquerda e a 2 à direita, repetidas nas
            duas linhas. Nada é redimensionado nem cortado.
          </p>

          {dimensoesDiferentes && imagem1 && imagem2 ? (
            <div
              ref={avisoDimensoesRef}
              tabIndex={-1}
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2.5 text-[13px] leading-relaxed text-warn"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p>
                <span className="font-medium">
                  As duas imagens precisam ter o mesmo tamanho.
                </span>{" "}
                Imagem 1: {imagem1.largura} × {imagem1.altura} px; imagem 2:{" "}
                {imagem2.largura} × {imagem2.altura} px. Troque uma delas ou use
                apenas uma foto.
              </p>
            </div>
          ) : null}

          {erro ? (
            <div
              ref={erroRef}
              tabIndex={-1}
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2.5 text-[13px] leading-relaxed text-danger"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <p>{erro}</p>
            </div>
          ) : null}

          <Button
            size="lg"
            variant={resultado ? "outline" : "primary"}
            className="mt-5 w-full"
            onClick={() => void gerar()}
            disabled={gerando}
          >
            {gerando ? (
              <>
                <LoaderCircle
                  className="h-4 w-4 animate-spin"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                Gerando montagem…
              </>
            ) : (
              "Gerar montagem 2×2"
            )}
          </Button>
        </Card>

        <section aria-labelledby="previa-titulo" className="min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                id="previa-titulo"
                className="text-lg font-semibold leading-tight text-ink"
              >
                Prévia
              </h2>
              {!resultado ? (
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  A montagem gerada aparece aqui antes do download.
                </p>
              ) : null}
            </div>
            {resultado ? (
              <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:items-end">
                <Button
                  size="lg"
                  onClick={() => void salvarMontagem()}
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
                  {podeEscolher ? "Salvar JPG como…" : "Baixar JPG"}
                </Button>
                <p
                  role="status"
                  aria-live="polite"
                  className="min-h-4 text-xs leading-4 text-muted sm:text-right"
                >
                  {mensagemSalvo ?? ""}
                </p>
              </div>
            ) : null}
          </div>

          {gerando && !resultado ? (
            <div className="mt-4 flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface/60 px-6 py-10 text-center">
              <LoaderCircle
                className="h-5 w-5 animate-spin text-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p className="text-sm text-muted">Gerando a montagem…</p>
            </div>
          ) : !resultado ? (
            <div className="mt-4 flex min-h-[320px] items-center justify-center rounded-xl border border-line bg-surface/60 px-6 py-10 text-center">
              <p className="max-w-[38ch] text-sm leading-relaxed text-muted">
                Envie as imagens e clique em Gerar montagem 2×2. A prévia e o
                download aparecem aqui.
              </p>
            </div>
          ) : (
            <div className="anim-enter mt-4">
              <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <h3 className="text-base font-semibold text-ink">
                  Montagem pronta
                </h3>
                <p className="break-all font-mono text-xs text-muted">
                  {resultado.nomeArquivo}
                </p>
              </div>

              <div className="flex items-center justify-center rounded-xl border border-line bg-surface p-4 sm:p-6">
                <img
                  src={resultado.url}
                  alt={`Montagem 2×2: ${resultado.nomeArquivo}`}
                  className="max-h-[440px] w-auto max-w-full rounded-md border border-line"
                />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-muted">Original</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-ink">
                    {resultado.larguraOriginal} × {resultado.alturaOriginal} px
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Final</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-ink">
                    {resultado.largura} × {resultado.altura} px
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Formato</dt>
                  <dd className="mt-0.5 font-medium text-ink">JPEG · 95%</dd>
                </div>
                <div>
                  <dt className="text-muted">Tamanho</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-ink">
                    {formatarTamanhoArquivo(resultado.tamanho)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
