// CALOR — variantes por temperatura ambiente (25, 40, 60, 100 °C)
// keys: [t, simpático, parassimpático, FC, T interna (°C), FR (irpm), sudorese (0–100), fluxo cutâneo (L/min)]
import { LEVEL } from './anatomy.js';

const up = (from, to = 1.56) => ['cord', from, to];
const down = (to, from = 1.56) => ['cord', from, to];
const cardiac = (s) => [['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.T2), ['n', 'cadeiaSimpatica' + s, 0.2, 0.27], ['n', 'cardiacoSimp' + s, 0, 1]];
const visceral = (s) => [['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.T6), ['n', 'cadeiaSimpatica' + s, 0.4, 0.45], ['n', 'esplancnico' + s, 0, 1]];

// Etapas 1–2: receptores periféricos e profundos → SNC → hipotálamo
function afferent(k = 1) {
  return [
    { at: 0, dur: 1.6 * k, kind: 'aff', route: [['n', 'medianoL', 0.6, 0], ['n', 'plexoBraquialL', 1, 0]], label: 'Termorreceptores de calor da pele (canais TRPV3, TRPV4 e TRPM2; fibras C) → nervos periféricos → medula' },
    { at: 0, dur: 1.6 * k, kind: 'aff', route: [['n', 'medianoR', 0.6, 0], ['n', 'plexoBraquialR', 1, 0]] },
    { at: 0.1, dur: 1.8 * k, kind: 'aff', route: [['n', 'safenoL', 0.6, 0], ['n', 'femoralL', 1, 0]] },
    { at: 0.1, dur: 1.8 * k, kind: 'aff', route: [['n', 'safenoR', 0.6, 0], ['n', 'femoralR', 1, 0]] },
    { at: 0.2, dur: 1.2 * k, kind: 'aff', route: [['n', 'intercostal6L', 1, 0]] },
    { at: 0.2, dur: 1.2 * k, kind: 'aff', route: [['n', 'intercostal6R', 1, 0]] },
    { at: 0.6 * k, dur: 1.5 * k, kind: 'aff', route: [['n', 'vagoR', 1, 0]], label: 'Termorreceptores profundos (vísceras e grandes vasos) → aferências viscerais' },
    { at: 1.7 * k, dur: 1.3 * k, kind: 'cns', route: [up(LEVEL.C6), ['c', 'medulla'], ['c', 'preoptic']], label: 'Vias ascendentes (espinotalâmica / parabraquial) → área pré-óptica do hipotálamo' },
    { at: 1.9 * k, dur: 1.4 * k, kind: 'cns', route: [up(LEVEL.L2), ['c', 'medulla'], ['c', 'preoptic']] },
  ];
}
// Etapas 3–5: hipotálamo → vias simpáticas → sudorese e vasodilatação cutânea
function efferent(t0, k = 1, labels = true) {
  const L = (x) => (labels ? x : undefined);
  const out = (route, at, dur, label) => ({ at, dur: dur * k, kind: 'simp', route, label });
  return [
    { at: t0, dur: 1.1 * k, kind: 'cns', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'medulla']], label: L('Hipotálamo pré-óptico → hipotálamo dorsomedial → bulbo: comando de perda de calor') },
    out([['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialL', 0, 1], ['n', 'medianoL', 0, 1]], t0 + 1.1, 2.2, L('Vias simpáticas colinérgicas → glândulas sudoríparas (sudorese) e vasodilatação cutânea ativa')),
    out([['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialR', 0, 1], ['n', 'medianoR', 0, 1]], t0 + 1.15, 2.2),
    out([['c', 'medulla'], down(LEVEL.T6), ['n', 'intercostal6L', 0, 1]], t0 + 1.2, 1.8),
    out([['c', 'medulla'], down(LEVEL.T6), ['n', 'intercostal6R', 0, 1]], t0 + 1.25, 1.8),
    out([['c', 'medulla'], down(LEVEL.T9), ['n', 'intercostal9L', 0, 1]], t0 + 1.3, 1.9),
    out([['c', 'medulla'], down(LEVEL.T9), ['n', 'intercostal9R', 0, 1]], t0 + 1.35, 1.9),
    out([['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralL', 0, 1], ['n', 'safenoL', 0, 1]], t0 + 1.4, 2.5),
    out([['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralR', 0, 1], ['n', 'safenoR', 0, 1]], t0 + 1.45, 2.5),
  ];
}
// Etapa 6: coração e circulação
function heart(t0, k = 1, labels = true) {
  return [
    { at: t0, dur: 1.4 * k, kind: 'simp', route: cardiac('L'), label: labels ? 'Nervos cardíacos simpáticos (T1 a T4) + redução do tônus vagal → ↑ FC e ↑ débito cardíaco' : undefined },
    { at: t0 + 0.1, dur: 1.4 * k, kind: 'simp', route: cardiac('R') },
  ];
}
function viscera(t0, k = 1, label) {
  return [
    { at: t0, dur: 1.5 * k, kind: 'simp', route: visceral('L'), label },
    { at: t0 + 0.1, dur: 1.5 * k, kind: 'simp', route: visceral('R') },
  ];
}
const waves = (times, k) => times.flatMap((t) => [...efferent(t, k, false), ...heart(t + 2.2, k, false)]);

const ORG = (rins, gi, musc, snc) => ({ rins, gi, musc, snc });
const N = [0, 'Normal'];

export const HEAT = {
  25: {
    temp: 25, nome: 'Calor · 25 °C', curto: 'Conforto', local: 'Ambiente a 25 °C, repouso',
    resumo: 'Ambiente confortável para uma pessoa vestida em repouso: o corpo se autorregula sem acionar mecanismos especiais.',
    base: 'A 25 °C, uma pessoa vestida e em repouso mantém a temperatura interna com pequenos ajustes do tônus vasomotor da pele. Não há ativação exclusiva do simpático nem do parassimpático: a atividade autonômica basal continua. A FC não precisa aumentar e a sudorese em repouso tende a ser baixa. Sem roupa, a faixa de neutralidade térmica é mais alta (cerca de 28 a 32 °C).',
    aura: 0, flush: 0,
    keys: [[0, 34, 62, 70, 36.8, 14, 6, 0.3], [6, 34, 62, 70, 36.8, 14, 6, 0.35], [58, 34, 62, 70, 36.8, 14, 6, 0.35]],
    steps: [...afferent(), { at: 3.3, dur: 1.2, kind: 'cns', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'preoptic']], label: 'Hipotálamo: temperatura dentro da faixa regulada, mantém apenas a regulação basal' }],
    events: [[0, 'Estímulo térmico: 25 °C'], [3.2, 'Integração hipotalâmica'], [8, 'Sem alteração autonômica']],
    status: [[0, 'Termorregulação eficiente', 0]],
    organs: [[0, ORG(N, N, N, N)]],
    phases: [
      [0, 'Temperatura ambiente de 25 °C', 'Termorreceptores da pele e dos tecidos profundos enviam continuamente informações térmicas ao sistema nervoso central. Isso acontece o tempo todo, não só no calor.', 'Tônus simpático basal.', 'Tônus vagal de repouso.'],
      [1.8, 'Integração no hipotálamo', 'A área pré-óptica do hipotálamo compara essas informações com o ponto de ajuste (~37 °C). A temperatura está dentro da faixa que o organismo controla sem esforço.', 'Atividade basal.', 'Atividade basal.'],
      [3.4, 'Nada muda', 'Nenhum mecanismo de perda de calor precisa ser acionado: a FC não muda, a sudorese em repouso permanece baixa, a circulação da pele segue ajustada às trocas de calor e a temperatura corporal fica estável.', 'Sem ativação por causa da temperatura; atividade autonômica basal.', 'Sem ativação exclusiva; atividade basal mantida.'],
    ],
  },
  40: {
    temp: 40, nome: 'Calor · 40 °C', curto: 'Calor', local: 'Ambiente a 40 °C, repouso',
    resumo: 'Ar mais quente que a pele: o corpo passa a ganhar calor e aciona vasodilatação cutânea e sudorese, com aumento discreto da FC.',
    base: 'No estresse térmico passivo, aumentos de poucos décimos de grau na temperatura interna já iniciam vasodilatação cutânea e sudorese, comandadas por fibras simpáticas colinérgicas (a vasodilatação ativa depende de cotransmissores, como óxido nítrico e VIP). O débito cardíaco sobe principalmente pela FC; o controle barorreflexo da FC é preservado (o parassimpático não é "desligado"). Quando o ar está mais quente que a pele, a evaporação do suor é a principal via de perda de calor.',
    timeNote: 'Escala temporal comprimida: os 60 s representam uma exposição de dezenas de minutos.',
    aura: 0.4, flush: 0.55,
    keys: [[0, 34, 62, 70, 36.8, 14, 6, 0.3], [3, 36, 60, 71, 36.8, 14, 10, 0.5], [8, 46, 54, 76, 36.95, 15, 30, 1.3], [18, 54, 48, 82, 37.2, 16, 45, 2.4], [32, 58, 45, 88, 37.45, 18, 55, 3.2], [45, 59, 45, 90, 37.55, 18, 58, 3.4], [58, 59, 45, 90, 37.6, 18, 58, 3.4]],
    steps: [...afferent(), ...efferent(3.3), ...heart(6.6), ...waves([20, 36], 1)],
    events: [[0, 'Estímulo térmico: 40 °C'], [3.3, 'Ativação simpática termorreguladora'], [5, 'Sudorese / vasodilatação'], [12, 'Aumento discreto da FC']],
    status: [[0, 'Termorregulação ativa', 0], [6, 'Compensado, dissipação eficiente', 1]],
    organs: [[0, ORG(N, N, N, N)], [14, ORG([0, 'Normal'], [1, 'Perfusão levemente reduzida'], N, N)]],
    phases: [
      [0, '1 · Aumento da temperatura ambiental', 'O ar a 40 °C está mais quente que a pele (cerca de 33 a 35 °C): o corpo passa a ganhar calor do ambiente.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [0.6, '2 · Termorreceptores detectam', 'Termorreceptores da pele e dos tecidos profundos detectam o aquecimento e enviam informações sensoriais à medula e ao encéfalo.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [1.8, '3 · Hipotálamo ajusta a resposta', 'A área pré-óptica do hipotálamo integra as informações e define a necessidade de dissipar calor.', 'Início da ativação termorreguladora.', 'Leve redução do tônus vagal.'],
      [3.3, '4 · Vias simpáticas ativadas', 'O comando sai do hipotálamo, passa pelo bulbo e chega aos neurônios pré-ganglionares da medula torácica. Daí segue pelo tronco simpático até os nervos periféricos.', 'Ativação simpática termorreguladora.', 'Tônus vagal reduzido, mas presente.'],
      [4.5, '5 · Sudorese e vasodilatação cutânea', 'Fibras simpáticas colinérgicas estimulam as glândulas sudoríparas e participam da vasodilatação da pele. A pele fica avermelhada e úmida; a evaporação do suor retira calor.', 'Ativação sudomotora e vasodilatadora.', 'Parassimpático preservado.'],
      [6.6, '6 · Coração e circulação se adaptam', 'A vasodilatação cutânea redistribui o sangue e eleva a demanda cardiovascular: a FC aumenta um pouco e a respiração acelera levemente. A temperatura interna sobe pouco e se estabiliza enquanto a dissipação for suficiente.', 'Ativação moderada e estável.', 'Retirada vagal parcial → ↑ FC discreto.'],
    ],
  },
  60: {
    temp: 60, nome: 'Calor · 60 °C', curto: 'Extremo', local: 'Ambiente a 60 °C, exposição contínua',
    resumo: 'A carga térmica começa a exceder a capacidade de compensação: sudorese intensa, taquicardia e risco progressivo de hipertermia.',
    base: 'No calor intenso o fluxo sanguíneo da pele pode subir de cerca de 0,3 para 7 a 8 L/min e o débito cardíaco quase dobrar, sobretudo pela FC. Para isso, o simpático contrai os leitos renal e esplâncnico, reduzindo a perfusão dos rins e do trato gastrointestinal. A sudorese intensa causa perda de água e eletrólitos (desidratação, fadiga e cãibras). As respostas simpáticas predominam, mas a atividade parassimpática não é totalmente desligada.',
    timeNote: 'Escala temporal comprimida: os 60 s representam uma exposição contínua prolongada.',
    aura: 0.65, flush: 0.9,
    keys: [[0, 34, 62, 70, 36.8, 14, 6, 0.3], [3, 40, 56, 74, 36.85, 15, 15, 0.7], [8, 58, 46, 86, 37.1, 17, 45, 2.2], [18, 70, 38, 104, 37.7, 21, 75, 4.8], [30, 78, 32, 120, 38.4, 24, 90, 6.6], [44, 82, 30, 132, 39.1, 27, 95, 7.5], [58, 84, 29, 140, 39.6, 29, 96, 7.6]],
    steps: [...afferent(), ...efferent(3.0), ...heart(6.0), ...viscera(7.5, 1, 'Vasoconstrição simpática renal e esplâncnica → sangue desviado para a pele'), ...waves([16, 28, 40, 50], 0.9)],
    events: [[0, 'Estímulo térmico: 60 °C'], [3.0, 'Ativação simpática termorreguladora'], [7.5, 'Vasoconstrição renal / intestinal'], [18, 'Taquicardia'], [38, 'T interna > 39 °C']],
    status: [[0, 'Compensação ativa', 1], [20, 'Sobrecarga térmica', 2], [36, 'Compensação insuficiente, risco de hipertermia', 2]],
    organs: [
      [0, ORG(N, N, N, N)],
      [10, ORG([1, 'Fluxo renal reduzido'], [1, 'Perfusão reduzida'], N, N)],
      [22, ORG([1, 'Fluxo renal reduzido'], [2, 'Hipoperfusão gastrointestinal'], [1, 'Fadiga'], N)],
      [30, ORG([2, 'Desidratação → risco de lesão renal'], [2, 'Hipoperfusão gastrointestinal'], [2, 'Fadiga e cãibras (perda de eletrólitos)'], [1, 'Tontura, cefaleia'])],
    ],
    phases: [
      [0, '1 · Calor ambiental intenso', 'A 60 °C o ganho de calor do ambiente é intenso e contínuo.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [0.6, '2 · Termorreceptores em alta frequência', 'Termorreceptores cutâneos e profundos disparam intensamente e informam medula, tronco encefálico e hipotálamo.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [1.8, '3 · Hipotálamo em máxima exigência', 'A área pré-óptica aciona todos os mecanismos de perda de calor disponíveis.', 'Ativação crescente.', 'Redução do tônus vagal.'],
      [3.0, '4 e 5 · Simpático: sudorese e vasodilatação', 'Sudorese intensa e vasodilatação cutânea acentuada. O fluxo de sangue para a pele pode chegar a 7 a 8 L/min, mais da metade do débito cardíaco.', 'Ativação simpática alta.', 'Retirada vagal importante, sem desligamento total.'],
      [7.5, '6 · Redistribuição do sangue', 'O simpático contrai os vasos dos rins e do trato gastrointestinal para desviar sangue à pele: caem a perfusão renal e a digestiva.', 'Vasoconstrição visceral + vasodilatação cutânea.', 'Vago reduzido.'],
      [18, 'Taquicardia e taquipneia', 'A FC aumenta consideravelmente e a respiração acelera. A sudorese intensa causa perda importante de água e sais.', 'Ativação simpática intensa.', 'Vago reduzido, ainda presente.'],
      [34, 'Limite da compensação', 'A sudorese já não dá conta da carga térmica e a temperatura interna continua subindo (risco de hipertermia). A desidratação ameaça os rins, a perfusão intestinal cai e os músculos entram em fadiga, com risco de cãibras.', 'Ativação simpática próxima do máximo.', 'Atividade vagal baixa.'],
    ],
  },
  100: {
    temp: 100, nome: 'Calor · 100 °C', curto: 'Morte', local: 'Ambiente a 100 °C, comprometimento sistêmico',
    resumo: 'Comprometimento sistêmico: a entrada de calor supera qualquer capacidade de dissipação. Hipertermia grave, falência de órgãos e MORTE.',
    base: 'A insolação é definida por temperatura interna acima de 40 °C com disfunção do sistema nervoso central. Acima de cerca de 42 °C há morte celular direta; inflamação sistêmica, coagulopatia, lesão renal aguda e isquemia intestinal (com passagem de endotoxinas) levam à falência de múltiplos órgãos. O desfecho simulado considera exposição contínua, sem possibilidade de resfriamento. Em sauna seca, exposições curtas (10 a 20 min) a 80 a 100 °C são toleradas por pessoas saudáveis; o risco está na permanência prolongada.',
    timeNote: 'Escala temporal comprimida: os 60 s representam uma exposição contínua prolongada.',
    aura: 0.95, flush: 1,
    keys: [[0, 34, 62, 70, 36.8, 14, 6, 0.3], [2, 48, 48, 82, 36.9, 16, 30, 1.5], [6, 70, 34, 104, 37.4, 20, 70, 4.5], [13, 84, 26, 130, 38.4, 26, 92, 7.0], [22, 90, 22, 152, 39.7, 32, 98, 7.8], [30, 92, 20, 166, 40.8, 36, 100, 7.8], [38, 94, 18, 172, 41.7, 38, 100, 7.0], [44, 95, 17, 150, 42.3, 30, 85, 5.0], [48, 90, 14, 118, 42.7, 18, 60, 3.0], [52, 40, 6, 0, 43.0, 4, 25, 0.8], [56, 0, 0, 0, 43.1, 0, 10, 0.2], [58, 0, 0, 0, 43.1, 0, 5, 0.1]],
    steps: [...afferent(0.8), ...efferent(2.4, 0.8), ...heart(4.6, 0.8), ...viscera(5.0, 0.8, 'Vasoconstrição renal e esplâncnica intensa → isquemia de rins e intestino'), ...waves([10, 17, 24, 31], 0.75),
      { at: 36, dur: 1.6, kind: 'slow', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'medulla']], label: 'Disfunção do SNC, a termorregulação central entra em falência' }],
    events: [[0, 'Estímulo térmico: 100 °C'], [2.4, 'Ativação simpática máxima'], [13, 'Taquicardia intensa'], [29, 'Hipertermia > 40 °C'], [40, 'Arritmias / colapso'], [51, 'Parada cardíaca / morte']],
    rhythm: [[0, 'sinus'], [40, 'irregular'], [46, 'vf'], [51, 'asystole']],
    status: [[0, 'Sobrecarga térmica extrema', 2], [29, 'Hipertermia grave, insolação (> 40 °C)', 3], [40, 'Colapso circulatório', 3], [51, 'MORTE, falência multissistêmica', 4]],
    organs: [
      [0, ORG(N, N, N, N)],
      [6, ORG([1, 'Fluxo renal reduzido'], [1, 'Perfusão reduzida'], N, N)],
      [14, ORG([2, 'Desidratação intensa'], [2, 'Hipoperfusão importante'], [2, 'Fadiga intensa, cãibras'], [1, 'Tontura, confusão'])],
      [28, ORG([3, 'Lesão renal aguda'], [3, 'Lesão gastrointestinal aguda (isquemia)'], [3, 'Rabdomiólise'], [3, 'Disfunção do SNC (delírio → coma)'])],
      [51, ORG([4, 'Falência'], [4, 'Falência'], [4, 'Falência'], [4, 'Morte encefálica / parada'])],
    ],
    phases: [
      [0, '1 · Calor extremo', 'A 100 °C a entrada de calor é muito maior que a capacidade de dissipação do organismo.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [0.5, '2 · Termorreceptores no máximo', 'Termorreceptores cutâneos e profundos disparam no limite e informam continuamente o sistema nervoso central.', 'Ativação imediata.', 'Retirada vagal.'],
      [1.4, '3 · Hipotálamo sobrecarregado', 'Os mecanismos termorreguladores são intensamente exigidos, mas podem não conseguir compensar a entrada de calor.', 'Ativação crescente.', 'Retirada vagal.'],
      [2.4, '4 e 5 · Resposta simpática máxima', 'Sudorese máxima e vasodilatação cutânea extrema. Simpático e parassimpático continuam com atividades distintas, mas há forte resposta cardiovascular ao estresse térmico.', 'Ativação máxima: sudorese, vasodilatação cutânea, ↑ FC.', 'Atividade vagal muito reduzida.'],
      [5, '6 · Redistribuição extrema', 'Vasoconstrição renal e esplâncnica intensa; a desidratação avança rapidamente.', 'Ativação máxima.', 'Vago mínimo.'],
      [13, 'Taquicardia intensa', 'A FC dispara; a sudorese, mesmo intensa, não garante resfriamento suficiente.', 'Ativação máxima.', 'Vago mínimo.'],
      [29, 'Hipertermia grave (insolação)', 'Temperatura interna acima de 40 °C: disfunção do sistema nervoso central, lesão celular direta e inflamação sistêmica. Lesão renal aguda e lesão gastrointestinal aguda por isquemia.', 'Ativação extrema e desorganizada.', 'Vago mínimo.'],
      [40, 'Colapso circulatório', 'O coração não consegue mais sustentar a circulação: surgem arritmias e a pressão arterial cai.', 'Resposta autonômica em falência.', 'Atividade residual.'],
      [51, 'MORTE', 'Comprometimento sistêmico: falência de múltiplos órgãos e parada cardíaca. A hipertermia grave compromete os órgãos de forma irreversível, levando à morte.', 'Ausente.', 'Ausente.'],
    ],
  },
};
export const HEAT_TEMPS = [25, 40, 60, 100];
// resposta mais rápida: comprime a linha do tempo
const K = 0.6;
for (const v of Object.values(HEAT)) {
  const tt = (arr) => arr.map(([t, ...r]) => [+(t * K).toFixed(2), ...r]);
  v.keys = tt(v.keys); v.events = tt(v.events); v.phases = tt(v.phases); v.status = tt(v.status); v.organs = tt(v.organs);
  if (v.rhythm) v.rhythm = tt(v.rhythm);
  v.steps = v.steps.map((st) => ({ ...st, at: st.at * K, dur: st.dur * 0.75 }));
  v.total = 38; v.stimAt = 0.6;
}
