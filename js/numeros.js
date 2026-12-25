// Todos os números de sensação do jogo ficam aqui.
// Mexeu aqui, mudou o jogo. Distância em metros, tempo em segundos.
export const N = {
  jogador: {
    alturaOlhos: 1.6,
    raio: 0.38,
    velocidade: 4.7,
    aceleracao: 14,
    sensibilidadeMouse: 0.0023,
    giroNaBorda: 2.6,          // sem trava de mouse: giro com o cursor na borda da tela
    giroNasSetas: 2.4,
    vidaMax: 100,
    vidaPorPeixe: 10,          // cada peixe novo (até 3) aumenta a vela
    peixesQueContam: 3,
    folegoMax: 100,
    folegoVolta: 42,
    folegoEspera: 0.45,
    folgaDepoisDoDano: 0.7,    // tempo sem levar outro golpe
  },
  golpe: {
    custo: 15,
    duracao: 0.44,
    momento: 0.13,             // quando o golpe acerta
    alcance: 2.6,
    abertura: 1.05,            // meio-ângulo, em radianos
    dano: [12, 12, 20],        // sequência de três
    rebateDe: 0.02,
    rebateAte: 0.30,           // janela pra rebater fogo
    rebateAlcance: 3.4,
  },
  desvio: { custo: 22, duracao: 0.32, velocidade: 12.5, invencivel: 0.3 },
  cha: { quantidade: 3, cura: 45, duracao: 1.1, momento: 0.7 },

  toco: {
    nome: 'Toco', vida: 36, raio: 0.5, velocidade: 3.1, dano: 22,
    alcance: 4.4, preparo: 0.8, travaMira: 0.62, golpe: 0.42, salto: 5.6, recupera: 1.3,
    enxerga: 12, abertura: 1.35, escuta: 4.5,
  },
  redoma: {
    nome: 'Redoma', vida: 56, raio: 0.65, velocidade: 2.3, dano: 30,
    alcance: 2.5, preparo: 1.0, travaMira: 0.7, golpe: 0.14, raioGolpe: 1.75, frente: 1.7, recupera: 1.7,
    enxerga: 12, abertura: 1.35, escuta: 4.5,
  },
  lume: {
    nome: 'Lume', vida: 40, raio: 0.45, velocidade: 3.6, dano: 20,
    alcance: 12, longe: 7.5, perto: 4.2, preparo: 0.95, travaMira: 0.9, golpe: 0.12, recupera: 1.4,
    enxerga: 14, abertura: 1.5, escuta: 5,
    fogo: 8.5, fogoVolta: 17, danoVolta: 40,
  },
  reacao: 0.38,                // do "te vi" até começar a agir

  chefe: {
    nome: 'Estearina, a insone', raio: 1.25, vidas: [270, 290],
    velocidade: [2.5, 3.5],
    danoRebatido: 26,
    pausa: [[0.7, 1.3], [0.45, 0.9]],
    varrida: { dano: 30, preparo: 1.0, raio: 5.0, meia: 1.25, recupera: 1.25 },
    salto: { dano: 36, preparo: 1.2, raio: 3.3, recupera: 1.8 },
    tiros: { dano: 20, preparo: 0.85, vezes: [3, 5], intervalo: 0.6, recupera: 1.2, fogo: 9 },
    anel: { dano: 26, preparo: 1.15, velocidade: 8.5, ate: 17, recupera: 1.5 },
    investida: { dano: 30, preparo: 0.95, segundo: 0.6, golpe: 0.5, distancia: 11, largura: 1.5, recupera: 1.5 },
  },
  pesca: { esperaMin: 2.2, esperaMax: 5.5, janela: 1.1 },
};
