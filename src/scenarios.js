// Cenários de estímulo — valores didáticos baseados na literatura de fisiologia
// Rotas: ['n', idNervo, tInicio, tFim] | ['cord', yDe, yAte] | ['p', [x,y,z]] | ['c', chaveCNS]
import { LEVEL } from './anatomy.js';

const up = (from, to = 1.56) => ['cord', from, to];
const down = (to, from = 1.56) => ['cord', from, to];
const toHypo = [['c', 'medulla'], ['c', 'hypothalamus']];
const fromHypo = [['c', 'hypothalamus'], ['c', 'medulla']];

// simpático: hipotálamo → medula → saída T1–T4 → tronco → nervo cardíaco → coração
const cardiacSymp = (side = 'L') => [...fromHypo, down(LEVEL.T2), ['n', 'cadeiaSimpatica' + side, 0.2, 0.27], ['n', 'cardiacoSimp' + side, 0, 1]];
const adrenalSymp = (side = 'L') => [...fromHypo, down(LEVEL.T6), ['n', 'cadeiaSimpatica' + side, 0.4, 0.45], ['n', 'esplancnico' + side, 0, 1]];
const vagal = (side = 'R') => [['c', 'medulla'], ['n', 'vago' + side, 0, 0.62]];

export const BASELINE = { sns: 34, pns: 62, hr: 70 };

export const SCENARIOS = {
  choque: {
    nome: 'Choque', local: 'Ponta dos dedos da mão direita', originAt: ['digitalMed3R', 1], focus: null,
    resumo: 'Corrente elétrica de baixa intensidade aplicada aos dedos da mão direita: despolarização direta das fibras sensitivas, reflexo de retirada e reação simpática de alarme.',
    base: 'Estímulos elétricos dolorosos produzem reflexo de retirada medular (latência de dezenas de ms), seguido de ativação simpática: aumento da FC, da PA e liberação de catecolaminas pela medula adrenal, com retirada do tônus vagal.',
    keys: [[0, 34, 62, 70], [0.6, 52, 48, 76], [2.5, 84, 22, 98], [6, 90, 15, 112], [14, 74, 26, 100], [28, 56, 40, 86], [50, 44, 52, 77]],
    steps: [
      { at: 0, dur: 1.3, kind: 'aff', route: [['n', 'digitalMed3R', 1, 0], ['n', 'medianoR', 0.72, 0], ['n', 'plexoBraquialR', 1, 0]], label: 'Fibras Aβ/Aδ do nervo mediano → plexo braquial → raiz dorsal C6–C8' },
      { at: 1.3, dur: 1.0, kind: 'mot', route: [['n', 'plexoBraquialR', 0, 1], ['n', 'musculocutaneoR', 0, 1]], label: 'Arco reflexo: interneurônios medulares → motoneurônios α → flexores do cotovelo' },
      { at: 1.5, dur: 1.2, kind: 'cns', route: [up(LEVEL.C6), ['c', 'thalamusL'], ['c', 'cortexL']], label: 'Via espinotalâmica → tálamo → córtex somatossensorial (percepção)' },
      { at: 2.4, dur: 1.4, kind: 'simp', route: cardiacSymp('L'), label: 'Hipotálamo/bulbo → neurônios pré-ganglionares T1–T4 → nervos cardíacos' },
      { at: 2.6, dur: 1.4, kind: 'simp', route: cardiacSymp('R') },
      { at: 3.2, dur: 1.5, kind: 'simp', route: adrenalSymp('L'), label: 'Nervo esplâncnico → medula adrenal (adrenalina)' },
      { at: 3.3, dur: 1.5, kind: 'simp', route: adrenalSymp('R') },
    ],
    events: [[0, 'Estímulo detectado'], [1.3, 'Reflexo de retirada'], [2.5, 'Aumento da atividade simpática'], [4.5, 'Alteração da FC']],
    phases: [
      [0, 'Estímulo detectado', 'A corrente despolariza diretamente as fibras sensitivas dos dedos. O impulso sobe pelo nervo mediano e pelo plexo braquial até a medula (C6–C8).', 'Tônus basal; ainda sem resposta.', 'Tônus vagal de repouso.'],
      [1.3, 'Reflexo de retirada', 'Na medula, interneurônios ativam motoneurônios dos flexores: a mão é retirada antes mesmo da percepção consciente.', 'Início da ativação.', 'Começa a retirada vagal.'],
      [1.6, 'Percepção', 'O sinal ascende pela via espinotalâmica ao tálamo e ao córtex somatossensorial — a sensação de choque se torna consciente.', 'Ativação crescente.', 'Redução do tônus vagal.'],
      [2.5, 'Reação de alarme', 'Hipotálamo e bulbo ativam o simpático: nervos cardíacos (T1–T4) aceleram o coração e o esplâncnico estimula a adrenal a liberar adrenalina.', 'Resposta de luta ou fuga: ↑FC, ↑PA, vasoconstrição, adrenalina.', 'Retirada vagal intensa — o freio cardíaco é liberado.'],
      [14, 'Recuperação', 'Cessado o estímulo, o barorreflexo e o vago reconduzem gradualmente a FC ao repouso; catecolaminas circulantes prolongam parte da resposta.', 'Atividade em queda, ainda acima do basal.', 'Tônus vagal sendo restabelecido.'],
    ],
    effects: { flinch: 'R' },
  },
  frio: {
    nome: 'Frio', local: 'Mão esquerda imersa em água gelada (~4 °C)', originAt: ['medianoL', 0.88], focus: null,
    resumo: 'Teste pressor ao frio: a mão esquerda é imersa em água gelada. Termorreceptores de frio (TRPM8) e nociceptores ativam uma resposta simpática de conservação de calor.',
    base: 'No teste pressor ao frio, a ativação dos termorreceptores e nociceptores cutâneos aumenta a atividade simpática muscular, a PA (≈15–20 mmHg) e a FC (≈10–15 bpm) no primeiro minuto. O hipotálamo pré-óptico coordena vasoconstrição cutânea e, com frio persistente, tremor.',
    timeNote: 'Escala temporal comprimida para fins didáticos.',
    keys: [[0, 34, 62, 70], [2, 42, 55, 72], [7, 58, 45, 77], [16, 70, 38, 83], [30, 76, 35, 86], [52, 75, 36, 85]],
    steps: [
      { at: 0, dur: 1.4, kind: 'aff', route: [['n', 'digitalMed3L', 1, 0], ['n', 'medianoL', 0.72, 0], ['n', 'plexoBraquialL', 1, 0]], label: 'Termorreceptores de frio (TRPM8) → fibras Aδ → raiz dorsal C6–C8' },
      { at: 0.2, dur: 1.4, kind: 'aff', route: [['n', 'digitalUln4L', 1, 0], ['n', 'ulnarL', 0.85, 0], ['n', 'plexoBraquialL', 1, 0]] },
      { at: 1.4, dur: 1.3, kind: 'cns', route: [up(LEVEL.C6), ['c', 'thalamusR'], ['c', 'preoptic']], label: 'Trato espinotalâmico → tálamo e hipotálamo pré-óptico (termorregulação)' },
      { at: 2.8, dur: 1.4, kind: 'simp', route: cardiacSymp('L'), label: 'Simpático cardíaco: ↑FC e ↑contratilidade' },
      { at: 3.0, dur: 1.4, kind: 'simp', route: cardiacSymp('R') },
      { at: 4.0, dur: 2.0, kind: 'simp', route: [...fromHypo, down(LEVEL.C6), ['n', 'plexoBraquialL', 0, 1], ['n', 'medianoL', 0, 1]], label: 'Fibras simpáticas pós-ganglionares → vasoconstrição cutânea (palidez)' },
      { at: 4.2, dur: 2.0, kind: 'simp', route: [...fromHypo, down(LEVEL.C6), ['n', 'plexoBraquialR', 0, 1], ['n', 'medianoR', 0, 1]] },
      { at: 4.4, dur: 2.2, kind: 'simp', route: [...fromHypo, down(LEVEL.L2), ['n', 'femoralL', 0, 1], ['n', 'safenoL', 0, 1]] },
      { at: 4.6, dur: 2.2, kind: 'simp', route: [...fromHypo, down(LEVEL.L2), ['n', 'femoralR', 0, 1], ['n', 'safenoR', 0, 1]] },
      { at: 12, dur: 2.0, kind: 'mot', route: [['c', 'hypothalamus'], down(LEVEL.L5), ['n', 'isquiaticoL', 0, 1], ['n', 'tibialL', 0, 0.4]], label: 'Vias motoras somáticas → tremor (termogênese)' },
      { at: 12.2, dur: 2.0, kind: 'mot', route: [['c', 'hypothalamus'], down(LEVEL.L5), ['n', 'isquiaticoR', 0, 1], ['n', 'tibialR', 0, 0.4]] },
    ],
    events: [[0, 'Estímulo detectado'], [2.8, 'Aumento da atividade simpática'], [7, 'Alteração da FC'], [12, 'Tremor']],
    phases: [
      [0, 'Estímulo detectado', 'A água gelada ativa termorreceptores de frio (canais TRPM8) e nociceptores da mão esquerda. Fibras Aδ e C levam o sinal pelos nervos mediano e ulnar até a medula.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [1.4, 'Integração central', 'O sinal sobe pelo trato espinotalâmico até o tálamo e o hipotálamo pré-óptico, o "termostato" do organismo.', 'Início da ativação.', 'Leve retirada vagal.'],
      [2.8, 'Resposta simpática', 'O simpático aumenta a FC e a força cardíaca e provoca vasoconstrição cutânea generalizada para conservar calor — a pele empalidece e a PA sobe.', 'Ativação moderada a alta: vasoconstrição e ↑PA.', 'Tônus vagal reduzido.'],
      [12, 'Tremor e manutenção', 'Com o frio persistente, vias motoras somáticas produzem tremor para gerar calor. A resposta se mantém enquanto durar o estímulo.', 'Ativação sustentada.', 'Atividade vagal baixa e estável.'],
    ],
    effects: { pallor: true, shiver: 12 },
  },
  corte: {
    nome: 'Corte', local: 'Planta do pé direito (objeto cortante)', originAt: ['tibialR', 0.85], focus: null,
    resumo: 'Corte na planta do pé direito: nociceptores mecânicos disparam a "primeira dor" (fibras Aδ, rápida e localizada) e a "segunda dor" (fibras C, lenta e difusa).',
    base: 'A lesão cortante ativa nociceptores de alto limiar. Fibras Aδ (5–30 m/s) conduzem a dor aguda inicial; fibras C (0,5–2 m/s) a dor tardia em queimação. O reflexo flexor de retirada com extensão cruzada protege o membro, e a dor ativa o simpático (↑FC, ↑PA).',
    keys: [[0, 34, 62, 70], [0.5, 60, 42, 80], [2, 72, 32, 90], [5, 82, 22, 102], [16, 66, 34, 92], [34, 50, 46, 81], [52, 44, 52, 76]],
    steps: [
      { at: 0, dur: 1.2, kind: 'aff', route: [['n', 'tibialR', 0.85, 0], ['n', 'isquiaticoR', 1, 0]], label: 'Primeira dor: fibras Aδ do nervo tibial → isquiático → raízes L4–S1' },
      { at: 1.2, dur: 1.0, kind: 'mot', route: [['n', 'isquiaticoR', 0, 0.9]], label: 'Reflexo flexor: retirada do pé (isquiotibiais)' },
      { at: 1.3, dur: 1.0, kind: 'mot', route: [down(LEVEL.L2, LEVEL.L5), ['n', 'femoralL', 0, 1]], label: 'Extensão cruzada: perna esquerda sustenta o peso' },
      { at: 1.3, dur: 1.3, kind: 'cns', route: [up(LEVEL.L5), ['c', 'thalamusL'], ['c', 'cortexL']], label: 'Trato espinotalâmico → tálamo → córtex (dor aguda, bem localizada)' },
      { at: 2.0, dur: 3.2, kind: 'slow', route: [['n', 'tibialR', 0.85, 0], ['n', 'isquiaticoR', 1, 0], up(LEVEL.L5), ['c', 'thalamusL']], label: 'Segunda dor: fibras C amielínicas (lentas) — dor em queimação' },
      { at: 2.6, dur: 1.4, kind: 'simp', route: cardiacSymp('L'), label: 'Ativação simpática cardíaca' },
      { at: 2.8, dur: 1.4, kind: 'simp', route: cardiacSymp('R') },
      { at: 3.4, dur: 1.5, kind: 'simp', route: adrenalSymp('L'), label: 'Medula adrenal: adrenalina' },
      { at: 3.5, dur: 1.5, kind: 'simp', route: adrenalSymp('R') },
    ],
    events: [[0, 'Estímulo detectado'], [1.2, 'Primeira dor (Aδ)'], [2.6, 'Aumento da atividade simpática'], [5.2, 'Segunda dor (C)']],
    phases: [
      [0, 'Estímulo detectado', 'O objeto cortante rompe a pele da planta do pé e ativa nociceptores mecânicos. Fibras Aδ conduzem rapidamente o sinal pelos nervos tibial e isquiático.', 'Tônus basal.', 'Tônus vagal de repouso.'],
      [1.2, 'Reflexo de retirada', 'Na medula lombossacral, o reflexo flexor retira o pé ferido enquanto o reflexo de extensão cruzada firma a perna oposta.', 'Ativação rápida.', 'Retirada vagal.'],
      [1.4, 'Primeira dor', 'O sinal Aδ chega ao córtex: dor aguda, em pontada e bem localizada.', 'Ativação crescente.', 'Tônus vagal reduzido.'],
      [2.6, 'Resposta simpática', 'O simpático acelera o coração e a adrenal libera adrenalina; a PA sobe.', 'Alta: ↑FC, ↑PA, sudorese.', 'Retirada vagal acentuada.'],
      [5.2, 'Segunda dor', 'As fibras C, mais lentas, trazem a dor difusa em queimação que persiste. Mediadores inflamatórios locais mantêm a sensibilização.', 'Pico da ativação.', 'Vago ainda inibido.'],
      [16, 'Recuperação', 'A resposta autonômica diminui gradualmente; a dor local persiste em menor intensidade.', 'Em queda.', 'Tônus vagal em recuperação.'],
    ],
    effects: { flinchLeg: 'R' },
  },
  luz: {
    nome: 'Luz', local: 'Luz intensa nos dois olhos', originAt: ['eyes'], focus: 'head',
    resumo: 'Luz intensa incide sobre a retina e desencadeia o reflexo fotomotor: contração pupilar (miose) direta e consensual, mediada pelo parassimpático.',
    base: 'Fotorreceptores e células ganglionares intrinsecamente fotossensíveis (ipRGC, melanopsina) enviam sinais pelo nervo óptico à área pré-tectal, que ativa bilateralmente os núcleos de Edinger-Westphal. Fibras parassimpáticas do III nervo, via gânglio ciliar, contraem o esfíncter da pupila (latência ≈ 200–250 ms). O efeito é local: a FC pouco se altera.',
    keys: [[0, 34, 62, 70], [0.3, 33, 70, 70], [1.2, 29, 82, 69], [6, 30, 80, 69], [22, 32, 74, 70], [50, 33, 68, 70]],
    steps: [
      { at: 0, dur: 0.9, kind: 'aff', route: [['n', 'opticoL', 0, 1], ['n', 'tratoOpticoR', 0, 1]], label: 'Retina → nervo óptico → quiasma → trato óptico' },
      { at: 0, dur: 0.9, kind: 'aff', route: [['n', 'opticoR', 0, 1], ['n', 'tratoOpticoL', 0, 1]] },
      { at: 0.9, dur: 0.5, kind: 'cns', route: [['c', 'pretectal'], ['c', 'ewL']], label: 'Área pré-tectal → núcleos de Edinger-Westphal (bilateral)' },
      { at: 0.9, dur: 0.5, kind: 'cns', route: [['c', 'pretectal'], ['c', 'ewR']] },
      { at: 1.4, dur: 0.9, kind: 'para', route: [['n', 'oculomotorL', 0, 1]], label: 'III nervo (parassimpático) → gânglio ciliar → esfíncter da pupila' },
      { at: 1.4, dur: 0.9, kind: 'para', route: [['n', 'oculomotorR', 0, 1]] },
      { at: 2.2, dur: 1.2, kind: 'cns', route: [['c', 'chiasm'], ['c', 'scn']], label: 'Trato retino-hipotalâmico → núcleo supraquiasmático' },
    ],
    events: [[0, 'Estímulo detectado'], [1.4, 'Aumento parassimpático (ocular)'], [2.3, 'Miose'], [8, 'FC estável']],
    phases: [
      [0, 'Estímulo detectado', 'A luz intensa ativa fotorreceptores e células ganglionares da retina. O sinal segue pelo nervo óptico; no quiasma, parte das fibras cruza para o lado oposto.', 'Tônus basal.', 'Tônus de repouso.'],
      [0.9, 'Integração mesencefálica', 'A área pré-tectal recebe o sinal e ativa os núcleos de Edinger-Westphal dos dois lados — por isso as duas pupilas respondem (reflexo consensual).', 'Leve redução no músculo dilatador.', 'Ativação dos núcleos de Edinger-Westphal.'],
      [1.4, 'Miose', 'Fibras parassimpáticas do nervo oculomotor fazem sinapse no gânglio ciliar e contraem o esfíncter da pupila: a pupila diminui e protege a retina.', 'Inibição relativa do dilatador pupilar.', 'Ativação parassimpática ocular (efeito local).'],
      [3, 'Adaptação', 'A pupila permanece contraída enquanto a luz persiste. A frequência cardíaca praticamente não se altera — a resposta é localizada.', 'Estável.', 'Mantida enquanto houver luz.'],
    ],
    effects: { miosis: true },
  },
  calor: null, // definido em HEAT (variantes por temperatura)
};

export const ORDER = ['choque', 'frio', 'corte', 'luz', 'calor', 'comida'];
