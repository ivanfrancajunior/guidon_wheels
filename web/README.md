# Guidon Organizer — Interface Web (Astro)

Nova interface web do Guidon Organizer, em fase de migração na branch `dev`.
Substitui o front-end Streamlit por um site **estático** que processa planilhas e
imagens **inteiramente no navegador** — sem servidor Python, sem upload e sem
hibernação.

A versão Streamlit (`app.py`, `main.py` e `src/guidon/`) continua intacta no
repositório durante a validação.

## Por que estática?

- **Sempre no ar e de graça:** o build gera HTML/JS/CSS que pode ser publicado
  em CDN (Cloudflare Pages, Netlify, GitHub Pages). Não existe servidor para
  hibernar.
- **Privacidade:** planilhas e imagens não saem do computador do usuário.
- **Visual:** Astro + React + Tailwind, com identidade própria (amarelo/preto
  da marca Guidon).
- **Base para o futuro:** quando houver cobrança/assinatura, autenticação e
  pagamento entram por fora (Supabase/Stripe, por exemplo), sem refazer a
  interface.

## Stack

- **Astro 7** (saída estática) + **React 19** (islands)
- **Tailwind CSS 4** + componentes no estilo shadcn/ui
- **read-excel-file** para `.xlsx`, **PapaParse** para `.csv`
- **fflate** para gerar o ZIP no navegador
- **Canvas 2D** para a montagem 2×2 (substitui o Pillow)
- **Vitest** para testes de lógica e paridade com o Python

## Rodando localmente

Requisitos: Node.js `>= 22.23.4` (há um `.node-version` com `22`).

```bash
cd web
npm install
npm run dev
```

Acesse `http://localhost:4321` (Gerador de Arquivos) e
`http://localhost:4321/imagens/` (Montagem de Imagens).

### Scripts

| Comando           | O que faz                                                        |
| ----------------- | ----------------------------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento do Astro                              |
| `npm run build`   | Gera o site estático em `web/dist/`                               |
| `npm run preview` | Serve o build de `web/dist/` localmente                           |
| `npm run check`   | Checagem de tipos e templates Astro                               |
| `npm test`        | Testes de unidade + paridade com o pipeline Python (Vitest)       |

## Como a lógica foi portada

| Python (original)                              | TypeScript (novo)                                   |
| ---------------------------------------------- | --------------------------------------------------- |
| `src/guidon/core/models.py`                    | `src/lib/models.ts` (validações, preços BRL/US, regex) |
| `src/guidon/core/constants.py`                 | `src/lib/constants.ts`                              |
| `src/guidon/services/loader.py`                | `src/lib/loader.ts` (CSV/Excel → matriz → produtos) |
| `src/guidon/services/content_builder.py`       | `src/lib/contentBuilder.ts`                         |
| `app.py` (`formatar_nome_pasta`, `dados.txt`, ZIP) | `src/lib/arquivos.ts`                           |
| `utils/image_gen.py`                           | `src/lib/montagem.ts` (Canvas 2D)                   |
| `templates/*.txt`                              | Importados direto da raiz via `?raw` (fonte única)  |

Os templates continuam em `templates/` na raiz do repositório. O Vite os inlina
no bundle no momento do build; não há cópia duplicada.

### Teste de paridade com o Python

`web/tests/fixtures/` contém planilhas de exemplo (`rodas.xlsx`, `calotas.xlsx`)
e `expected.json` com o SHA-256 de cada arquivo gerado pelo pipeline Python
original. O teste `src/lib/__tests__/parity.test.ts` confirma que o porte
TypeScript gera exatamente as mesmas pastas, arquivos e conteúdos (normalizando
apenas quebras de linha).

Se você alterar templates ou regras de propósito, regenere `expected.json` a
partir do pipeline Python antes de rodar `npm test`.

## Deploy no Cloudflare Pages (recomendado)

1. No painel do Cloudflare Pages, conecte o repositório do GitHub.
2. Configuração de build:
   - **Root directory:** `web`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Variável de ambiente:** `NODE_VERSION=22` (ou `22.23.4+`)
3. Salve. Cada `git push` gera um deploy; branches diferentes viram previews.

Não é necessário configurar Functions, Workers ou banco de dados: o site é
totalmente estático. Cloudflare Pages serve arquivos estáticos sem hibernar e
sem limite prático de requisições no plano gratuito.

### Outras opções de hospedagem estática

- **Netlify:** build `npm run build`, publish `web/dist`, Node 22.
- **Vercel:** build `npm run build`, output `dist`; atenção: o plano Hobby é
  restrito a uso pessoal/não comercial (para testes é permitido).
- **GitHub Pages:** publicar o conteúdo de `web/dist` (repositório público).

## Limitações atuais (fiéis ao Python)

- Apenas `.xlsx` e `.csv`; o formato legado `.xls` não é suportado (mensagem
  orienta a salvar como `.xlsx`). Apenas a primeira aba do Excel é lida.
- A montagem com 2 imagens exige dimensões idênticas; não há redimensionamento
  nem corte. Com 1 imagem, ela é repetida nos 4 quadrantes.
- `Calotão` gera apenas `dados.txt` (não existem templates de descrição para
  esse tipo no pipeline original).
- Linhas totalmente em branco são ignoradas silenciosamente (o Python as
  reportava como erro no console).

## Próximos passos

- Validar visual e fluxo com a equipe em `npm run dev` / deploy de preview.
- Após aprovação, apontar a documentação principal para a nova interface e
  decidir o momento de aposentar `app.py`/Streamlit.
- Quando a cobrança entrar em pauta: adicionar autenticação (ex.: Supabase) e
  assinatura (ex.: Stripe/Asaas) sem alterar o núcleo de processamento.
