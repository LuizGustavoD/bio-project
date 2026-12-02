// LUZ — variantes por intensidade luminosa (baixa, moderada, alta)
// keys: [t, simpático, parassimpático, FC]; pupil: diâmetro-alvo da pupila (mm)
import { LEVEL } from './anatomy.js';
const up = (from, to = 1.58) => ['cord', from, to];
const down = (to, from = 1.58) => ['cord', from, to];

const retina = (k = 1, label = 'Retina (fotorreceptores e células ganglionares ipRGC) → nervo óptico → quiasma → trato óptico') => [
  { at: 0, dur: 1.1 * k, kind: 'aff', route: [['n', 'opticoL', 0, 1], ['n', 'tratoOpticoR', 0, 1]], label },
  { at: 0, dur: 1.1 * k, kind: 'aff', route: [['n', 'opticoR', 0, 1], ['n', 'tratoOpticoL', 0, 1]] },
];
const photomotor = (t0, k = 1, labels = true) => [
  { at: t0, dur: 0.6 * k, kind: 'cns', route: [['c', 'pretectal'], ['c', 'ewL']], label: labels ? 'Área pré-tectal → núcleos de Edinger-Westphal dos dois lados (reflexo direto e consensual)' : undefined },
  { at: t0, dur: 0.6 * k, kind: 'cns', route: [['c', 'pretectal'], ['c', 'ewR']] },
  { at: t0 + 0.6 * k, dur: 1.0 * k, kind: 'para', route: [['n', 'oculomotorL', 0, 1]], label: labels ? 'Nervo oculomotor (III) → gânglio ciliar → músculo esfíncter da pupila (miose)' : undefined },
  { at: t0 + 0.6 * k, dur: 1.0 * k, kind: 'para', route: [['n', 'oculomotorR', 0, 1]] },
];
const sympEye = (t0, k = 1, labels = true) => ['L', 'R'].flatMap((s, i) => [
  { at: t0 + i * 0.05, dur: 1.3 * k, kind: 'cns', route: [['c', 'hypothalamus'], ['c', 'medulla'], down(LEVEL.T1)], label: labels && !i ? 'Hipotálamo → vias descendentes → centro cilioespinal da medula (C8 a T2)' : undefined },
  { at: t0 + 1.3 * k + i * 0.05, dur: 1.8 * k, kind: 'simp', route: [['n', 'cadeiaSimpatica' + s, 0.17, 0], ['n', 'simpOcular' + s, 0, 1]], label: labels && !i ? 'Tronco simpático → gânglio cervical superior → fibras ao músculo dilatador da pupila (midríase)' : undefined },
]);

export const LIGHT = {
  baixa: {
    level: 'baixa', nome: 'Luz · baixa', curto: 'Penumbra', local: 'Ambiente com pouca luz',
    resumo: 'Em pouca luz as pupilas se dilatam para permitir a entrada de mais luz nos olhos.',
    base: 'Em ambientes escuros o organismo precisa captar o máximo possível da luz disponível. A dilatação pupilar (midríase) depende principalmente da redução da ação parassimpática sobre o músculo esfíncter, somada à atividade simpática, que segue do hipotálamo ao centro cilioespinal (C8 a T2), ao gânglio cervical superior e ao músculo dilatador da pupila. A FC não tem alteração obrigatória. Diâmetros pupilares típicos em adultos jovens: cerca de 2 mm em luz intensa e até 7 a 8 mm no escuro (diminuem com a idade).',
    lamp: 0, room: 0.16, pupil: 7.0, total: 34, stimAt: 0.8,
    keys: [[0, 34, 62, 70], [1, 38, 58, 70], [3, 46, 50, 70], [8, 50, 47, 71], [34, 50, 47, 70]],
    steps: [...retina(1.3, 'Pouca luz: a retina envia um sinal fraco pelo nervo óptico ao sistema nervoso central'), ...sympEye(1.6, 1.1)],
    events: [[0, 'Luz baixa'], [1.6, 'Ativação simpática'], [4.5, 'Midríase'], [10, 'FC estável']],
    phases: [
      [0, 'Pouca luz chega à retina', 'Quando estamos em um ambiente com pouca luz, os fotorreceptores da retina recebem pouco estímulo e enviam um sinal fraco pelo nervo óptico.', 'Atividade de base.', 'Atividade de base.'],
      [1.6, 'Ativação da via simpática', 'Com menos luz, o reflexo fotomotor diminui e o núcleo de Edinger-Westphal reduz sua atividade. Ao mesmo tempo, o hipotálamo ativa vias descendentes até o centro cilioespinal da medula (C8 a T2). Daí, as fibras sobem pelo tronco simpático até o gânglio cervical superior.', 'Simpático favorece a dilatação da pupila (midríase).', 'Menor atividade sobre o músculo constritor da pupila.'],
      [4.5, 'Pupilas dilatadas (midríase)', 'Fibras simpáticas contraem o músculo dilatador da pupila: a pupila aumenta para permitir a entrada de mais luz e melhorar a visão no escuro.', 'Simpático favorece a midríase.', 'Parassimpático com menor atividade sobre o esfíncter da pupila.'],
      [10, 'Frequência cardíaca', 'Não existe uma alteração obrigatória da FC: ela pode permanecer estável, dependendo das condições do organismo e de outros estímulos.', 'Atividade sobre a pupila mantida.', 'Ação reduzida sobre a pupila.'],
    ],
  },
  moderada: {
    level: 'moderada', nome: 'Luz · moderada', curto: 'Ambiente claro', local: 'Aumento moderado da luz',
    resumo: 'Com mais luz, as pupilas começam a se contrair para regular a quantidade de luz que chega à retina.',
    base: 'O aumento da luz estimula o reflexo fotomotor: a retina envia o sinal pelo nervo óptico à área pré-tectal, que ativa os núcleos de Edinger-Westphal dos dois lados. Fibras parassimpáticas do nervo oculomotor (III), via gânglio ciliar, contraem o esfíncter da pupila (miose). A influência simpática sobre a dilatação diminui. A FC pode permanecer estável ou ter pequenas alterações.',
    lamp: 0.45, room: 0.3, pupil: 3.5, total: 34, stimAt: 0.8,
    keys: [[0, 34, 62, 70], [0.5, 32, 68, 70], [1.6, 29, 74, 70], [6, 30, 72, 70], [34, 30, 71, 70]],
    steps: [...retina(1), ...photomotor(1.1, 1)],
    events: [[0, 'Luz moderada'], [1.1, 'Reflexo fotomotor'], [2.2, 'Miose'], [8, 'FC estável']],
    phases: [
      [0, 'A luz aumenta', 'A intensidade da luz aumenta e os fotorreceptores e as células ganglionares da retina disparam mais, enviando o sinal pelo nervo óptico.', 'Atividade de base.', 'Atividade de base.'],
      [1.1, 'Reflexo fotomotor', 'O sinal chega à área pré-tectal do mesencéfalo, que ativa os núcleos de Edinger-Westphal dos dois lados.', 'Influência sobre a dilatação começa a diminuir.', 'Ativação dos núcleos de Edinger-Westphal.'],
      [2.2, 'Pupilas se contraem (miose)', 'Fibras parassimpáticas do nervo oculomotor (III), via gânglio ciliar, contraem o músculo esfíncter da pupila. Não é necessário manter a pupila tão dilatada.', 'Sua influência sobre a dilatação pupilar diminui.', 'Promove a contração da pupila (miose).'],
      [8, 'Frequência cardíaca', 'A FC pode permanecer estável ou apresentar pequenas alterações, dependendo da resposta individual e das condições do experimento.', 'Influência reduzida sobre a pupila.', 'Miose mantida enquanto houver luz.'],
    ],
  },
  alta: {
    level: 'alta', nome: 'Luz · alta', curto: 'Luz intensa', local: 'Luz muito intensa nos olhos',
    resumo: 'Sob luz muito intensa, a pupila se contrai ao máximo para limitar a entrada de luz e proteger a retina.',
    base: 'A luz intensa ativa fortemente a via do reflexo fotomotor: retina, nervo óptico, área pré-tectal, núcleos de Edinger-Westphal, nervo oculomotor (III), gânglio ciliar e músculo esfíncter da pupila. A FC pode apresentar redução em determinadas condições, por respostas autonômicas reflexas (via vago), mas isso não é uma consequência obrigatória. Simpático: libera noradrenalina no coração e aumenta a FC. Parassimpático: atua pelo nervo vago, liberando acetilcolina e reduzindo a FC.',
    lamp: 1, room: 0.45, pupil: 2.0, total: 34, stimAt: 0.8,
    keys: [[0, 34, 62, 70], [0.3, 30, 72, 70], [1.2, 24, 84, 68], [5, 24, 84, 66], [18, 26, 80, 67], [34, 26, 79, 67]],
    steps: [...retina(0.8, 'Luz intensa: a retina dispara intensamente → nervo óptico → quiasma → trato óptico'), ...photomotor(0.8, 0.8), ...photomotor(5, 0.8, false), ...photomotor(10, 0.8, false),
      { at: 3.2, dur: 1.6, kind: 'para', route: [['c', 'medulla'], ['n', 'vagoR', 0, 0.62]], label: 'Possível resposta reflexa via nervo vago (acetilcolina) → leve redução da FC, não obrigatória' },
      { at: 3.25, dur: 1.6, kind: 'para', route: [['c', 'medulla'], ['n', 'vagoL', 0, 0.62]] }],
    events: [[0, 'Luz alta'], [0.8, 'Reflexo fotomotor intenso'], [1.6, 'Miose máxima'], [3.2, 'Possível redução da FC']],
    phases: [
      [0, 'Luz muito intensa', 'A luz intensa é captada pela retina, que dispara com alta frequência e envia o sinal pelo nervo óptico ao sistema nervoso central.', 'Atividade de base.', 'Atividade de base.'],
      [0.8, 'Reflexo fotomotor intenso', 'A área pré-tectal ativa fortemente os núcleos de Edinger-Westphal: a via parassimpática responsável pela contração da pupila é acionada.', 'Influência sobre a dilatação relativamente menor.', 'Ação aumentada sobre o músculo constritor.'],
      [1.6, 'Miose máxima', 'A pupila se contrai ao máximo (cerca de 2 mm) para limitar a quantidade de luz que entra nos olhos e proteger a retina.', 'Influência sobre a dilatação pupilar relativamente menor.', 'Aumenta sua ação sobre o esfíncter da pupila, provocando miose.'],
      [3.2, 'Frequência cardíaca', 'A FC pode apresentar redução em determinadas condições, por respostas reflexas via nervo vago (acetilcolina), mas isso não é consequência obrigatória da luz intensa. Em alguns estudos, a luz forte até aumenta levemente a FC e o estado de alerta.', 'Simpático: a noradrenalina aumentaria a FC; aqui está reduzido.', 'Vago: acetilcolina pode reduzir levemente a FC.'],
    ],
  },
};
export const LIGHT_LEVELS = ['baixa', 'moderada', 'alta'];
