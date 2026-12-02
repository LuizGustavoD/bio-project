// Dados anatômicos reais derivados do BodyParts3D (DBCLS, CC BY 4.0) — ver anatomy.json
import A from './anatomy.json';
export const CORD = A.cord;
export const CAUDA = A.cauda;
export const LEVEL = A.level;
export const CNS = A.cns;
export const EYES = A.eyes;
export const REF = A.ref;
export const HEART_CENTER = A.heartCenter;
export const GANGLIA = A.ganglia;
export function cordAt(y) {
  const all = CORD.concat(CAUDA.slice(1));
  if (y >= all[0][1]) return all[0];
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i], b = all[i + 1];
    if (y <= a[1] && y >= b[1]) { const t = (a[1] - y) / (a[1] - b[1] || 1); return [0, y, a[2] + (b[2] - a[2]) * t]; }
  }
  return all[all.length - 1];
}
export function nerveDefs() {
  return Object.entries(A.nerves).map(([id, pts]) => {
    const side = id.slice(-1); const core = id.slice(0, -1);
    const m = core.match(/^intercostal(\d+)$/);
    const dig = core.startsWith('digital');
    const base = m ? 'intercostal' : dig ? (core.includes('Uln') ? 'ulnar' : 'mediano') : core;
    return { id, base, side, pts, level: m ? +m[1] : undefined, thin: dig };
  });
}
// Categorias, cores e descrições
export const INFO = {
  plexoBraquial: { nome: 'Plexo braquial', tipo: 'snp', f: 'Rede de raízes C5–T1 que origina os nervos do membro superior; conduz sinais sensitivos e motores entre o braço e a medula.' },
  mediano: { nome: 'Nervo mediano', tipo: 'snp', f: 'Sensibilidade da palma (polegar ao anelar) e motricidade dos flexores do antebraço e músculos tenares.' },
  ulnar: { nome: 'Nervo ulnar', tipo: 'snp', f: 'Sensibilidade do 4º e 5º dedos; inerva a musculatura intrínseca da mão.' },
  radial: { nome: 'Nervo radial', tipo: 'snp', f: 'Inerva os extensores do braço e antebraço; sensibilidade do dorso da mão.' },
  musculocutaneo: { nome: 'Nervo musculocutâneo', tipo: 'snp', f: 'Motor para bíceps e braquial — participa da flexão do cotovelo no reflexo de retirada.' },
  femoral: { nome: 'Nervo femoral', tipo: 'snp', f: 'Raízes L2–L4; motor do quadríceps e sensibilidade da face anterior da coxa.' },
  safeno: { nome: 'Nervo safeno', tipo: 'snp', f: 'Ramo sensitivo do femoral; sensibilidade da face medial da perna e do pé.' },
  isquiatico: { nome: 'Nervo isquiático', tipo: 'snp', f: 'Maior nervo do corpo (L4–S3); inerva a parte posterior da coxa, perna e pé.' },
  tibial: { nome: 'Nervo tibial', tipo: 'snp', f: 'Sensibilidade da planta do pé; motor dos flexores plantares (panturrilha).' },
  fibular: { nome: 'Nervo fibular comum', tipo: 'snp', f: 'Inerva os músculos dorsiflexores e a pele do dorso do pé.' },
  intercostal: { nome: 'Nervo intercostal', tipo: 'snp', f: 'Ramos anteriores torácicos: sensibilidade da parede torácica/abdominal e músculos intercostais.' },
  optico: { nome: 'Nervo óptico (II)', tipo: 'snc', f: 'Conduz a informação visual da retina ao quiasma óptico; via aferente do reflexo fotomotor.' },
  tratoOptico: { nome: 'Trato óptico', tipo: 'snc', f: 'Leva fibras da retina ao núcleo geniculado lateral e à área pré-tectal (reflexo pupilar).' },
  oculomotor: { nome: 'Nervo oculomotor (III)', tipo: 'para', f: 'Contém fibras parassimpáticas do núcleo de Edinger-Westphal → gânglio ciliar → esfíncter da pupila (miose).' },
  vago: { nome: 'Nervo vago (X)', tipo: 'para', f: 'Principal nervo parassimpático: reduz a frequência cardíaca (nó sinoatrial) e regula vísceras torácicas e abdominais.' },
  cadeiaSimpatica: { nome: 'Tronco simpático', tipo: 'simp', f: 'Cadeia de gânglios paravertebrais (T1–L2) onde neurônios pré-ganglionares fazem sinapse; distribui a resposta simpática.' },
  cardiacoSimp: { nome: 'Nervos cardíacos simpáticos', tipo: 'simp', f: 'Fibras de T1–T4 que liberam noradrenalina no coração: ↑ frequência e ↑ força de contração.' },
  esplancnico: { nome: 'Nervo esplâncnico maior', tipo: 'simp', f: 'Fibras pré-ganglionares (T5–T9) que estimulam a medula adrenal a liberar adrenalina.' },
  digitalMed1: null,
  medula: { nome: 'Medula espinhal', tipo: 'snc', f: 'Conduz informações entre o encéfalo e o corpo e integra reflexos (como o de retirada) sem depender do encéfalo.' },
  cauda: { nome: 'Cauda equina', tipo: 'snc', f: 'Raízes lombares e sacrais abaixo do término da medula (L1–L2).' },
  encefalo: { nome: 'Encéfalo — córtex cerebral', tipo: 'snc', f: 'Integra e interpreta os estímulos; o córtex somatossensorial gera a percepção consciente (dor, frio, calor).' },
  cerebelo: { nome: 'Cerebelo', tipo: 'snc', f: 'Coordena movimentos e postura; participa do ajuste motor nas respostas de retirada.' },
  tronco: { nome: 'Tronco encefálico', tipo: 'snc', f: 'Contém centros cardiovasculares e respiratórios do bulbo, núcleos do vago e vias ascendentes/descendentes.' },
  hipotalamo: { nome: 'Hipotálamo', tipo: 'snc', f: 'Centro integrador do sistema nervoso autônomo e da termorregulação (área pré-óptica).' },
  talamo: { nome: 'Tálamo', tipo: 'snc', f: 'Estação de retransmissão das vias sensitivas (espinotalâmica) para o córtex.' },
  pretectal: { nome: 'Área pré-tectal / Edinger-Westphal', tipo: 'para', f: 'Integra o reflexo fotomotor e envia comandos parassimpáticos bilaterais às pupilas.' },
  bulbo: { nome: 'Bulbo — centro cardiovascular', tipo: 'snc', f: 'Ajusta a atividade simpática e vagal para o coração e os vasos (barorreflexo).' },
  ganglio: { nome: 'Gânglio simpático paravertebral', tipo: 'simp', f: 'Local de sinapse entre neurônios pré e pós-ganglionares simpáticos.' },
  coracao: { nome: 'Coração', tipo: 'orgao', f: 'Órgão-alvo: simpático aumenta FC e contratilidade; parassimpático (vago) reduz a FC.' },
  adrenal: { nome: 'Glândula adrenal (medula)', tipo: 'orgao', f: 'Libera adrenalina e noradrenalina na circulação sob estímulo simpático — amplifica a resposta de estresse.' },
  rim: { nome: 'Rim', tipo: 'orgao', f: 'Recebe inervação simpática que regula fluxo sanguíneo renal e liberação de renina.' },
  olho: { nome: 'Olho — pupila', tipo: 'orgao', f: 'Parassimpático contrai a pupila (miose); simpático a dilata (midríase).' },
};
