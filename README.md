# Guidon Organizer

<p align="center">
  <img src="assets/logo_guidom.png" alt="Logo Guidon" width="180">
</p>

<p align="center">
  <strong>Automação de anúncios e organização de produtos para a Guidon – Rodas Antigas.</strong>
</p>

<p align="center">
  <a href="https://guidonappv2.netlify.app/"><strong>🚀 Acessar a nova interface web (v2)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://guidon.streamlit.app/">Acessar versão Streamlit (v1)</a>
</p>

## Sobre o projeto

O Guidon Organizer é uma aplicação criada para transformar dados de estoque em materiais prontos para publicação em marketplaces e redes sociais.

A solução recebe uma planilha de produtos, valida e normaliza os dados, identifica informações técnicas e gera automaticamente uma estrutura organizada de pastas com descrições comerciais e dados do anúncio.

O projeto nasceu de uma necessidade operacional real da Guidon – Rodas Antigas e evoluiu de um script local para uma aplicação web acessível pelo navegador.

## Aplicação online

### Nova interface web (v2) — recomendada

A nova interface está publicada no Netlify, com processamento 100% no navegador (sem upload e sem servidor Python):

**[Abrir o Gerador de descrições (v2)](https://guidonappv2.netlify.app/)**

- gera apenas `descricao.txt` e `grupo.txt` por produto (sem `dados.txt`);
- usa o título completo da planilha na 1ª linha do `grupo.txt`;
- Calotão usa os mesmos textos de Calota;
- campos e templates normalizados;
- montagem de imagens 2×2;
- opção de escolher onde salvar o ZIP/JPG (Chrome/Edge).

### Versão Streamlit (v1)

A versão anterior continua publicada em Streamlit e pode ser utilizada diretamente pelo navegador:

**[Abrir o Gerador Guidon (v1)](https://guidon.streamlit.app/)**

O usuário pode:

- enviar uma planilha de produtos;
- selecionar o tipo de item;
- validar e visualizar os registros processados;
- gerar descrições comerciais automaticamente;
- baixar todos os anúncios em um arquivo ZIP;
- criar montagens quadradas a partir de uma ou duas imagens.

O site permite que a equipe utilize a automação sem instalar Python, configurar ambiente ou executar comandos no terminal.

## Resultado gerado

Para cada produto, o sistema organiza os arquivos em uma pasta própria:

```text
ANUNCIOS_GERADOS/
└── 1_VOLKSWAGEN_GOL/
    ├── descricao.txt
    ├── grupo.txt
    └── dados.txt
```

Os arquivos gerados atendem diferentes canais de venda:

- `descricao.txt`: descrição completa com características técnicas, informações comerciais e perguntas frequentes;
- `grupo.txt`: versão resumida para divulgação em grupos de WhatsApp e Facebook;
- `dados.txt`: resumo estruturado para conferência do produto;
- imagem de referência: utilizada quando aplicável no processamento local.

## Destaques técnicos

### Validação e normalização de dados

Os registros da planilha são convertidos em modelos Pydantic. Durante o processamento, o sistema trata campos vazios, normaliza quantidades, converte preços brasileiros e padroniza informações de fabricantes e medidas.

Isso reduz erros manuais e evita que pequenas diferenças de preenchimento interrompam o processamento de toda a planilha.

### Extração de informações técnicas

Para produtos do tipo roda, expressões regulares identificam medidas diretamente na descrição, como:

```text
16x6,5
5x100
5x114,3
```

A aplicação utiliza essas informações para preencher automaticamente aro, tala e furação nos textos dos anúncios.

### Templates editáveis

As descrições comerciais ficam separadas da lógica de programação em arquivos de texto na pasta `templates/`. Isso permite alterar linguagem, perguntas frequentes, argumentos de venda e informações institucionais sem modificar o código principal.

### Processamento resiliente

Os produtos são processados individualmente. Quando uma linha apresenta erro de validação, o sistema informa o problema e continua com os demais registros, evitando perder todo o lote por causa de um único item.

### Interface web e CLI

O mesmo projeto oferece duas experiências:

- **Streamlit:** interface web para uso simples por qualquer pessoa da equipe;
- **CLI:** processamento local para automações, lotes maiores e rotinas que precisam acessar diretamente as pastas do computador.

## Montagem de imagens

O módulo de imagens cria uma composição quadrada 2×2 para facilitar a preparação de fotos de anúncios:

- com uma imagem, repete a foto nos quatro quadrantes;
- com duas imagens, organiza as fotos em uma grade;
- preserva as dimensões originais quando as imagens possuem o mesmo tamanho;
- exporta o resultado em JPEG.

Essa funcionalidade também está disponível na aba **Montagem de Imagens** da aplicação web.

## Arquitetura

```text
Interface Streamlit / CLI
            │
            ▼
        Loader
            │
            ▼
   Modelos Pydantic
            │
      ┌─────┴─────┐
      ▼           ▼
ContentBuilder  ImageManager
      │           │
      ▼           ▼
  Templates    Assets
      │
      ▼
Arquivos de anúncio e ZIP
```

A estrutura foi organizada por responsabilidades:

```text
.
├── app.py                         # Aplicação Streamlit
├── main.py                        # Interface de linha de comando
├── assets/                        # Logo e imagens de referência
├── templates/                     # Templates dos anúncios
├── src/guidon/
│   ├── core/
│   │   ├── constants.py           # Constantes do domínio
│   │   └── models.py              # Modelos e validações Pydantic
│   └── services/
│       ├── content_builder.py     # Geração dos textos
│       ├── file_manager.py        # Criação das pastas
│       ├── image_manager.py       # Organização das imagens
│       └── loader.py              # Leitura de CSV e Excel
├── utils/image_gen.py             # Montagem de imagens
└── verify_fixes.py                # Verificações do domínio
```

## Tecnologias utilizadas

- **Python 3.13+**;
- **Streamlit** para a aplicação web;
- **Pandas** para leitura e tratamento de dados;
- **Pydantic** para modelagem e validação;
- **OpenPyXL** para planilhas Excel;
- **Pillow** para processamento de imagens;
- **Typer** e **Rich** para experiências de linha de comando;
- **Regex** para extração de medidas técnicas;
- **uv** para gerenciamento e reprodutibilidade do ambiente.

## Formato da planilha

A entrada pode ser um arquivo CSV ou Excel com os seguintes campos:

```text
DATA
FABRICANTE
MODELO
SKU
QTD
ACABAMENTO
MATERIAL
OLX | FACE
ML
CONCORRÊNCIA
ET
ARO
TALA
DIÂMETRO
```

Os campos principais são reutilizados nos modelos e templates para gerar os textos de cada anúncio.

## Como executar localmente

### Com `uv`

```bash
uv sync
uv run streamlit run app.py
```

### Com `pip`

```bash
python -m venv .venv
source .venv/bin/activate       # Linux/macOS
# .venv\Scripts\activate       # Windows PowerShell

pip install -r requirements.txt
streamlit run app.py
```

Para executar a versão de linha de comando:

```bash
python main.py
```

A CLI solicita o caminho da planilha, o tipo de produto e a pasta de saída. Quando a pasta não é informada, utiliza `ANUNCIOS_GERADOS/` no diretório atual.

## Templates de anúncios

Os templates ficam em `templates/` e utilizam placeholders no formato `{campo}`. Entre os campos disponíveis estão:

```text
{fabricante}
{modelo}
{aro}
{tala}
{furacao}
{offset}
{diametro}
{acabamento}
{material}
{sku}
{preco_ml}
{preco_avista}
```

Essa separação facilita a manutenção do conteúdo comercial e permite adaptar a comunicação para diferentes canais de venda.

## Verificação rápida

Para verificar a sintaxe dos módulos Python:

```bash
python -m compileall -q .
```

Para executar as verificações do domínio:

```bash
python verify_fixes.py
```

## Contexto de negócio

O projeto automatiza uma etapa repetitiva do processo de vendas: transformar dados operacionais do estoque em conteúdo padronizado para publicação.

Além de reduzir trabalho manual, a solução cria uma estrutura previsível de arquivos, facilita a conferência dos anúncios e torna o processo acessível para pessoas que não precisam conhecer programação.

<p align="center">
  <strong>Da planilha de estoque ao anúncio pronto para publicação.</strong>
</p>

