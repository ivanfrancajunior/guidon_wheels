# Gerador de descrições — Interface Web (Astro)

**Online:** https://guidonappv2.netlify.app/

Nova interface web do **Guidon Rodas**, em desenvolvimento na branch `dev`.
Substitui o front-end Streamlit por um site **estático** que processa planilhas
e imagens **inteiramente no navegador** — sem servidor Python, sem upload e sem
hibernação.

A versão Streamlit (`app.py`, `main.py`, `src/guidon/` e `templates/` da raiz)
continua intacta no repositório durante a validação. As regras novas desta
interface (listadas abaixo) valem por enquanto **somente para a web**.

## Por que estática?

- **Sempre no ar e de graça:** o build gera HTML/JS/CSS que pode ser publicado
  em CDN (Cloudflare Pages, Netlify, GitHub Pages). Não existe servidor para
  hibernar.
- **Privacidade:** planilhas e imagens não saem do computador do usuário.
- **Base para o futuro:** quando houver cobrança/assinatura, autenticação e
  pagamento entram por fora (Supabase/Stripe, por exemplo), sem refazer a
  interface.

## Stack

- **Astro 7** (saída estática) + **React 19** (islands)
- **Tailwind CSS 4**
- **read-excel-file** para `.xlsx`, **PapaParse** para `.csv`
- **fflate** para gerar o ZIP no navegador
- **Canvas 2D** para a montagem 2×2 (substitui o Pillow)
- **Vitest** para testes pontuais de lógica e regressão

## Rodando localmente

Requisitos: Node.js `>= 22.23.4` (há um `.node-version` com `22`).

```bash
cd web
npm install
npm run dev
```

Acesse `http://localhost:4321` (Gerador de arquivos) e
`http://localhost:4321/imagens/` (Montagem de imagens).

### Scripts

| Comando           | O que faz                                      |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento do Astro           |
| `npm run build`   | Gera o site estático em `web/dist/`            |
| `npm run preview` | Serve o build de `web/dist/` localmente        |
| `npm run check`   | Checagem de tipos e templates Astro            |
| `npm test`        | Testes de lógica e regressão (Vitest)          |

## Regras de geração desta interface

- **Arquivos por produto:** apenas `descricao.txt` e `grupo.txt` — não existe
  mais `dados.txt`.
- **Título do anúncio:** a 1ª linha do `grupo.txt` recebe o título completo da
  planilha (coluna `MODELO`), por exemplo
  `Roda Guidon Jeep Willians 16x5 5x139 Un Fia A`. O `Modelo:` da
  `descricao.txt` e o nome da pasta continuam usando o modelo limpo
  (`Jeep Willians`).
- **Calotão:** usa os mesmos templates e regras da Calota.
- **Normalização:**
  - `acabamento`, `material` e `concorrência`: Title Case, sem espaços extras
    (`"PRETO  FOSCO"` → `"Preto Fosco"`).
  - `fabricante`: apelidos (`VW`/`VOLKS` → `Volkswagen`, `GM`/`CHEVY` →
    `Chevrolet`), Title Case no restante (`fiat`/`FIAT` → `Fiat`); siglas de
    2–3 letras (`BBS`, `MRW`, `BMW`) são preservadas.
  - Modelo/título: apenas trim e colapso de espaços, preservando a caixa
    original do título de marketplace.
  - Textos dos templates normalizados (títulos em caixa alta viraram frase),
    sem alterar o sentido.
- **Onde salvar:** em navegadores compatíveis (Chrome/Edge/Opera/Brave no
  desktop), os botões “Salvar ZIP como…” e “Salvar JPG como…” abrem o diálogo
  nativo do sistema para escolher pasta e nome (File System Access API). Nos
  demais navegadores, o download vai para a pasta padrão.

## Como a lógica foi portada

| Python (Streamlit, legado)                     | TypeScript (novo)                                      |
| ---------------------------------------------- | ------------------------------------------------------ |
| `src/guidon/core/models.py`                    | `src/lib/models.ts`                                    |
| `src/guidon/core/constants.py`                 | `src/lib/constants.ts`                                 |
| `src/guidon/services/loader.py`                | `src/lib/loader.ts`                                    |
| `src/guidon/services/content_builder.py`       | `src/lib/contentBuilder.ts`                            |
| `app.py` (pastas/arquivos/ZIP)                 | `src/lib/arquivos.ts`                                  |
| `utils/image_gen.py`                           | `src/lib/montagem.ts` (Canvas 2D)                      |
| `templates/*.txt` (raiz, legado)               | `web/src/templates/*.txt` (novos, normalizados)        |

Os templates da web ficam em `web/src/templates/` e são importados via `?raw`
por `src/lib/templates.ts`. Os templates da raiz continuam servindo ao
Streamlit/Python até a migração terminar.

## Testes

`npm test` cobre:

- regras de modelo (preços BR/US, quantidades, regex de medidas, fabricante);
- leitura de CSV/XLSX e normalização de campos;
- geração de conteúdo: título completo no grupo, modelo limpo na descrição,
  normalização dos templates, Calotão = Calota;
- pacote ZIP: somente `descricao.txt` e `grupo.txt`, sem `dados.txt`;
- helper de salvamento: seletor nativo, cancelamento, fallback e erro;
- planejamento da montagem 2×2.

Os fixtures de planilha ficam em `web/tests/fixtures/`.

## Performance

Otimizações aplicadas (seguindo as skills de qualidade web / Core Web Vitals):

- **Leitura da planilha e geração do ZIP sob demanda:** `loader` (read-excel-file,
  PapaParse) e `arquivos` (fflate, templates) só são baixados ao clicar em
  “Processar planilha”. O carregamento inicial do gerador caiu de ~124 KB para
  ~19 KB (sem compressão).
- **CSS crítico inline** (`build.inlineStylesheets: "always"`): elimina a
  requisição de folha de estilo que bloqueava a renderização.
- **Preload da fonte Inter latina** (`<link rel="preload" as="font" crossorigin>`):
  o texto principal pinta junto com a fonte, sem troca tardia.
- **Logo otimizado:** cópia 72×72 em `web/src/assets/logo-guidon-72.png`
  (3,5 KB em vez de 5 KB, 1×/2× do tamanho exibido).
- **Caching de produção:** os arquivos em `/_astro/` têm hash no nome e podem
  ser servidos com `Cache-Control: public, max-age=31536000, immutable`
  (Cloudflare Pages/Netlify já fazem isso com compressão Brotli/gzip).

Resultado medido no build de produção (`web/dist`, servido com Brotli/gzip,
Lighthouse 13.9.1, Edge headless, preset mobile):

| Página            | Performance | Acessibilidade | Boas práticas | SEO | LCP   | TBT   | CLS | Peso   |
| ----------------- | ----------- | -------------- | ------------- | --- | ----- | ----- | --- | ------ |
| `/`               | **100**     | 100            | 100           | 100 | 0,7 s | 30 ms | 0   | 139 KB |
| `/imagens/`       | **100**     | 100            | 100           | 100 | 0,7 s | 20 ms | 0   | 135 KB |

> `npm run dev` não é minificado nem comprimido — meça performance sempre no
> build de produção (`npm run build` + host estático com compressão).

## Deploy no Netlify

O repositório já tem um `netlify.toml` na raiz configurado para este projeto:

```toml
[build]
  base = "web"
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "22"
```

Passos:

1. No Netlify, conecte o repositório do GitHub.
2. Deixe **Base directory**, **Build command** e **Publish directory** em branco
   na UI (o `netlify.toml` já define `web`, `npm run build` e `dist`).
3. Aponte o **production branch** para a branch que contém a interface web
   (`dev`, enquanto a migração não vai para a `main`; ou faça o merge quando
   aprovar).
4. Salve. Cada `git push` gera um deploy; branches diferentes viram previews.

O arquivo de configuração fica na raiz, mas o build roda dentro de `web/` e
publica `web/dist`. O app Streamlit/Python da raiz não é alterado.

Sem Git, também é possível publicar direto do computador:

```bash
cd web
npm run build
npx netlify-cli deploy --prod --dir=dist
```

## Deploy no Cloudflare Pages (alternativa recomendada)

1. No painel do Cloudflare Pages, conecte o repositório do GitHub.
2. Configuração de build:
   - **Root directory:** `web`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Variável de ambiente:** `NODE_VERSION=22` (ou `22.23.4+`)
3. Salve. Cada `git push` gera um deploy; branches diferentes viram previews.

Não é necessário configurar Functions, Workers ou banco de dados: o site é
totalmente estático.

### Outras opções de hospedagem estática

- **Netlify:** build `npm run build`, publish `web/dist`, Node 22.
- **Vercel:** build `npm run build`, output `dist`; atenção: o plano Hobby é
  restrito a uso pessoal/não comercial (para testes é permitido).
- **GitHub Pages:** publicar o conteúdo de `web/dist` (repositório público).

## Limitações atuais

- Apenas `.xlsx` e `.csv`; o formato legado `.xls` não é suportado (mensagem
  orienta salvar como `.xlsx`). Apenas a primeira aba do Excel é lida.
- A montagem com 2 imagens exige dimensões idênticas; não há redimensionamento
  nem corte. Com 1 imagem, ela é repetida nos 4 quadrantes.
- Linhas totalmente em branco são ignoradas silenciosamente.
- O diálogo “Salvar como” depende do suporte do navegador à File System Access
  API; Firefox, Safari e mobile usam o download tradicional.
- O app Streamlit/Python ainda não foi atualizado com as novas regras desta
  interface.
