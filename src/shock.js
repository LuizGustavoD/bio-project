// CHOQUE — estímulos elétricos sequenciais (eletrodos no antebraço direito)
// Conteúdo conforme o roteiro do projeto. Força relativa: ilustrativa (não há percentual universal).
export const SHOCK_HR0 = 72;
export const SHOCK_STAGES = [
  null,
  { nome: '1º estímulo', sub: 'Resposta inicial', tipo: 'Abalo isolado', rec: 'Poucas', force: 25, hr: 74, sns: 40, pns: 56,
    pulses: [0],
    txt: 'O primeiro estímulo eficaz desencadeia potenciais de ação nas fibras excitadas. O cálcio é liberado no citoplasma e inicia a interação entre actina e miosina. A força produzida depende da intensidade do estímulo, da posição dos eletrodos e da quantidade de unidades motoras recrutadas. A contração pode ser discreta ou mais evidente; não existe um percentual universal de força para esta etapa.',
    hrTxt: 'Pequena elevação da frequência cardíaca, possivelmente associada à resposta inicial ao estímulo: 72 → 74 bpm.',
    snsT: 'Leve ativação, resposta inicial ao estímulo.', pnsT: 'Leve redução do tônus vagal.' },
  { nome: '2º estímulo', sub: 'Possível somação', tipo: 'Somação', rec: 'Mais unidades', force: 45, hr: 76, sns: 46, pns: 51,
    pulses: [0, 0.07],
    txt: 'Se o segundo estímulo chegar antes do relaxamento completo, ainda pode haver cálcio disponível no citoplasma. A segunda resposta mecânica pode se somar à primeira e elevar a tensão. Se o intervalo for longo o suficiente, o músculo pode relaxar e produzir uma nova contração isolada, sem somação importante.',
    hrTxt: 'Aumento discreto, podendo envolver maior ativação simpática: 76 bpm.',
    snsT: 'Ativação simpática discreta.', pnsT: 'Redução discreta do freio vagal.' },
  { nome: '3º estímulo', sub: 'Aumento da tensão', tipo: 'Somação evidente', rec: 'Muitas unidades', force: 65, hr: 78, sns: 51, pns: 47,
    pulses: Array.from({ length: 8 }, (_, i) => i * 0.1),
    txt: 'Com estímulos próximos no tempo, a somação pode ficar mais evidente. Dependendo da intensidade, novas unidades motoras podem ser recrutadas. A tensão aumenta porque mais pontes cruzadas podem estar ativas ao mesmo tempo e/ou porque as contrações se sobrepõem. A frequência dos estímulos influencia se as contrações permanecem separadas ou começam a se fundir.',
    hrTxt: 'Continuidade da elevação da frequência cardíaca, dependendo da resposta autonômica: 78 bpm.',
    snsT: 'Ativação simpática moderada.', pnsT: 'Tônus vagal reduzido.' },
  { nome: '4º estímulo', sub: 'Aproximação do platô', tipo: 'Tetania incompleta', rec: 'Quase todas', force: 85, hr: 79, sns: 54, pns: 45,
    pulses: Array.from({ length: 25 }, (_, i) => i * 0.04),
    txt: 'Se o protocolo elevar progressivamente a intensidade ou a frequência, a força pode se aproximar de um nível máximo para aquelas condições. Quando quase todas as unidades motoras acessíveis já foram recrutadas, aumentar ainda mais a intensidade tende a produzir ganhos menores. Se a frequência estiver elevada, pode ocorrer tetania incompleta ou completa.',
    hrTxt: 'Aumento menos expressivo, sugerindo tendência à estabilização: 79 bpm.',
    snsT: 'Ativação simpática com tendência à estabilização.', pnsT: 'Tônus vagal reduzido, mas atuante.' },
  { nome: '5º estímulo', sub: 'Platô ou manutenção da força', tipo: 'Tetania completa (platô)', rec: 'Todas acessíveis', force: 90, hr: 80, sns: 55, pns: 44,
    pulses: Array.from({ length: 70 }, (_, i) => i * 0.02),
    txt: 'Se o recrutamento e a frequência já forem suficientes para a resposta máxima, o quinto estímulo pode não aumentar significativamente a força: observa-se um platô. Isso não significa que todo músculo humano tenha atingido um limite absoluto em qualquer situação, mas que foi alcançado o máximo mensurável dentro daquele protocolo. Estimulação prolongada pode causar fadiga e reduzir a força.',
    hrTxt: 'Frequência cardíaca próxima de um platô: 80 bpm.',
    snsT: 'Simpático (acelerador): noradrenalina e adrenalina nos receptores beta-1, cronotropismo e inotropismo positivos.', pnsT: 'Parassimpático (freio): acetilcolina em receptores muscarínicos, cronotropismo negativo; equilibra a resposta.' },
];
export const SHOCK_EXPLAIN = '<p class="d-lead" style="margin-top:8px"><b>Por que a frequência cardíaca tende a estabilizar?</b> A resposta cardiovascular não aumenta necessariamente na mesma proporção dos estímulos: o organismo equilibra a atividade simpática e parassimpática. Os dois sistemas atuam nas mesmas estruturas do coração, principalmente no nó sinoatrial (o marcapasso natural), no nó atrioventricular e no músculo cardíaco:</p><ul class="d-list"><li><b>Parassimpático (o freio):</b> libera acetilcolina, que se liga a receptores muscarínicos (M2): diminui a frequência cardíaca (cronotropismo negativo) e reduz a velocidade de condução do estímulo elétrico no nó atrioventricular.</li><li><b>Simpático (o acelerador):</b> libera noradrenalina (e as adrenais liberam adrenalina), que se ligam aos receptores beta-1: aumenta a frequência cardíaca (cronotropismo positivo) e a força de contração (inotropismo positivo).</li></ul>';

export function makeShockScenario() {
  const TASER_INTRO_PLACEHOLDER = TASER_PHASES.intro;
  return {
    nome: 'Choque', local: 'Taser, dois pontos de contato no corpo', interactive: true, shock: true, total: 600, stimAt: 0,
    resumo: 'Respostas musculares e cardiovasculares a estímulos elétricos sequenciais.',
    base: 'Um estímulo elétrico aplicado por eletrodos pode despolarizar estruturas excitáveis. Quando o estímulo alcança o limiar, é gerado um potencial de ação. Na estimulação indireta, esse potencial percorre o nervo motor e alcança a junção neuromuscular, onde a acetilcolina transmite o sinal à fibra muscular. Na fibra, o potencial de ação se propaga pelo sarcolema e pelos túbulos T e libera cálcio (Ca²⁺) do retículo sarcoplasmático; o cálcio liga-se à troponina, desloca a tropomiosina e permite a interação entre actina e miosina. O ciclo das pontes cruzadas, dependente de ATP, produz tensão e encurtamento. Dois fenômenos elevam a força: recrutamento de mais unidades motoras e somação temporal; com frequência suficientemente alta, as respostas se fundem em contração tetânica.',
    timeNote: 'Força relativa ilustrativa; frequência cardíaca dos 5 primeiros disparos conforme o roteiro. Os estágios de acidose, potássio, lesão muscular e arritmia a partir de exposições repetidas e prolongadas são extrapolados de estudos com voluntários (até 15 s) e de modelos animais de exposição extrema.',
    keys: [[0, 34, 62, SHOCK_HR0]], steps: [], events: [],
    phases: [[0, 'Taser pronto: fundamentos fisiológicos', TASER_INTRO_PLACEHOLDER + ' Um estímulo que alcança o limiar gera um potencial de ação; na estimulação indireta ele percorre o nervo motor até a junção neuromuscular, onde a acetilcolina transmite o sinal à fibra muscular. O cálcio liberado pelo retículo sarcoplasmático permite a interação entre actina e miosina e a contração. Mire e clique no corpo para disparar.', 'Tônus simpático de repouso.', 'Tônus vagal de repouso, FC 72 bpm.']],
  };
}

// ---- TASER: disparos adicionais (6º em diante) com base na literatura de armas de condução elétrica ----
export const TASER = { hz: 19, cycle: 5 };
export function taserStage(n, transcardiac) {
  const E = n * 5; // segundos de exposição acumulada (ciclos padrão de 5 s)
  const hr = n <= 5 ? SHOCK_STAGES[n].hr : Math.min(118, 80 + (n - 5) * 3);
  const acid = E < 20 ? 0 : E < 35 ? 1 : E < 60 ? 2 : 3;
  const k = E < 35 ? 0 : E < 60 ? 1 : 2;
  const ck = E < 25 ? 0 : E < 50 ? 1 : E < 70 ? 2 : 3;
  const vfAt = transcardiac ? 60 : 100;
  const rhythm = E >= vfAt ? 'vf' : E >= 70 ? 'irregular' : 'sinus';
  return { E, hr, acid, k, ck, rhythm, sns: Math.min(92, 55 + (n - 5) * 3), pns: Math.max(18, 44 - (n - 5) * 2) };
}
export const TASER_PHASES = {
  intro: 'O <b>taser</b> (arma de condução elétrica) aplica corrente entre dois pontos de contato no corpo. Ele libera pulsos elétricos em alta frequência, <b>19 pulsos por segundo</b> em modelos como o X26, em ciclos de <b>5 segundos</b>, despolarizando os neurônios motores na região entre os dois pontos ("zona de captura"). Isso causa contração muscular involuntária e incapacitação neuromuscular. Quanto maior a distância entre os pontos, maior a área de músculo capturada. Os cinco primeiros disparos seguem a sequência fisiológica do roteiro; a partir do 6º, aplicam-se dados de exposição prolongada e repetida.',
  15: ['Exposição acumulada de 15 s', 'Estudos com voluntários saudáveis expostos a 15 s contínuos ou a 3 disparos de 5 s não mostraram alterações cardíacas clinicamente importantes nem troponina positiva, e a respiração não foi prejudicada (o volume corrente aumentou). Após um disparo de 5 s, a ventilação e o lactato sobem e o pH cai levemente, sem importância clínica, voltando ao normal em até uma hora. Nesses estudos, a FC e a pressão já estavam mais altas antes do disparo, pela ansiedade da expectativa.'],
  35: ['Além do que foi estudado em humanos', 'Poucos estudos avaliaram exposições acima de 15 s; por isso, recomenda-se evitar acionamentos contínuos ou repetidos por mais tempo. A contração muscular intensa e prolongada aumenta a produção de ácido lático (acidose) e libera potássio das fibras musculares.'],
  60: ['Acidose e lesão muscular', 'Em modelos animais, exposições longas ou repetidas causaram hipercalemia (potássio alto), acidemia e mioglobinemia. A rabdomiólise (lesão das fibras musculares, com liberação de CK e mioglobina) é possível com uso repetido e prolongado.'],
  70: ['Risco de arritmia', 'A combinação de acidose grave, potássio elevado e catecolaminas altas aumenta a instabilidade elétrica do coração: surgem arritmias. Este estágio é uma extrapolação de modelos animais de exposição extrema.'],
  vf: ['Fibrilação ventricular e parada cardíaca', 'A desorganização elétrica do coração evolui para fibrilação ventricular: o coração deixa de bombear sangue (parada cardíaca). Em humanos, a fibrilação após o uso do taser é rara e costuma estar associada a fatores como drogas, esforço extremo ou disparos sobre o coração; aqui ela resulta da exposição extrema simulada.'],
  trans: ['Disparo sobre o coração (transcardíaco)', 'Os pontos de contato ficaram em lados opostos do coração ou muito próximos a ele. Teoricamente, uma descarga sobre o coração na fase vulnerável do ciclo cardíaco pode causar fibrilação ventricular. O risco é considerado muito baixo, mas é maior do que com os pontos de contato longe do tórax.'],
};
