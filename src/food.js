// COMIDA: ingestão de alimentos e resposta autonômica (fases cefálica, gástrica e intestinal)
// Bases: reflexos vagovagais (aferentes de tensão gástrica → NTS → núcleo motor dorsal do vago → eferentes vagais);
// acomodação gástrica; hormônios de saciedade (CCK, GLP-1, PYY; queda da grelina);
// resposta cardiovascular pós-prandial: aumento do fluxo esplâncnico, aumento da atividade simpática muscular e renal,
// redução do tônus vagal cardíaco e leve aumento da FC (água não altera a atividade simpática).
export const FOOD_MIN_PER_SEC = 1; // 1 s de simulação = 1 min
export const STOMACH_LIMIT = 3000; // mL: acima disso, distensão máxima (capacidade de cerca de 3 a 4 L)

// porções aproximadas (massa ≈ volume no estômago)
export const FOODS = [
  { id: 'maca', em: '🍎', nome: 'Maçã', ml: 180, kcal: 95, carb: 25 },
  { id: 'prato', em: '🍛', nome: 'Arroz e feijão', ml: 250, kcal: 270, carb: 56 },
  { id: 'frango', em: '🍗', nome: 'Frango', ml: 120, kcal: 200, carb: 0 },
  { id: 'burger', em: '🍔', nome: 'Hambúrguer', ml: 220, kcal: 540, carb: 40 },
  { id: 'bolo', em: '🍰', nome: 'Bolo', ml: 100, kcal: 350, carb: 50 },
  { id: 'refri', em: '🥤', nome: 'Refrigerante', ml: 350, kcal: 140, carb: 37, liquid: true },
  { id: 'agua', em: '💧', nome: 'Água', ml: 250, kcal: 0, carb: 0, liquid: true, water: true },
];

// alvos fisiológicos a partir do volume no estômago (mL), da fase cefálica (0–1) e do excesso de glicose (mg/dL)
export function foodTargets(ml, cephalic, gluEx, kcalIn) {
  const fill = Math.min(1, ml / 1500); const over = Math.max(0, (ml - 2000) / 1000);
  const meal = Math.min(1, kcalIn / 800); // água não altera o simpático
  const pns = Math.min(95, 62 + 26 * fill + 8 * cephalic + 4 * Math.min(1, gluEx / 40));
  const sns = Math.min(75, 34 + 10 * Math.max(fill * (kcalIn > 0 ? 1 : 0), meal * 0.8) + 12 * over);
  const hr = 70 + 8 * Math.max(fill * (kcalIn > 0 ? 1 : 0.3), meal * 0.7) + 6 * over;
  return { pns, sns, hr };
}
export function satietyOf(ml) {
  if (ml < 5) return ['Fome', 0];
  if (ml < 400) return ['Comendo', 0];
  if (ml < 900) return ['Saciedade começando', 1];
  if (ml < 1500) return ['Saciado', 1];
  if (ml < 2200) return ['Muito cheio', 2];
  if (ml < STOMACH_LIMIT) return ['Desconforto e náusea', 3];
  return ['No limite', 3];
}

export const FOOD_PHASES = {
  cefalica: ['Fase cefálica: ver e sentir o cheiro', 'A visão e o cheiro da comida chegam ao córtex e ao hipotálamo, que ativam o núcleo motor dorsal do vago no bulbo. O nervo vago estimula a salivação, a secreção de ácido no estômago e uma pequena liberação de insulina pelo pâncreas, antes mesmo de a comida entrar na boca. Essa fase prepara o trato digestório para receber o alimento.', 'Sem mudança importante.', 'Ativação vagal cefálica: saliva, ácido gástrico e insulina.'],
  degluticao: ['Mastigação e deglutição', 'O centro da deglutição no bulbo coordena a passagem do alimento pela faringe e pelo esôfago. A chegada do alimento provoca, por via vagal, o relaxamento receptivo do estômago: a parte superior relaxa para acomodar a comida sem aumentar muito a pressão (acomodação gástrica).', 'Sem mudança importante.', 'Vago: relaxamento receptivo e acomodação gástrica.'],
  gastrica: ['Fase gástrica: reflexos vagovagais', 'O estômago se distende e seus receptores de tensão enviam sinais pelo vago (aferente) ao núcleo do trato solitário, no bulbo. A resposta volta pelo próprio vago (eferente): aumentam a secreção de ácido e de gastrina e as contrações do antro, que trituram o alimento. Quanto maior a distensão, maior a atividade desses reflexos parassimpáticos.', 'Discreta.', 'Alta: reflexos vagovagais, secreção e motilidade.'],
  cardio: ['Resposta cardiovascular pós-prandial', 'A digestão aumenta muito o fluxo de sangue para o estômago e o intestino (circulação esplâncnica). Para manter a pressão arterial, o simpático aumenta a vasoconstrição nos músculos e nos rins, e o tônus vagal sobre o coração diminui um pouco: a FC sobe alguns batimentos. Esse aumento da atividade simpática ocorre com qualquer tipo de alimento, mas não com água pura.', 'Aumento moderado (músculos e rins), mantendo a pressão.', 'Alto no trato digestório; menor sobre o coração.'],
  saciedade: ['Saciedade', 'O intestino libera colecistocinina (CCK), GLP-1 e PYY, e a grelina (hormônio da fome) cai. Esses sinais e a distensão do estômago chegam ao bulbo pelo vago e daí ao hipotálamo, gerando a sensação de saciedade. A CCK também torna os receptores de tensão do estômago mais sensíveis.', 'Moderado.', 'Vago aferente leva os sinais de saciedade ao bulbo.'],
  intestinal: ['Fase intestinal e absorção', 'O estômago esvazia aos poucos para o duodeno. Os açúcares são absorvidos e a glicose no sangue sobe; o pâncreas libera insulina, estimulada pelo vago e pelos hormônios intestinais GLP-1 e GIP (efeito incretina). O pâncreas e a vesícula liberam enzimas e bile, e o reflexo gastrocólico aumenta os movimentos do intestino grosso.', 'Moderado.', 'Alto: secreção pancreática e motilidade intestinal.'],
  excesso: ['Distensão excessiva', 'Com o estômago muito cheio, a distensão ativa receptores de tensão em alto grau: surgem desconforto, sensação de estufamento e náusea. A atividade simpática e a FC sobem mais, e a respiração pode ficar mais curta porque o estômago pressiona o diafragma.', 'Aumentado (desconforto).', 'Ainda alto no trato digestório.'],
  limite: ['Estômago no limite', 'O estômago chegou perto da sua capacidade máxima (cerca de 3 a 4 litros). A distensão extrema desencadeia o reflexo de náusea, coordenado pelo bulbo: não é possível comer mais.', 'Alto.', 'Vago e centro do vômito em alerta.'],
  vazio: ['Esvaziamento gástrico', 'Em algumas horas o estômago se esvazia, a glicose volta ao normal e a atividade autonômica retorna ao repouso. Com o estômago vazio, o complexo motor migratório e a grelina voltam a subir, e a fome reaparece.', 'Volta ao basal.', 'Volta ao basal.'],
};

export function makeFoodScenario() {
  return {
    nome: 'Comida', local: 'Ingestão de alimentos e digestão', interactive: true, food: true, total: 900, stimAt: 0,
    resumo: 'Comer ativa o parassimpático no trato digestório; no coração, o simpático sobe um pouco para manter a pressão.',
    base: 'A digestão tem três fases que se sobrepõem. Na fase cefálica, a visão, o cheiro e o sabor ativam o vago antes de a comida chegar ao estômago. Na fase gástrica, a distensão do estômago ativa reflexos vagovagais (aferentes de tensão, núcleo do trato solitário e núcleo motor dorsal do vago) que aumentam a secreção ácida e a motilidade. Na fase intestinal, nutrientes estimulam CCK, GLP-1 e PYY, que regulam o esvaziamento gástrico, a insulina e a saciedade. O parassimpático predomina no trato digestório ("repouso e digestão"), mas a resposta cardiovascular é diferente: o fluxo esplâncnico aumenta muito e, para manter a pressão, a atividade simpática nos músculos e nos rins sobe, o tônus vagal cardíaco diminui e a FC aumenta alguns batimentos. Água pura não altera a atividade simpática. Em idosos e em pessoas com disautonomia, essa compensação pode falhar e a pressão cai após comer (hipotensão pós-prandial).',
    timeNote: 'Tempo acelerado: 1 s de simulação = 1 min. Porções e calorias aproximadas.',
    keys: [[0, 34, 62, 70]], steps: [], events: [],
    phases: [[0, 'Mesa posta', 'Arraste um alimento até a boca do modelo. A digestão é comandada principalmente pelo parassimpático (nervo vago): quanto mais comida, maior a distensão do estômago e maior a atividade vagal no trato digestório. Acompanhe também o que acontece com a frequência cardíaca e com o simpático.', 'Tônus simpático basal.', 'Tônus vagal de repouso.']],
  };
}
