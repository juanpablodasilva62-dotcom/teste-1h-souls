# Pavio

![Uma ruína de pedra ao entardecer, com uma fogueira acesa e o nome Pavio](capa.jpg)

Um souls-like pequeno e aconchegante, em primeira pessoa, que roda no navegador.
As velas de uma ruína não dormem faz cem anos. Você chega com um apagador de velas e bota todo mundo pra dormir.

## Como abrir

**No tablet ou no computador, pelo GitHub Pages:** em *Settings → Pages*, escolha *Deploy from a branch*, a branch `main` e a pasta `/ (root)`. Depois de um ou dois minutos o jogo abre em
`https://juanpablodasilva62-dotcom.github.io/teste-1h-souls/`

**No computador, sem publicar:** na pasta do projeto, rode `python3 -m http.server 8000` e abra `http://localhost:8000`.
Abrir o `index.html` com dois cliques não funciona: o navegador bloqueia módulos fora de um servidor.

Precisa de **mouse e teclado**. As teclas aparecem na tela na hora em que servem, e a pausa (`P`) mostra as que você já aprendeu, a sensibilidade do mouse, o som e a tela cheia.

## Onde mexer

- `js/numeros.js`: velocidade, vida, dano, tempo de aviso de cada golpe. Mexeu ali, mudou o jogo.
- `DECISOES.md`: o que foi decidido, o que foi cortado e por quê.

Feito com [three.js](https://threejs.org) (licença MIT) e as fontes Grenze e Grenze Gotisch (licença OFL), guardadas aqui dentro. Não depende de nada de fora e, no jogo, nenhuma imagem ou som vem de arquivo: tudo é gerado na hora.
