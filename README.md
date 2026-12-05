# Página de review (presell)

Site estático em HTML, CSS e JavaScript puros, sem dependências e sem etapa de build.

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | A página de review, em inglês |
| `privacy.html`, `terms.html` | Política de privacidade e termos de uso (modelos, linkados no rodapé) |
| `styles.css` | Visual |
| `main.js` | Barra fixa no celular, medição de cliques, espaços de imagem e faixa de "modo rascunho" |
| `assets/` | Imagens oficiais do produto |
| `.nojekyll` | Faz o GitHub Pages servir os arquivos como estão, sem processar com Jekyll |

## Ver no computador

Na pasta do projeto:

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000.

## Prévia no GitHub Pages

Em **Settings → Pages**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`.

A prévia serve só para revisão. A página tem `<meta name="robots" content="noindex">` para não ser indexada nesse endereço. A versão final vai para um domínio próprio, sem esse `noindex`. Os termos do GitHub não permitem usar o Pages como hospedagem de site comercial.

## O que não vai para o repositório

A pasta `_interno/` (briefings, relatórios, guia de edição e material de referência) está no `.gitignore` e fica só no computador.
