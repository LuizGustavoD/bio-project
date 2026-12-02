// FRIO — variantes por temperatura ambiente (25, 0, −5, −15, −60 °C)
// keys: [t, simp, parassimp, FC, T interna, FR, sudorese, fluxo cutâneo (L/min), tremor (0–100)]
import { LEVEL } from './anatomy.js';
const up = (from, to = 1.56) => ['cord', from, to];
const down = (to, from = 1.56) => ['cord', from, to];
const cardiac = (s) => [['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.T2), ['n', 'cadeiaSimpatica' + s, 0.2, 0.27], ['n', 'cardiacoSimp' + s, 0, 1]];

function afferent(k = 1) {
  return [
    { at: 0, dur: 1.4 * k, kind: 'aff', route: [['n', 'medianoL', 0.6, 0], ['n', 'plexoBraquialL', 1, 0]], label: 'Termorreceptores de frio da pele (canais TRPM8, fibras Aδ) → nervos periféricos → medula' },
    { at: 0, dur: 1.4 * k, kind: 'aff', route: [['n', 'medianoR', 0.6, 0], ['n', 'plexoBraquialR', 1, 0]] },
    { at: 0.1, dur: 1.6 * k, kind: 'aff', route: [['n', 'safenoL', 0.6, 0], ['n', 'femoralL', 1, 0]] },
    { at: 0.1, dur: 1.6 * k, kind: 'aff', route: [['n', 'safenoR', 0.6, 0], ['n', 'femoralR', 1, 0]] },
    { at: 0.2, dur: 1.1 * k, kind: 'aff', route: [['n', 'intercostal6L', 1, 0]] },
    { at: 0.2, dur: 1.1 * k, kind: 'aff', route: [['n', 'intercostal6R', 1, 0]] },
    { at: 0.5 * k, dur: 1.3 * k, kind: 'aff', route: [['n', 'vagoR', 1, 0]], label: 'Termorreceptores profundos (vísceras, grandes vasos) e ar frio inspirado → SNC' },
    { at: 1.4 * k, dur: 1.2 * k, kind: 'cns', route: [up(LEVEL.C6), ['c', 'medulla'], ['c', 'preoptic']], label: 'Vias ascendentes → área pré-óptica do hipotálamo: necessidade de conservar e produzir calor' },
    { at: 1.6 * k, dur: 1.3 * k, kind: 'cns', route: [up(LEVEL.L2), ['c', 'medulla'], ['c', 'preoptic']] },
  ];
}
function vasoconstriction(t0, k = 1, labels = true) {
  const o = (route, at, dur, label) => ({ at, dur: dur * k, kind: 'simp', route, label: labels ? label : undefined });
  return [
    { at: t0, dur: 1.0 * k, kind: 'cns', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'medulla']], label: labels ? 'Hipotálamo → bulbo: comando de conservação de calor' : undefined },
    o([['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialL', 0, 1], ['n', 'medianoL', 0, 1]], t0 + 1.0, 2.0, 'Vias simpáticas (noradrenalina) → vasoconstrição cutânea: menos perda de calor; sudorese inibida'),
    o([['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialR', 0, 1], ['n', 'medianoR', 0, 1]], t0 + 1.05, 2.0),
    o([['c', 'medulla'], down(LEVEL.T6), ['n', 'intercostal6L', 0, 1]], t0 + 1.1, 1.6),
    o([['c', 'medulla'], down(LEVEL.T6), ['n', 'intercostal6R', 0, 1]], t0 + 1.15, 1.6),
    o([['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralL', 0, 1], ['n', 'safenoL', 0, 1]], t0 + 1.2, 2.3),
    o([['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralR', 0, 1], ['n', 'safenoR', 0, 1]], t0 + 1.25, 2.3),
  ];
}
function heart(t0, k = 1, label) {
  return [
    { at: t0, dur: 1.3 * k, kind: 'simp', route: cardiac('L'), label },
    { at: t0 + 0.1, dur: 1.3 * k, kind: 'simp', route: cardiac('R') },
  ];
}
function shiver(t0, k = 1, labels = true) {
  const m = (route, at, dur, label) => ({ at, dur: dur * k, kind: 'mot', route, label: labels ? label : undefined });
  return [
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.L5), ['n', 'isquiaticoL', 0, 1], ['n', 'tibialL', 0, 0.45]], t0, 2.2, 'Sistema nervoso somático → motoneurônios → tremor muscular (termogênese por calafrios)'),
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.L5), ['n', 'isquiaticoR', 0, 1], ['n', 'tibialR', 0, 0.45]], t0 + 0.05, 2.2),
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralL', 0, 1]], t0 + 0.1, 1.8),
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.L2), ['n', 'femoralR', 0, 1]], t0 + 0.15, 1.8),
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialL', 0, 1], ['n', 'radialL', 0, 0.6]], t0 + 0.2, 2.0),
    m([['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.C6), ['n', 'plexoBraquialR', 0, 1], ['n', 'radialR', 0, 0.6]], t0 + 0.25, 2.0),
  ];
}
const waves = (times, k, tremor) => times.flatMap((t) => [...vasoconstriction(t, k, false), ...heart(t + 1.8, k), ...(tremor ? shiver(t + 1, k, false) : [])]);
const N = [0, 'Normal'];
const ORG = (pele, rins, musc, snc) => ({ pele, rins, musc, snc });

export const COLD = {
  25: {
    temp: 25, nome: 'Frio · 25 °C', curto: 'Conforto', local: 'Zona de conforto térmico', cold: 0, frost: 0, aura: 0,
    resumo: 'Zona de conforto para uma pessoa vestida em repouso: o corpo se autorregula sem esforço compensatório.',
    base: 'Para uma pessoa vestida e em repouso, 25 °C fica na zona de conforto (sem roupa, a neutralidade térmica é de cerca de 28 a 32 °C). Nessa condição não há ativação exclusiva do simpático nem do parassimpático: a atividade autonômica basal continua em equilíbrio. Não há alteração significativa da FC, a sudorese é ausente ou insignificante em repouso e a temperatura corporal permanece estável.',
    keys: [[0, 34, 62, 70, 36.8, 14, 2, 0.3, 0], [34, 34, 62, 70, 36.8, 14, 2, 0.3, 0]],
    steps: [...afferent(), { at: 3.0, dur: 1.1, kind: 'cns', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'preoptic']], label: 'Hipotálamo: temperatura dentro da zona de conforto, mantém a regulação basal' }],
    events: [[0, 'Estímulo térmico: 25 °C'], [2.9, 'Integração hipotalâmica'], [7, 'Sem alteração autonômica']],
    status: [[0, 'Neutralidade térmica, sem esforço', 0]],
    organs: [[0, ORG([0, 'Normal'], N, N, N)]],
    phases: [
      [0, 'Zona de conforto térmico', 'Termorreceptores da pele e dos tecidos profundos continuam enviando informações térmicas ao SNC, como fazem o tempo todo.', 'Atividade basal.', 'Atividade basal.'],
      [1.4, 'Integração no hipotálamo', 'O hipotálamo compara as informações com o ponto de ajuste (cerca de 37 °C): a temperatura está dentro da zona de conforto.', 'Atividade basal.', 'Atividade basal.'],
      [3.0, 'Nada muda', 'A circulação da pele permanece ajustada à troca térmica neutra, a sudorese é insignificante, a FC não se altera e a temperatura corporal fica estável. O corpo se autorregula sem esforço metabólico compensatório.', 'Sem ativação exclusiva; equilíbrio basal.', 'Sem ativação exclusiva; equilíbrio basal.'],
    ],
  },
  0: {
    temp: 0, nome: 'Frio · 0 °C', curto: 'Frio moderado', local: 'Ponto de congelamento da água, frio moderado', cold: 0.45, frost: 0.35, aura: 0.35,
    resumo: 'Frio moderado: forte vasoconstrição periférica conserva o calor; o núcleo do corpo se mantém estável e as extremidades esfriam.',
    base: 'O resfriamento da pele e do ar inspirado estimula a preservação de calor. A ativação simpática provoca vasoconstrição periférica generalizada, desviando sangue para o núcleo corporal, com leve aumento da resistência vascular, da pressão arterial e da FC. A sudorese é inibida. Mãos, pés e nariz esfriam primeiro; por isso são os mais suscetíveis a lesões pelo frio e à perda de destreza.',
    keys: [[0, 34, 62, 70, 36.8, 14, 2, 0.3, 0], [2, 42, 56, 72, 36.8, 15, 0, 0.22, 0], [7, 56, 49, 75, 36.75, 15, 0, 0.12, 3], [16, 60, 47, 76, 36.7, 15, 0, 0.09, 6], [34, 61, 47, 77, 36.7, 15, 0, 0.08, 8]],
    steps: [...afferent(), ...vasoconstriction(2.6), ...heart(5.0, 1, 'Coração e circulação: ↑ resistência vascular periférica; sangue centralizado; leve ajuste da FC e da PA'), ...waves([18], 1, false)],
    events: [[0, 'Estímulo térmico: 0 °C'], [2.6, 'Ativação simpática'], [3.6, 'Vasoconstrição cutânea'], [8, 'Extremidades frias']],
    status: [[0, 'Conservação de calor', 0], [8, 'Compensado, núcleo estável', 1]],
    organs: [[0, ORG(N, N, N, N)], [6, ORG([1, 'Extremidades frias (mãos, pés, nariz)'], N, N, N)]],
    phases: [
      [0, '1 · Queda da temperatura ambiental', 'O ar a 0 °C resfria a pele e as vias aéreas.', 'Atividade basal.', 'Atividade basal.'],
      [0.5, '2 · Termorreceptores detectam', 'Termorreceptores de frio da pele (TRPM8) e dos tecidos profundos enviam informações sensoriais ao SNC.', 'Atividade basal.', 'Atividade basal.'],
      [1.4, '3 · Hipotálamo ajusta a resposta', 'A área pré-óptica identifica a necessidade de conservar calor.', 'Início da ativação.', 'Leve redução.'],
      [2.6, '4 e 5 · Simpático: vasoconstrição', 'Ativação significativa do simpático: os vasos da pele se contraem para reduzir a perda de calor. A sudorese é totalmente inibida.', 'Ativação significativa → vasoconstrição periférica.', 'Atividade reduzida.'],
      [5.0, '6 · Coração e circulação', 'O sangue é desviado para o núcleo corporal: leve elevação da resistência vascular periférica e ajuste discreto da FC e da PA. O núcleo fica estável; mãos, pés e nariz esfriam.', 'Ativação sustentada.', 'Atividade reduzida, preservada.'],
    ],
  },
  '-5': {
    temp: -5, nome: 'Frio · −5 °C', curto: 'Frio intenso', local: 'Frio intenso', cold: 0.65, frost: 0.6, aura: 0.55,
    resumo: 'A carga de frio excede a conservação basal: além da vasoconstrição, começa o tremor muscular para gerar calor.',
    base: 'Quando a vasoconstrição não basta, o hipotálamo ativa o sistema nervoso somático e surgem os calafrios (termogênese por tremor). O simpático é fortemente ativado: vasoconstrição intensa, aumento da pressão arterial central e da FC. A centralização do volume sanguíneo aumenta a diurese (diurese induzida pelo frio). Hipotermia é definida por temperatura central abaixo de 35 °C; com exposição prolongada e desprotegida, existe risco de queda progressiva.',
    keys: [[0, 34, 62, 70, 36.8, 14, 2, 0.3, 0], [2, 46, 54, 74, 36.8, 15, 0, 0.18, 0], [6, 66, 42, 82, 36.6, 16, 0, 0.08, 25], [14, 74, 38, 88, 36.3, 17, 0, 0.06, 55], [26, 77, 36, 90, 36.0, 18, 0, 0.05, 62], [34, 78, 36, 91, 35.8, 18, 0, 0.05, 64]],
    steps: [...afferent(0.9), ...vasoconstriction(2.3, 0.9), ...heart(4.4, 0.9, 'Simpático cardíaco → ↑ FC, compensando a vasoconstrição intensa e o aumento da PA central'), ...shiver(6.0, 1), ...waves([14, 24], 0.9, true)],
    events: [[0, 'Estímulo térmico: −5 °C'], [2.3, 'Ativação simpática forte'], [4.4, 'Aumento da FC'], [6, 'Início do tremor'], [16, 'Diurese pelo frio']],
    status: [[0, 'Conservação e produção de calor', 1], [12, 'Estresse térmico, risco de hipotermia leve', 2]],
    organs: [[0, ORG(N, N, N, N)], [4, ORG([1, 'Vasoconstrição intensa'], N, N, N)], [12, ORG([2, 'Extremidades muito frias'], [1, 'Diurese induzida pelo frio'], [1, 'Início de rigidez, perda de destreza'], N)]],
    phases: [
      [0, '1 · Frio intenso', 'A −5 °C a perda de calor é grande; a carga de frio excede a conservação basal.', 'Atividade basal.', 'Atividade basal.'],
      [0.5, '2 · Termorreceptores em alta frequência', 'Receptores de frio da pele e profundos disparam intensamente e informam o SNC.', 'Ativação imediata.', 'Redução.'],
      [1.3, '3 · Hipotálamo exige termogênese', 'O hipotálamo aciona respostas ativas: conservar calor e também produzi-lo.', 'Ativação crescente.', 'Redução.'],
      [2.3, '4 e 5 · Simpático: vasoconstrição intensa', 'Vias simpáticas fortemente ativadas priorizam o aquecimento dos órgãos vitais: vasoconstrição periférica intensa.', 'Fortemente ativado: prioriza o núcleo corporal.', 'Reduzido.'],
      [4.4, '6 · Coração e circulação', 'A FC aumenta pelo estresse térmico, compensando a vasoconstrição e o aumento da pressão arterial central.', 'Ativação alta.', 'Reduzido.'],
      [6.0, 'Tremor muscular (calafrios)', 'O sistema nervoso somático inicia contrações musculares involuntárias e rápidas para gerar calor metabólico.', 'Ativação alta.', 'Reduzido.'],
      [14, 'Diurese pelo frio e rigidez', 'A centralização do volume sanguíneo aumenta a produção de urina. Mãos e pés começam a perder destreza fina. Com exposição prolongada e desprotegida, há risco de hipotermia leve.', 'Ativação sustentada.', 'Reduzido.'],
    ],
  },
  '-15': {
    temp: -15, nome: 'Frio · −15 °C', curto: 'Frio severo', local: 'Frio severo, exposição contínua', cold: 0.85, frost: 0.85, aura: 0.75,
    resumo: 'Alta carga de frio: ativação simpática máxima, tremores vigorosos e risco de hipotermia e congelamento de tecidos expostos.',
    base: 'Com ativação simpática máxima e tremores vigorosos, o consumo de glicogênio muscular é elevado. A FC fica alta no início e tende a oscilar ou cair se a temperatura central ceder. Hipotermia leve: 32 a 35 °C; moderada: 28 a 32 °C; grave: abaixo de 28 °C. O tremor tende a cessar entre 30 e 32 °C. Tecidos expostos podem congelar (frostbite), mais rapidamente com vento. A frequência respiratória aumenta pela maior demanda metabólica dos tremores.',
    timeNote: 'Escala temporal comprimida: os ~35 s representam uma exposição contínua prolongada.',
    keys: [[0, 34, 62, 70, 36.8, 14, 2, 0.3, 0], [2, 52, 50, 78, 36.8, 16, 0, 0.12, 5], [5, 80, 34, 96, 36.5, 19, 0, 0.05, 55], [11, 90, 28, 106, 35.8, 22, 0, 0.04, 85], [20, 93, 26, 104, 34.8, 24, 0, 0.04, 92], [28, 93, 26, 96, 34.0, 23, 0, 0.04, 90], [34, 92, 27, 92, 33.6, 22, 0, 0.04, 85]],
    steps: [...afferent(0.8), ...vasoconstriction(2.0, 0.8), ...heart(3.6, 0.8, 'Simpático cardíaco máximo → FC elevada'), ...shiver(4.8, 0.9), ...waves([10, 16, 22, 28], 0.8, true)],
    events: [[0, 'Estímulo térmico: −15 °C'], [2.0, 'Ativação simpática máxima'], [4.8, 'Tremores vigorosos'], [14, 'Risco de congelamento'], [24, 'T central < 35 °C']],
    status: [[0, 'Estresse crítico', 2], [20, 'Hipotermia leve, risco de hipotermia moderada', 2]],
    organs: [[0, ORG(N, N, N, N)], [3, ORG([1, 'Vasoconstrição máxima'], N, N, N)], [9, ORG([2, 'Extremidades congelando'], [1, 'Diurese induzida pelo frio'], [2, 'Rigidez acentuada, perda de coordenação'], [1, 'Estresse crítico'])], [20, ORG([2, 'Risco de congelamento (frostbite)'], [1, 'Diurese induzida pelo frio'], [2, 'Rigidez e consumo de glicogênio'], [2, 'Lentificação, confusão'])]],
    phases: [
      [0, '1 · Frio severo', 'A −15 °C a carga térmica negativa sobrecarrega a resposta fisiológica.', 'Atividade basal.', 'Atividade basal.'],
      [0.4, '2 · Termorreceptores no limite', 'Receptores de frio cutâneos e profundos disparam no máximo; o ar inspirado é seco e congelante.', 'Ativação imediata.', 'Redução.'],
      [1.2, '3 · SNC em estresse crítico', 'O hipotálamo aciona todas as respostas de conservação e produção de calor.', 'Ativação crescente.', 'Redução.'],
      [2.0, '4 e 5 · Simpático máximo', 'Ativação simpática máxima tenta manter o tônus vascular e o aquecimento central.', 'Ativação máxima.', 'Muito reduzido.'],
      [4.8, 'Tremores vigorosos', 'Tremores vigorosos e contínuos, com alto consumo de glicogênio muscular. O metabolismo pode aumentar várias vezes, e a frequência respiratória sobe para atender à demanda de oxigênio.', 'Ativação máxima.', 'Muito reduzido.'],
      [14, 'Rigidez e risco de congelamento', 'Rigidez muscular acentuada e perda severa da coordenação motora; risco de congelamento de tecidos expostos.', 'Ativação máxima.', 'Muito reduzido.'],
      [24, 'Rumo à hipotermia moderada', 'A FC, alta no início, tende a oscilar ou cair à medida que a temperatura central cede. Risco elevado de hipotermia moderada.', 'Ativação máxima, começando a falhar.', 'Baixo.'],
    ],
  },
  '-60': {
    temp: -60, nome: 'Frio · −60 °C', curto: 'Morte', local: 'Frio extremo, comprometimento sistêmico grave', cold: 1, frost: 1, aura: 0.95,
    resumo: 'Frio extremo: os mecanismos termorreguladores entram em exaustão. Hipotermia profunda, arritmias fatais e MORTE.',
    base: 'Na hipotermia, a sequência cardíaca típica é bradicardia sinusal, fibrilação atrial lenta, fibrilação ventricular e assistolia. O risco de fibrilação ventricular cresce abaixo de 28 °C, e a assistolia é comum abaixo de 24 °C. O tremor cessa quando a temperatura central cai para cerca de 30 a 32 °C, o que acelera a queda. No ECG surge a onda J (de Osborn), que tende a aumentar quanto mais baixa a temperatura. Há falência autonômica, congelamento fulminante de extremidades e falha na filtração renal. O desfecho simulado considera exposição contínua, sem proteção.',
    timeNote: 'Escala temporal comprimida: os ~35 s representam uma exposição contínua prolongada.',
    keys: [[0, 34, 62, 70, 36.8, 14, 2, 0.3, 0], [1.5, 60, 42, 92, 36.7, 18, 0, 0.06, 20], [4, 92, 26, 112, 36.0, 22, 0, 0.03, 90], [9, 95, 22, 104, 34.5, 22, 0, 0.03, 95], [14, 88, 24, 78, 32.5, 16, 0, 0.03, 60], [18, 70, 26, 52, 30.5, 10, 0, 0.02, 8], [22, 50, 24, 40, 28.5, 7, 0, 0.02, 0], [26, 30, 18, 32, 26.5, 4, 0, 0.01, 0], [30, 8, 4, 0, 24.5, 0, 0, 0.0, 0], [34, 0, 0, 0, 23.5, 0, 0, 0, 0]],
    rhythm: [[0, 'sinus'], [21, 'irregular'], [26.5, 'vf'], [29.5, 'asystole']],
    steps: [...afferent(0.7), ...vasoconstriction(1.6, 0.7), ...heart(3.0, 0.7, 'Resposta simpática cardíaca máxima'), ...shiver(3.6, 0.8), ...waves([7, 11], 0.7, true),
      { at: 16, dur: 1.6, kind: 'slow', route: [['c', 'preoptic'], ['c', 'hypothalamus'], ['c', 'medulla']], label: 'Exaustão dos mecanismos termorreguladores, falência autonômica progressiva' }],
    events: [[0, 'Estímulo térmico: −60 °C'], [1.6, 'Ativação simpática máxima'], [3.6, 'Tremores'], [17, 'Tremores cessam'], [19, 'Bradicardia'], [26.5, 'Fibrilação ventricular'], [29.5, 'Parada cardíaca / morte']],
    status: [[0, 'Frio extremo', 2], [12, 'Hipotermia moderada', 3], [22, 'Hipotermia grave (< 28 °C)', 3], [29.5, 'MORTE, falência multissistêmica', 4]],
    organs: [[0, ORG(N, N, N, N)], [2, ORG([2, 'Vasoconstrição extrema'], N, [1, 'Tremores intensos'], N)], [8, ORG([3, 'Congelamento das extremidades'], [1, 'Diurese pelo frio'], [2, 'Rigidez, perda de coordenação'], [1, 'Confusão'])],
      [17, ORG([3, 'Necrose tecidual grave'], [2, 'Filtração renal caindo'], [3, 'Tremores cessam, exaustão'], [3, 'Coma'])], [24, ORG([3, 'Congelamento fulminante'], [3, 'Falha na filtração renal'], [3, 'Exaustão metabólica'], [3, 'Hipotermia grave'])], [29.5, ORG([4, 'Falência'], [4, 'Falência'], [4, 'Falência'], [4, 'Parada'])]],
    phases: [
      [0, '1 · Frio extremo', 'A −60 °C a perda de calor é enorme e imediata.', 'Atividade basal.', 'Atividade basal.'],
      [0.4, '2 · Termorreceptores no máximo', 'Receptores de frio disparam no limite; o ar inspirado é congelante.', 'Ativação imediata.', 'Redução.'],
      [1.6, '3 a 5 · Resposta máxima', 'Simpático máximo (vasoconstrição extrema) e tremores intensos tentam preservar o calor central.', 'Ativação máxima.', 'Reduzido.'],
      [9, 'Temperatura central caindo', 'Mesmo com resposta máxima, a temperatura central cai rapidamente: hipotermia moderada.', 'Máxima, começando a falhar.', 'Reduzido.'],
      [17, 'Tremores cessam', 'Os tremores cessam quando a temperatura central cai para cerca de 30 a 32 °C, por falha da termorregulação e esgotamento do glicogênio. Sem essa fonte de calor, a queda se acelera.', 'Falência autonômica progressiva.', 'Atividade residual.'],
      [19, 'Bradicardia severa', 'A FC cai (bradicardia severa) e no ECG surge a onda J de Osborn. A hipotermia avança para o estágio grave, abaixo de 28 °C.', 'Falência autonômica.', 'Residual.'],
      [26.5, 'Arritmias fatais', 'Com a temperatura central abaixo de 28 °C, o coração fica eletricamente instável e surge a fibrilação ventricular. O SNC já não mantém o tônus vascular.', 'Falência.', 'Falência.'],
      [29.5, 'MORTE', 'Comprometimento sistêmico grave: hipotermia profunda, colapso metabólico, congelamento fulminante e falência de múltiplos órgãos, com parada cardíaca.', 'Ausente.', 'Ausente.'],
    ],
  },
};
for (const v of Object.values(COLD)) { v.total = 36; v.stimAt = 0.6; }
export const COLD_TEMPS = [25, 0, -5, -15, -60];
