# PROTOCOLO: OBLIVION — Ficha de personagem

Site estático (HTML + CSS + JS puro, sem build). As fichas ficam salvas no `localStorage` do navegador de cada jogador.

## Publicar no GitHub Pages
1. Crie um repositório e envie **todo o conteúdo desta pasta** para a raiz (incluindo `.nojekyll`).
2. Em *Settings → Pages*, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. Acesse `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Uso
- **☰** (barra superior): lista de fichas — abrir, criar (**Personagem** ou **Ameaça**), duplicar, exportar, excluir, importar.
- **Ficha de ameaça**: Registro de Ameaça com seções 01 Identificação, 02 Atributos, 03 Barra de vida, 04 Perícias, 05 Habilidades, 06 Equipamentos e 07 Registros da Oblivius Veritas (4ª aba, ícone de olho). O nº da ameaça é automático e editável no modo de edição.
- **PV** não tem limite máximo (toque no número para digitar).
- **Modo de edição / jogo**: edição libera estrutura (atributos, treino, bônus, PV/SAN máximos, descrição, editar/excluir cards).
- **Atributos**: digite o resultado do d12 direto no quadrado (modo de edição).
- **Perícias**: toque na linha para rolar (dado de treino + atributo + bônus). No modo de edição, toque no dado para trocar o treino (d4/d8/d10/d12).
- **Portrait (OBS)** (última aba): portrait com nome, imagem, PA à esquerda e PV (NÚMERO/17) + SAN ao lado; mudanças aparecem com +/− animado. `portrait.html?id=…&bg=transparent|green|black` é a página limpa para o OBS (janela ou fonte de navegador).
- **Compartilhar por link**: botão de compartilhar na lista de fichas (☰) ou na engrenagem. Quem abrir o link escolhe adicionar a ficha.
- **Ícone de dado** (topo): rolador livre · **relógio**: histórico · **engrenagem**: backup/importar/regras.
- **PC (tela ≥ 900px)**: menu lateral com rótulos, layouts em colunas, tooltips e atalhos de teclado (1–5 seções · E edição · D dados · H histórico · M fichas). No celular a interface é a mesma de sempre.
- Instalável como app (PWA) e funciona offline após o primeiro acesso.

## Ajustar regras
Constantes (limites, perícias, descrições, tipos de arma) ficam no topo de `js/app.js`.

## Fontes
`special-elite.ttf` (Special Elite, licença OFL em `special-elite-LICENSE.txt`) é usada nos rótulos da ficha de ameaça e do portrait.

`optima.ttf` e `optima-bold.ttf` têm os glifos acentuados trocados; por isso só são usados para ASCII e os acentos vêm de `optima-unicode.ttf` (ver `css/style.css`). Optima é uma fonte comercial: confirme que sua licença permite redistribuí-la num site público.
