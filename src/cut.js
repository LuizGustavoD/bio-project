// CORTE — cenário interativo baseado em perda sanguínea (hemorragia)
// Referências: ATLS (American College of Surgeons) — classes de choque hemorrágico;
// volume sanguíneo ≈ 70 mL/kg (≈ 5 L em adulto de 70 kg); resposta bifásica à hemorragia
// (fase simpatoexcitatória → fase de simpatoinibição/bradicardia por volta de 30% de perda).
export const BLOOD_VOLUME = 5000;   // mL (adulto de 70 kg)
export const ARREST_FRAC = 0.5;     // parada cardíaca no simulador ao atingir 50% de perda
export const MAX_CUTS = Infinity;
export const MIN_PER_SEC = 0.1;     // 1 s de simulação = 6 s de sangramento

// sangramento por comprimento do corte (profundidade não é medida: cortes maiores
// são tratados como mais profundos, com maior chance de atingir vasos de maior calibre)
export function bleedFor(cm) {
  const rate0 = Math.min(90, 1.2 * Math.pow(cm, 1.4)); // mL/min no início (cortes de pele raramente atingem grandes artérias)
  const tau = 3 + 0.8 * cm;                      // min — hemostasia (coágulo + vasoconstrição)
  const tipo = cm < 3 ? 'superficial, sangramento capilar, que tende a parar sozinho'
    : cm < 8 ? 'médio, atinge o subcutâneo, sangramento venoso contínuo'
      : 'extenso/profundo, pode atingir vasos de maior calibre, sangramento intenso';
  return { rate0, tau, total: rate0 * tau, tipo };
}

export const CLASSES = [
  { min: 0, nome: 'Sem perda', cls: 0 },
  { min: 0.0001, nome: 'Classe I (< 15%)', cls: 1,
    title: 'Hemorragia classe I',
    txt: 'Perda de até 15% do volume sanguíneo (até ~750 mL). A FC está normal ou pouco elevada; não há alteração da pressão arterial, da pressão de pulso nem da frequência respiratória. Barorreceptores começam a ativar o simpático.',
    sns: 'Ativação reflexa inicial (barorreceptores).', pns: 'Leve redução do tônus vagal.' },
  { min: 0.15, nome: 'Classe II (15–30%)', cls: 2,
    title: 'Hemorragia classe II: 15 a 30%',
    txt: 'Perda de 750 a 1.500 mL. FC de 100 a 120 bpm, pressão sistólica ainda normal, pressão de pulso diminuída, frequência respiratória de 20 a 30 irpm e ansiedade leve. O simpático provoca vasoconstrição periférica e a adrenal libera catecolaminas para manter a pressão.',
    sns: 'Simpatoexcitação: ↑ FC e ↑ contratilidade (receptores beta-1) e vasoconstrição (receptores alfa-1).', pns: 'Retirada vagal.' },
  { min: 0.30, nome: 'Classe III (30–40%)', cls: 3,
    title: 'Hemorragia classe III: 30 a 40%',
    txt: 'Perda de 1.500 a 2.000 mL. FC de 120 a 140 bpm, queda da pressão arterial, frequência respiratória de 30 a 40 irpm, ansiedade e confusão. Por volta de 30% de perda pode surgir uma segunda fase da resposta: retirada do tônus simpático e bradicardia relativa por reflexo cardioinibitório (tipo Bezold-Jarisch), com queda acentuada da pressão.',
    sns: 'Próximo do máximo; pode começar a retirada simpática (2ª fase).', pns: 'Possível ativação vagal reflexa (Bezold-Jarisch).' },
  { min: 0.40, nome: 'Classe IV (> 40%)', cls: 4,
    title: 'Hemorragia classe IV: mais de 40%',
    txt: 'Perda acima de 2.000 mL: os mecanismos compensatórios falham. Pressão arterial muito baixa, frequência respiratória acima de 35 irpm, confusão e letargia. A FC muito alta pode dar lugar a bradicardia pouco antes da parada cardíaca.',
    sns: 'Falência da compensação: simpatoinibição.', pns: 'Reflexo vagal pré-terminal.' },
];
export function classOf(frac) { let c = CLASSES[0]; for (const k of CLASSES) if (frac >= k.min) c = k; return c; }

// alvo fisiológico em função da fração de sangue perdida
const seg = (x, pts) => { for (let i = 0; i < pts.length - 1; i++) { const [a, va] = pts[i], [b, vb] = pts[i + 1]; if (x <= b) return va + (vb - va) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
export function hemoTargets(f) {
  if (f >= ARREST_FRAC) return { hr: 0, sns: 0, pns: 0, sys: 0 };
  return {
    hr: seg(f, [[0, 70], [0.15, 95], [0.30, 120], [0.40, 140], [0.45, 146], [0.5, 38]]),
    sns: seg(f, [[0, 34], [0.15, 54], [0.30, 76], [0.40, 90], [0.45, 92], [0.5, 25]]),
    pns: seg(f, [[0, 62], [0.15, 47], [0.30, 33], [0.40, 25], [0.45, 26], [0.5, 46]]),
    sys: seg(f, [[0, 120], [0.15, 118], [0.30, 110], [0.40, 85], [0.45, 70], [0.5, 40]]),
  };
}

export function makeCutScenario() {
  return {
    nome: 'Corte', local: 'Cortes com bisturi e perda sanguínea', interactive: true, cut: true, total: 900, stimAt: 0,
    resumo: 'Cortes ativam nociceptores e provocam sangramento; a gravidade depende do volume de sangue perdido.',
    base: 'A lesão ativa nociceptores; o SNC processa a dor e ativa o simpático, com liberação de adrenalina e noradrenalina (adrenais e terminações simpáticas). Adrenalina e noradrenalina atuam nos receptores beta-1 do coração (↑ FC e força de contração); a noradrenalina, nos receptores alfa-1 dos vasos, causa vasoconstrição. O risco de morte por cortes vem da perda de sangue (exsanguinação), não do número de cortes: o volume sanguíneo de um adulto é cerca de 70 mL/kg (cerca de 5 L em 70 kg). Pela classificação ATLS: classe I abaixo de 15%, II de 15 a 30%, III de 30 a 40% e IV acima de 40%. Acima de 40% os mecanismos compensatórios falham e a perda é imediatamente ameaçadora à vida. No simulador, a parada cardíaca ocorre ao atingir 50% de perda. Quantos cortes isso exige depende do tamanho de cada corte: estimativa de cerca de 32 cortes de 5 cm, 8 de 10 cm, 4 de 15 cm ou 2 de 20 cm; cortes de 2 cm praticamente param sozinhos.',
    timeNote: 'O sangramento por centímetro de corte é estimado (a profundidade real não é medida). Tempo acelerado: 1 s de simulação = 6 s de sangramento.',
    keys: [[0, 34, 62, 70]], steps: [], events: [],
    phases: [[0, 'Bisturi pronto', 'Arraste o bisturi sobre a pele para cortar. Um adulto de 70 kg tem cerca de 5 litros de sangue (cerca de 70 mL/kg). Cada corte ativa nociceptores e sangra conforme o seu tamanho; o volume perdido define a classe de hemorragia (ATLS) e a resposta do sistema nervoso autônomo.', 'Tônus simpático basal.', 'Tônus vagal de repouso.']],
  };
}
