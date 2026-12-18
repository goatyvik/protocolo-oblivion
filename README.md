# PROTOCOLO: OBLIVION — Ficha de personagem

Site estático (HTML + CSS + JS puro, sem build). As fichas ficam salvas no `localStorage` do navegador de cada jogador.

## Publicar no GitHub Pages
1. Crie um repositório e envie **todo o conteúdo desta pasta** para a raiz (incluindo `.nojekyll`).
2. Em *Settings → Pages*, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. Acesse `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Uso
- **☰** (barra superior): lista de fichas — abrir, criar, duplicar, exportar, excluir, importar.
- **Modo de edição / jogo**: edição libera estrutura (atributos, treino, bônus, PV/SAN máximos, descrição, editar/excluir cards).
- **Atributos**: digite o resultado do d12 direto no quadrado (modo de edição).
- **Perícias**: toque na linha para rolar (dado de treino + atributo + bônus). No modo de edição, toque no dado para trocar o treino (d4/d8/d10/d12).
- **Ícone de dado** (topo): rolador livre · **relógio**: histórico · **engrenagem**: backup/importar/regras.
- Instalável como app (PWA) e funciona offline após o primeiro acesso.

## Ajustar regras
Constantes (limites, perícias, descrições, tipos de arma) ficam no topo de `js/app.js`.

## Fontes
`optima.ttf` e `optima-bold.ttf` têm os glifos acentuados trocados; por isso só são usados para ASCII e os acentos vêm de `optima-unicode.ttf` (ver `css/style.css`). Optima é uma fonte comercial: confirme que sua licença permite redistribuí-la num site público.
