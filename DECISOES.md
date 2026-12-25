# Decisões

Jogo feito do zero em 1 hora (início 05:42 UTC de 25/12/2026), num repositório que só tinha um README.

## A ideia numa frase

Você chega perto de velas que não conseguem dormir e apaga uma por uma; o que atrapalha é que cada uma só deixa se você entender a regra dela.

## O mundo

- Nome: **Pavio**. Ruína de pedra onde as velas estão acesas faz cem anos. Ninguém morre: elas dormem. Quando você perde, "sua chama apagou" e você acende de novo na fogueira.
- A arma é um apagador de velas de cabo comprido. A vida é uma vela que derrete no canto da tela. A cura é chá.
- Nada de brasileiro nem de folclore, e nenhum nome, personagem ou arte de jogo existente.

## Os inimigos

| Quem | Regra | Como passa |
|---|---|---|
| **Toco** | pula em linha reta | sai pro lado e bate enquanto ele levanta |
| **Redoma** | o vidro protege | espera ela levantar o vidro, sai do círculo e bate |
| **Lume** | foge de perto e cospe fogo | golpeia a bola de fogo e ela volta |
| **Estearina, a insone** (chefona) | junta as três | 1ª fase com vestido de cera, 2ª fase derretida e mais rápida, com onda no chão e investida dupla |

- Todo golpe avisa de quatro jeitos: a chama cresce, a pose muda, o chão marca a área e um som sobe. Se vem de fora da tela, um arco amarelo e o lado do som mostram de onde.
- A marca pintada no chão é exatamente a área que machuca: o aviso e o golpe usam a mesma conta. Um teste mostrou golpe pegando um pouco fora da marca, e isso foi corrigido.
- Enquanto você está dentro da área, o pé da tela esquenta. Serve pra quando a chefona está colada em você e tampa o chão.
- A morte diz quem foi e o que fazer, e a câmera vira pra quem te apagou, com distância pra ele caber na tela.
- No primeiro golpe da partida o tempo freia pra dar pra ler o aviso.
- Inimigo que acertou para ali. Antes ele saía empurrando o jogador uns 4 metros.
- Inimigo pequeno recua quando leva golpe. A chefona não: ela é pesada.
- Eles enxergam pela frente (12 a 14 m), escutam de perto, contornam parede e voltam pra casa se você some.

## O lugar calmo

- Um lago com píer, do outro lado da fogueira. Lança, espera a boia afundar, clica. Nada ataca ali.
- Cinco peixes. Os três primeiros aumentam a vela em 10 de vida cada: é o jeito gentil de deixar o jogo mais fácil sem menu de dificuldade.

## Dificuldade

Calibrada com robôs, não com gente. O robô atento passa sem morrer. O robô lerdo (demora de 0,4 a 0,85 s pra reagir, não vê 1 em cada 3 avisos) sempre chega ao fim, mas morre de 0 a 9 vezes no caminho, quase sempre na chefona; a média das últimas 24 partidas foi 1,5. A chefona tem 630 de vida e um golpe tira de 12 a 20. Quem morre sem ter pescado recebe a dica do lago.

## Controle

- Mouse e teclado. Botão direito fica de fora: no Android ele é "voltar".
- O mouse prende na tela quando o navegador deixa. Se não deixa, entra o modo livre: a câmera segue o cursor e continua girando na borda. As setas também giram. Se o navegador prende o mouse mas não informa o movimento, o jogo larga a trava sozinho e passa pro modo livre.
- No Android o jogo entra em tela cheia no primeiro clique. A trava do mouse é pedida antes, porque a tela cheia gasta o clique.
- Cada tecla só aparece na hora em que serve e some depois de usada.

## Visual

- Critério: fim de tarde, cera e pedra. Luz quente contra sombra lilás, colorido, sem escuridão de "jogo difícil".
- Letra Grenze Gotisch nos títulos e Grenze no texto.
- A luz do sol, as sombras e o clarão das velas são calculados uma vez, na carga, e guardados na malha. Nada de sombra em tempo real: é o que deixa leve pro tablet.
- A resolução cai sozinha se o aparelho não acompanha, e volta se sobra ou se cair não ajudou.
- A imagem `capa.jpg` é uma foto do próprio jogo. Só aparece no README e na prévia do link.

## Som

Tudo sintetizado. Existe uma melodia só, uma cantiga de ninar: lenta e clara no lago, valsa nervosa na chefona, calma de novo quando ela dorme. O som para na pausa e quando a aba vai pro fundo.

## Cortado pra caber em 1 hora

Moeda ou almas, inventário, níveis, bloqueio, corrida, trava de mira, controle por toque, segundo mapa.

## Atraso

A primeira versão jogável saiu com 11 min 41 s; a meta era 10. As outras etapas saíram no prazo.
