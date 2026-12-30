/* ==========================================================================
   TK151 · Painel de Atendimentos (protótipo)
   Aba Indicadores: leitura do dia. Abas Especialista, Recorrência, Carteira e Analista:
   kanbans em que o especialista acompanha os atendimentos por visões diferentes
   e entra junto com o analista (botão ATUAR).
   Os dados são fictícios, gerados com semente fixa: todas as abas leem a mesma
   lista, então todo filtro vale para as duas.
   ========================================================================== */
(function () {
'use strict';

const RAIZ = montarTelaTicket('tk151');

/* ------------------------------- utilitários ------------------------------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sem = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const hhmm = m => { m = Math.max(0, Math.round(m)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const dur = m => { m = Math.max(0, Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const iniciais = u => u.split('.').map(p => p[0]).join('').slice(0, 2).toUpperCase();
const soma = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

let seed = 151;
function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function pesado(arr, w) { const tot = soma(arr, w); let r = rnd() * tot; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; }
function normal(m, sd) { return m + sd * Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()); }

/* "agora" do protótipo: 23/12/2026 às 14:35, andando com o relógio */
const AGORA_BASE = 14 * 60 + 35;
/* expediente do suporte: 08:00 às 17:30, e às 17:00 na sexta (vale para todas as abas) */
const DIA_D = new Date(2026, 11, 23);   // o dia do protótipo
const fimDoDia = d => (d.getDay() === 5 ? 17 * 60 : 17 * 60 + 30);
const EXP_INI = 8 * 60, EXP_FIM = fimDoDia(DIA_D);
const T0 = Date.now();
const agora = () => AGORA_BASE + (Date.now() - T0) / 60000;
const EU = 'igor.avelar';

/* ------------------------------ catálogos ------------------------------ */
const MODULOS = {
  CO: 'Contabilidade', CM: 'Compras e Licitação', PC: 'Prestação de Contas', AR: 'Arrecadação',
  FP: 'Folha de Pagamento', ED: 'Educação', PA: 'Patrimônio', PO: 'Protocolo',
};

const PROBLEMAS = [
  { id: 'p1',  mod: 'FP', tela: 'FP195', area: 'Integração Colare', tit: 'Retificação da homologação não envia o candidato incluído', classe: 'Investigar', w: 6 },
  { id: 'p2',  mod: 'FP', tela: 'FP017', area: 'eSocial',           tit: 'Evento S-1200 rejeitado por duplicidade no eSocial', classe: 'Investigar', w: 5 },
  { id: 'p3',  mod: 'FP', tela: 'FP029', area: 'Processar folha',   tit: 'Cálculo do 13º com média de horas extras divergente', classe: 'Investigar', w: 4 },
  { id: 'p4',  mod: 'FP', tela: 'FP024', area: 'Ficha financeira',  tit: 'Como reemitir a ficha financeira de servidor desligado', classe: 'Orientar', w: 2 },
  { id: 'p5',  mod: 'CO', tela: 'CO012', area: 'Empenho',           tit: 'Empenho não liquida: saldo de dotação insuficiente', classe: 'Investigar', w: 5 },
  { id: 'p6',  mod: 'CO', tela: 'CO101', area: 'Balancete',         tit: 'Balancete de dezembro não fecha com o razão', classe: 'Investigar', w: 3 },
  { id: 'p7',  mod: 'CO', tela: 'CO045', area: 'Liquidação',        tit: 'Onde anexar a nota fiscal na liquidação', classe: 'Orientar', w: 3 },
  { id: 'p8',  mod: 'CM', tela: 'CM033', area: 'Contratos',         tit: 'Aditivo de contrato não aparece no portal da transparência', classe: 'Investigar', w: 4 },
  { id: 'p9',  mod: 'CM', tela: 'CM020', area: 'Licitação',         tit: 'Como cadastrar lote com cota reservada para ME/EPP', classe: 'Orientar', w: 3 },
  { id: 'p10', mod: 'CM', tela: 'CM051', area: 'Ata de registro',   tit: 'Saldo da ata de registro de preços zerado após adesão', classe: 'Investigar', w: 2 },
  { id: 'p11', mod: 'PC', tela: 'PC015', area: 'Envio Colare',      tit: 'Envio ao Colare sai com o JSON incompleto', classe: 'Investigar', w: 4 },
  { id: 'p12', mod: 'PC', tela: 'PC030', area: 'SICONFI',           tit: 'Matriz de saldos contábeis rejeitada no SICONFI', classe: 'Investigar', w: 2 },
  { id: 'p13', mod: 'AR', tela: 'AR044', area: 'Guia DAM',          tit: 'Guia DAM emitida com vencimento errado', classe: 'Investigar', w: 4 },
  { id: 'p14', mod: 'AR', tela: 'AR010', area: 'IPTU',              tit: 'Reprocessar o lançamento do IPTU 2027', classe: 'Serviço', w: 3 },
  { id: 'p15', mod: 'ED', tela: 'ED005', area: 'Matrícula',         tit: 'Rematrícula em lote para o ano letivo de 2027', classe: 'Orientar', w: 2 },
  { id: 'p16', mod: 'PA', tela: 'PA012', area: 'Inventário',        tit: 'Depreciação mensal não calculada para bens novos', classe: 'Investigar', w: 1 },
  { id: 'p17', mod: 'PO', tela: 'PO002', area: 'Protocolo',         tit: 'Como apensar protocolos de anos diferentes', classe: 'Orientar', w: 1 },
];
const PROB = Object.fromEntries(PROBLEMAS.map(p => [p.id, p]));

const CLIENTES = ['planaltina', 'pirenopolis', 'hidrolandia', 'santahelena', 'acreuna', 'fazendanova', 'mozarlandia',
  'santabarbara', 'taquaral', 'damolandia', 'saopatricio', 'aparecidadoriodoce', 'faina', 'inaciolandia', 'posse',
  'cocalzinho', 'goianesia', 'itaberai', 'uruacu', 'niquelandia', 'jaragua', 'orizona'];
const CONTATOS = ['Daniel', 'Mariana', 'Rosângela', 'Cláudio', 'Patrícia', 'Luciana', 'Renato', 'Simone', 'Edson', 'Juliana',
  'Fábio', 'Adriana', 'Marcos', 'Kelly', 'Tatiane', 'Vanessa', 'Rogério', 'Sandra', 'Wesley', 'Cristiane'];

const ANALISTAS = [
  ['ana.ribeiro', 'EQUIPE 01', 'ocupado', .55], ['bruno.teles', 'EQUIPE 01', 'ocupado', .15],
  ['carla.mendes', 'EQUIPE 02', 'online', .4], ['diego.prado', 'EQUIPE 02', 'pausa', .1],
  ['elisa.moura', 'EQUIPE 03', 'ocupado', .5], ['felipe.rocha', 'EQUIPE 03', 'online', .25],
  ['gabriela.nunes', 'EQUIPE 04', 'ocupado', .35], ['hugo.leal', 'EQUIPE 04', 'indisponivel', .05],
  ['iara.campos', 'EQUIPE 05', 'ocupado', .45], ['joao.vidal', 'EQUIPE 05', 'online', .2],
  ['karina.lopes', 'EQUIPE 06', 'ocupado', .3], ['lucas.freire', 'EQUIPE 06', 'indisponivel', .1],
  ['marcos.brito', 'EQUIPE 03', 'ocupado', .6], ['nadia.souza', 'EQUIPE 02', 'pausa', .2],
].map(([u, eq, st, vf]) => ({ u, eq, st, vf }));
ANALISTAS.forEach((a, i) => { a.desde = AGORA_BASE - (6 + (i * 53) % 170); });
/* quem está em pausa: o motivo marcado na TK150 e há quanto tempo */
ANALISTAS.filter(a => a.st === 'pausa').forEach((a, i) => { a.motivo = ['Café', 'Almoço', 'Reunião'][i % 3]; a.desde = AGORA_BASE - (8 + i * 11); });
const ANA = Object.fromEntries(ANALISTAS.map(a => [a.u, a]));
const CARTEIRAS = ['EQUIPE 01', 'EQUIPE 02', 'EQUIPE 03', 'EQUIPE 04', 'EQUIPE 05', 'EQUIPE 06'];
const carteiraDoCliente = t => CARTEIRAS[[...t].reduce((s, c) => s + c.charCodeAt(0), 0) % CARTEIRAS.length];

/* marcações que o VicentiFULL dá ao ler a conversa: grupo e gravidade */
const GRUPOS = [
  { k: 'TEC', n: 'Técnicos' }, { k: 'CON', n: 'Condução' }, { k: 'SUG', n: 'Sugestão' }, { k: 'CLI', n: 'Cliente' },
];
const MARCAS = [
  ['ORIENTACAO_ERRADA', 'Orientação errada', 'TEC', 'critica', 'O analista indicou um caminho que não resolve; precisou ser corrigido depois.'],
  ['ANALISTA_NAO_RESOLVE', 'Analista não resolve', 'TEC', 'critica', 'Várias rodadas sem avanço: o caso pede alguém com mais domínio do módulo.'],
  ['POSSIVEL_DEFEITO', 'Possível defeito', 'TEC', 'critica', 'O comportamento descrito não é o esperado do sistema: vale abrir para desenvolvimento.'],
  ['ANALISTA_PERDIDO', 'Analista perdido', 'TEC', 'atencao', 'Perguntas que não levam à causa; o analista ainda não entendeu o problema.'],
  ['ORIENTACAO_SEM_CONTEXTO', 'Orientação sem contexto', 'TEC', 'atencao', 'A resposta é genérica e ignora o que o cliente já contou.'],
  ['ORIENTACAO_VAGA', 'Orientação vaga', 'TEC', 'leve', 'Faltou indicar tela, aba ou passo exato.'],
  ['SEM_RETORNO', 'Sem retorno', 'CON', 'atencao', 'O cliente escreveu e ficou sem resposta por muito tempo.'],
  ['FALA_RUIM', 'Fala ruim do analista', 'CON', 'atencao', 'Tom seco ou frase que pode soar como descaso.'],
  ['PERGUNTA_REPETIDA', 'Pergunta repetida', 'CON', 'leve', 'O analista perguntou algo que o cliente já tinha informado.'],
  ['ONUS_CLIENTE', 'Ônus ao cliente', 'CON', 'leve', 'Pediu ao cliente um trabalho que a Centi poderia fazer.'],
  ['PERGUNTA_IGNORADA', 'Pergunta ignorada', 'CON', 'leve', 'Uma pergunta do cliente ficou sem resposta.'],
  ['PERGUNTA_IGNORADA_VICENTI', 'Pergunta ignorada pelo Vicenti', 'CON', 'leve', 'Na triagem, o Vicenti deixou uma pergunta sem resposta.'],
  ['DESCOBERTA', 'Descoberta', 'CON', 'positiva', 'O analista encontrou a causa real do problema.'],
  ['PASSO_A_PASSO', 'Passo a passo', 'CON', 'positiva', 'Orientação clara, com tela e caminho completos.'],
  ['BOA_CONDUCAO', 'Boa condução', 'CON', 'positiva', 'Conversa objetiva, cordial e com fechamento confirmado.'],
  ['RETORNO_PROATIVO', 'Retorno proativo', 'CON', 'positiva', 'O analista voltou ao cliente antes de ser cobrado.'],
  ['USAR_VICENTIFULL', 'Usar VicentiFULL', 'SUG', 'critica', 'O VicentiFULL tem base para este caso e não foi acionado.'],
  ['ATENDIMENTO_EVITAVEL', 'Atendimento evitável', 'SUG', 'atencao', 'O próprio Vicenti poderia ter resolvido sem escalar.'],
  ['RESPOSTA_EXISTE', 'Resposta já existia', 'SUG', 'atencao', 'Há artigo ou atendimento anterior com a solução.'],
  ['VICENTIFULL_USADO', 'VicentiFULL usado', 'SUG', 'info', 'O analista acionou o VicentiFULL na triagem.'],
  ['SEM_RESPOSTA_CLIENTE', 'Sem resposta do cliente', 'CLI', 'leve', 'O cliente parou de responder.'],
  ['MUDANCA_ASSUNTO', 'Mudança de assunto', 'CLI', 'leve', 'O cliente trouxe outro problema no meio da conversa.'],
  ['PROBLEMA_ERRADO', 'Problema errado', 'CLI', 'leve', 'O cliente descreveu um problema diferente do real.'],
  ['CLIENTE_TROUXE_CAUSA', 'Cliente trouxe a causa', 'CLI', 'positiva', 'O cliente já chegou com a causa identificada.'],
].map(([c, n, g, gr, d]) => ({ c, n, g, gr, d }));
const MK = Object.fromEntries(MARCAS.map(m => [m.c, m]));
/* marcas que fazem sentido antes de um analista entrar na conversa */
const SEM_ANALISTA = ['POSSIVEL_DEFEITO', 'PERGUNTA_IGNORADA_VICENTI', 'ATENDIMENTO_EVITAVEL', 'RESPOSTA_EXISTE', 'MUDANCA_ASSUNTO', 'PROBLEMA_ERRADO', 'CLIENTE_TROUXE_CAUSA'];
const PESO = { critica: 9, atencao: 5, leve: 1, positiva: 0, info: 0 };

const HUMOR = {
  irritado:   { ic: 'fa-angry', t: 'Irritado' },
  ansioso:    { ic: 'fa-frown', t: 'Ansioso' },
  neutro:     { ic: 'fa-meh', t: 'Neutro' },
  satisfeito: { ic: 'fa-smile', t: 'Satisfeito' },
};

const COMPORTAMENTOS = [
  ['Cliente experiente', a => a.perfil === 'Experiente'],
  ['Cliente iniciante', a => a.perfil === 'Iniciante'],
  ['Cliente irritado', a => a.humor === 'irritado'],
  ['Cliente ansioso', a => a.humor === 'ansioso'],
  ['Cliente satisfeito', a => a.humor === 'satisfeito'],
  ['Cliente recorrente', a => a.recorrente],
  ['Cliente sem resposta', a => a.marcas.includes('SEM_RESPOSTA_CLIENTE')],
  ['Analista sem retorno', a => a.marcas.includes('SEM_RETORNO')],
  ['Analista com boa condução', a => a.marcas.some(m => ['BOA_CONDUCAO', 'PASSO_A_PASSO', 'RETORNO_PROATIVO'].includes(m))],
];

/* ------------------------------ dados do dia ------------------------------ */
function gerar() {
  const L = [];
  let nFila = 0;
  const ativos = ANALISTAS.filter(a => a.st !== 'indisponivel' || rnd() < .3);
  for (let i = 0; i < 88; i++) {
    const p = pesado(PROBLEMAS, x => x.w);
    const r0 = rnd();
    const ini = Math.round(Math.min(AGORA_BASE - 1, Math.max(EXP_INI + 1, r0 < .42 ? normal(575, 50) : r0 < .74 ? normal(820, 45) : EXP_INI + 1 + rnd() * (AGORA_BASE - EXP_INI - 1))));
    const idade = AGORA_BASE - ini;
    let st;
    if (idade < 32 && nFila < 6 && rnd() < .55) { st = 'fila'; nFila++; }
    else if (idade > 80) st = rnd() < .86 ? 'resolvido' : 'inativo';
    else if (idade > 40) st = rnd() < .45 ? 'resolvido' : rnd() < .4 ? 'inativo' : 'andamento';
    else st = 'andamento';

    const analista = st === 'fila' ? null : pick(ativos);
    const cli = pick(CLIENTES);
    const primeira = st === 'fila' ? null : Math.max(1, Math.round(Math.abs(normal(3, 4))));
    let fim = null, ult = null;
    if (st === 'resolvido') fim = Math.min(AGORA_BASE - 3, ini + primeira + Math.round(8 + rnd() * 60));
    if (st === 'inativo') ult = AGORA_BASE - Math.round(42 + rnd() * Math.min(110, idade - 10));
    if (st === 'inativo') ult = Math.max(ini + primeira + 3, ult);   // a última mensagem nunca vem antes do início
    if (st === 'andamento') ult = AGORA_BASE - Math.round(rnd() * 12);

    const vf = !!analista && rnd() < analista.vf;
    const marcas = [];
    const qtd = Math.floor(rnd() * (st === 'resolvido' ? 3 : 4));
    for (let k = 0; k < qtd; k++) {
      const m = pesado(MARCAS.filter(x => x.c !== 'VICENTIFULL_USADO' && x.c !== 'USAR_VICENTIFULL'),
        x => x.gr === 'positiva' ? (st === 'resolvido' ? 4 : 1.5) : x.gr === 'critica' ? .8 : 1.6);
      if (!marcas.includes(m.c)) marcas.push(m.c);
    }
    if (vf) marcas.push('VICENTIFULL_USADO');
    else if (analista && rnd() < .32) marcas.push('USAR_VICENTIFULL');
    // na fila nenhum analista falou ainda: só ficam as marcas do cliente, do Vicenti e do sistema
    if (st === 'fila') for (let k = marcas.length - 1; k >= 0; k--) if (!SEM_ANALISTA.includes(marcas[k])) marcas.splice(k, 1);

    const humor = pesado(['irritado', 'ansioso', 'neutro', 'satisfeito'], h => ({ irritado: 1.2, ansioso: 2, neutro: 5, satisfeito: st === 'resolvido' ? 3 : 1.2 })[h]);
    L.push({
      id: String(1798032629678 + i * 7919),
      prot: '2026' + String(125519 + i * 37).padStart(6, '0'), tk: 596580 + i * 13,
      prob: p.id, mod: p.mod, tela: p.tela,
      cliente: cli, contato: pick(CONTATOS),
      carteira: analista ? analista.eq : carteiraDoCliente(cli),
      analista: analista ? analista.u : null,
      especialista: null,
      status: st, ini, primeira, fim, ult,
      humor,
      perfil: pesado(['Experiente', 'Intermediário', 'Iniciante'], x => ({ Experiente: 2, 'Intermediário': 3, Iniciante: 2 })[x]),
      recorrente: rnd() < .18,
      canal: pesado(['Vicenti', 'Telefone', 'E-mail', 'WhatsApp'], x => ({ Vicenti: 82, Telefone: 11, 'E-mail': 4, WhatsApp: 3 })[x]),
      vf, vfHora: vf ? ini + primeira + 1 + Math.round(rnd() * 6) : null,
      marcas,
      rodadas: (r => st === 'fila' ? 0 : r)(2 + Math.floor(rnd() * 9)),   // rodada = cliente fala e o analista responde
    });
  }
  // dois atendimentos já com outros especialistas, para a coluna não nascer vazia
  const andam = L.filter(a => a.status === 'andamento' && AGORA_BASE - a.ini > 25).sort((a, b) => urg(b) - urg(a));
  if (andam[1]) andam[1].especialista = 'marta.queiroz';
  if (andam[4]) andam[4].especialista = 'paulo.siqueira';
  return L;
}

/* urgência que ordena a coluna: gravidade das marcas + ânimo do cliente + tempo */
function urg(a) {
  const mk = a.marcas.reduce((s, m) => s + PESO[MK[m].gr], 0);
  const h = { irritado: 6, ansioso: 3, neutro: 0, satisfeito: 0 }[a.humor];
  const t = a.status === 'fila' ? (agora() - a.ini) / 4 : 0;
  return mk + h + t;
}
/* intervenção imediata: o Vicenti lê as marcações Técnicas e de Condução e o ânimo do cliente
   e separa só os casos muito críticos. Depois que um especialista atua, o caso não volta para cá. */
function diagCritico(a) {
  if (a.status !== 'andamento' || a.especialista || a.intervido) return null;
  const crit = a.marcas.filter(m => MK[m].gr === 'critica' && (MK[m].g === 'TEC' || MK[m].g === 'CON'));
  const aten = a.marcas.filter(m => MK[m].gr === 'atencao' && (MK[m].g === 'TEC' || MK[m].g === 'CON'));
  const irritado = a.humor === 'irritado';
  if (crit.length >= 2 || (crit.length && (aten.length || irritado))) {
    const partes = [...crit, ...aten].slice(0, 2).map(m => MK[m].n.toLowerCase());
    if (irritado) partes.push('cliente irritado');
    return partes.join(' + ');
  }
  return null;
}
const nivelUrg = a => { const u = urg(a); return u >= 16 ? 'urg' : u >= 9 ? 'atn' : ''; };

let TODOS = gerar();

/* últimos 30 dias (fictício): dias úteis cheios, fim de semana quase vazio; o dia de hoje é parcial */
const NOMES_DIA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DIAS30 = (() => {
  const out = []; const hoje = new Date(2026, 11, 23);
  for (let i = 29; i >= 0; i--) {
    const d = new Date(hoje); d.setDate(d.getDate() - i);
    const fds = d.getDay() === 0 || d.getDay() === 6;
    out.push({ d, fds, hoje: i === 0, v: i === 0 ? null : Math.max(0, Math.round(fds ? 5 + rnd() * 9 : normal(96, 11))) });
  }
  return out;
})();
function serie30(L) {
  const f = TODOS.length ? L.length / TODOS.length : 0;
  return DIAS30.map(x => ({ ...x, v: x.hoje ? L.length : Math.round(x.v * f) }));
}
const ddmm = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');

/* ------------------------------ estado da tela ------------------------------ */
const PER_PADRAO = { p: 'dia', de: EXP_INI, ate: EXP_FIM };
const ABAS_TK = [
  ['indicadores', 'fa-chart-pie', 'Indicadores'],
  ['carteira', 'fa-layer-group', 'Carteiras'],
  ['analista', 'fa-headset', 'Analistas'],
  ['recorrencia', 'fa-redo-alt', 'Recorrências'],
  ['geral', 'fa-hands-helping', 'Especialista'],
];
const FILTRO_VAZIO = () => ({ mod: [], cart: [], ana: [], st: [], ass: [], cli: [], comp: [], mk: [], grp: [], per: { ...PER_PADRAO } });
const guardado = lerEstado('tk151');
const E = {
  aba: guardado && guardado.aba ? guardado.aba : 'indicadores',
  aberto: guardado ? guardado.aberto : false,
  F: guardado ? guardado.F : FILTRO_VAZIO(),
  drop: null, busca: '', menuAloc: null, menuModo: 'aloc', pSt: null, mh: 'todos', info: new Set(), recolhidos: new Set(),
  geral: guardado && guardado.geral === false ? false : true,
  larg: (guardado && guardado.larg) || { e: 340, d: 390 },
};
/* atalhos de endereço para revisão: ?aba=atuacao&filtros=1 */
const URLP = new URLSearchParams(location.search);
if (URLP.get('aba')) E.aba = URLP.get('aba');
if (E.aba === 'atuacao') E.aba = 'geral';   // a antiga aba Atuação virou Especialista
if (!ABAS_TK.some(x => x[0] === E.aba)) E.aba = 'indicadores';
if (URLP.get('filtros')) E.aberto = URLP.get('filtros') === '1';
if (guardado && guardado.atuacoes) {
  guardado.atuacoes.forEach(([id, esp, an, st, fim, iv]) => { const a = TODOS.find(x => x.id === id); if (a) { a.especialista = esp; if (iv) a.intervido = true; a.analista = an; a.status = st; a.alocado = true; if (fim) a.fim = fim; if (an && ANA[an]) a.carteira = ANA[an].eq; } });
}
if (!E.F.st) E.F.st = [];
if (E.F.per && E.F.per.p === 'dia') E.F.per = { ...PER_PADRAO };
guardarEstadoAoSair('tk151', () => ({
  aba: E.aba, aberto: E.aberto, F: E.F, geral: E.geral, larg: E.larg,
  atuacoes: TODOS.filter(a => a.especialista || a.alocado || a.intervido).map(a => [a.id, a.especialista, a.analista, a.status, a.fim || 0, a.intervido ? 1 : 0]),
}));

/* ------------------------------ filtros ------------------------------ */
const CAMPOS = [
  { k: 'mod',  n: 'Módulo',        ph: 'Todos os módulos' },
  { k: 'cart', n: 'Carteira',      ph: 'Todas as carteiras' },
  { k: 'ana',  n: 'Analista',      ph: 'Todos os analistas' },
  { k: 'ass',  n: 'Assunto',       ph: 'Todos os assuntos' },
  { k: 'cli',  n: 'Cliente',       ph: 'Todos os clientes' },
  { k: 'comp', n: 'Comportamentos', ph: 'Qualquer comportamento' },
];

function periodo() {
  const P = E.F.per;
  if (P.p === 'h1') return [agora() - 60, agora()];
  if (P.p === 'h3') return [agora() - 180, agora()];
  return [P.de, P.ate];
}
function textoPeriodo() {
  const P = E.F.per;
  const nomes = { dia: 'Dia inteiro', h1: 'Última hora', h3: 'Últimas 3 horas', manha: 'Manhã', tarde: 'Tarde' };
  const [de, ate] = periodo();
  return (nomes[P.p] ? nomes[P.p] + ' · ' : '') + hhmm(de) + '–' + hhmm(ate);
}
const perAtivo = () => E.F.per.p !== 'dia';

function casaAssunto(a, tok) {
  if (tok.startsWith('q:')) {
    const q = sem(tok.slice(2)); const p = PROB[a.prob];
    return sem(p.tit + ' ' + p.area + ' ' + p.tela).includes(q);
  }
  return a.prob === tok;
}

/* aplica os filtros; `sem` pula um campo (para as contagens do próprio campo) */
function filtrar(lista, pular) {
  const F = E.F; const [de, ate] = periodo();
  return lista.filter(a =>
    (pular === 'mod'  || !F.mod.length  || F.mod.includes(a.mod)) &&
    (pular === 'cart' || !F.cart.length || F.cart.includes(a.carteira)) &&
    (pular === 'ana'  || !F.ana.length  || F.ana.includes(a.analista)) &&
    (pular === 'ana'  || !F.st.length   || (a.analista && ANA[a.analista] && F.st.includes(ANA[a.analista].st))) &&
    (pular === 'ass'  || !F.ass.length  || F.ass.some(t => casaAssunto(a, t))) &&
    (pular === 'cli'  || !F.cli.length  || F.cli.includes(a.cliente)) &&
    (pular === 'comp' || !F.comp.length || F.comp.some(c => COMPORTAMENTOS.find(x => x[0] === c)[1](a))) &&
    (pular === 'per'  || (a.ini >= de && a.ini <= ate)) &&
    (pular === 'mk'   || (!F.mk.length && !F.grp.length) ||
      a.marcas.some(m => F.mk.includes(m) || F.grp.includes(MK[m].g))));
}

function opcoes(k) {
  const base = filtrar(TODOS, k);
  const cont = f => base.filter(f).length;
  if (k === 'mod')  return Object.keys(MODULOS).map(m => ({ v: m, t: m, sub: MODULOS[m], q: cont(a => a.mod === m) }));
  if (k === 'cart') return CARTEIRAS.map(c => ({ v: c, t: c, q: cont(a => a.carteira === c) }));
  if (k === 'ana')  return ANALISTAS.filter(a => !E.F.st.length || E.F.st.includes(a.st))
    .map(a => ({ v: a.u, t: a.u, sub: a.eq + ' · ' + ST_ANA.find(s => s.k === a.st).n.toLowerCase(), dot: ST_ANA.find(s => s.k === a.st).c, q: cont(x => x.analista === a.u) }));
  if (k === 'ass')  return PROBLEMAS.map(p => ({ v: p.id, t: p.tit, sub: p.tela + ' · ' + p.area, q: cont(a => a.prob === p.id) }));
  if (k === 'cli')  return CLIENTES.slice().sort().map(c => ({ v: c, t: c, q: cont(a => a.cliente === c) }));
  if (k === 'comp') return COMPORTAMENTOS.map(([n, f]) => ({ v: n, t: n, q: cont(f) }));
  return [];
}
function rotuloValor(k, v) {
  if (k === 'ass') return v.startsWith('q:') ? 'contém “' + v.slice(2) + '”' : PROB[v].tit;
  if (k === 'mk') return MK[v].n;
  if (k === 'grp') return 'Todos de ' + GRUPOS.find(g => g.k === v).n;
  if (k === 'st') return ST_ANA.find(s => s.k === v).n;
  return v;
}
const qtdFiltros = () => CAMPOS.reduce((s, c) => s + E.F[c.k].length, 0) + E.F.st.length + E.F.mk.length + E.F.grp.length + (perAtivo() ? 1 : 0);

/* ================================= render ================================= */
/* A tela é montada uma vez; depois cada parte se atualiza no lugar. Recriar
   tudo a cada clique fazia o painel de filtros piscar (a animação de entrada
   rodava de novo), zerava a rolagem e puxava a tela para cima. */
let LA = [];   // lista filtrada atual

function montar() {
  RAIZ.innerHTML = `
    <div class="tk-cab">
      <div class="tk-titulo">
        <h1>Painel de Atendimentos</h1><div class="tk-sub"><span class="ao-vivo">Ao vivo</span><span>· atualizado às <span id="relogio">${relogio()}</span></span></div>
      </div>
      <div class="esp"></div>
      <div class="tk-acoes">
        <div class="tk-abas" role="tablist">
          ${ABAS_TK.map(([k, ic, n]) => `<button class="tk-aba" data-aba="${k}" role="tab"><i class="fas ${ic}"></i>${n}</button>`).join('')}
        </div>
        <button class="bt-quad" id="btFiltro"><i class="fas fa-filter"></i><span class="qtd" hidden></span></button>
        <button class="bt-atualizar" id="btAtualizar"><i class="fas fa-sync-alt"></i>Atualizar</button>
      </div>
    </div>
    <div class="tk-filtros-wrap" id="fwrap"><div class="tk-filtros-in"><div class="tk-filtros">
      <div class="tk-campos">
        ${CAMPOS.map(c => `<div class="fcampo" data-campo="${c.k}"><label>${c.n}</label>
          <div class="sel" data-drop="${c.k}" role="button" tabindex="0"><span class="val"></span><span class="n" hidden></span><i class="fas fa-chevron-down"></i></div></div>`).join('')}
        <div class="fcampo" data-campo="per"><label>Período</label>
          <div class="sel" data-drop="per" role="button" tabindex="0"><i class="fas fa-clock" style="color:var(--v)"></i><span class="val"></span><i class="fas fa-chevron-down"></i></div></div>
        <div class="fcampo" data-campo="mk"><label>Classificações do VicentiFULL</label>
          <div class="sel" data-drop="mk" role="button" tabindex="0"><i class="fas fa-robot" style="color:var(--az)"></i><span class="val"></span><span class="n" hidden></span><i class="fas fa-chevron-down"></i></div></div>
      </div>
    </div></div></div>
    <div class="tk-rolo" id="rolo"><div id="ativos"></div><div class="tk-corpo" id="corpo"></div></div>`;
}

function render() {
  LA = filtrar(TODOS);
  renderCab(); renderFiltros(); renderAtivos(); renderCorpo();
}

function renderCab() {
  RAIZ.querySelectorAll('[data-aba]').forEach(b => b.classList.toggle('ativa', b.dataset.aba === E.aba));
  const bf = RAIZ.querySelector('#btFiltro');
  bf.classList.toggle('aberto', E.aberto);
  bf.title = E.aberto ? 'Recolher filtros' : 'Filtrar';
  bf.querySelector('i').className = 'fas ' + (E.aberto ? 'fa-times' : 'fa-filter');
  const nF = qtdFiltros(); const q = bf.querySelector('.qtd'); q.hidden = !nF; q.textContent = nF;
  // abrir e recolher deslizando; só depois de aberto os popovers podem passar da borda
  const fw = RAIZ.querySelector('#fwrap');
  if (fw.classList.contains('aberto') !== E.aberto) {
    fw.classList.remove('pronto');
    fw.classList.toggle('aberto', E.aberto);
    clearTimeout(fw._t);
    if (E.aberto) fw._t = setTimeout(() => { if (E.aberto) fw.classList.add('pronto'); }, 300);
  }
}
function relogio() { const m = agora(); const s = Math.floor((Date.now() - T0) / 1000) % 60; return hhmm(Math.floor(m)) + ':' + String(s).padStart(2, '0'); }

/* --------------------------- painel de filtros --------------------------- */
function renderFiltros() {
  CAMPOS.forEach(c => {
    const f = RAIZ.querySelector(`.fcampo[data-campo="${c.k}"]`);
    const vals = E.F[c.k];
    const v = f.querySelector('.val');
    const stTxt = c.k === 'ana' && !vals.length && E.F.st.length ? 'Analistas: ' + E.F.st.map(x => rotuloValor('st', x).toLowerCase()).join(', ') : '';
    v.textContent = stTxt || (vals.length === 0 ? c.ph : vals.length === 1 ? rotuloValor(c.k, vals[0]) : rotuloValor(c.k, vals[0]) + ' e mais ' + (vals.length - 1));
    v.classList.toggle('vazio', !vals.length && !stTxt);
    const n = f.querySelector('.n'); n.hidden = vals.length < 2; n.textContent = vals.length;
    syncPop(f, c.k);
  });
  const fp = RAIZ.querySelector('.fcampo[data-campo="per"]');
  fp.querySelector('.val').textContent = textoPeriodo();
  syncPop(fp, 'per');

  const fm = RAIZ.querySelector('.fcampo[data-campo="mk"]');
  const sel = [...E.F.grp.map(g => GRUPOS.find(x => x.k === g).n), ...E.F.mk.map(m => MK[m].n)];
  const vm = fm.querySelector('.val');
  vm.textContent = !sel.length ? 'Todas as classificações' : sel.length === 1 ? sel[0] : sel[0] + ' e mais ' + (sel.length - 1);
  vm.classList.toggle('vazio', !sel.length);
  const nm = fm.querySelector('.n'); nm.hidden = sel.length < 2; nm.textContent = sel.length;
  syncPop(fm, 'mk');
}
/* classificações do VicentiFULL: colunas por grupo, cada marca com a bolinha da gravidade */
function marcasPopHTML() {
  const base = filtrar(TODOS, 'mk');
  return GRUPOS.map(g => {
    const ms = MARCAS.filter(m => m.g === g.k).map(m => [m, base.filter(a => a.marcas.includes(m.c)).length]);
    const tot = base.filter(a => a.marcas.some(c => MK[c].g === g.k)).length;
    return `<div class="col-mk">
      <button class="g-mk${E.F.grp.includes(g.k) ? ' on' : ''}" data-grp="${g.k}" data-tip="Atendimentos com qualquer marcação de ${g.n}"><span>${g.n}</span><b>${tot}</b></button>
      ${ms.map(([m, q]) => `<button class="it-mk${E.F.mk.includes(m.c) ? ' on' : ''}${q ? '' : ' zero'}" data-mk="${m.c}" data-tip="${esc(m.d)}"><span class="ponto ${m.gr}"></span><span class="nm">${esc(m.n)}</span><b>${q}</b><i class="fas fa-check ck"></i></button>`).join('')}
    </div>`;
  }).join('');
}
/* o popover fica no lugar: abrir insere, fechar remove, o resto só troca a lista */
function syncPop(f, k) {
  f.querySelector('.sel').classList.toggle('on', E.drop === k);
  const pop = f.querySelector('.pop');
  if (E.drop !== k) { if (pop) pop.remove(); return; }
  if (!pop) {
    f.insertAdjacentHTML('beforeend', k === 'per' ? `<div class="pop periodo" data-pop>${periodoHTML()}</div>`
      : k === 'mk' ? `<div class="pop marcas-pop" data-pop><div class="cols-mk">${marcasPopHTML()}</div><div class="rodape"><button data-limpar-campo="mk">Limpar</button><button data-fechar-drop>Concluir</button></div></div>` : popHTML(k));
    const i = f.querySelector('.pop .busca input');
    if (i) i.focus({ preventScroll: true });   // sem preventScroll o foco rolava a tela para cima
    return;
  }
  if (k === 'per') { pop.innerHTML = periodoHTML(); return; }
  if (k === 'mk') { pop.querySelector('.cols-mk').innerHTML = marcasPopHTML(); return; }
  const inp = pop.querySelector('[data-busca]'); if (inp && inp.value !== E.busca) inp.value = E.busca;
  const sp = pop.querySelector('.st-pop'); if (sp) sp.innerHTML = stPopHTML();
  const lista = pop.querySelector('.lista'); const st = lista.scrollTop;
  lista.innerHTML = listaHTML(k); lista.scrollTop = st;
}

function popHTML(k) {
  return `<div class="pop" data-pop>
    <div class="busca"><i class="fas fa-search"></i><input type="text" placeholder="${k === 'ass' ? 'Pesquisar assunto (contendo…)' : 'Pesquisar'}" value="${esc(E.busca)}" data-busca="${k}"></div>
    ${k === 'ass' ? '<div class="dica">Digite e tecle Enter para filtrar por “contém”.</div>' : ''}
    ${k === 'ana' ? `<div class="st-pop">${stPopHTML()}</div>` : ''}
    <div class="lista">${listaHTML(k)}</div>
    <div class="rodape"><button data-limpar-campo="${k}">Limpar</button><button data-fechar-drop>Concluir</button></div>
  </div>`;
}
/* status do analista dentro da combo Analista: filtram a lista e os atendimentos */
function stPopHTML() {
  return ST_ANA.map(s => `<button class="st-op${E.F.st.includes(s.k) ? ' on' : ''}" data-fst="${s.k}"><i class="dot" style="background:${s.c}"></i>${s.n}<b>${ANALISTAS.filter(x => x.st === s.k).length}</b></button>`).join('');
}
function listaHTML(k) {
  const q = sem(E.busca.trim());
  const ops = opcoes(k).filter(o => !q || sem(o.t + ' ' + (o.sub || '')).includes(q));
  let h = '';
  if (k === 'ass' && q) h += `<div class="op contem" data-op="q:${esc(E.busca.trim())}"><i class="fas fa-search"></i><span class="txt">Contendo “${esc(E.busca.trim())}”</span></div>`;
  h += ops.map(o => `<div class="op${E.F[k].includes(o.v) ? ' marcada' : ''}" data-op="${esc(o.v)}">
      <span class="ck"><i class="fas fa-check"></i></span>${o.dot ? `<i class="dot-v" style="background:${o.dot}"></i>` : ''}
      <span class="txt">${esc(o.t)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span><span class="q">${o.q}</span></div>`).join('');
  return h || '<div class="vazio-lista">Nada encontrado</div>';
}

function periodoHTML() {
  const P = E.F.per; const [de, ate] = periodo();
  const horas = []; for (let m = EXP_INI; m <= EXP_FIM; m += 30) horas.push(m);
  const opt = (sel) => horas.map(m => `<option value="${m}"${Math.abs(m - sel) < 15 ? ' selected' : ''}>${hhmm(m)}</option>`).join('');
  const x = m => Math.max(0, Math.min(100, (m - EXP_INI) / (EXP_FIM - EXP_INI) * 100));
  return `<div class="pre">${[['dia', 'Dia inteiro'], ['h1', 'Última hora'], ['h3', 'Últimas 3 horas'], ['manha', 'Manhã'], ['tarde', 'Tarde']]
      .map(([k, t]) => `<button class="${P.p === k ? 'on' : ''}" data-per="${k}">${t}</button>`).join('')}</div>
    <div><label style="font-size:11px;color:var(--tx2);font-weight:600;display:block;margin-bottom:4px">Dia</label><input type="date" value="2026-12-23" max="2026-12-23" data-dia></div>
    <div class="faixa">
      <div><label>De</label><select data-de>${opt(de)}</select></div><span class="ate">até</span>
      <div><label>Até</label><select data-ate>${opt(ate)}</select></div>
    </div>
    <div class="regua"><div class="trilho"></div><div class="sel-faixa" style="left:${x(de)}%;width:${x(ate) - x(de)}%"></div>
      ${[8, 10, 12, 14, 16].map(h => `<span class="h" style="left:${x(h * 60)}%">${h}h</span>`).join('')}<span class="h" style="left:100%">${hhmm(EXP_FIM).replace(':', 'h').replace('h00', 'h')}</span></div>`;
}

/* ------------------------- badges de filtros ativos ------------------------- */
function renderAtivos() { RAIZ.querySelector('#ativos').innerHTML = ativosHTML(LA); }
function ativosHTML(L) {
  const chips = [];
  CAMPOS.forEach(c => E.F[c.k].forEach(v => chips.push(`<span class="chip"><span class="k">${c.n}:</span>${esc(rotuloValor(c.k, v))}<button data-rm="${c.k}|${esc(v)}" title="Remover"><i class="fas fa-times"></i></button></span>`)));
  E.F.st.forEach(v => chips.push(`<span class="chip"><span class="k">Analistas:</span><i class="dot-v" style="background:${ST_ANA.find(s => s.k === v).c}"></i>${esc(rotuloValor('st', v))}<button data-rm="st|${v}" title="Remover"><i class="fas fa-times"></i></button></span>`));
  if (perAtivo()) chips.push(`<span class="chip"><span class="k">Período:</span>${esc(textoPeriodo())}<button data-rm="per|" title="Remover"><i class="fas fa-times"></i></button></span>`);
  E.F.grp.forEach(v => chips.push(`<span class="chip vf"><i class="fas fa-robot" style="color:var(--az)"></i>${esc(rotuloValor('grp', v))}<button data-rm="grp|${v}"><i class="fas fa-times"></i></button></span>`));
  E.F.mk.forEach(v => chips.push(`<span class="chip vf"><span class="ponto ${MK[v].gr}" style="width:7px;height:7px;border-radius:50%;display:inline-block"></span>${esc(MK[v].n)}<button data-rm="mk|${v}"><i class="fas fa-times"></i></button></span>`));
  const resumo = `<span class="resumo"><i class="far fa-clock"></i>Horário de atendimento hoje: <b>08:00–12:00</b> e <b>13:00–${hhmm(EXP_FIM)}</b></span>`;
  if (!chips.length) return `<div class="tk-ativos"><span class="rot">Visão global · todos os módulos</span><span class="esc"></span>${resumo}</div>`;
  return `<div class="tk-ativos"><span class="rot">Filtrando por</span>${chips.join('')}<button class="limpar" data-limpar>Limpar tudo</button><span class="esc"></span>${resumo}</div>`;
}

/* ------------------------------ corpo ------------------------------ */
/* troca o conteúdo mantendo a rolagem (da página e de cada coluna do kanban) */
function renderCorpo() {
  const rolo = RAIZ.querySelector('#rolo'); const corpo = RAIZ.querySelector('#corpo');
  RAIZ.querySelectorAll(':scope > .menu-aloc').forEach(m => m.remove());
  const kan = E.aba !== 'indicadores';
  const mesma = corpo.dataset.vista === E.aba;
  const topo = mesma ? rolo.scrollTop : 0;
  const cols = mesma && kan ? [...corpo.querySelectorAll('.cards')].map(c => c.scrollTop) : [];
  rolo.classList.toggle('kanban-modo', kan);
  corpo.dataset.vista = E.aba;
  corpo.innerHTML = !kan ? indicadoresHTML(LA) : E.aba === 'recorrencia' ? recorrenciaHTML(LA)
    : E.aba === 'carteira' ? carteiraHTML(LA) : E.aba === 'analista' ? analistaHTML(LA) : kanbanHTML(LA);
  rolo.scrollTop = topo;
  corpo.querySelectorAll('.cards').forEach((c, i) => { if (cols[i]) c.scrollTop = cols[i]; });
  if (!kan) desenharLinha(LA);
  if (kan) posicionarMenuAloc();
  if (E.aba === 'geral') corpo.querySelectorAll('.kanban:not(.junto) .card').forEach(c => { c.draggable = true; });
}
/* o menu do Alocar sai de dentro da coluna (que tem rolagem) e flutua por cima da tela */
function posicionarMenuAloc() {
  const m = RAIZ.querySelector('#corpo .menu-aloc'); if (!m) return;
  const bt = m.closest('.card').querySelector('[data-alocar]');
  RAIZ.appendChild(m);
  const r = bt.getBoundingClientRect(); const h = m.offsetHeight; const w = m.offsetWidth;
  const embaixo = window.innerHeight - r.bottom - 12;
  const top = embaixo >= h ? r.bottom + 6 : Math.max(12, r.top - h - 6);
  m.style.top = top + 'px';
  m.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w)) + 'px';
}

/* ============================ ABA 1 · INDICADORES ============================ */
function indicadoresHTML(L) {
  const fila = L.filter(a => a.status === 'fila');
  const andam = L.filter(a => a.status === 'andamento');
  const resolv = L.filter(a => a.status === 'resolvido');
  const atendidos = L.filter(a => a.primeira != null);
  const noPrazo = atendidos.filter(a => a.primeira <= 2).length;   // meta do suporte: 1ª resposta em até 2 min
  const esperas = atendidos.map(a => esperaDe(a).total);
  const esperaMedia = esperas.length ? soma(esperas, x => x) / esperas.length : 0;
  const maiorFila = fila.length ? Math.max(...fila.map(a => agora() - a.ini)) : 0;
  const vf = L.filter(a => a.vf).length;
  const sugeridos = L.filter(a => a.marcas.includes('USAR_VICENTIFULL')).length;
  const ontemMesmaHora = Math.round(L.length * 1.09);
  const delta = L.length ? Math.round((L.length - ontemMesmaHora) * 100 / ontemMesmaHora) : 0;

  const kpi = (ic, cor, rot, val, det, extra, cls) => `<div class="cartao kpi"><div class="k-tit">${rot}</div>
    <div class="k-corpo"><span class="ic ${cor}"><i class="fas ${ic}"></i></span><span class="val num${cls ? ' ' + cls : ''}">${val}</span>${extra || ''}</div>
    <div class="k-rod">${det}</div></div>`;

  return `
  <div class="kpis">
    ${kpi('fa-ticket-alt', '', 'Atendimentos no dia', L.length, `<span class="delta ${delta > 0 ? 'sobe' : 'desce'}"><i class="fas fa-arrow-${delta > 0 ? 'up' : 'down'}"></i>${Math.abs(delta)}%</span> vs. ontem até ${hhmm(agora())}`, sparkHTML(L))}
    ${kpi('fa-headset', 'az', 'Em andamento agora', andam.length, `${andam.filter(a => a.especialista).length} com especialista · ${L.filter(a => a.status === 'inativo').length} inativos`, sparkHora(serieDia(L, 'andam', andam.length), '#3E7FD0', v => `${v} em andamento`, 'andam'))}
    ${kpi('fa-hourglass-half', 've', 'Fila de espera', fila.length, fila.length ? `maior espera ${dur(maiorFila)}` : 'ninguém esperando', sparkHora(serieDia(L, 'fila', fila.length), '#C8432F', v => `${v} na fila`, 'fila'))}
    ${kpi('fa-stopwatch', 'la', 'Tempo médio de espera', minSeg(esperaMedia), `média de ${esperas.length} atendimentos`, sparkHora(serieDia(L, 'espera'), '#E0812C', v => `espera média de ${mmss(v)} min`, 'espera'))}
    ${kpi('fa-check-circle', '', 'Resolvidos no dia', resolv.length + `<small>${pct(resolv.length, L.length)}%</small>`, `de ${L.length} atendimentos do dia`, sparkHora(serieDia(L, 'res'), '#7FA21C', v => `${v} resolvido${v === 1 ? '' : 's'} na meia hora`, 'res'))}
  </div>

  <div class="grade" style="margin-top:16px">
    <div class="cartao c8 vol">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-flag-checkered"></i></span>Volume acumulado do dia</h3><span class="nota" style="margin-left:8px">corrida até o fim do expediente</span><span class="esp"></span>
        <div class="legenda corrida">${legCorridaHTML(L)}</div></div>
      <div id="linha" class="linha-box"></div>
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-tachometer-alt"></i></span>Ritmo do dia</h3></div>
      <div class="gauges">
        ${gauge(pct(resolv.length, L.length), 'Resolução', `${resolv.length} de ${L.length} resolvidos`, '#7FA21C', 60,
          'dos atendimentos do dia já foram resolvidos')}
        ${gauge(pct(noPrazo, atendidos.length), '1ª resposta ≤ 2 min', `${noPrazo} de ${atendidos.length} no prazo`, '#3E7FD0', 80,
          'dos clientes receberam a 1ª resposta do analista em até 2 minutos')}
      </div>
      <div class="divisor"></div>
      <div class="mini-linhas">
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--v);font-size:8px;margin-right:6px"></i>Resolvidos sem especialista</span><b>${resolv.filter(a => !a.especialista).length}</b></div>
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--vi);font-size:8px;margin-right:6px"></i>Com atuação de especialista</span><b>${L.filter(a => a.especialista).length}</b></div>
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--la);font-size:8px;margin-right:6px"></i>Clientes recorrentes no dia</span><b>${L.filter(a => a.recorrente).length}</b></div>
      </div>
    </div>

    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-layer-group"></i></span>Atendimentos por módulo</h3></div>
      ${modulosHTML(L)}
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic vi"><i class="fas fa-shapes"></i></span>Natureza do atendimento</h3></div>
      ${naturezaHTML(L)}
    </div>
    <div class="cartao c4 fora">
      <div class="cab-c"><h3><span class="ic vi"><i class="fas fa-moon"></i></span>Solicitações fora do horário</h3></div>
      ${foraHTML(L)}
    </div>

    <div class="cartao c12 mapa-h${E.mh === 'fora' ? ' so-fora' : ''}" id="mapaH">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-th"></i></span>Acionamento do Suporte por Dia e Hora</h3><span class="nota">últimos 7 dias, por hora</span><span class="esp"></span>
        <div class="seg-mh" role="group" aria-label="Destaque do mapa"><button class="${E.mh !== 'fora' ? 'on' : ''}" data-mh="todos">Todos os horários</button><button class="${E.mh === 'fora' ? 'on' : ''}" data-mh="fora">Só fora do horário</button></div></div>
      ${mapaHorasHTML(L)}
    </div>

    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-trophy"></i></span>Ranking de atendimentos do dia</h3><span class="esp"></span><button class="bt-card contorno bt-ver" data-ver-todos="at">Ver todos</button></div>
      ${rankingHTML(L)}
    </div>
    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic az"><i class="fas fa-robot"></i></span>Quem mais aciona o VicentiFULL</h3><span class="esp"></span><button class="bt-card contorno bt-ver" data-ver-todos="vf">Ver todos</button></div>
      ${rankingVfHTML(L)}
    </div>

    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic la"><i class="fas fa-clone"></i></span>Recorrência por assunto</h3></div>
      ${ondasHTML(L)}
    </div>
    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic ro"><i class="fas fa-building"></i></span>Recorrência por cliente</h3></div>
      ${clientesHTML(L)}
    </div>

    <div class="cartao c12">
      <div class="cab-c"><h3><span class="ic az"><i class="fas fa-tags"></i></span>O que o VicentiFULL marcou hoje</h3><span class="esp"></span><span class="nota">clique numa marcação para ver os atendimentos</span></div>
      ${marcasDiaHTML(L)}
    </div>
  </div>`;
}

/* linha: hoje, ontem e anteontem, por hora */
const HORAS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];   // 17h = 17:00 às 17:30
const ONTEM = [14, 17, 15, 11, 7, 11, 13, 11, 8, 4];
const ANTEONTEM = [11, 14, 15, 10, 6, 9, 11, 12, 7, 3];
/* corrida: o total acumulado desde as 08:00; a linha de chegada é o fim do expediente do dia (17:30, ou 17:00 na sexta) */
const marcosDe = fim => [...HORAS.filter(h => h * 60 < fim).map(h => h * 60), fim];   // 08:00, 09:00 … e o fim do dia
const MARCOS = marcosDe(EXP_FIM);
const diaAntes = n => { const d = new Date(DIA_D); d.setDate(d.getDate() - n); return d; };
const acumula = arr => arr.reduce((o, v) => (o.push(o[o.length - 1] + v), o), [0]);
function series(L) {
  const f = TODOS.length ? L.length / TODOS.length : 0;
  const t = Math.min(agora(), EXP_FIM);
  const cont = x => L.filter(a => a.ini <= x).length;
  const hoje = MARCOS.filter(m => m <= t).map(m => ({ t: m, v: cont(m) }));
  if (!hoje.length || hoje[hoje.length - 1].t < t) hoje.push({ t, v: cont(t) });
  /* o dia anterior que é sexta termina às 17:00: a hora das 17h fica de fora */
  const dia = (base, n) => { const fim = fimDoDia(diaAntes(n)), mk = marcosDe(fim);
    return { fim, d: acumula(base.slice(0, mk.length - 1).map(v => Math.round(v * f))).map((v, i) => ({ t: mk[i], v })) }; };
  const o = dia(ONTEM, 1), a2 = dia(ANTEONTEM, 2);
  return [
    { n: 'Hoje', c: '#7FA21C', d: hoje, fim: EXP_FIM },
    { n: 'Ontem', c: '#3E7FD0', d: o.d, fim: o.fim },
    { n: 'Anteontem', c: '#9EA393', d: a2.d, fim: a2.fim, tr: true },
  ];
}
/* valor de uma série num horário qualquer (entre dois marcos, em linha reta) */
function valorEm(d, t) {
  if (t > d[d.length - 1].t) return null;
  for (let i = 1; i < d.length; i++) if (t <= d[i].t) { const a = d[i - 1], b = d[i]; return Math.round(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t || 1)); }
  return d[0].v;
}
let LW = 760, LH = 230; const LP = { l: 30, r: 20, t: 18, b: 24 };
/* legenda da corrida: na ordem de chegada (anteontem, ontem, hoje), com o total de cada dia embaixo */
function legCorridaHTML(L) {
  const S = series(L);
  return [S[2], S[1], S[0]].map(s => { const u = s.d[s.d.length - 1]; const hoje = s.n === 'Hoje';
    return `<span class="lg-it" data-tip="<b>${s.n}</b><br>${hoje ? `${u.v} atendimentos até ${hhmm(u.t)}` : `${u.v} atendimentos no dia, até ${hhmm(s.fim)}`}">
      <span class="lg-n"${s.tr ? ' style="color:#9EA393"' : ''}><i class="ln${s.tr ? ' tr' : ''}"${s.tr ? '' : ` style="background:${s.c}"`}></i><span style="color:var(--tx2)">${s.n}</span></span>
      <b class="num">${u.v}${hoje && u.t < EXP_FIM ? '<small> até agora</small>' : ''}</b></span>`; }).join('');
}
/* o gráfico é desenhado no tamanho real da caixa (texto sem ampliar); a altura da linha vem do card Ritmo do dia */
let linhaDados = null, linhaObs = null;
function desenharLinha(L) {
  linhaDados = L;
  const box = RAIZ.querySelector('#linha'); if (!box) return;
  const pinta = () => {
    const w = Math.round(box.clientWidth), h = Math.round(box.clientHeight); if (!w || !h) return;
    if (box.firstElementChild && w === LW && h === LH) return;
    LW = w; LH = h; box.innerHTML = linhaSVG(linhaDados); ligarLinha(linhaDados);
  };
  if (linhaObs) linhaObs.disconnect();
  linhaObs = new ResizeObserver(pinta); linhaObs.observe(box);
  LW = 0; pinta();
}
function escalaLinha(S) {
  const max = Math.max(4, ...S.flatMap(s => s.d.map(p => p.v)));
  const passo = Math.max(1, Math.ceil(max / 4 / 5) * 5); const topo = passo * 4;
  const fimX = Math.max(...S.map(s => s.fim));
  const X = t => LP.l + (t - EXP_INI) / (fimX - EXP_INI) * (LW - LP.l - LP.r);
  const Y = v => LP.t + (1 - v / topo) * (LH - LP.t - LP.b);
  return { topo, X, Y, fimX };
}
function linhaSVG(L) {
  const S = series(L); const { topo, X, Y, fimX } = escalaLinha(S);
  const caminho = d => d.map((p, i) => { if (!i) return `M${X(p.t)},${Y(p.v)}`; const a = d[i - 1], mx = (X(a.t) + X(p.t)) / 2; return ` C${mx},${Y(a.v)} ${mx},${Y(p.v)} ${X(p.t)},${Y(p.v)}`; }).join('');
  const grade = [0, .25, .5, .75, 1].map(k => `<line class="grade-l" x1="${LP.l}" x2="${LW - LP.r}" y1="${Y(topo * k)}" y2="${Y(topo * k)}"/><text class="eixo" x="${LP.l - 8}" y="${Y(topo * k) + 3.5}" text-anchor="end">${Math.round(topo * k)}</text>`).join('');
  const eixoX = HORAS.map(h => `<text class="eixo" x="${X(h * 60)}" y="${LH - 8}" text-anchor="middle">${String(h).padStart(2, '0')}h</text>`).join('');
  const hoje = S[0].d; const u = hoje[hoje.length - 1];
  const area = caminho(hoje) + ` L${X(u.t)},${Y(0)} L${X(hoje[0].t)},${Y(0)} Z`;
  // linha de chegada quadriculada (os totais de cada dia ficam na legenda)
  const xc = X(EXP_FIM), q = 3;   // a bandeira fica no fim do expediente de hoje
  const xadrez = Array.from({ length: 4 }, (_, r) => Array.from({ length: 3 }, (_, c) => (r + c) % 2 ? '' : `<rect x="${xc + c * q}" y="${LP.t - 12 + r * q}" width="${q}" height="${q}" style="fill:var(--tx)"/>`).join('')).join('');
  const chegada = `<line x1="${xc}" x2="${xc}" y1="${LP.t - 12}" y2="${LH - LP.b}" stroke="#2F3428" stroke-width="1.2" stroke-dasharray="3 3" opacity=".5"/>
    <rect x="${xc}" y="${LP.t - 12}" width="${3 * q}" height="${4 * q}" style="fill:var(--card, #fff);stroke:var(--tx)" stroke-width=".8"/>${xadrez}
    ${EXP_FIM % 60 ? `<text class="eixo" x="${xc}" y="${LH - 8}" text-anchor="middle" font-weight="700">${hhmm(EXP_FIM).replace(':', 'h')}</text>` : ''}
    ${S.slice(1).filter(s => s.fim !== EXP_FIM).map(s => { const p = s.d[s.d.length - 1]; return `<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="3" fill="${s.c}" data-tip="${s.n} era sexta: expediente até ${hhmm(s.fim)}"/>`; }).join('')}`;
  const ontemJa = valorEm(S[1].d, u.t); const dif = u.v - ontemJa;
  const rotAgora = u.t >= EXP_FIM ? `${u.v} no dia` : `${u.v} até agora`;
  return `<svg class="linha-svg" viewBox="0 0 ${LW} ${LH}" role="img" aria-label="Volume acumulado de atendimentos: hoje, ontem e anteontem até o fim do expediente">
    <defs><linearGradient id="gHoje" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9C95C" stop-opacity=".35"/><stop offset="1" stop-color="#A9C95C" stop-opacity="0"/></linearGradient></defs>
    ${grade}${eixoX}${chegada}
    <path d="${area}" fill="url(#gHoje)"/>
    ${S.slice().reverse().map(s => `<path d="${caminho(s.d)}" fill="none" stroke="${s.c}" stroke-width="${s.n === 'Hoje' ? 2.4 : 1.6}" stroke-linecap="round" ${s.tr ? 'stroke-dasharray="4 4"' : ''}/>`).join('')}
    <circle cx="${X(u.t)}" cy="${Y(u.v)}" r="4.5" fill="#7FA21C" stroke="#fff" stroke-width="2"/>
    <text x="${X(u.t) - 9}" y="${Y(u.v) - 10}" text-anchor="end" font-size="11" font-weight="700" fill="#2F3428">${rotAgora}<tspan font-weight="600" fill="${dif >= 0 ? '#5E7A12' : '#C0392B'}"> · ${dif >= 0 ? '+' : '−'}${Math.abs(dif)} vs. ontem</tspan></text>
    <g id="cruz" style="display:none"><line class="cruz" y1="${LP.t}" y2="${LH - LP.b}"/>${S.map((s, k) => `<circle r="4.5" fill="${s.c}" stroke="#fff" stroke-width="2" data-k="${k}"/>`).join('')}</g>
    <rect id="alvoLinha" x="${LP.l}" y="0" width="${LW - LP.l - LP.r}" height="${LH - LP.b}" fill="transparent"/>
  </svg>`;
}
function ligarLinha(L) {
  const svgEl = RAIZ.querySelector('.linha-svg'); if (!svgEl) return;
  const S = series(L); const alvo = svgEl.querySelector('#alvoLinha'); const cruz = svgEl.querySelector('#cruz');
  const { X, Y } = escalaLinha(S);
  const pontos = [...new Set([...MARCOS, S[0].d[S[0].d.length - 1].t])].sort((a, b) => a - b);
  alvo.addEventListener('mousemove', ev => {
    const r = svgEl.getBoundingClientRect(); const x = (ev.clientX - r.left) * LW / r.width;
    const t = pontos.reduce((m, p) => Math.abs(X(p) - x) < Math.abs(X(m) - x) ? p : m, pontos[0]);
    cruz.style.display = ''; cruz.querySelector('line').setAttribute('x1', X(t)); cruz.querySelector('line').setAttribute('x2', X(t));
    const vs = S.map(s => valorEm(s.d, t));
    cruz.querySelectorAll('circle').forEach(c => { const v = vs[+c.dataset.k]; c.style.display = v == null ? 'none' : ''; if (v != null) { c.setAttribute('cx', X(t)); c.setAttribute('cy', Y(v)); } });
    const dif = vs[0] != null ? vs[0] - vs[1] : null;
    dica(`<b>Acumulado até ${hhmm(t)}</b>` + S.map((s, k) => `<div class="lt"><i style="background:${s.c}"></i>${s.n}: <b>${vs[k] == null ? '—' : vs[k]}</b></div>`).join('')
      + (dif != null ? `<div style="margin-top:4px;opacity:.8">Hoje ${dif === 0 ? 'empatado com ontem' : `${Math.abs(dif)} ${dif > 0 ? 'à frente de' : 'atrás de'} ontem`}</div>` : ''), ev);
  });
  alvo.addEventListener('mouseleave', () => { cruz.style.display = 'none'; esconderDica(); });
}

/* velocímetro (meia-lua) com marca da meta */
function gauge(p, rot, det, cor, meta, expl) {
  const cx = 100, cy = 98, r = 76;
  const pt = a => [cx + r * Math.cos(a * Math.PI / 180), cy - r * Math.sin(a * Math.PI / 180)];
  const arco = (a0, a1) => { const [x0, y0] = pt(a0), [x1, y1] = pt(a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };
  const fim = 180 - 180 * Math.min(100, p) / 100;
  const am = 180 - 180 * meta / 100; const [mx0, my0] = [cx + (r - 13) * Math.cos(am * Math.PI / 180), cy - (r - 13) * Math.sin(am * Math.PI / 180)]; const [mx1, my1] = [cx + (r + 13) * Math.cos(am * Math.PI / 180), cy - (r + 13) * Math.sin(am * Math.PI / 180)];
  const sit = p >= meta ? `<b class='cai-t'>meta atingida</b>` : `falta${meta - p === 1 ? '' : 'm'} <b>${meta - p} ponto${meta - p === 1 ? '' : 's'}</b> para a meta`;
  return `<div class="gauge" data-tip="<b>${esc(rot)}</b><br><b>${p}%</b> ${esc(expl || '')} (${esc(det)})<br>Meta: ${meta}% · ${sit}">
    <svg viewBox="0 0 200 118"><path d="${arco(180, 0)}" fill="none" stroke="#EEF1E8" stroke-width="14" stroke-linecap="round"/>
      ${p > 0 ? `<path d="${arco(180, fim)}" fill="none" stroke="${cor}" stroke-width="14" stroke-linecap="round"/>` : ''}
      <line x1="${mx0}" y1="${my0}" x2="${mx1}" y2="${my1}" stroke="#2F3428" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      <text class="g-val" x="100" y="92" text-anchor="middle">${p}%</text>
      <text class="g-meta" x="24" y="114" text-anchor="middle">0</text><text class="g-meta" x="176" y="114" text-anchor="middle">100</text>
    </svg><div class="g-rot">${rot}</div><div class="g-det">${det}</div></div>`;
}

function modulosHTML(L) {
  const cont = Object.keys(MODULOS).map(m => [m, L.filter(a => a.mod === m).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  if (!cont.length) return vazio('Nenhum atendimento com estes filtros.');
  const max = cont[0][1];
  return `<div class="barras">${cont.map(([m, q], i) => `<div class="barra${E.F.mod.includes(m) ? ' ativa' : ''}" data-filtra="mod|${m}" data-tip="<b>${m} · ${MODULOS[m]}</b><br>${q} atendimentos · ${pct(q, L.length)}% do dia">
    <span class="cod">${m}</span><span class="tr"><i style="width:${q * 100 / max}%;background:var(--rm${Math.min(4, i)})"></i></span><span class="q num">${q}</span></div>`).join('')}</div>`;
}

function rosca(itens, centroN, centroT) {
  const tot = soma(itens, x => x.v); const R = 58, C = 2 * Math.PI * R; let ac = 0;
  const segs = tot ? itens.filter(x => x.v).map(x => { const len = x.v / tot * C; const g = itens.filter(y => y.v).length > 1 ? 3 : 0; const s = `<circle cx="75" cy="75" r="${R}" fill="none" stroke="${x.c}" stroke-width="18" stroke-dasharray="${Math.max(0, len - g)} ${C}" stroke-dashoffset="${-ac}" transform="rotate(-90 75 75)" data-tip="<b>${esc(x.n)}</b>: ${x.v} (${pct(x.v, tot)}%)${x.desc ? '<br>' + esc(x.desc) : ''}"/>`; ac += len; return s; }).join('') : '';
  return `<div class="rosca"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#F0F2EB" stroke-width="18"/>${segs}
    <text class="centro-n" x="75" y="80" text-anchor="middle">${centroN}</text><text class="centro-t" x="75" y="97" text-anchor="middle">${centroT}</text></svg>
    <div class="itens">${itens.map(x => `<div class="it${x.k ? ' clic' + (E.stSel === x.k ? ' escolhido' : '') : ''}"${x.k ? ` data-st="${x.k}"` : ''}${x.tip ? ` data-tip="${esc(x.tip)}"` : ''}><i class="qd" style="background:${x.c}"></i>${esc(x.n)}<span class="n num">${x.v}</span><span class="p">${pct(x.v, tot)}%</span></div>`).join('')}</div></div>`;
}
/* status do analista (o que ele marca na TK150): Livre azul, Em atendimento verde, Pausa laranja, Indisponível cinza */
const ST_ANA = [{ k: 'online', n: 'Livre', c: '#6F9BDB' }, { k: 'ocupado', n: 'Em atendimento', c: '#8FBE2F' }, { k: 'pausa', n: 'Pausa', c: '#E0812C' }, { k: 'indisponivel', n: 'Indisponível', c: '#C9CDBE' }];
const atende = x => x.st === 'online' || x.st === 'ocupado';   // só quem está livre ou em atendimento recebe casos
function analistasVisiveis() {
  const F = E.F;
  return ANALISTAS.filter(a => (!F.cart.length || F.cart.includes(a.eq)) && (!F.ana.length || F.ana.includes(a.u)) && (!F.st.length || F.st.includes(a.st)));
}
/* minigráfico ao lado do total: os últimos 30 dias; o clique abre o gráfico em barras */
/* evolução do dia para os totalizadores: de 30 em 30 min, das 08:00 até agora */
function serieDia(L, tipo, atual) {
  const fim = Math.min(agora(), EXP_FIM); const out = [];
  for (let t = EXP_INI + 30; t <= fim + 29; t += 30) {
    const tt = Math.min(t, fim);
    let v;
    if (tipo === 'andam') v = L.filter(a => a.primeira != null && a.ini + a.primeira <= tt && (a.fim == null || a.fim > tt) && (a.status !== 'inativo' || a.ult > tt)).length;
    else if (tipo === 'fila') v = L.filter(a => a.ini <= tt && (a.primeira == null || a.ini + a.primeira > tt)).length;
    else if (tipo === 'vf') v = L.filter(a => a.vf && a.vfHora > tt - 60 && a.vfHora <= tt).length;
    else if (tipo === 'res') v = L.filter(a => a.fim != null && a.fim > tt - 30 && a.fim <= tt).length;
    else { const g = L.filter(a => a.primeira != null && a.ini > tt - 60 && a.ini <= tt); v = g.length ? Math.round(soma(g, a => esperaDe(a).total) / g.length * 10) / 10 : 0; }
    out.push({ t: tt, v });
    if (tt === fim) break;
  }
  // o ponto de agora é o próprio número do card
  if (atual != null && out.length) out[out.length - 1].v = atual;
  return out;
}
/* minigráfico com dica por ponto: hora, valor e quanto subiu ou caiu desde o ponto anterior */
const SERIES_DIA = {};
function sparkHora(S, cor, txt, tipo) {
  if (tipo) SERIES_DIA[tipo] = S;
  if (S.length < 2) return '';
  const W = 70, H = 26, mx = Math.max(1, ...S.map(x => x.v));
  const X = i => 2 + i * (W - 4) / (S.length - 1), Y = v => H - 3 - v / mx * (H - 6);
  const pts = S.map((x, i) => `${X(i).toFixed(1)},${Y(x.v).toFixed(1)}`).join(' ');
  const passo = (W - 4) / (S.length - 1);
  const alvos = S.map((x, i) => {
    const d = i ? Math.round((x.v - S[i - 1].v) * 10) / 10 : 0;
    const var_ = !i ? '' : d > 0 ? ` · <b class='sobe-t'>▲ subiu ${String(d).replace('.', ',')}</b>` : d < 0 ? ` · <b class='cai-t'>▼ caiu ${String(-d).replace('.', ',')}</b>` : ' · estável';
    return `<rect x="${(X(i) - passo / 2).toFixed(1)}" y="0" width="${passo.toFixed(1)}" height="${H}" fill="transparent" data-tip="<b>${hhmm(x.t)}</b> · ${txt(x.v)}${var_}${tipo ? '<br><small>clique para ver o gráfico do dia</small>' : ''}"/>`;
  }).join('');
  const u = S[S.length - 1];
  const tag = tipo ? `button class="spark-bt" data-dia="${tipo}"` : 'span class="spark-bt fixo"';
  return `<${tag}><svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${X(S.length - 1)}" cy="${Y(u.v)}" r="2.6" fill="${cor}"/>${alvos}</svg></${tag.split(' ')[0]}>`;
}
function sparkHTML(L) {
  const d = serie30(L).map(x => x.v);
  const W = 70, H = 26, mx = Math.max(1, ...d);
  const pts = d.map((v, i) => [2 + i * (W - 4) / (d.length - 1), H - 3 - v / mx * (H - 6)]);
  const u = pts[pts.length - 1];
  return `<button class="spark-bt" data-trinta data-tip="Atendimentos nos últimos 30 dias · clique para ver o gráfico">
    <svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <polyline points="${pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#7FA21C" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${u[0]}" cy="${u[1]}" r="2.6" fill="#7FA21C"/></svg></button>`;
}

/* modal: barras dos últimos 30 dias */
function abrirTrinta() {
  const S = serie30(LA);
  const uteis = S.filter(x => !x.fds && !x.hoje);
  const media = uteis.length ? soma(uteis, x => x.v) / uteis.length : 0;
  const maior = S.filter(x => !x.hoje).reduce((m, x) => x.v > m.v ? x : m, { v: -1 });
  const total = soma(S, x => x.v);
  const W = 940, H = 300, P = { l: 40, r: 14, t: 26, b: 42 };
  const mx = Math.max(10, ...S.map(x => x.v), media);
  const topo = Math.ceil(mx / 25) * 25;
  const passo = (W - P.l - P.r) / S.length, bw = passo - 6;
  const Y = v => P.t + (1 - v / topo) * (H - P.t - P.b);
  const barra = (x, y, w, h) => h <= 0 ? '' : `M${x},${y + h} V${y + Math.min(4, h)} Q${x},${y} ${x + Math.min(4, w / 2)},${y} H${x + w - Math.min(4, w / 2)} Q${x + w},${y} ${x + w},${y + Math.min(4, h)} V${y + h} Z`;
  const marcas = []; for (let v = 0; v <= topo; v += 25) marcas.push(v);
  const grade = marcas.map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EEF1E8"/><text x="${P.l - 8}" y="${Y(v) + 3.5}" text-anchor="end" font-size="10.5" fill="#9EA393">${v}</text>`).join('');
  const barras = S.map((x, i) => {
    const bx = P.l + i * passo + 3, y = Y(x.v), cor = x.hoje ? '#7FA21C' : x.fds ? (temaEscuro() ? '#46582A' : '#DCE7C0') : (temaEscuro() ? '#7E9C3E' : '#A9C95C');
    const tip = `<b>${NOMES_DIA[x.d.getDay()]} ${ddmm(x.d)}</b><br>${x.v} atendimentos${x.hoje ? ' até ' + hhmm(agora()) + ' (parcial)' : ''}`;
    return `<g data-tip="${esc(tip)}"><rect x="${P.l + i * passo}" y="${P.t}" width="${passo}" height="${H - P.t - P.b}" fill="transparent"/>
      <path d="${barra(bx, y, bw, Y(0) - y)}" fill="${cor}"/>
      ${x.hoje || x === maior ? `<text x="${bx + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#2F3428">${x.v}</text>` : ''}
      <text x="${bx + bw / 2}" y="${H - P.b + 16}" text-anchor="middle" font-size="10.5" fill="${x.hoje ? '#2F3428' : '#9EA393'}" font-weight="${x.hoje ? 700 : 400}">${x.d.getDate()}</text>
      <text x="${bx + bw / 2}" y="${H - P.b + 30}" text-anchor="middle" font-size="9" fill="#B4B9AA">${NOMES_DIA[x.d.getDay()]}</text></g>`;
  }).join('');
  const ym = Y(media);
  const m = document.createElement('div');
  m.className = 'tk-modal';
  m.innerHTML = `<div class="caixa-m trinta" role="dialog" aria-modal="true">
    <div class="topo"><div>
      <h2>Atendimentos nos últimos 30 dias</h2>
      <div class="meta">${ddmm(S[0].d)} a ${ddmm(S[S.length - 1].d)}/2026 · hoje até ${hhmm(agora())} (parcial)${qtdFiltros() ? ' · <b>com os filtros aplicados</b>' : ''}</div>
    </div><span class="esp"></span><button class="fechar" data-fechar-modal title="Fechar"><i class="fas fa-times"></i></button></div>
    <div class="trinta-corpo">
      <div class="trinta-kpis">
        <div><small>Total no período</small><b class="num">${total.toLocaleString('pt-BR')}</b></div>
        <div><small>Média por dia útil</small><b class="num">${Math.round(media)}</b></div>
        <div><small>Maior dia</small><b class="num">${maior.v}</b><span>${NOMES_DIA[maior.d.getDay()]} ${ddmm(maior.d)}</span></div>
        <div><small>Hoje até agora</small><b class="num">${S[S.length - 1].v}</b><span>${pct(S[S.length - 1].v, media)}% da média</span></div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Atendimentos por dia nos últimos 30 dias">
        ${grade}${barras}
        <line x1="${P.l}" x2="${W - P.r}" y1="${ym}" y2="${ym}" stroke="#5C6A35" stroke-width="1.5" stroke-dasharray="5 4" pointer-events="none"/>
        
      </svg>
      <div class="legenda leg-modal">
        <span><i class="qd" style="background:${temaEscuro() ? '#7E9C3E' : '#A9C95C'}"></i>Dia útil</span><span><i class="qd" style="background:${temaEscuro() ? '#46582A' : '#DCE7C0'}"></i>Fim de semana</span>
        <span><i class="qd" style="background:#7FA21C"></i>Hoje (parcial)</span><span><i class="ln tr" style="color:#5C6A35"></i>Média dos dias úteis</span></div>
    </div></div>`;
  document.body.appendChild(m);
  m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-fechar-modal]')) m.remove(); });
}
/* modal: barras do dia de meia em meia hora, para os totalizadores com minigráfico de horas */
const DIA_CFG = {
  andam: { t: 'Em andamento ao longo do dia', un: v => `${v} em andamento`, cor: '#3E7FD0', claro: '#AFCBEF', nm: 'Em andamento',
    sub: 'quantos atendimentos estavam em curso a cada meia hora' },
  fila: { t: 'Fila de espera ao longo do dia', un: v => `${v} na fila`, cor: '#C8432F', claro: '#EDB8AE', nm: 'Na fila',
    sub: 'quantos clientes esperavam atendimento a cada meia hora' },
  espera: { t: 'Tempo médio de espera ao longo do dia', un: v => `${v} min de espera média`, cor: '#E0812C', claro: '#F4CDA2', nm: 'Espera média', dec: true, min: true, fmt: v => mmss(v),
    sub: 'espera pela 1ª resposta + inatividade do analista após a última mensagem do cliente, pela hora de início' },
  res: { t: 'Resolvidos ao longo do dia', un: v => `${v} resolvido${v === '1' ? '' : 's'}`, cor: '#7FA21C', claro: '#CDE19A', nm: 'Resolvidos', intervalo: true,
    sub: 'atendimentos encerrados em cada meia hora' },
  vf: { t: 'VicentiFULL acionado ao longo do dia', un: v => `${v} acionamento${v === 1 ? '' : 's'} na última hora`, cor: '#8A63C9', claro: '#CDBBEA', nm: 'Acionamentos',
    sub: 'acionamentos do VicentiFULL na última hora, a cada meia hora' },
};
function abrirDia(tipo) {
  const c = DIA_CFG[tipo], S = SERIES_DIA[tipo];
  if (!c || !S || !S.length) return;
  const claro = temaEscuro() ? misturar(c.cor, '#25271F', 0.5) : c.claro;
  const fmt = v => c.fmt ? c.fmt(v) : c.dec ? String(Math.round(v * 10) / 10).replace('.', ',') : String(Math.round(v));
  const comV = S.filter(x => x.v > 0 || !c.min);
  // no tempo de espera a média do dia é a dos atendimentos (a mesma do card), não a das barras
  const media = tipo === 'espera' ? mediaEspera(LA) : comV.length ? soma(comV, x => x.v) / comV.length : 0;
  const pico = S.reduce((m, x) => x.v > m.v ? x : m, { v: -1 });
  const menor = comV.reduce((m, x) => x.v < m.v ? x : m, { v: Infinity });
  const u = S[S.length - 1], ant = S[S.length - 2];
  const W = 940, H = 300, P = { l: 40, r: 14, t: 26, b: 42 };
  const mx = Math.max(c.dec ? 2 : 4, ...S.map(x => x.v), media);
  const passoY = [1, 2, 5, 10, 20, 25, 50, 100].find(p => mx / p <= 5) || 100;
  const topo = Math.ceil(mx / passoY) * passoY;
  const passo = (W - P.l - P.r) / S.length, bw = Math.min(46, passo - 8);
  const Y = v => P.t + (1 - v / topo) * (H - P.t - P.b);
  const barra = (x, y, w, h) => h <= 0 ? '' : `M${x},${y + h} V${y + Math.min(4, h)} Q${x},${y} ${x + Math.min(4, w / 2)},${y} H${x + w - Math.min(4, w / 2)} Q${x + w},${y} ${x + w},${y + Math.min(4, h)} V${y + h} Z`;
  const linhas = []; for (let v = 0; v <= topo; v += passoY) linhas.push(v);
  const grade = linhas.map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EEF1E8"/><text x="${P.l - 8}" y="${Y(v) + 3.5}" text-anchor="end" font-size="10.5" fill="#9EA393">${v}</text>`).join('');
  /* faixa do intervalo de almoço (12:00–13:00): as barras das 12:30 e 13:00 caem dentro dele */
  const iA = S.findIndex(x => x.t > 12 * 60), iB = S.findIndex(x => x.t > 13 * 60);
  const almoco = iA >= 0 ? (() => { const x0 = P.l + iA * passo, x1 = P.l + (iB < 0 ? S.length : iB) * passo;
    return `<rect x="${x0}" y="${P.t - 14}" width="${x1 - x0}" height="${H - P.t - P.b + 14}" fill="#F4F5F0" rx="6"/>
      <text x="${(x0 + x1) / 2}" y="${P.t - 3}" text-anchor="middle" font-size="9.5" fill="#9EA393" letter-spacing=".04em">ALMOÇO</text>`; })() : '';
  const iniDe = i => i ? S[i - 1].t : EXP_INI;   // início da meia hora da barra i (no modo intervalo)
  const barras = S.map((x, i) => {
    const bx = P.l + i * passo + (passo - bw) / 2, y = Y(x.v), agoraB = i === S.length - 1;
    const d = i ? Math.round((x.v - S[i - 1].v) * 10) / 10 : 0;
    const var_ = !i ? '' : d > 0 ? ` · <b class='sobe-t'>▲ subiu ${fmt(d)}</b>` : d < 0 ? ` · <b class='cai-t'>▼ caiu ${fmt(-d)}</b>` : ' · estável';
    const quando = c.intervalo ? `${hhmm(iniDe(i))} às ${hhmm(x.t)}${agoraB ? ' · agora (parcial)' : ''}` : `${agoraB ? 'agora · ' : ''}${hhmm(x.t)}`;
    const tip = `<b>${quando}</b><br>${c.un(fmt(x.v))}${var_}`;
    const rot = agoraB || x === pico;
    const rotulos = c.intervalo ? '' : `<text x="${bx + bw / 2}" y="${H - P.b + 16}" text-anchor="middle" font-size="10.5" fill="${agoraB ? '#2F3428' : '#9EA393'}" font-weight="${agoraB ? 700 : 400}">${hhmm(x.t)}</text>
      ${agoraB ? `<text x="${bx + bw / 2}" y="${H - P.b + 30}" text-anchor="middle" font-size="9" fill="#B4B9AA">agora</text>` : ''}`;
    return `<g data-tip="${esc(tip)}"><rect x="${P.l + i * passo}" y="${P.t}" width="${passo}" height="${H - P.t - P.b}" fill="transparent"/>
      <path d="${barra(bx, y, bw, Y(0) - y)}" fill="${agoraB ? c.cor : claro}"/>
      ${rot ? `<text x="${bx + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#2F3428">${fmt(x.v)}</text>` : ''}
      ${rotulos}</g>`;
  }).join('');
  /* modo intervalo: horários e marquinhas nas viradas de meia hora, nas bordas das barras */
  const viradas = !c.intervalo ? '' : [EXP_INI, ...S.map(x => x.t)].map((t, k) => {
    const x = P.l + k * passo, ult = k === S.length, cheia = t % 60 === 0;
    return `<line x1="${x}" x2="${x}" y1="${Y(0)}" y2="${Y(0) + (cheia ? 7 : 5)}" stroke="${ult ? '#2F3428' : '#9EA393'}" stroke-width="${cheia ? 1.4 : 1}"/>
      <text x="${x}" y="${H - P.b + 18}" text-anchor="${k === 0 ? 'start' : ult ? 'end' : 'middle'}" font-size="10.5" fill="${ult ? '#2F3428' : '#9EA393'}" font-weight="${ult ? 700 : cheia ? 600 : 400}">${hhmm(t)}</text>
      ${ult ? `<text x="${x}" y="${H - P.b + 32}" text-anchor="end" font-size="9" fill="#B4B9AA">agora</text>` : ''}`;
  }).join('');
  const quandoK = x => c.intervalo ? `das ${hhmm(iniDe(S.indexOf(x)))} às ${hhmm(x.t)}` : `às ${hhmm(x.t)}`;
  const ym = Y(media);
  const dU = ant ? Math.round((u.v - ant.v) * 10) / 10 : 0;
  const varU = !ant ? '' : dU > 0 ? `<span class="sobe-k">▲ ${fmt(dU)} desde ${hhmm(ant.t)}</span>` : dU < 0 ? `<span class="cai-k">▼ ${fmt(-dU)} desde ${hhmm(ant.t)}</span>` : `<span>estável desde ${hhmm(ant.t)}</span>`;
  const un = c.min ? '<small> min</small>' : '';
  const m = document.createElement('div');
  m.className = 'tk-modal';
  m.innerHTML = `<div class="caixa-m trinta dia-${tipo}" role="dialog" aria-modal="true">
    <div class="topo"><div>
      <h2>${c.t}</h2>
      <div class="meta">Hoje, de ${hhmm(EXP_INI)} até ${hhmm(u.t)} · ${c.sub}${qtdFiltros() ? ' · <b>com os filtros aplicados</b>' : ''}</div>
    </div><span class="esp"></span><button class="fechar" data-fechar-modal title="Fechar"><i class="fas fa-times"></i></button></div>
    <div class="trinta-corpo">
      <div class="trinta-kpis">
        <div><small>${c.intervalo ? `Agora · ${hhmm(iniDe(S.length - 1))} às ${hhmm(u.t)}` : `Agora · ${hhmm(u.t)}`}</small><b class="num">${fmt(u.v)}${un}</b>${varU}</div>
        <div><small>Pico do dia</small><b class="num">${fmt(pico.v)}${un}</b><span>${quandoK(pico)}</span></div>
        <div><small>Média do dia</small><b class="num">${fmt(media)}${un}</b></div>
        <div><small>Menor${c.min ? ' espera' : ' valor'}</small><b class="num">${menor.v === Infinity ? '—' : fmt(menor.v) + un}</b>${menor.v === Infinity ? '' : `<span>${quandoK(menor)}</span>`}</div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="${esc(c.t)}">
        ${almoco}${grade}${barras}${viradas}
        <line x1="${P.l}" x2="${W - P.r}" y1="${ym}" y2="${ym}" stroke="#5C6A35" stroke-width="1.5" stroke-dasharray="5 4" pointer-events="none"/>
      </svg>
      <div class="legenda leg-modal">
        <span><i class="qd" style="background:${claro}"></i>${c.nm} a cada 30 min</span><span><i class="qd" style="background:${c.cor}"></i>Agora</span>
        <span><i class="qd" style="background:#ECEEE6"></i>Intervalo de almoço</span><span><i class="ln tr" style="color:#5C6A35"></i>Média do dia</span></div>
      ${tipo === 'espera' ? listaEsperaHTML(LA) : ''}
    </div></div>`;
  document.body.appendChild(m);
  m.addEventListener('click', ev => {
    if (ev.target === m || ev.target.closest('[data-fechar-modal]')) { m.remove(); return; }
    const o = ev.target.closest('[data-ord-esp]'); if (o) { ordenarEspera(m, o.dataset.ordEsp); return; }
    const l = ev.target.closest('[data-esp-card]'); if (l) { m.remove(); abrirModal(l.dataset.espCard); }
  });
}
/* ---------- horários: mapa da semana e solicitações fora do expediente ---------- */
/* expediente: 08:00–12:00 e 13:00–17:30 (sexta até 17:00), de segunda a sexta. A coluna das 17h é metade expediente, e fora na sexta. */
const DIAS_MH = [['Qui', 17, 4], ['Sex', 18, 5], ['Sáb', 19, 6], ['Dom', 20, 0], ['Seg', 21, 1], ['Ter', 22, 2], ['Qua', 23, 3]];
/* chamados por hora num dia útil típico (fora do expediente; o expediente vem das séries reais) */
const CURVA_FORA = [0.1, 0, 0, 0, 0, 0.3, 0.9, 3.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3.4, 2.1, 1.4, 0.8, 0.4, 0.2];
const CURVA_FDS = [0, 0, 0, 0, 0, 0, 0.2, 0.5, 1.2, 1.6, 1.5, 1.1, 0.6, 0.5, 0.6, 0.5, 0.3, 0.3, 0.2, 0.2, 0.1, 0.1, 0, 0];
const ehFimDeSemana = d => d[2] === 6 || d[2] === 0;
/* fração da hora h que fica fora do expediente */
function foraFrac(d, h) {
  if (ehFimDeSemana(d)) return 1;
  if (h < 8 || h === 12 || h >= 18) return 1;
  return h === 17 ? (d[2] === 5 ? 1 : 0.5) : 0;
}
function mapaHoras(L) {
  const f = TODOS.length ? L.length / TODOS.length : 0;
  const hAgora = Math.floor(agora() / 60);
  const fatorDia = { 4: 0.95, 5: 0.86, 1: 1.12, 2: 1, 3: 1 };
  return DIAS_MH.map((d, di) => {
    const hoje = di === DIAS_MH.length - 1;
    const linha = [];
    for (let h = 0; h < 24; h++) {
      if (hoje && h > hAgora) { linha.push(null); continue; }
      const r = semente(d[1] * 97 + h * 13)();
      let v;
      if (ehFimDeSemana(d)) v = Math.round(CURVA_FDS[h] * (d[2] === 6 ? 1.6 : 0.7) * (0.7 + r * 0.6) * f * 1.4);
      else if (h >= 8 && h <= 17) {
        const i = h - 8;
        if (hoje) v = L.filter(a => Math.floor(a.ini / 60) === h).length;
        else if (d[1] === 22) v = Math.round(ONTEM[i] * f);
        else if (d[1] === 21) v = Math.round(ANTEONTEM[i] * f);
        else v = Math.round(ONTEM[i] * fatorDia[d[2]] * (0.85 + r * 0.3) * f);
      } else v = Math.round(CURVA_FORA[h] * fatorDia[d[2]] * (0.6 + r * 0.8) * f * 1.3);
      linha.push(v);
    }
    return { d, hoje, linha };
  });
}
const COR_MH = ['#F1F3EC', '#E2ECC7', '#C5DC8A', '#9DBE45', '#6F9018'];
function nivelMH(v, max) { if (!v) return 0; return Math.min(4, 1 + Math.floor((v / max) * 3.999)); }
function mapaHorasHTML(L) {
  const M = mapaHoras(L);
  const vals = M.flatMap(x => x.linha.filter(v => v != null));
  const max = Math.max(4, ...vals);
  const passo = Math.ceil(max / 4);
  const horas = [...Array(24).keys()];
  const exp = h => h >= 8 && h < 12 ? 'e' : h >= 13 && h < 17 ? 'e' : h === 17 ? 'e meio' : '';
  const cab = `<div class="mh-cab"><span></span>${horas.map(h => `<span class="${exp(h) ? 'ex' : ''}">${String(h).padStart(2, '0')}h</span>`).join('')}</div>
    <div class="mh-faixa"><span></span>${horas.map(h => `<i class="${exp(h)}"></i>`).join('')}</div>`;
  const linhas = M.map(({ d, hoje, linha }) => `<div class="mh-linha${hoje ? ' hoje' : ''}"><span class="mh-dia">${d[0]} <b>${d[1]}</b>${hoje ? '<em>hoje</em>' : ''}</span>${linha.map((v, h) => {
      const ff = foraFrac(d, h);
      if (v == null) return `<span class="mh-c futuro" data-tip="${d[0]} ${d[1]}/12 · ${String(h).padStart(2, '0')}h–${String(h + 1).padStart(2, '0')}h<br>ainda não chegou"></span>`;
      const quando = ehFimDeSemana(d) ? 'fim de semana' : ff === 1 ? 'fora do horário' : ff ? 'expediente até 17:30' : 'no expediente';
      return `<span class="mh-c n${nivelMH(v, max)}${ff ? ' fora' : ' dentro'}${ff && ff < 1 ? ' meio' : ''}" data-tip="<b>${d[0]} ${d[1]}/12 · ${String(h).padStart(2, '0')}h–${String(h + 1).padStart(2, '0')}h</b><br>${v} acionamento${v === 1 ? '' : 's'} · ${quando}"></span>`;
    }).join('')}</div>`).join('');
  const leg = `<div class="mh-leg"><span class="t">Acionamentos por hora</span>${[0, 1, 2, 3, 4].map(n => `<span class="mh-lg"><i style="background:var(--mh${n})"></i>${n === 0 ? '0' : `${(n - 1) * passo + 1}${n === 4 ? '+' : '–' + n * passo}`}</span>`).join('')}
    <span class="esp"></span><span class="mh-lg"><i class="exp"></i>Expediente: 08:00–12:00 e 13:00–17:30, seg. a qui. · sexta até 17:00</span></div>`;
  // destaques
  let pico = { v: -1 }, picoFora = { v: -1 }; const porHoraFora = Array(24).fill(0); const porHoraDentro = Array(24).fill(0);
  M.forEach(({ d, linha }) => linha.forEach((v, h) => {
    if (v == null) return; const ff = foraFrac(d, h);
    if (v > pico.v) pico = { v, d, h };
    if (ff === 1 && v > picoFora.v) picoFora = { v, d, h };
    if (!ehFimDeSemana(d)) { porHoraFora[h] += v * ff; porHoraDentro[h] += v * (1 - ff); }
  }));
  const hFora = porHoraFora.indexOf(Math.max(...porHoraFora));
  const util = [8, 9, 10, 11, 13, 14, 15, 16];
  const hCalmo = util.reduce((m, h) => porHoraDentro[h] < porHoraDentro[m] ? h : m, util[0]);
  const hh = h => String(h).padStart(2, '0') + 'h';
  const dest = `<div class="mh-dest">
    <div class="d"><span class="ic"><i class="fas fa-mountain"></i></span><div><small>Pico da semana</small><b>${pico.d[0]} ${pico.d[1]} · ${hh(pico.h)}–${hh(pico.h + 1)}</b><span>${pico.v} acionamentos na hora</span></div></div>
    <div class="d"><span class="ic vi"><i class="fas fa-moon"></i></span><div><small>Horário fora do expediente mais procurado</small><b>${hh(hFora)}–${hh(hFora + 1)}</b><span>${Math.round(porHoraFora[hFora])} pedidos em dias úteis</span></div></div>
    <div class="d"><span class="ic az"><i class="fas fa-mug-hot"></i></span><div><small>Hora mais tranquila do expediente</small><b>${hh(hCalmo)}–${hh(hCalmo + 1)}</b><span>boa janela para pausas e treinamentos</span></div></div>
  </div>`;
  return `<div class="mh-grade">${cab}${linhas}</div>${leg}${dest}`;
}
function foraHTML(L) {
  const M = mapaHoras(L);
  const hoje = M[M.length - 1];
  const somaFora = (x, pred) => x.linha.reduce((t, v, h) => t + (v != null && pred(h) ? v * foraFrac(x.d, h) : 0), 0);
  const nHoje = Math.round(somaFora(hoje, () => true));
  const uteis = M.filter(x => !ehFimDeSemana(x.d) && !x.hoje);
  const hAg = Math.floor(agora() / 60);   // compara com os outros dias úteis até a mesma hora
  const media = uteis.length ? Math.round(uteis.reduce((t, x) => t + somaFora(x, h => h <= hAg), 0) / uteis.length) : 0;
  const semana = M.filter(x => !x.hoje);
  const faixa = pred => Math.round(semana.filter(x => !ehFimDeSemana(x.d)).reduce((t, x) => t + somaFora(x, pred), 0));
  const fx = [
    { n: 'Antes das 08:00', v: faixa(h => h < 8), ic: 'fa-cloud-sun', tip: 'De 00:00 às 08:00, em dias úteis' },
    { n: 'Almoço, 12:00–13:00', v: faixa(h => h === 12), ic: 'fa-utensils', tip: 'Intervalo do almoço do suporte' },
    { n: 'Depois das 17:30', v: faixa(h => h >= 17), ic: 'fa-moon', tip: 'De 17:30 à meia-noite em dias úteis (na sexta, a partir das 17:00)' },
    { n: 'Fim de semana', v: Math.round(semana.filter(ehFimDeSemanaL).reduce((t, x) => t + somaFora(x, () => true), 0)), ic: 'fa-calendar-week', tip: 'Sábado e domingo inteiros' },
  ];
  const tot = soma(fx, x => x.v); const mx = Math.max(1, ...fx.map(x => x.v));
  const delta = nHoje - media;
  return `<div class="fora-topo"><span class="fora-n num">${nHoje}</span><div class="fora-t"><b>hoje até ${hhmm(agora())}</b><span>${delta === 0 ? 'igual à' : `<span class="delta ${delta > 0 ? 'sobe' : 'desce'}"><i class="fas fa-arrow-${delta > 0 ? 'up' : 'down'}"></i>${Math.abs(delta)}</span> vs.`} média de ${media} até esta hora</span></div></div>
    <div class="divisor"></div>
    <div class="fora-cab"><span>Últimos 7 dias, por faixa</span><b class="num">${tot}</b></div>
    <div class="fora-fx">${fx.map(x => `<div class="fx" data-tip="<b>${esc(x.n)}</b><br>${x.v} pedidos · ${pct(x.v, tot)}% dos fora do horário<br>${esc(x.tip)}">
      <i class="fas ${x.ic}"></i><span class="nm">${x.n}</span><span class="tr"><i style="width:${x.v * 100 / mx}%"></i></span><b class="num">${x.v}</b></div>`).join('')}</div>`;
}
const ehFimDeSemanaL = x => ehFimDeSemana(x.d);
/* o que cada natureza quer dizer: aparece na fatia da rosca e na legenda */
const NATUREZA = [
  { n: 'Investigar', c: '#3E7FD0', d: 'O sistema não está funcionando como deveria: erro, valor divergente ou envio rejeitado. O analista precisa analisar a base do cliente ou levar para o desenvolvimento.', ex: 'evento do eSocial rejeitado, balancete que não fecha.' },
  { n: 'Orientar', c: '#7FA21C', d: 'O sistema está funcionando, mas o cliente não sabe como fazer. O analista explica o caminho ou o passo a passo, sem mexer em nada.', ex: 'como reemitir a ficha financeira, onde anexar a nota fiscal.' },
  { n: 'Serviço', c: '#8A63C9', d: 'O cliente pede que a Centi faça uma tarefa por ele, como reprocessar um cálculo, ajustar dados na base ou importar um arquivo.', ex: 'reprocessar o lançamento do IPTU.' },
];
function naturezaHTML(L) {
  const c = k => L.filter(a => PROB[a.prob].classe === k).length;
  return rosca(NATUREZA.map(x => ({ n: x.n, v: c(x.n), c: x.c, desc: `${esc(x.d)}<br><i>Ex.: ${esc(x.ex)}</i>`,
    tip: `<b>${x.n}</b><br>${esc(x.d)}<br><i>Ex.: ${esc(x.ex)}</i>` })), L.length, 'NO DIA');
}

function porAnalista(L) {
  const m = {};
  L.filter(a => a.analista).forEach(a => { const x = m[a.analista] = m[a.analista] || { u: a.analista, n: 0, res: 0, durs: [], vf: 0, sug: 0, pos: 0 }; x.n++; if (a.status === 'resolvido') { x.res++; x.durs.push(a.fim - a.ini); } if (a.vf) x.vf++; if (a.marcas.includes('USAR_VICENTIFULL')) x.sug++; x.pos += a.marcas.filter(k => MK[k].gr === 'positiva').length; });
  return Object.values(m);
}
const ordemRank = {
  at: R => R.sort((a, b) => b.n - a.n || b.res - a.res),
  vf: R => R.sort((a, b) => b.vf - a.vf || (b.vf / b.n) - (a.vf / a.n)),
};
function cabRank(tipo) {
  return tipo === 'at'
    ? `<th style="width:38px">#</th><th>Analista</th><th>Equipe</th><th class="c">Em andamento</th><th class="c">Resolvidos</th><th class="c">Atendimentos</th><th class="c">Tempo médio</th>`
    : `<th style="width:38px">#</th><th>Analista</th><th>Equipe</th><th class="c">Acionamentos</th><th class="c">% dos atend.</th><th class="c">Sugerido, não usado</th>`;
}
function linhaRank(r, tipo) {
  const ini = `<tr data-filtra="ana|${r.u}" style="cursor:pointer"><td><span class="pos p${r.pos}">${r.pos}</span></td><td class="ana-c"><span class="nm-st"><i class="farol" style="--c:${COR_ST[ANA[r.u].st]}" data-tip="${ST_ANA.find(x => x.k === ANA[r.u].st).n}"></i><span class="nm">${r.u}</span></span></td><td class="eq">${ANA[r.u].eq}</td>`;
  if (tipo === 'at') return ini + `<td class="c num" data-tip="${r.n - r.res} em curso, contando os inativos">${r.n - r.res}</td><td class="c num">${r.res}</td><td class="c"><b class="num">${r.n}</b></td>
    <td class="c num" data-tip="Da abertura do chat ao encerramento, só dos resolvidos">${r.durs.length ? dur(soma(r.durs, x => x) / r.durs.length) : '—'}</td></tr>`;
  return ini + `<td class="c"><b class="num">${r.vf}</b></td><td class="c num">${pct(r.vf, r.n)}%</td>
    <td class="c">${r.sug ? `<span class="selo la" data-tip="O VicentiFULL tinha base para resolver e não foi acionado"><i class="fas fa-magic"></i>${r.sug}</span>` : '<span class="selo v"><i class="fas fa-check"></i>0</span>'}</td></tr>`;
}
function rankDe(L, tipo) { return ordemRank[tipo](porAnalista(L)).map((r, i) => ({ ...r, pos: i + 1 })); }
function rankingHTML(L) { return tabelaRank(rankDe(L, 'at').slice(0, 8), 'at'); }
function rankingVfHTML(L) { return tabelaRank(rankDe(L, 'vf').slice(0, 8), 'vf'); }
function tabelaRank(R, tipo) {
  if (!R.length) return vazio('Sem atendimentos para ranquear.');
  return `<table class="rank rank-at"><thead><tr>${cabRank(tipo)}</tr></thead><tbody>${R.map(r => linhaRank(r, tipo)).join('')}</tbody></table>`;
}
/* modal com todos os analistas, com busca e filtro por equipe */
function abrirRankTodos(tipo) {
  const R = rankDe(LA, tipo);
  const equipes = [...new Set(R.map(r => ANA[r.u].eq))].sort();
  const st = { q: '', eq: [] };
  const m = document.createElement('div');
  m.className = 'tk-modal';
  const tit = tipo === 'at' ? 'Ranking de atendimentos do dia' : 'Quem mais aciona o VicentiFULL';
  m.innerHTML = `<div class="caixa-m trinta rank-todos" role="dialog" aria-modal="true">
    <div class="topo"><div><h2>${tit}</h2><div class="meta">Todos os ${R.length} analistas com atendimento hoje${qtdFiltros() ? ' · <b>com os filtros aplicados</b>' : ''} · clique numa linha para filtrar o painel</div></div>
      <span class="esp"></span><button class="fechar" data-fechar-modal title="Fechar"><i class="fas fa-times"></i></button></div>
    <div class="rt-barra">
      <div class="rt-busca"><i class="fas fa-search"></i><input type="text" placeholder="Buscar analista" data-rt-busca></div>
      <div class="rt-eq"><button class="on" data-rt-eq="">Todas as equipes</button>${equipes.map(e => `<button data-rt-eq="${e}">${e.replace('EQUIPE', 'Equipe')}</button>`).join('')}</div>
    </div>
    <div class="rt-lista"></div></div>`;
  const lista = m.querySelector('.rt-lista');
  const pinta = () => {
    const q = sem(st.q.trim());
    const F = R.filter(r => (!q || sem(r.u).includes(q)) && (!st.eq.length || st.eq.includes(ANA[r.u].eq)));
    lista.innerHTML = F.length ? `<table class="rank rank-at"><thead><tr>${cabRank(tipo)}</tr></thead><tbody>${F.map(r => linhaRank(r, tipo)).join('')}</tbody></table>`
      : '<div class="rt-vazio">Nenhum analista encontrado.</div>';
  };
  pinta();
  document.body.appendChild(m);
  m.querySelector('[data-rt-busca]').focus({ preventScroll: true });
  m.addEventListener('input', ev => { if (ev.target.matches('[data-rt-busca]')) { st.q = ev.target.value; pinta(); } });
  m.addEventListener('click', ev => {
    if (ev.target === m || ev.target.closest('[data-fechar-modal]')) { m.remove(); return; }
    const b = ev.target.closest('[data-rt-eq]');
    if (b) {
      const e = b.dataset.rtEq;
      if (!e) st.eq = []; else st.eq = st.eq.includes(e) ? st.eq.filter(x => x !== e) : [...st.eq, e];
      m.querySelectorAll('[data-rt-eq]').forEach(x => x.classList.toggle('on', x.dataset.rtEq ? st.eq.includes(x.dataset.rtEq) : !st.eq.length));
      pinta(); return;
    }
    const tr = ev.target.closest('[data-filtra]');
    if (tr) { const u = tr.dataset.filtra.split('|')[1]; m.remove(); if (!E.F.ana.includes(u)) E.F.ana.push(u); render(); }
  });
}

function ondasHTML(L) {
  const g = {};
  L.forEach(a => { (g[a.prob] = g[a.prob] || []).push(a); });
  const O = Object.entries(g).map(([id, as]) => ({ p: PROB[id], as, clis: [...new Set(as.map(a => a.cliente))] }))
    .filter(o => o.clis.length >= 2).sort((a, b) => b.clis.length - a.clis.length || b.as.length - a.as.length).slice(0, 6);
  if (!O.length) return vazio('Nenhum problema repetido entre clientes com estes filtros.');
  return `<div class="ondas">${O.map(o => { const abertos = o.as.filter(a => a.status !== 'resolvido').length; return `
    <div class="onda${o.clis.length >= 4 ? ' forte' : ''}" data-filtra="ass|${o.p.id}">
      <div class="qtd"><b class="num">${o.clis.length}</b><small>clientes</small></div>
      <div class="tx"><b>${esc(o.p.tit)}</b>
        <div class="meta"><span class="tag-mod">${o.p.mod}</span><span class="tag-tela">${o.p.tela}</span><span>${esc(o.p.area)}</span><span>·</span><span>${o.p.classe}</span><span>·</span><span>${o.as.length} atendimentos${abertos ? ', <b style="color:var(--tx)">' + abertos + ' em aberto</b>' : ''}</span>
</div></div>
      <div class="clis">${o.clis.slice(0, 4).map(c => `<span>${c}</span>`).join('')}${o.clis.length > 4 ? `<span>+${o.clis.length - 4}</span>` : ''}</div>
    </div>`; }).join('')}</div>`;
}
function clientesHTML(L) {
  const g = {};
  L.forEach(a => { const x = g[a.cliente] = g[a.cliente] || { c: a.cliente, n: 0, mods: {} }; x.n++; x.mods[a.mod] = (x.mods[a.mod] || 0) + 1; });
  const R = Object.values(g).sort((a, b) => b.n - a.n || a.c.localeCompare(b.c)).slice(0, 15);
  if (!R.length) return vazio('Sem clientes com estes filtros.');
  const totMod = {}; R.forEach(r => Object.entries(r.mods).forEach(([m, q]) => { totMod[m] = (totMod[m] || 0) + q; }));
  const mods = Object.keys(totMod).sort((a, b) => totMod[b] - totMod[a] || a.localeCompare(b));
  const max = Math.max(...R.flatMap(r => Object.values(r.mods)));
  const tom = q => `var(--cg${Math.min(3, Math.ceil(q / max * 3))})`;
  return `<div class="cli-grade"><table class="rank cli-g"><thead><tr><th>Cliente</th>${mods.map(m => `<th class="c" data-tip="${esc(MODULOS[m] || m)}">${m}</th>`).join('')}<th class="d">Total</th></tr></thead><tbody>
    ${R.map(r => `<tr data-filtra="cli|${r.c}" style="cursor:pointer"><td class="nm">${r.c}</td>${mods.map(m => { const q = r.mods[m] || 0;
      return q ? `<td class="c num" style="background:${tom(q)}" data-tip="${r.c} · ${q} atendimento${q > 1 ? 's' : ''} em ${m}">${q}</td>` : '<td class="c vz">·</td>'; }).join('')}<td class="d"><b class="num">${r.n}</b></td></tr>`).join('')}
    </tbody><tfoot><tr><td>Total</td>${mods.map(m => `<td class="c num">${totMod[m]}</td>`).join('')}<td class="d num">${soma(R, r => r.n)}</td></tr></tfoot></table></div>`;
}
function marcasDiaHTML(L) {
  const COR = { critica: '#E08A7C', atencao: '#EDB27A', leve: '#C9CDBE', positiva: '#A9C95C', info: '#7FA8E0' };
  return `<div class="mk-grupos">${GRUPOS.map(g => {
    const ms = MARCAS.filter(m => m.g === g.k).map(m => [m, L.filter(a => a.marcas.includes(m.c)).length]).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...ms.map(x => x[1]));
    return `<div><h4>${g.n}<span>${soma(ms, x => x[1])}</span></h4>${ms.map(([m, q]) => `<div class="linha-mk" data-mk-det="${m.c}" role="button" tabindex="0" data-tip="${esc(m.d)}<br><b>Clique para ver os atendimentos</b>"><span>${esc(m.n)}</span><span class="tr"><i style="width:${q * 100 / max}%;background:${COR[m.gr]}"></i></span><b class="num">${q}</b></div>`).join('')}</div>`;
  }).join('')}</div>`;
}
/* ---------- modal da marcação: os atendimentos que somaram aquele item, em grade ordenável ---------- */
const SIT_AT = { fila: 'Na fila', andamento: 'Em andamento', inativo: 'Inativo', resolvido: 'Resolvido' };
const durAt = a => Math.max(0, (a.status === 'resolvido' ? (a.fim || a.ini) : agora()) - a.ini);
const ORD_MK = { k: 'ini', dir: -1 };
const COLS_MK = [
  ['prot', 'Protocolo', '', a => a.prot],
  ['cli', 'Cliente', '', a => nomeContato(a)],
  ['ana', 'Atendente', '', a => a.analista || ''],
  ['tela', 'Tela', 'c', a => a.tela],
  ['ini', 'Início', 'c', a => a.ini],
  ['dur', 'Tempo de<br>atendimento', 'c', a => durAt(a)],
  ['sit', 'Situação', '', a => SIT_AT[a.status] || ''],
];
const TXT_MK = ['prot', 'cli', 'ana', 'tela', 'sit'];
function cabMarca() {
  return COLS_MK.map(([k, t, cls]) => { const on = ORD_MK.k === k;
    return `<th class="${cls} ord${on ? ' on' : ''}" data-ord-mk="${k}" aria-sort="${on ? (ORD_MK.dir > 0 ? 'ascending' : 'descending') : 'none'}"><span class="ord-t"><span>${t}</span><i class="fas ${on ? (ORD_MK.dir > 0 ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'}"></i></span></th>`; }).join('');
}
function linhasMarca(A) {
  const get = COLS_MK.find(c => c[0] === ORD_MK.k)[3];
  const L = A.slice().sort((x, y) => { const p = get(x), q = get(y);
    const c = typeof p === 'number' ? p - q : String(p).localeCompare(String(q), 'pt-BR');
    return c * ORD_MK.dir || y.ini - x.ini; });
  return L.map(a => `<tr data-esp-card="${a.id}" style="cursor:pointer"><td><b class="num">${a.prot}</b><small>TK ${a.tk}</small></td>
      <td><span class="nm">${esc(nomeContato(a))}</span><small>${esc(a.cliente)}</small></td>
      <td>${a.analista ? esc(a.analista) : '<span class="sem-ana">sem analista</span>'}</td>
      <td class="c"><span class="tag-tela">${a.tela}</span></td>
      <td class="c num">${hhmm(a.ini)}</td><td class="c num">${dur(durAt(a))}</td>
      <td><span class="sit-mk ${a.status}">${SIT_AT[a.status] || ''}</span></td></tr>`).join('');
}
function notaMarca(A) {
  const c = COLS_MK.find(x => x[0] === ORD_MK.k); const nome = c[1].replace('<br>', ' ').toLowerCase();
  const ordem = TXT_MK.includes(c[0]) ? (ORD_MK.dir > 0 ? 'de A a Z' : 'de Z a A') : c[0] === 'ini' ? (ORD_MK.dir > 0 ? 'do mais cedo ao mais tarde' : 'do mais tarde ao mais cedo') : (ORD_MK.dir > 0 ? 'do menor para o maior' : 'do maior para o menor');
  return `Ordenado por ${nome}, ${ordem} · clique numa linha para abrir o atendimento`;
}
function abrirMarca(cod) {
  const mk = MK[cod]; const g = GRUPOS.find(x => x.k === mk.g);
  const A = LA.filter(a => a.marcas.includes(cod));
  ORD_MK.k = 'ini'; ORD_MK.dir = -1;   // começa pelos mais recentes
  const res = A.filter(a => a.status === 'resolvido').length;
  const md = A.length ? soma(A, durAt) / A.length : 0;
  const m = document.createElement('div');
  m.className = 'tk-modal';
  m.innerHTML = `<div class="caixa-m trinta mk-det" role="dialog" aria-modal="true" aria-label="${esc(mk.n)}">
    <div class="topo"><div><h2>${esc(mk.n)}</h2>
      <div class="meta"><span class="mk-gr">${g.n}</span>${esc(mk.d)}${qtdFiltros() ? ' · <b>com os filtros aplicados</b>' : ''}</div></div>
      <span class="esp"></span><button class="bt-card contorno" data-mk-filtrar="${cod}"><i class="fas fa-filter"></i>Filtrar todas as abas</button>
      <button class="fechar" data-fechar-modal title="Fechar"><i class="fas fa-times"></i></button></div>
    <div class="trinta-corpo">
      <div class="trinta-kpis">
        <div><small>Atendimentos</small><b class="num">${A.length}</b></div>
        <div><small>Resolvidos</small><b class="num">${res}</b><span>${A.length ? pct(res, A.length) + '% do total' : ''}</span></div>
        <div><small>Analistas envolvidos</small><b class="num">${new Set(A.filter(a => a.analista).map(a => a.analista)).size}</b></div>
        <div><small>Tempo médio de atendimento</small><b class="num">${A.length ? dur(md) : '—'}</b></div>
      </div>
      ${A.length ? `<div class="esp-lista">
        <div class="esp-cab"><h4><i class="fas fa-list-ul"></i>Atendimentos com esta marcação</h4><span class="nota">${notaMarca(A)}</span></div>
        <div class="esp-rolo"><table class="rank esp-t mk-t"><thead><tr>${cabMarca()}</tr></thead><tbody>${linhasMarca(A)}</tbody></table></div></div>`
        : vazio('Nenhum atendimento com esta marcação nos filtros atuais.')}
    </div></div>`;
  document.body.appendChild(m);
  m.addEventListener('click', ev => {
    if (ev.target === m || ev.target.closest('[data-fechar-modal]')) { m.remove(); return; }
    const o = ev.target.closest('[data-ord-mk]');
    if (o) { const k = o.dataset.ordMk;
      if (ORD_MK.k === k) ORD_MK.dir *= -1; else { ORD_MK.k = k; ORD_MK.dir = TXT_MK.includes(k) ? 1 : -1; }
      m.querySelector('.mk-t thead tr').innerHTML = cabMarca(); m.querySelector('.mk-t tbody').innerHTML = linhasMarca(A);
      m.querySelector('.esp-cab .nota').textContent = notaMarca(A); m.querySelector('.esp-rolo').scrollTop = 0; return; }
    const f = ev.target.closest('[data-mk-filtrar]');
    if (f) { m.remove(); alternar('mk', cod); render(); aviso('Filtro aplicado em todas as abas: <b>' + esc(rotuloValor('mk', cod)) + '</b>', 'fa-filter'); return; }
    const l = ev.target.closest('[data-esp-card]'); if (l) { m.remove(); abrirModal(l.dataset.espCard); }
  });
}
const vazio = t => `<div style="padding:26px 10px;text-align:center;color:var(--tx3)"><i class="fas fa-inbox" style="font-size:20px;display:block;margin-bottom:8px;opacity:.6"></i>${t}</div>`;

/* ============================ KANBANS (Especialista, Recorrência, Carteira, Analista) ============================ */
/* o que é cada etapa: aparece ao clicar no "i" da barra de título */
const ETAPAS = {
  fila: { t: 'Fila de espera', ic: 'fa-hourglass-half', vz: 'Ninguém na fila agora.',
    info: 'Atendimentos que o Vicenti já triou e escalou e que esperam um analista assumir. Ficam por ordem de chegada, e o tempo muda de cor quando a espera passa de 7 e de 15 minutos. Use Alocar para entregar o caso a um analista, de preferência da carteira do cliente.' },
  inativos: { t: 'Inativos', ic: 'fa-pause-circle', vz: 'Nenhum atendimento parado.',
    info: 'Atendimentos que já têm analista, mas estão sem nenhuma mensagem há mais de 40 minutos. Pode ser o cliente que deixou de responder ou o analista que não voltou à conversa. Vale conferir e, se for o caso, ATUAR para destravar.' },
  intervencao: { t: 'Intervenção imediata', ic: 'fa-bolt', vz: 'Nenhum caso crítico agora. O Vicenti traz para cá o que pede um especialista já.',
    info: 'Casos que o Vicenti diagnosticou como muito críticos ao ler a conversa: marcações graves Técnicas ou de Condução, somadas entre si ou a um cliente irritado. Quem coloca os cards aqui é só o Vicenti. Daqui o caso vai apenas para Atuação especialista: arraste o card ou use ATUAR no detalhamento.' },
  andamento: { t: 'Em andamento', ic: 'fa-comments', vz: 'Nenhum atendimento em andamento.',
    info: 'Conversas ativas entre analista e cliente. A ordem segue a urgência calculada pelo VicentiFULL, que soma as marcações graves, o ânimo do cliente e o tempo. Os primeiros cards são os que mais pedem um especialista; ATUAR coloca você junto com o analista.' },
  especialista: { t: 'Atuação especialista', ic: 'fa-hands-helping', vz: 'Clique em <b>ATUAR</b> num atendimento para entrar junto com o analista.',
    info: 'Atendimentos em que um especialista entrou junto com o analista. O card mostra quem está atuando e com quem. A conversa interna serve para orientar o analista sem o cliente ver, e Encerrar atuação devolve o caso para Em andamento.' },
  resolvidos: { t: 'Resolvidos', ic: 'fa-check-circle', vz: 'Nenhum atendimento resolvido.',
    info: 'Atendimentos encerrados hoje, do mais recente para o mais antigo, com o tempo total e a principal marcação do VicentiFULL. Serve para revisar a condução dos casos e reconhecer as boas práticas da equipe.' },
  rec1: { t: 'Funcionalidade', ic: 'fa-cubes', vz: 'Nenhuma funcionalidade com chamados de vários clientes.',
    info: 'A mesma funcionalidade chamando o suporte por vários clientes diferentes nos últimos 7 dias. É o sinal de que o problema está no sistema ou na forma de usar a tela, não num cliente só: vale um artigo, um aviso ou um chamado para o produto.' },
  rec2: { t: 'Cliente', ic: 'fa-building', vz: 'Nenhum cliente voltou ao suporte nesta semana.',
    info: 'Clientes que voltaram ao suporte mais de uma vez nos últimos 7 dias, por qualquer assunto. Mostra quem está com dificuldade geral no sistema e pode pedir um contato da carteira ou um treinamento.' },
  rec3: { t: 'Atendimento', ic: 'fa-sync-alt', vz: 'Nenhum cliente voltou com o mesmo assunto.',
    info: 'O mesmo cliente voltou com o mesmo assunto nos últimos 30 dias. Indica que o atendimento anterior não resolveu de vez, e é o caso em que mais vale um especialista revisar a orientação dada.' },
  reab: { t: 'Reabertos do dia', ic: 'fa-folder-open', vz: 'Nenhum TK reaberto hoje.',
    info: 'TKs que tinham sido encerrados e foram reabertos hoje, com o TK de origem. O cliente achou que o problema não foi resolvido: confira a condução do atendimento anterior antes de responder.' },
};

/* barra de duas partes: em curso (escuro) e encerrados (claro) */
/* contador "X de Y": encerrados de todos os atendimentos da coluna */
const nDe = (fim, tot) => ({ n: `${fim} de ${tot}`, nTip: `${fim} ${fim === 1 ? 'encerrado' : 'encerrados'} de ${tot} ${tot === 1 ? 'atendimento' : 'atendimentos'}` });
const legHTML = sub => `<div class="seg-k so-leg"><div class="leg-k">${sub}</div></div>`;
function segHTML(curso, fim, sub) {
  const tot = curso + fim;
  const parte = (n, c, t) => n ? `<span class="${c}" style="flex:${n}" data-tip="${n} ${t}">${n}</span>` : '';
  return `<div class="seg-k">${tot ? `<div class="seg">${parte(curso, 'cur', curso === 1 ? 'em curso' : 'em curso')}${parte(fim, 'fim', fim === 1 ? 'encerrado' : 'encerrados')}</div>` : '<div class="seg"><span class="zero">sem atendimentos</span></div>'}${sub ? `<div class="leg-k">${sub}</div>` : ''}</div>`;
}
/* caixa genérica: barra de título, explicação recolhível (quando há), barra de partes e corpo com rolagem */
function caixaBase(o) {
  const info = o.info && E.info.has(o.k);
  return `<div class="caixa ${o.cls || o.k}">
    <div class="cab-k"><span class="ic"><i class="fas ${o.ic}"></i></span><h3 title="${esc(o.tTxt || '')}">${o.t}</h3><span class="esp"></span>
      ${o.info ? `<button class="bt-info${info ? ' on' : ''}" data-info="${o.k}" title="${info ? 'Fechar explicação' : 'O que é esta etapa'}" aria-expanded="${!!info}"><i class="fas ${info ? 'fa-times' : 'fa-info'}"></i></button>` : ''}
      <span class="n num"${o.nTip ? ` data-tip="${o.nTip}"` : ''}>${o.n}</span></div>
    ${o.info ? `<div class="info-k${info ? ' aberto' : ''}"><div><p>${o.info}</p></div></div>` : ''}
    ${o.seg || ''}
    <div class="cards">${o.corpo}</div></div>`;
}
/* grupo recolhível dentro da caixa */
function grupoHTML(id, rot, n, itens, o = {}) {
  const rec = o.fechado ? !E.recolhidos.has('+' + id) : E.recolhidos.has(id);
  return `<div class="grupo-k${rec ? ' recolhido' : ' pronto'}${o.cls ? ' ' + o.cls : ''}" data-grupo="${id}"${o.fechado ? ' data-fechado' : ''}>
    <button class="cab-g" data-grupo-bt="${id}" title="${rec ? 'Expandir' : 'Recolher'}"><i class="fas ${o.ic || 'fa-layer-group'} lay"></i><span class="nm">${rot}</span>${o.meta ? `<span class="meta-g">${o.meta}</span>` : ''}<span class="linha-g"></span><span class="n-g num">${n}</span><i class="fas fa-chevron-down chev"></i></button>
    <div class="corpo-g"><div class="lista-g">${itens}</div></div>
  </div>`;
}
function caixaHTML(k, lista, fn, tit) {
  const e = ETAPAS[k];
  return caixaBase({ k, ic: e.ic, t: tit || e.t, n: lista.length, info: e.info, corpo: lista.length ? lista.map(fn).join('') : `<div class="vazio">${e.vz}</div>` });
}
function cardPorStatus(a, t) {
  if (a.status === 'fila') return cardHTML(a, 'fila', t);
  if (a.status === 'inativo') return cardComp(a, 'inativo', t);
  if (a.status === 'resolvido') return cardComp(a, 'resolvido', t);
  return cardHTML(a, a.especialista ? 'esp' : 'andamento', t);
}
const etapaDe = a => a.status === 'fila' ? 'fila' : a.status === 'inativo' ? 'inativos' : a.status === 'resolvido' ? 'resolvidos' : a.especialista ? 'especialista' : diagCritico(a) ? 'intervencao' : 'andamento';
const ordemUrg = (a, b) => urg(b) - urg(a) || a.ini - b.ini;

/* ---------- Especialista (antiga Geral): tudo, sem divisão por carteira ---------- */
function kanbanHTML(L) {
  const t = agora();
  // sem a fila: os parados entram em Em andamento, depois dos que estão em curso
  const crit = L.filter(a => diagCritico(a)).sort(ordemUrg);
  const andam = L.filter(a => a.status === 'andamento' && !a.especialista && !diagCritico(a)).sort(ordemUrg)
    .concat(L.filter(a => a.status === 'inativo').sort((a, b) => a.ult - b.ult));
  const esp = L.filter(a => a.status === 'andamento' && a.especialista).sort((a, b) => (b.especialista === EU) - (a.especialista === EU) || urg(b) - urg(a));
  const res = L.filter(a => a.status === 'resolvido').sort((a, b) => b.fim - a.fim);
  return `<div class="kanban k4">
    <div class="col">${caixaHTML('intervencao', crit, a => cardHTML(a, 'andamento', t, { motivo: diagCritico(a) }))}</div>
    <div class="col">${caixaHTML('andamento', andam, a => cardHTML(a, a.status === 'inativo' ? 'inativo' : 'andamento', t))}</div>
    <div class="col">${caixaHTML('especialista', esp, a => cardHTML(a, 'esp', t))}</div>
    <div class="col">${caixaHTML('resolvidos', res, a => cardComp(a, 'resolvido', t), 'Atuação encerrada')}</div>
  </div>`;
}

/* ---------- Recorrência ----------
   o histórico dos últimos 7 e 30 dias é fictício: sai de uma semente do próprio atendimento
   (ou do assunto), então não muda entre atualizações */
const hashTxt = t => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
function hist(a) {
  if (a._h) return a._h;
  const r = semente(a.tk * 7 + 3);
  const vezes30 = a.recorrente ? 2 + Math.floor(r() * 3) : 0;
  return (a._h = { vezes30, volta7: r() < .2 ? 2 + Math.floor(r() * 2) : 0, reab: a.recorrente && a.status !== 'fila' && r() < .35 });
}
function hist7Prob(id, hoje) {
  const r = semente(hashTxt(id));
  const clis = hoje.clis + Math.floor(r() * 7);
  return { tks: Math.max(clis, hoje.n) + Math.floor(r() * 4), clis };
}
const ST_LINHA = {
  fila: ['fa-hourglass-half', 'na fila'], inativo: ['fa-pause', 'parado'], andamento: ['fa-play', 'em curso'], resolvido: ['fa-check', 'resolvido'],
};
function linhaRecHTML(a, o = {}) {
  const [ic, st] = ST_LINHA[a.status];
  const p = PROB[a.prob];
  return `<div class="linha-r ${a.status}" data-card="${a.id}">
    <i class="fas ${ic} st" data-tip="${st}${a.especialista ? ' · com especialista' : ''}"></i>
    <span class="h num">${hhmm(a.ini)}</span>
    ${o.vezes ? `<span class="vz" data-tip="${o.vezes}ª vez ${o.janela || ''}"><i class="fas fa-redo-alt"></i>${o.vezes}</span>` : ''}
    ${a.vf ? '<span class="vfb" data-tip="VicentiFULL acionado">VF</span>' : ''}
    <span class="tx" title="${esc(o.assunto ? p.tit : a.cliente)}">${o.assunto ? esc(p.tit) : a.cliente}${o.origem ? `<small>reaberto do TK ${o.origem}</small>` : ''}</span>
    <span class="an">${a.analista ? nomeDe(a.analista) : '<i>fila</i>'}</span>
  </div>`;
}
const encerrado = a => a.status === 'resolvido';
/* nos grupos grandes, os em curso primeiro e depois os mais recentes; o resto fica num "ver mais" */
function linhasGrupo(id, as, o) {
  const ord = as.slice().sort((a, b) => encerrado(a) - encerrado(b) || b.ini - a.ini);
  const todos = E.recolhidos.has('*' + id);
  const resto = ord.slice(3);
  return ord.slice(0, 3).map(a => linhaRecHTML(a, o)).join('') + (resto.length
    ? `<div class="mais-g${todos ? ' aberto' : ''}"><div><div class="mais-in">${resto.map(a => linhaRecHTML(a, o)).join('')}</div></div></div>
       <button class="mais-r" data-mais="${esc(id)}" data-n="${resto.length}">${todos ? 'Mostrar menos' : `Ver mais ${resto.length}`}</button>` : '');
}
function recorrenciaHTML(L) {
  // nível 1: a mesma funcionalidade com vários clientes
  const g1 = {}; L.forEach(a => (g1[a.prob] = g1[a.prob] || []).push(a));
  const N1 = Object.entries(g1).map(([id, as]) => { const clis = new Set(as.map(a => a.cliente)).size; return { id, as, h: hist7Prob(id, { n: as.length, clis }) }; })
    .filter(o => o.h.clis >= 6).sort((a, b) => b.h.tks - a.h.tks).slice(0, 6);
  // nível 2: o mesmo cliente voltou na semana (hoje mais de uma vez, ou já tinha vindo)
  const g2 = {}; L.forEach(a => (g2[a.cliente] = g2[a.cliente] || []).push(a));
  const N2 = Object.entries(g2).map(([c, as]) => ({ c, as, vezes: as.length + Math.max(0, ...as.map(a => hist(a).volta7)) }))
    .filter(o => o.vezes >= 5).sort((a, b) => b.vezes - a.vezes || a.c.localeCompare(b.c)).slice(0, 6);
  // nível 3: o mesmo cliente com o mesmo assunto em 30 dias
  const N3 = L.filter(a => hist(a).vezes30).sort((a, b) => hist(b).vezes30 - hist(a).vezes30 || a.ini - b.ini);
  const REAB = L.filter(a => hist(a).reab);

  const col = (k, itens, sub, corpo) => `<div class="col">${caixaBase({ k, ic: ETAPAS[k].ic, t: ETAPAS[k].t, ...nDe(itens.filter(encerrado).length, itens.length), info: ETAPAS[k].info,
    corpo: itens.length ? corpo : `<div class="vazio">${ETAPAS[k].vz}</div>` })}</div>`;
  const it1 = N1.flatMap(o => o.as), it2 = N2.flatMap(o => o.as);
  return `<div class="kanban rec junto">
    ${col('rec1', it1, 'últimos 7 dias, todos os clientes', N1.map(o => grupoHTML('rec1|' + o.id, esc(PROB[o.id].tit), o.as.length,
      linhasGrupo('rec1|' + o.id, o.as), { ic: 'fa-cube', cls: 'rec', meta: `${o.h.tks} TKs · ${o.h.clis} clientes · ${PROB[o.id].mod}` })).join(''))}
    ${col('rec2', it2, 'últimos 7 dias, por cliente', N2.map(o => grupoHTML('rec2|' + o.c, o.c, o.as.length,
      linhasGrupo('rec2|' + o.c, o.as, { assunto: true }), { ic: 'fa-building', cls: 'rec', meta: `${o.vezes} contatos na semana · ${o.as[0].carteira}` })).join(''))}
    ${col('rec3', N3, 'últimos 30 dias, mesmo cliente e assunto', N3.map(a => grupoHTML('rec3|' + a.id, `${a.cliente} · ${esc(PROB[a.prob].tit)}`, 1,
      linhaRecHTML(a, { vezes: hist(a).vezes30, janela: 'em 30 dias' }), { ic: 'fa-sync-alt', cls: 'rec' })).join(''))}
    ${col('reab', REAB, 'TKs reabertos hoje, com o de origem', REAB.map(a => linhaRecHTML(a, { assunto: true, origem: a.tk - 1300 - (a.tk % 97) })).join(''))}
  </div>`;
}

/* ---------- Carteiras: Fila, Em andamento e Inativos, divididos por equipe, e os analistas à direita ---------- */
const ETAPAS_CART = [['fila', 'Fila de espera', 'alocar'], ['andamento', 'Em andamento', 'transferir'], ['inativos', 'Inativos', 'transferir']];
function carteiraHTML(L) {
  const t = agora();
  const cs = E.F.cart.length ? CARTEIRAS.filter(c => E.F.cart.includes(c)) : CARTEIRAS;
  const col = ([k, tit, acao]) => {
    const it = L.filter(a => cs.includes(a.carteira) && (k === 'andamento' ? a.status === 'andamento' : etapaDe(a) === k))
      .sort(k === 'fila' ? (a, b) => a.ini - b.ini : k === 'inativos' ? (a, b) => a.ult - b.ult : ordemUrg);
    const tipo = a => a.status === 'fila' ? 'fila' : a.status === 'inativo' ? 'inativo' : a.especialista ? 'esp' : 'andamento';
    const corpo = it.length ? cs.map(c => {
      const g = it.filter(a => a.carteira === c);
      return g.length ? grupoHTML('cart|' + k + '|' + c, c, g.length, g.map(a => cardHTML(a, tipo(a), t, { acao, cart: true })).join(''), { ic: 'fa-layer-group' }) : '';
    }).join('') : `<div class="vazio">${ETAPAS[k].vz}</div>`;
    return `<div class="col">${caixaBase({ k, ic: ETAPAS[k].ic, t: tit, tTxt: tit, n: it.length, info: ETAPAS[k].info, corpo })}</div>`;
  };
  return `<div class="cart-lay"><div class="kanban cart3 junto">${ETAPAS_CART.map(col).join('')}</div>${painelAnaHTML(cs)}</div>`;
}
/* rosca dos analistas: uma fatia por status, com um respiro entre elas */
function roscaAna(st, tot) {
  const R = 50, C = 2 * Math.PI * R, com = st.filter(x => x.v);
  let off = 0;
  const segs = tot ? com.map(x => { const len = x.v / tot * C; const gap = com.length > 1 ? 2.5 : 0;
    const c = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${x.cr}" stroke-width="20" stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${x.n}: ${x.v}</title></circle>`;
    off += len; return c; }).join('') : '';
  return `<svg class="rosca-a" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#ECEFE6" stroke-width="20"/>${segs}
    <text class="n" x="70" y="76" text-anchor="middle">${tot}</text><text class="t" x="70" y="93" text-anchor="middle">ATIVOS</text></svg>`;
}
const COR_ROSCA = { online: '#6F9BDB', ocupado: '#8FBE2F', pausa: '#E0812C', indisponivel: '#A9AE9F' };
function painelAnaHTML(cs) {
  const lista = ANALISTAS.filter(x => cs.includes(x.eq));
  const tot = lista.length;
  const st = ST_ANA.map(s => ({ ...s, cr: COR_ROSCA[s.k], v: lista.filter(x => x.st === s.k).length }));
  const hoje = u => TODOS.filter(x => x.analista === u).length;
  const ativos = u => TODOS.filter(x => x.analista === u && x.status === 'andamento').length;
  const ordem = { ocupado: 0, online: 1, pausa: 2, indisponivel: 3 };
  const linha = x => {
    const h = hoje(x.u), at = ativos(x.u);
    const b = x.st === 'ocupado'
      ? `<span class="bdg oc" data-tip="Em atendimento desde ${hhmm(x.desde)} · ${h} atendimento(s) hoje"><i class="fas fa-headset"></i>${at ? at + (at > 1 ? ' ativos' : ' ativo') : 'em atendimento'} · ${h} hoje</span>`
      : x.st === 'online'
        ? `<span class="bdg ocl" data-tip="Livre desde ${hhmm(x.desde)}, sem atendimento em curso"><i class="far fa-clock"></i>ocioso ${dur(agora() - x.desde)} · ${h} hoje</span>`
        : x.st === 'pausa'
          ? `<span class="bdg pa" data-tip="Em pausa (${x.motivo}) desde ${hhmm(x.desde)}"><i class="fas fa-pause-circle"></i>pausa ${dur(agora() - x.desde)}${h ? ' · ' + h + ' hoje' : ''}</span>`
          : `<span class="bdg ind" data-tip="Indisponível desde ${hhmm(x.desde)}"><i class="fas fa-ban"></i>indisponível${h ? ' · ' + h + ' hoje' : ''}</span>`;
    return `<div class="ana-l"><i class="dot-a" style="--c:${COR_ROSCA[x.st]}"></i><span class="nm">${x.u}</span>${b}</div>`;
  };
  const grupos = cs.map(c => {
    const g = lista.filter(x => x.eq === c && (!E.pSt || x.st === E.pSt)).sort((a, b) => ordem[a.st] - ordem[b.st] || a.u.localeCompare(b.u));
    return g.length ? grupoHTML('pana|' + c, c, g.length, g.map(linha).join(''), { ic: 'fa-users', cls: 'pana' }) : '';
  }).join('') || '<div class="vazio">Nenhum analista neste status.</div>';
  const topo = `<div class="pana-topo">${roscaAna(st, tot)}<div class="pana-st">${st.map(s => `<button class="pst${E.pSt === s.k ? ' on' : ''}" data-pst="${s.k}" style="--c:${s.cr}" title="${E.pSt === s.k ? 'Mostrar todos' : 'Mostrar só ' + s.n.toLowerCase()}"><i class="dot"></i><span>${s.n}</span><b class="num">${s.v}</b><small>${tot ? Math.round(s.v * 100 / tot) : 0}%</small></button>`).join('')}</div></div>`;
  return caixaBase({ k: 'pana', cls: 'pana', ic: 'fa-users', t: 'Analistas agora', n: tot, corpo: topo + grupos });
}

/* ---------- Analista: uma coluna por analista, só com o que está em curso com ele ---------- */
const COR_ST = { online: '#6F9BDB', ocupado: '#8FBE2F', pausa: '#E0812C', indisponivel: '#C9CDBE' };
function analistaHTML(L) {
  const t = agora();
  const emCurso = u => L.filter(a => a.analista === u && (a.status === 'andamento' || a.status === 'inativo'));
  /* as colunas seguem o filtro geral: analistas marcados, ou os do status marcado, ou quem tem algo em curso */
  const F = E.F; const porSt = x => !F.st.length || F.st.includes(x.st);
  const cols = (F.ana.length ? ANALISTAS.filter(x => F.ana.includes(x.u) && porSt(x))
    : F.st.length ? ANALISTAS.filter(x => porSt(x) && (!F.cart.length || F.cart.includes(x.eq))) : ANALISTAS.filter(x => emCurso(x.u).length))
    .sort((a, b) => emCurso(b.u).length - emCurso(a.u).length || a.u.localeCompare(b.u));
  const corpoCols = cols.length ? cols.map(x => {
    const it = emCurso(x.u).sort((a, b) => (a.status === 'inativo') - (b.status === 'inativo') || ordemUrg(a, b));
    const res = L.filter(a => a.analista === x.u && encerrado(a)).sort((a, b) => b.fim - a.fim);
    const fim = res.length;
    const stN = ST_ANA.find(s => s.k === x.st).n;
    /* dois grupos: o que está com ele agora (os parados entram aqui, no fim) e o que ele já resolveu hoje */
    const gAnd = grupoHTML('ana|' + x.u + '|and', 'Em andamento', it.length,
      it.length ? it.map(a => cardPorStatus(a, t)).join('') : '<div class="vazio">Nada em curso com este analista.</div>', { ic: ETAPAS.andamento.ic, cls: 'etp' });
    const gRes = grupoHTML('ana|' + x.u + '|res', 'Resolvidos', res.length,
      res.length ? res.map(a => cardPorStatus(a, t)).join('') : '<div class="vazio">Nenhum atendimento resolvido hoje.</div>', { ic: ETAPAS.resolvidos.ic, cls: 'etp', fechado: true });
    return `<div class="col">${caixaBase({ k: 'ana-' + x.u, cls: 'ana', ic: 'fa-headset', t: `${x.u}<span class="st-ana" style="--c:${COR_ST[x.st]}" data-tip="${stN} há ${dur(agora() - x.desde)}"></span>`, tTxt: x.u, ...nDe(fim, it.length + fim),
      seg: legHTML(`${x.eq} · ${stN.toLowerCase()}`), corpo: gAnd + gRes })}</div>`;
  }).join('') : '';
  return (cols.length ? `<div class="kanban var junto">${corpoCols}</div>` : `<div class="kanban var junto"><div class="vazio-k">Nenhum analista com estes critérios.</div></div>`);
}

function sinaisHTML(a, max) {
  const out = [];
  const ruins = a.marcas.filter(m => !['VICENTIFULL_USADO', 'USAR_VICENTIFULL'].includes(m)).sort((x, y) => PESO[MK[y].gr] - PESO[MK[x].gr]);
  if (ruins.length) { const m = MK[ruins[0]]; out.push(`<span class="sinal ${m.gr}" data-tip="${esc(ruins.map(k => MK[k].n).join(' · '))}"><i class="fas ${m.gr === 'positiva' ? 'fa-thumbs-up' : m.gr === 'critica' ? 'fa-exclamation-circle' : 'fa-flag'}"></i>${esc(m.n)}${ruins.length > 1 ? ' +' + (ruins.length - 1) : ''}</span>`); }
  if (a.vf) out.push(`<span class="sinal vf" data-tip="VicentiFULL acionado às ${hhmm(a.vfHora)}"><i class="fas fa-robot"></i>VicentiFULL</span>`);
  else if (a.marcas.includes('USAR_VICENTIFULL')) out.push(`<span class="sinal sug" data-tip="${esc(MK.USAR_VICENTIFULL.d)}"><i class="fas fa-magic"></i>Sugere VicentiFULL</span>`);
  if (a.recorrente && out.length < (max || 3)) out.push(`<span class="sinal leve" data-tip="O mesmo cliente voltou com este assunto nos últimos 30 dias"><i class="fas fa-redo"></i>Recorrente</span>`);
  return out.slice(0, max || 3).join('');
}
const humorHTML = a => `<i class="fas ${HUMOR[a.humor].ic} humor ${a.humor}" data-tip="Estado de ânimo do cliente (VicentiFULL): <b>${HUMOR[a.humor].t}</b><br>Perfil: ${a.perfil}"></i>`;
const tags = a => `<span class="tag-mod">${a.mod}</span><span class="tag-tela">${a.tela}</span>`;

/* card no padrão do painel ao vivo: hora · cliente · tela e o selo de julgamento; TK, protocolo e
   ícones; contato e analista; marcações em três colunas com bolinhas. Sem ânimo do cliente e sem
   botões: as ações ficam no detalhamento do atendimento */
const COLS_CARD = [['Técnicos', ['TEC']], ['Condução', ['CON', 'CLI']], ['Sugestão', ['SUG']]];
const GR_COR = { critica: 'crit', atencao: 'atn', leve: 'lev', positiva: 'pos', info: 'inf' };
const SEGUNDO_NOME = ['Souza', 'Alves', 'Pereira', 'Lima', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Rocha', 'Almeida', 'Mendes', 'Barbosa', 'Teixeira', 'Moreira', 'Cardoso', 'Nunes', 'Araújo', 'Freitas'];
/* os dois primeiros nomes de quem pediu o atendimento (o segundo é fixo por atendimento) */
const nomeContato = a => `${String(a.contato || '').split(' ')[0]} ${SEGUNDO_NOME[Math.abs(hashTxt(String(a.id))) % SEGUNDO_NOME.length]}`;
/* ícones cheios da linha 2 do card */
const svgC2 = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC_C2 = {
  tela: svgC2('<path d="M3.5 3.5h17A1.5 1.5 0 0 1 22 5v10.5a1.5 1.5 0 0 1-1.5 1.5H14v2.5h3V22H7v-2.5h3V17H3.5A1.5 1.5 0 0 1 2 15.5V5a1.5 1.5 0 0 1 1.5-1.5z"/>'),
  prot: svgC2('<path fill-rule="evenodd" d="M5.5 2h13A1.5 1.5 0 0 1 20 3.5V22l-2.67-1.8L14.67 22 12 20.2 9.33 22l-2.66-1.8L4 22V3.5A1.5 1.5 0 0 1 5.5 2zM8 7v2h8V7H8zm0 4v2h8v-2H8zm0 4v2h5v-2H8z"/>'),
  an: svgC2('<path d="M12 1.5A7 7 0 0 0 5 8.5v1H4a1.5 1.5 0 0 0-1.5 1.5v2.5A1.5 1.5 0 0 0 4 15h2.5V8.5a5.5 5.5 0 0 1 11 0V15H20a1.5 1.5 0 0 0 1.5-1.5V11A1.5 1.5 0 0 0 20 9.5h-1v-1a7 7 0 0 0-7-7z"/><circle cx="12" cy="9.5" r="3.8"/><path d="M4.5 22.5a7.5 7.5 0 0 1 15 0z"/>'),
};
function cardHTML(a, tipo, t, o = {}) {
  t = t == null ? agora() : t;
  const P = PROB[a.prob];
  /* linha 3: só os sinais que a coluna ainda não diz. O status sai daqui (a etapa já mostra);
     o tempo ganha cor quando a espera passa de 7 e de 15 min, ou quando está parado */
  let tempo;
  if (a.status === 'fila') { const w = t - a.ini; tempo = [`espera ${dur(w)}`, w > 15 ? 'verm' : w > 7 ? 'lar' : '', `Na fila desde ${hhmm(a.ini)}`]; }
  else if (a.status === 'inativo') tempo = [`parado ${dur(t - a.ult)}`, 'lar', `Sem mensagens desde ${hhmm(a.ult || a.ini)}`];
  else if (a.status === 'resolvido') tempo = [dur(a.fim - a.ini), '', `Resolvido às ${hhmm(a.fim || a.ini)} · duração total`];
  else tempo = [dur(t - a.ini), '', `Em andamento desde ${hhmm(a.ini)}`];
  const h = hist(a);
  /* na aba Carteiras o tempo da fila e dos inativos desce para o rodapé, ao lado do botão */
  const rodapeT = o.cart && (a.status === 'fila' || a.status === 'inativo');
  const tempoSn = `<span class="sn ${tempo[1]}" data-tip="${tempo[2]}"><i class="far fa-clock"></i>${tempo[0]}</span>`;
  const sinais = [
    rodapeT ? '' : tempoSn,
    !a.rodadas ? '' : `<span class="sn" data-tip="${a.rodadas} rodadas: vezes em que o cliente falou e o analista respondeu"><i class="fas fa-exchange-alt"></i>${a.rodadas} rodadas</span>`,
    h.vezes30 ? `<span class="sn verm" data-tip="Recorrência nível 3: o cliente voltou com o mesmo assunto (${h.vezes30}ª vez em 30 dias)"><i class="fas fa-redo-alt"></i>${h.vezes30}ª vez</span>`
      : h.volta7 ? `<span class="sn lar" data-tip="Recorrência nível 2: o cliente voltou ao suporte nesta semana"><i class="fas fa-redo-alt"></i>voltou</span>` : '',
    a.vf ? `<span class="sn vf" data-tip="VicentiFULL acionado às ${hhmm(a.vfHora)}"><i class="fas fa-robot"></i>VF</span>` : '',
    nivelUrg(a) === 'urg' && a.status !== 'resolvido' ? `<span class="sn alta" data-tip="Prioridade alta: marcações graves, ânimo do cliente e tempo"><i class="fas fa-exclamation-circle"></i>prioridade</span>` : '',
  ].join('');
  const J = JULG[a.id] || {};
  const marcas = a.marcas.filter(k => k !== 'VICENTIFULL_USADO').sort((x, y) => PESO[MK[y].gr] - PESO[MK[x].gr]);
  const colunas = marcas.length ? `<div class="duas">${COLS_CARD.map(([n, gs]) => {
      const ms = marcas.filter(k => gs.includes(MK[k].g));
      return `<div class="pilha"><span class="tit">${n}</span>${ms.length ? ms.map(k => `<span class="tg ${GR_COR[MK[k].gr]}${J[k] === -1 ? ' risc' : ''}" data-tip="${esc(MK[k].d)}">${esc(MK[k].n)}</span>`).join('') : '<span class="nada">—</span>'}</div>`;
    }).join('')}</div>` : '';
  const dupla = a.especialista ? `<div class="dupla"><i class="fas fa-hands-helping"></i>
      <span><b>${a.especialista}</b>${a.especialista === EU ? '<span class="voce">você</span>' : ''} atuando com <b>${a.analista}</b></span></div>` : '';
  const nome2 = nomeContato(a);
  return `<div class="card nv-${a.status}${E.chegou === a.id ? ' chegou' : ''}${dupla ? ' com-esp' : ''}" data-card="${a.id}" title="${esc(P.tit)}">
    ${dupla ? '<div class="topo-esp">' + dupla : ''}
    <div class="c1"><b class="h num">${hhmm(a.ini)}</b><span class="bul">•</span><span class="quem"><b>${esc(nome2)}</b><span class="sep">·</span>${a.cliente}</span></div>${dupla ? '</div>' : ''}
    ${o.motivo ? `<div class="diag-vc" data-tip="Diagnóstico do Vicenti ao ler a conversa"><i class="fas fa-bolt"></i><span>${esc(o.motivo)}</span></div>` : ''}
    <div class="c2"><span class="ic" data-tip="Tela do atendimento">${IC_C2.tela}</span><span class="tela">${a.tela}</span><span class="sep">·</span><span class="ic" data-tip="Protocolo">${IC_C2.prot}</span><span class="prot num">${a.prot}</span><button class="copiar" data-copiar="${a.prot}" data-tip="Copiar o protocolo"><i class="far fa-copy"></i></button><span class="bul">•</span><span class="an" data-tip="${a.analista ? 'Analista' : 'Nenhum analista entrou na conversa'}"><span class="ic">${IC_C2.an}</span>${a.analista ? nomeDe(a.analista) : 'só Vicenti'}</span></div>
    ${sinais ? `<div class="c3">${sinais}</div>` : ''}
    ${colunas}
    ${o.acao ? `<div class="acoes-c">${rodapeT ? `<div class="tempos-c">${a.status === 'fila' ? tempoSn : temposInativo(a, t)}</div>` : ''}${o.acao === 'alocar'
      ? `<button class="bt-card atuar" data-alocar="${a.id}" data-modo="aloc"><i class="fas fa-user-plus"></i>Alocar</button>`
      : `<button class="bt-card contorno" data-alocar="${a.id}" data-modo="transf"><i class="fas fa-exchange-alt"></i>Transferir</button>`}</div>${E.menuAloc === a.id ? menuAlocHTML(a, E.menuModo) : ''}` : ''}
  </div>`;
}
const cardComp = (a, tipo, t) => cardHTML(a, tipo, t);
/* os três tempos do atendimento parado: total, última mensagem do suporte e última do cliente.
   quem falou por último sai de uma semente do atendimento; a outra mensagem vem um pouco antes */
/* quem falou por último e quando (sai de uma semente do atendimento, então não muda entre atualizações) */
function ultimasMsgs(a) {
  const r = semente(a.tk * 13 + 5);
  const ult = a.ult || a.ini;
  const antes = Math.max(a.ini + (a.primeira || 0), ult - (2 + r() * 20));
  const cliUltimo = r() < .5;
  return { sup: cliUltimo ? antes : ult, cli: cliUltimo ? ult : antes, cliUltimo };
}
/* tempo de espera do atendimento: a espera pela 1ª resposta do analista (depois da triagem do Vicenti)
   mais a inatividade do analista depois da última mensagem do cliente */
function esperaDe(a, t = agora()) {
  if (a.primeira == null) return null;
  const r = semente(a.tk * 29 + 11);
  let ocioso;
  if (a.status === 'inativo') { const u = ultimasMsgs(a); ocioso = u.cliUltimo ? Math.max(0, t - u.cli) : r() * 1.2; }
  else ocioso = r() < .8 ? 0.2 + r() * 1.6 : 2 + r() * 6;   // o analista costuma responder rápido; às vezes demora
  return { inicial: a.primeira, ocioso, total: a.primeira + ocioso };
}
function mediaEspera(L) { const A = L.filter(a => a.primeira != null); return A.length ? soma(A, a => esperaDe(a).total) / A.length : 0; }
/* tempo do card: 12'34'' com os segundos menores (acima de 1 hora: 1h05') */
const minSeg = m => { const s = Math.round(m * 60);
  if (s >= 3600) return `${Math.floor(s / 3600)}h<small class="seg">${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}'</small>`;
  return `${Math.floor(s / 60)}'<small class="seg">${String(s % 60).padStart(2, '0')}''</small>`; };
/* modo escuro: as cores claras das barras viram tom médio da própria cor (o tema automático as tornaria fundo) */
const temaEscuro = () => document.documentElement.dataset.tema === 'escuro';
function misturar(a, b, t) {
  const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join('');
}
const mmss = m => { const s = Math.round(m * 60); if (s >= 3600) return `${Math.floor(s / 3600)}h${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}`; return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/* lista dos protocolos atendidos; começa do maior para o menor tempo de espera e ordena pelo título da coluna */
const ORD_ESP = { k: 'total', dir: -1 };
const COLS_ESP = [
  ['prot', 'Protocolo', '', x => x.a.prot],
  ['cli', 'Cliente', '', x => nomeContato(x.a)],
  ['ana', 'Atendente', '', x => x.a.analista || ''],
  ['ini', 'Início', 'c', x => x.a.ini],
  ['inicial', 'Espera pela<br>1ª resposta', 'c', x => x.e.inicial],
  ['ocioso', 'Inatividade após<br>o cliente', 'c', x => x.e.ocioso],
  ['total', 'Tempo de espera', 'c', x => x.e.total],
];
let DADOS_ESP = null;
function dadosEspera(L) {
  const A = L.filter(a => a.primeira != null).map(a => ({ a, e: esperaDe(a) }));
  return { A, media: A.length ? soma(A, x => x.e.total) / A.length : 0 };
}
function cabEspera() {
  return COLS_ESP.map(([k, t, cls]) => { const on = ORD_ESP.k === k;
    return `<th class="${cls} ord${on ? ' on' : ''}" data-ord-esp="${k}" aria-sort="${on ? (ORD_ESP.dir > 0 ? 'ascending' : 'descending') : 'none'}"><span class="ord-t"><span>${t}</span><i class="fas ${on ? (ORD_ESP.dir > 0 ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'}"></i></span></th>`; }).join('');
}
function linhasEspera() {
  const { A, media } = DADOS_ESP;
  const get = COLS_ESP.find(c => c[0] === ORD_ESP.k)[3];
  const L = A.slice().sort((x, y) => { const p = get(x), q = get(y);
    const c = typeof p === 'number' ? p - q : String(p).localeCompare(String(q), 'pt-BR');
    return c * ORD_ESP.dir || y.e.total - x.e.total; });
  return L.map(({ a, e }) => { const alto = e.total > media * 2 ? 'muito' : e.total > media ? 'acima' : '';
    return `<tr data-esp-card="${a.id}" style="cursor:pointer"><td><b class="num">${a.prot}</b><small>${a.tela}</small></td>
      <td><span class="nm">${esc(nomeContato(a))}</span><small>${esc(a.cliente)}</small></td><td>${a.analista}</td>
      <td class="c num">${hhmm(a.ini)}</td><td class="c num">${mmss(e.inicial)}</td>
      <td class="c num"${a.status === 'inativo' ? ' data-tip="Atendimento parado: o cliente falou por último e ainda espera resposta"' : ''}>${mmss(e.ocioso)}${a.status === 'inativo' ? ' <i class="fas fa-pause-circle" style="color:#B5641A"></i>' : ''}</td>
      <td class="c"><span class="esp-v ${alto}"${alto ? ` data-tip="${alto === 'muito' ? 'Mais que o dobro' : 'Acima'} da média do dia"` : ''}>${mmss(e.total)}</span></td></tr>`; }).join('');
}
function notaEspera() {
  const { A, media } = DADOS_ESP; const c = COLS_ESP.find(x => x[0] === ORD_ESP.k);
  const nome = c[1].replace('<br>', ' ').toLowerCase();
  const ordem = ['prot', 'cli', 'ana'].includes(c[0]) ? (ORD_ESP.dir > 0 ? 'de A a Z' : 'de Z a A') : c[0] === 'ini' ? (ORD_ESP.dir > 0 ? 'do mais cedo ao mais tarde' : 'do mais tarde ao mais cedo') : (ORD_ESP.dir > 0 ? 'do menor para o maior' : 'do maior para o menor');
  return `${A.length} protocolos · ${A.filter(x => x.e.total > media).length} acima da média de ${mmss(media)} min · ordenado por ${nome}, ${ordem}`;
}
function listaEsperaHTML(L) {
  ORD_ESP.k = 'total'; ORD_ESP.dir = -1;   // toda vez que a modal abre, começa pelos maiores tempos
  DADOS_ESP = dadosEspera(L);
  if (!DADOS_ESP.A.length) return '';
  return `<div class="esp-lista">
    <div class="esp-cab"><h4><i class="fas fa-list-ol"></i>Protocolos atendidos hoje</h4><span class="nota">${notaEspera()}</span></div>
    <div class="esp-rolo"><table class="rank esp-t"><thead><tr>${cabEspera()}</tr></thead><tbody>${linhasEspera()}</tbody></table></div></div>`;
}
/* troca a ordem sem redesenhar a modal: o 1º clique numa coluna ordena do maior para o menor (texto de A a Z), o 2º inverte */
function ordenarEspera(m, k) {
  if (ORD_ESP.k === k) ORD_ESP.dir *= -1;
  else { ORD_ESP.k = k; ORD_ESP.dir = ['prot', 'cli', 'ana', 'ini'].includes(k) ? 1 : -1; }
  m.querySelector('.esp-t thead tr').innerHTML = cabEspera();
  m.querySelector('.esp-t tbody').innerHTML = linhasEspera();
  m.querySelector('.esp-cab .nota').textContent = notaEspera();
  m.querySelector('.esp-rolo').scrollTop = 0;
}
function temposInativo(a, t) {
  const { sup, cli } = ultimasMsgs(a);
  const fino = m => { const s = Math.round(m * 60); const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60;
    return h ? `${h}h ${String(mi).padStart(2, '0')}m` : `${mi}m ${String(se).padStart(2, '0')}s`; };
  return `<span class="sn lar" data-tip="Última mensagem do suporte às ${hhmm(sup)}"><i class="fas fa-headset"></i>${fino(t - sup)}</span>
    <span class="sn lar" data-tip="Última mensagem do cliente às ${hhmm(cli)}"><i class="fas fa-user"></i>${fino(t - cli)}</span>`;
}
function menuAlocHTML(a, modo) {
  const carga = u => TODOS.filter(x => x.analista === u && x.status === 'andamento').length;
  const lista = ANALISTAS.filter(x => atende(x) && x.u !== a.analista).sort((x, y) => (y.eq === a.carteira) - (x.eq === a.carteira) || carga(x.u) - carga(y.u));
  return `<div class="menu-aloc" data-pop><div class="t">${modo === 'transf' ? 'Transferir de ' + a.analista + ' para' : 'Alocar para'} · ${a.carteira} primeiro</div>
    ${lista.map(x => `<button data-para="${a.id}|${x.u}"><span class="avatar p">${iniciais(x.u)}</span>${x.u}<small>${carga(x.u)} em curso</small></button>`).join('')}</div>`;
}

/* ======================= detalhamento do atendimento ======================= */
/* tudo o que não vem da geração (perfil, conversa, espera) sai de uma semente do próprio
   atendimento: abrir o mesmo card de novo mostra sempre os mesmos dados */
const semente = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const JULG = {};   // julgamento das marcas pelo especialista: id → { MARCA: 1 | -1 }
const LARG_PADRAO = { e: 340, d: 390 };
const LIM = { e: [280, 480], d: [300, 520] };   // as colunas das pontas têm limite; a do meio fica com o resto
const horaEsp = a => Math.min(agora(), Math.max(a.ini + (a.primeira || 0) + .5, Math.min(agora() - 1, a.ini + (a.primeira || 0) + 14)));
const nomeDe = u => u ? u.split('.')[0].replace(/^./, c => c.toUpperCase()) : '';
const ESPERA = { tri: 'triagem do Vicenti', conv: 'conversa andando', agcli: 'esperando o cliente', esp15: 'cliente esperando 15–30 min', esp30: 'cliente esperando mais de 30 min' };

/* o dia do atendimento: faixas de tempo + números de espera */
function diaDoAtendimento(a, r) {
  const fimT = a.fim || agora();
  const segs = []; const esperas = [];
  const add = (de, ate, k) => { ate = Math.min(ate, fimT); if (ate - de > 0.2) segs.push([de, ate, k]); };
  const espera = (de, ate) => { const w = Math.min(ate, fimT) - de; if (w <= 0) return; esperas.push(w); add(de, ate, w > 30 ? 'esp30' : w > 15 ? 'esp15' : 'conv'); };
  add(a.ini, a.ini + 1, 'tri');
  if (a.primeira == null) { espera(a.ini + 1, fimT); }
  else {
    espera(a.ini + 1, a.ini + a.primeira);
    let t = a.ini + a.primeira;
    const corte = a.status === 'inativo' ? a.ult : fimT;
    while (t < corte - 1) {
      const c = 4 + r() * 16; add(t, Math.min(t + c, corte), 'conv'); t += c;
      if (t >= corte - 1) break;
      const p = r();
      if (p < .45) { const w = 3 + r() * 22; add(t, Math.min(t + w, corte), 'agcli'); t += w; }
      else if (p < .8) { const w = 2 + r() * (a.status === 'resolvido' ? 14 : 34); espera(t, Math.min(t + w, corte)); t += w; }
    }
    if (a.status === 'inativo') add(a.ult, fimT, 'agcli');
  }
  const soma = k => segs.filter(s => s[2] === k).reduce((x, s) => x + s[1] - s[0], 0);
  return { segs, fimT, dur: fimT - a.ini, esperou: esperas.reduce((x, w) => x + w, 0), aguardando: soma('agcli'), maior: esperas.length ? Math.max(...esperas) : 0 };
}

/* a conversa (fictícia), montada a partir do problema e da classe */
function conversaDe(a, r) {
  const p = PROB[a.prob]; const fimT = a.fim || agora(); const L = [];
  const msg = (t, q, txt, extra) => L.push({ t, q, txt, ...extra });
  // triagem do Vicenti: começa recolhida na conversa
  const tri = { tri: true };
  msg(a.ini, 'c', pick2(r, ['Boa tarde, preciso de ajuda', 'Oi, bom dia', 'Olá, estou com um problema no sistema']), tri);
  msg(a.ini, 'v', `Oi! Sou o Vicenti, agente de IA da Centi. Faço umas perguntas rápidas pra entender seu caso e já te conecto com o analista certo, sem você precisar repetir tudo depois. O que você precisa fazer e em qual tela?`, tri);
  msg(a.ini + .5, 'c', `${p.tit}. É na ${p.tela}.`, tri);
  msg(a.ini + 1, 'v', `Entendi. Já separei o contexto da ${p.tela} e vou te conectar com a ${a.carteira}.`, tri);
  if (a.primeira == null) { msg(a.ini + 1, 'sis', `Na fila da ${a.carteira}, aguardando um analista`, { ic: 'fa-hourglass-half' }); return L; }
  const t0 = a.ini + a.primeira;
  msg(t0, 'sis', `${a.analista} entrou na conversa`, { ic: 'fa-user' });
  msg(t0, 'a', `Olá, ${a.contato}! Sou ${nomeDe(a.analista)} e vou te ajudar. Vi que você está na ${p.tela} (${p.area}).`);
  msg(t0 + .2, 'sis', `TK ${a.tk} aberto no Centi2`, { ic: 'fa-ticket-alt', tk: true });
  const roteiro = {
    Investigar: [['c', 'Já tentei de novo e continua igual. Acontece com todos os registros.'], ['a', 'Consegue me passar um exemplo, com o código do registro?'], ['c', 'Sim, o 1452. Competência 11/2026.'], ['a', 'Obrigado. Vou reproduzir aqui com o acesso à base de vocês, um momento.'], ['a', `Encontrei: existe um registro anterior travando o processamento na ${p.tela}. Vou ajustar com você.`], ['c', 'Ok, fico aguardando.'], ['a', 'Ajustei. Pode processar de novo e me dizer se saiu certo?'], ['c', 'Saiu certo agora, obrigada!']],
    Orientar: [['a', `Te mostro o caminho: na ${p.tela}, abra o registro e clique em Editar.`], ['c', 'Achei, mas o campo está bloqueado.'], ['a', 'Ele libera depois de informar a data de referência no topo da tela.'], ['c', 'Ah, entendi. Vou tentar.'], ['c', 'Deu certo!'], ['a', 'Ótimo! Vou te mandar o artigo com o passo a passo para as próximas vezes.']],
    'Serviço': [['a', 'Certo! Vou abrir a solicitação para a equipe técnica executar.'], ['c', 'Tem previsão?'], ['a', 'Ainda hoje. Te aviso por aqui assim que concluir.'], ['c', 'Combinado, obrigada.'], ['a', `Concluído! Pode conferir na ${p.tela}?`], ['c', 'Conferi, está certo.']],
  }[p.classe];
  const corte = a.status === 'inativo' ? a.ult : fimT;
  const n = a.status === 'resolvido' ? roteiro.length : Math.min(roteiro.length - 2, 2 + Math.floor(a.rodadas / 2));
  const passo = Math.max(.5, (corte - t0 - 1) / (n + 1));
  roteiro.slice(0, n).forEach(([q, txt], i) => msg(t0 + 1 + passo * (i + 1), q, txt));
  if (a.status === 'inativo') msg(a.ult, 'a', `${a.contato}, conseguiu verificar? Fico no aguardo.`);
  if (a.vf) msg(a.vfHora, 'sis', `${a.analista} acionou o VicentiFULL`, { ic: 'fa-robot', vf: true });
  if (a.especialista) msg(horaEsp(a), 'sis', `${a.especialista}${a.especialista === EU ? ' (você)' : ''} passou a atuar junto`, { ic: 'fa-hands-helping', esp: true });
  if (a.fim) msg(a.fim, 'sis', 'Atendimento encerrado', { ic: 'fa-check-circle' });
  marcasNoTempo(a, r).forEach(([t, k]) => msg(t, 'mk', MK[k].d, { mk: k }));
  L.forEach(m => { m.t = Math.min(m.t, fimT); });
  return L.sort((x, y) => x.t - y.t);
}
const pick2 = (r, l) => l[Math.floor(r() * l.length)];
function marcasNoTempo(a, r) {
  if (a.primeira == null) return [];
  const fimT = a.fim || agora();
  const de = Math.min(a.ini + a.primeira + 2, fimT - 1); const ate = Math.max(de, fimT - 1);
  return a.marcas.filter(k => k !== 'VICENTIFULL_USADO').map((k, i, l) => [Math.min(fimT, de + (ate - de) * (i + .5 + r() * .4) / l.length), k]);
}

/* perfil do cliente: o que a IA leu nas mensagens + dados de uso */
function perfilDe(a, r) {
  const ix = n => Math.floor(r() * n);
  const dom = { Iniciante: ix(2), 'Intermediário': 2, Experiente: 3 }[a.perfil];
  const dias = 4 + ix(26), telas = 3 + ix(48), salvar = 40 + ix(1800);
  const c90 = ix(20), c60 = ix(20), c30 = 1 + ix(28);
  const ant = (c90 + c60) / 2; const tend = c30 - ant >= 2 && c30 >= ant * 1.3 ? 2 : ant - c30 >= 2 && c30 <= ant * .7 ? 0 : 1;
  const mods = [a.mod, ...Object.keys(MODULOS).filter(m => m !== a.mod).sort(() => r() - .5).slice(0, ix(3))];
  return {
    ia: [
      ['Domínio', ['Iniciante', 'Aprendiz', 'Capaz', 'Realizadora'], dom],
      ['Canal', ['Chat', 'Remoto', 'Telefone'], a.canal === 'Telefone' ? 2 : r() < .2 ? 1 : 0],
      ['Explicação', ['Resposta', 'Caminho', 'Passo a passo'], dom >= 3 ? ix(2) : 1 + ix(2)],
      ['Chega com', ['Só dúvida', 'Dados', 'Diagnóstico'], ix(3)],
      ['Tom', ['Formal', 'Cordial', 'Informal'], ix(3)],
      ['Escrita', ['Completa', 'Picada'], ix(2)],
      ['Paciência', ['Tranquila', 'Cobra', 'Impaciente'], a.humor === 'irritado' ? 2 : a.humor === 'ansioso' ? 1 : ix(2)],
      ['Confere', ['Confia', 'Testa', 'Ao centavo'], ix(3)],
      ['Objetivo', ['Resolver', 'Aprender'], ix(2)],
    ],
    uso: [
      ['Utilização', ['Básico', 'Intermediário', 'Avançado'], dias < 7 || telas <= 5 ? 0 : dias >= 15 && telas > 20 ? 2 : 1, 'gravou ' + salvar],
      ['Frequência', ['Eventual', 'Semanal', 'Diária'], dias <= 6 ? 0 : dias <= 14 ? 1 : 2, dias + ' de 30 dias'],
      ['Amplitude', ['Poucas', 'Várias', 'Muitas'], telas <= 5 ? 0 : telas <= 20 ? 1 : 2, telas + ' telas'],
      ['Módulos', null, null, mods.join(' · ')],
    ],
    sup: [
      ['Procura', ['Raro', 'Regular', 'Frequente'], c30 <= 2 ? 0 : c30 <= 11 ? 1 : 2, c30 + ' no mês'],
      ['Tendência', ['Caindo', 'Estável', 'Subindo'], tend, `${c90} → ${c60} → ${c30}`, [c90, c60, c30]],
    ],
    atencao: { irritado: 'cliente irritado: reconheça o problema antes de orientar.', ansioso: 'cliente com pressa: dê previsão a cada passo.' }[a.humor]
      || pick2(r, ['emenda vários assuntos no mesmo chat; avise quando cada um terminar.', 'costuma sumir no meio da conversa; confirme antes de seguir.', 'testa tudo na hora; espere o retorno antes do próximo passo.']),
  };
}

/* as mensagens da triagem seguidas ficam num bloco recolhível, que abre e fecha deslizando */
function agruparTri(C, fn) {
  /* todas as mensagens da triagem num bloco só, no lugar da primeira; as notas da IA seguem visíveis depois */
  const bloco = C.filter(m => m.tri).map(fn).join('');
  let pos = false;
  return C.map(m => { if (!m.tri) return fn(m); if (pos) return ''; pos = true; return `<div class="tri-g"><div class="tri-in">${bloco}</div></div>`; }).join('');
}
function abrirModal(id) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  document.querySelectorAll('.tk-modal.det').forEach(x => x.remove());
  const p = PROB[a.prob];
  const r = semente(Number(a.id.slice(-7)));
  const D = diaDoAtendimento(a, r); const C = conversaDe(a, r); const P = perfilDe(a, r);
  const etapa = { fila: 'Fila de espera', inativo: 'Inativo', andamento: a.especialista ? 'Atuação especialista' : 'Em andamento', resolvido: 'Resolvido' }[a.status];
  const vfTxt = a.vf ? 'acionado às ' + hhmm(a.vfHora) : a.marcas.includes('USAR_VICENTIFULL') ? 'sugerido, não acionado' : 'não acionado';

  /* ---- visão geral: números + linha do tempo ---- */
  const info = [['Início', hhmm(a.ini)], ['TK aberto', a.primeira != null ? hhmm(a.ini + a.primeira) : '—'], ['Rodadas', a.rodadas], ['Etapa', etapa], ['Carteira', a.carteira], ['Analista', a.analista || 'sem analista'], ['VicentiFULL', vfTxt]];
  const kpis = [['fa-stopwatch', 'Duração', dur(D.dur), ''], ['fa-user-check', '1º analista em', a.primeira != null ? dur(a.primeira) : 'na fila', ''],
    ['fa-hourglass-half', 'Cliente esperou', dur(D.esperou), D.esperou > 30 ? 'ruim' : D.esperou > 15 ? 'atn' : ''], ['fa-pause-circle', 'Esperando o cliente', dur(D.aguardando), ''], ['fa-arrow-down', 'Maior espera', dur(D.maior), D.maior > 30 ? 'ruim' : D.maior > 15 ? 'atn' : '']];
  const span = Math.max(1, D.fimT - a.ini); const X = t => ((t - a.ini) / span * 100).toFixed(2);
  const passoT = span > 240 ? 60 : span > 100 ? 30 : span > 45 ? 15 : 10;
  const ticks = []; for (let t = Math.ceil((a.ini + 1) / passoT) * passoT; t < D.fimT; t += passoT) ticks.push(t);
  const marcos = [];
  marcasNoTempo(a, semente(Number(a.id.slice(-7)) + 1)).forEach(([t, k]) => { if (k !== 'USAR_VICENTIFULL' || !a.vf) marcos.push([t, MK[k].n, MK[k].gr]); });
  if (a.vf) marcos.push([a.vfHora, 'VicentiFULL acionado', 'info']);
  if (a.especialista) marcos.push([horaEsp(a), 'Especialista entrou', 'esp']);
  marcos.sort((x, y) => x[0] - y[0]);
  /* cada marcação: um traço que cruza a faixa e desce até a etiqueta; as linhas das etiquetas são arrumadas depois de medir */
  const marcosHTML = marcos.map(([t, n, g]) => `<span class="marco ${g}" style="left:${X(Math.min(t, D.fimT))}%"><span class="pil"><b>${hhmm(t)}</b> ${esc(n)}</span></span>`).join('');
  const geral = `<section class="det-geral${E.geral ? '' : ' fechado'}">
    <button class="g-cab" data-geral><span class="ic-s"><i class="fas fa-chart-line"></i></span><h3>Visão geral do atendimento</h3>
      <span class="g-resumo">${dur(D.dur)} de duração · cliente esperou ${dur(D.esperou)} · ${a.rodadas} rodadas</span><span class="esp"></span><i class="fas fa-chevron-down chev"></i></button>
    <div class="g-corpo"><div><div class="g-dentro">
      <div class="g-info">${info.map(([k, v]) => `<div title="${esc(k + ': ' + v)}"><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
      <div class="g-kpis">${kpis.map(([ic, k, v, c]) => `<div class="g-kpi ${c}"><span class="ic"><i class="fas ${ic}"></i></span><div><small>${k}</small><b class="num">${v}</b></div></div>`).join('')}</div>
      <div class="g-tempo">
        <div class="tempo-area"><div class="faixa">${D.segs.map(([de, ate, k]) => `<i class="${k}" style="left:${X(de)}%;width:${(X(ate) - X(de)).toFixed(2)}%" data-tip="<b>${hhmm(de)} às ${hhmm(ate)}</b> · ${dur(ate - de)}<br>${ESPERA[k]}"></i>`).join('')}</div>
        <div class="horas">${ticks.map(t => `<span style="left:${X(t)}%">${hhmm(t)}</span>`).join('')}</div>
        ${marcosHTML}</div>
        <div class="leg">${Object.entries(ESPERA).map(([k, n]) => `<span><i class="${k}"></i>${n}</span>`).join('')}</div>
      </div>
    </div></div></div></section>`;

  /* ---- perfil do cliente ---- */
  const cartao = (rot, op, i, det, serie) => op ? `<div class="pf-card" data-tip="${esc(op.map((o, j) => j === i ? '<b>' + o + '</b>' : o).join(' · '))}">
      <small>${rot}</small><span class="esc">${op.map((o, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span><b>${op[i]}</b>
      ${det ? `<span class="det">${esc(det)}${serie ? `<span class="mini">${serie.map(v => `<i style="height:${Math.max(2, Math.round(12 * v / Math.max(...serie, 1)))}px"></i>`).join('')}</span>` : ''}</span>` : ''}</div>`
    : `<div class="pf-card txt"><small>${rot}</small><b>${esc(det)}</b></div>`;
  const grupo = (t, o, cls, l) => `<div class="pf-grupo ${cls}"><div class="pf-gt"><span>${t}</span><small>${o}</small></div><div class="pf-cards">${l.map(x => cartao(...x)).join('')}</div></div>`;
  const dica = a.marcas.includes('USAR_VICENTIFULL') ? `o VicentiFULL já tem base para este caso; sugira ao analista acioná-lo antes da próxima resposta.`
    : { Experiente: 'vá direto ao ponto: cite a tela e o caminho exato e evite perguntas básicas.', 'Intermediário': 'confirme o que o cliente já tentou antes de orientar e feche com um passo a passo curto.', Iniciante: 'conduza tela a tela e confirme cada passo antes de seguir.' }[a.perfil];
  const perfil = `<div class="pf-quem"><span class="pf-av">${a.contato.charAt(0)}</span><div><b>${nomeContato(a)}</b><small>contato de <b>${a.cliente}</b></small></div></div>
    <div class="pf-chips"><span><i class="fas fa-building"></i>${a.cliente}</span><span><i class="fas fa-layer-group"></i>${a.carteira}</span>
      <span>${humorHTML(a)}${HUMOR[a.humor].t}</span><span><i class="fas fa-comment"></i>${a.canal}</span></div>
    <div class="pf-lidar"><b>Como lidar:</b> ${esc(dica)}<br><span class="atn"><b>Atenção:</b> ${esc(P.atencao)}</span></div>
    ${grupo('Como atender', 'IA, pelas mensagens', 'ia', P.ia)}${grupo('Uso do sistema', 'dados · 30 dias', 'dado', P.uso)}${grupo('No suporte', 'dados · 90 dias', 'dado', P.sup)}`;

  /* ---- conversa ---- */
  const quem = m => m.q === 'c' ? a.contato : m.q === 'v' ? 'Vicenti' : a.analista;
  const nTri = C.filter(m => m.tri).length;
  const conversa = (nTri ? `<div class="msg sis tri-bt" data-tri data-txt=""><span class="hora">${hhmm(a.ini)}</span><span class="pino"><i class="fas fa-robot"></i></span><span class="txt">Triagem do Vicenti · ${nTri} mensagens<i class="fas fa-caret-right seta"></i></span></div>` : '') + agruparTri(C, m => m.q === 'sis'
      ? `<div class="msg sis${m.tk ? ' tkab' : ''}${m.vf ? ' vf' : ''}${m.esp ? ' esp' : ''}" data-txt="${esc(m.txt.toLowerCase())}"><span class="hora">${hhmm(m.t)}</span><span class="pino"><i class="fas ${m.ic}"></i></span><span class="txt">${esc(m.txt)}</span></div>`
      : m.q === 'mk'
      ? `<div class="msg nt" data-txt="${esc((MK[m.mk].n + ' ' + m.txt).toLowerCase())}"><span class="hora"></span><span class="pino"></span><div class="nota ${MK[m.mk].gr}"><span class="sinal ${MK[m.mk].gr}">${esc(MK[m.mk].n)}</span><span>${hhmm(m.t)} · ${esc(m.txt)}</span></div></div>`
      : `<div class="msg ${m.q}${m.tri ? ' tri' : ''}" data-txt="${esc(m.txt.toLowerCase())}"><span class="hora">${hhmm(m.t)}<small>${quem(m)}</small></span><span class="pino"></span><div class="balao">${esc(m.txt)}</div></div>`);

  /* ---- resumo do atendimento ---- */
  const feito = a.status === 'fila' ? 'Ainda sem analista: o Vicenti coletou o contexto e a tela.' : a.status === 'resolvido' ? `${a.analista} indicou o caminho na ${p.tela} e acompanhou até o cliente confirmar.` : `${a.analista} está reproduzindo o cenário na ${p.tela} com o cliente.`;
  const ficou = a.status === 'resolvido' ? 'Resolvido e confirmado pelo cliente.' : a.status === 'inativo' ? 'Aguardando retorno: a conversa parou sem conclusão.' : a.status === 'fila' ? 'Na fila, aguardando um analista.' : 'Em andamento.';
  const pior = a.marcas.filter(k => ['critica', 'atencao'].includes(MK[k].gr)).sort((x, y) => PESO[MK[y].gr] - PESO[MK[x].gr])[0];
  const interv = a.especialista ? `${a.especialista === EU ? 'Você está' : a.especialista + ' está'} atuando com ${a.analista} desde ${hhmm(horaEsp(a))}.`
    : pior ? `${MK[pior].n}: ${MK[pior].d.charAt(0).toLowerCase() + MK[pior].d.slice(1)}`
    : a.marcas.includes('USAR_VICENTIFULL') ? MK.USAR_VICENTIFULL.d : '';
  const mesmoHoje = new Set(TODOS.filter(x => x.prob === a.prob).map(x => x.cliente)).size;
  const tks30 = mesmoHoje * 2 + Math.floor(r() * 9); const cli30 = Math.max(mesmoHoje, Math.round(tks30 * .8));
  const antes = a.recorrente ? 1 + Math.floor(r() * 2) : 0;
  const ants = Array.from({ length: antes }, (_, i) => ({ prot: '2026' + String(118000 + Math.floor(r() * 7000)).padStart(6, '0'), dia: String(2 + Math.floor(r() * 20)).padStart(2, '0') + '/12', an: pick2(r, ANALISTAS).u }));
  const resumo = `<div class="rs-tit"><small>${MODULOS[a.mod]} · ${a.tela}</small>${esc(p.area)} → ${esc(p.tit)}</div>
    <div class="rs-pfc"><span>Pediu</span><div>${a.contato} relata: ${esc(p.tit.charAt(0).toLowerCase() + p.tit.slice(1))}.</div>
      <span>Feito</span><div>${esc(feito)}</div><span>Ficou</span><div><b>${esc(ficou)}</b></div></div>
    ${interv ? `<div class="rs-interv"><small>Intervenção</small>${esc(interv)}</div>` : ''}
    <h5>Recorrência · ${esc(p.area)}</h5>
    <div class="rs-rec"><div><b class="num">${mesmoHoje}</b><small>cliente${mesmoHoje > 1 ? 's' : ''} hoje com o mesmo problema</small></div>
      <div><b class="num">${tks30}</b><small>TKs em 30 dias · ${cli30} clientes</small></div>
      <div class="${antes ? 'atn' : ''}"><b class="num">${antes || '1ª'}</b><small>${antes ? 'TK(s) deste cliente antes' : 'vez deste cliente em 30 dias'}</small></div></div>
    ${ants.map(x => `<div class="rs-ant"><b>${x.prot}</b> ${x.dia} · ${x.an}<small>${esc(p.area.toUpperCase())}</small></div>`).join('')}`;

  /* ---- rodapé ---- */
  const outro = a.especialista && a.especialista !== EU;
  const botaoPri = a.status === 'fila' ? `<button class="bt-d pri" data-d-alocar><i class="fas fa-user-plus"></i>Alocar</button>`
    : a.status === 'resolvido' ? ''
    : a.especialista === EU ? `<button class="bt-d pri" data-d-sair><i class="fas fa-sign-out-alt"></i>Encerrar atuação</button>`
    : outro ? `<button class="bt-d pri" disabled data-tip="${a.especialista} já está atuando neste atendimento"><i class="fas fa-hands-helping"></i>ATUAR</button>`
    : `<button class="bt-d pri" data-d-atuar><i class="fas fa-hands-helping"></i>ATUAR</button>`;

  const m = document.createElement('div');
  m.className = 'tk-modal det';
  m.innerHTML = `<div class="det-caixa" role="dialog" aria-modal="true" aria-label="Detalhamento do atendimento ${a.prot}">
    <header class="det-barra"><span class="ic-b"><i class="fas fa-headset"></i></span>
      <div class="tt"><h2>TK <span class="num">${a.tk}</span><span class="sep-t">·</span><span class="num">${a.prot}</span><button class="copiar-t" data-copiar="${a.prot}" data-tip="Copiar o protocolo"><i class="far fa-copy"></i></button></h2><small>Detalhamento do atendimento</small></div>
      <span class="esp"></span>
      ${a.especialista ? `<span class="dupla-b"><i class="fas fa-hands-helping"></i><b>${a.especialista}</b>${a.especialista === EU ? ' (você)' : ''} atuando com <b>${a.analista}</b></span>` : ''}
      <button class="fechar" data-fechar-modal title="Fechar (Esc)"><i class="fas fa-times"></i></button></header>
    <div class="det-corpo">
      ${geral}
      <div class="det-cols" style="--we:${E.larg.e}px;--wd:${E.larg.d}px">
        <section class="col-d"><div class="cab-d"><span class="ic-s"><i class="fas fa-user"></i></span><h3>Perfil do cliente</h3></div><div class="rolo-d">${perfil}</div></section>
        <div class="div-col" data-lado="e" title="Arraste para ajustar · duplo clique volta ao padrão"></div>
        <section class="col-d"><div class="cab-d"><span class="ic-s"><i class="fas fa-comments"></i></span><h3>Conversa</h3><span class="esp"></span>
          <label class="busca-c"><i class="fas fa-search"></i><input type="search" placeholder="buscar na conversa" data-busca-c><span class="qtd"></span></label></div>
          <div class="rolo-d conversa-d">${conversa}</div></section>
        <div class="div-col" data-lado="d" title="Arraste para ajustar · duplo clique volta ao padrão"></div>
        <section class="col-d"><div class="cab-d"><span class="ic-s"><i class="fas fa-clipboard-list"></i></span><h3>Resumo do atendimento</h3></div><div class="rolo-d">${resumo}</div></section>
      </div>
    </div>
    <footer class="det-rod"><span class="rod-info"><i class="fas fa-layer-group"></i>${a.carteira}<span class="sep"></span>${etapa}${a.fim ? ' às ' + hhmm(a.fim) : ''}</span><span class="esp"></span>
      <div class="pn-classif" id="pn-classif" hidden>
        <div class="pc-cab"><span class="ic"><i class="fas fa-tags"></i></span><div><b>Classificar as marcas do VicentiFULL</b><small>Concorde ou discorde de cada marca que a IA deu nesta conversa</small></div>
          <span class="esp"></span><button class="pc-fechar" data-classif-fechar title="Fechar"><i class="fas fa-times"></i></button></div>
        <div class="pc-corpo" id="det-marcas">${marcasJulgHTML(a)}</div>
      </div>
      <button class="bt-d" data-d-classif aria-expanded="false"><i class="fas fa-tags"></i>Classificar marcas<span class="qt-j" id="qt-j">${qtJulg(a)}</span></button>
      ${a.analista ? `<button class="bt-d" data-d-chat><i class="fas fa-comment-dots"></i>Conversa interna com ${a.analista}</button>` : ''}
      ${botaoPri}</footer>
  </div>`;
  document.body.appendChild(m);
  const conv = m.querySelector('.conversa-d'); conv.scrollTop = conv.scrollHeight;
  ligarDivisores(m);
  arrumarMarcos(m);

  const fechar = () => { m.remove(); renderCorpo(); };   // o card volta com o selo de julgamento atualizado
  m.addEventListener('click', ev => {
    const q = s => ev.target.closest(s); let el0;
    if (ev.target === m || q('[data-fechar-modal]')) return fechar();
    if (q('[data-tri]')) { conv.classList.toggle('tri-on'); return; }
    // o painel inteiro abre e recolhe (menos quando o clique for para selecionar um texto)
    if (q('.det-geral') && !String(getSelection()).trim()) { E.geral = !E.geral; m.querySelector('.det-geral').classList.toggle('fechado', !E.geral); return; }
    if (q('[data-d-atuar]')) { atuar(a.id); return abrirModal(a.id); }
    if (q('[data-d-sair]')) { sair(a.id); return abrirModal(a.id); }
    if (q('[data-d-chat]')) return chat(a.id);
    if ((el0 = q('[data-para]'))) { const [id, u] = el0.dataset.para.split('|'); alocar(id, u); return abrirModal(id); }
    if (q('[data-d-alocar]')) {
      const ja = m.querySelector('.menu-aloc'); if (ja) { ja.remove(); return; }
      const bt = q('[data-d-alocar]').getBoundingClientRect();
      m.insertAdjacentHTML('beforeend', menuAlocHTML(a));
      const mn = m.querySelector('.menu-aloc');
      mn.style.right = (window.innerWidth - bt.right) + 'px'; mn.style.bottom = (window.innerHeight - bt.top + 8) + 'px'; mn.style.top = 'auto'; mn.style.left = 'auto';
      return;
    }
    if (!q('.menu-aloc')) { const mn = m.querySelector('.menu-aloc'); if (mn) mn.remove(); }
    let el;
    const atJulg = () => { m.querySelector('#det-marcas').innerHTML = marcasJulgHTML(a); m.querySelector('#qt-j').textContent = qtJulg(a); };
    if ((el = q('[data-julgar]'))) { const [k, v] = el.dataset.julgar.split('|'); const J = JULG[a.id] = JULG[a.id] || {}; J[k] = J[k] === +v ? 0 : +v; atJulg(); return; }
    if (q('[data-julgar-todas]')) { const J = JULG[a.id] = JULG[a.id] || {}; a.marcas.forEach(k => { J[k] = 1; }); atJulg(); return; }
    // janela de classificação: sobe do rodapé, alinhada ao botão; o botão abre e fecha
    if (q('[data-d-classif]') || q('[data-classif-fechar]')) {
      const pn = m.querySelector('#pn-classif'), bt = m.querySelector('[data-d-classif]');
      const abrir = pn.hidden || !pn.classList.contains('aberto');
      if (abrir) {
        const rod = m.querySelector('.det-rod').getBoundingClientRect(), b = bt.getBoundingClientRect();
        pn.style.right = Math.max(12, rod.right - b.right) + 'px';
        pn.hidden = false; requestAnimationFrame(() => pn.classList.add('aberto'));
      } else { pn.classList.remove('aberto'); setTimeout(() => { if (!pn.classList.contains('aberto')) pn.hidden = true; }, 220); }
      bt.classList.toggle('on', abrir); bt.setAttribute('aria-expanded', abrir);
      return;
    }
  });
  m.querySelector('[data-busca-c]').addEventListener('input', ev => {
    const t = ev.target.value.trim().toLowerCase(); let n = 0, prim = null;
    if (t && [...conv.querySelectorAll('.msg.tri')].some(x => x.dataset.txt.includes(t))) conv.classList.add('tri-on');
    conv.querySelectorAll('.msg').forEach(x => { const ok = !t || x.dataset.txt.includes(t); x.classList.toggle('apagada', !ok); x.classList.toggle('achou', !!t && ok); if (t && ok) { n++; prim = prim || x; } });
    m.querySelector('.busca-c .qtd').textContent = t ? (n ? n + (n > 1 ? ' achados' : ' achado') : 'nada') : '';
    if (prim) prim.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
/* etiquetas das marcações: mede cada uma e desce de linha quando encostaria na anterior */
function arrumarMarcos(m) {
  const area = m.querySelector('.tempo-area'); if (!area) return;
  const W = area.clientWidth; const fins = [];
  area.querySelectorAll('.marco').forEach(mc => {
    const pil = mc.querySelector('.pil'); const w = pil.offsetWidth; const x = mc.offsetLeft;
    const esq = Math.max(0, Math.min(W - w, x - w / 2));
    pil.style.left = (esq - x) + 'px';
    let l = 0; while (fins[l] != null && fins[l] > esq - 8) l++;
    fins[l] = esq + w; mc.style.setProperty('--l', l);
  });
  area.style.setProperty('--linhas', fins.length);
}
window.addEventListener('resize', () => { const m = document.querySelector('.tk-modal.det'); if (m) arrumarMarcos(m); });
const qtJulg = a => { const J = JULG[a.id] || {}; return a.marcas.length ? a.marcas.filter(k => J[k]).length + ' de ' + a.marcas.length : '0'; };
function marcasJulgHTML(a) {
  const J = JULG[a.id] || {}; const l = a.marcas; const julg = l.filter(k => J[k]).length;
  if (!l.length) return `<h5>Marcas do VicentiFULL</h5><p class="rs-vazio">O VicentiFULL não marcou nada neste atendimento.</p>`;
  return `<div class="rs-mh"><h5>Marcas · ${julg} de ${l.length} julgadas</h5>${julg < l.length ? `<button class="bt-conc" data-julgar-todas><i class="fas fa-thumbs-up"></i>Concordo com todas</button>` : ''}</div>
    ${l.map(k => `<div class="rs-mk"><div><span class="sinal ${MK[k].gr}">${esc(MK[k].n)}</span><small>${esc(MK[k].d)}</small></div>
      <span class="jg"><button class="${J[k] === 1 ? 'on' : ''}" data-julgar="${k}|1" title="Concordo"><i class="fas fa-thumbs-up"></i></button><button class="${J[k] === -1 ? 'on nao' : ''}" data-julgar="${k}|-1" title="Discordo"><i class="fas fa-thumbs-down"></i></button></span></div>`).join('')}`;
}
/* colunas com largura ajustável: as das pontas têm mínimo e máximo; a do meio fica com o resto */
function ligarDivisores(m) {
  const cols = m.querySelector('.det-cols');
  const aplicar = () => { cols.style.setProperty('--we', E.larg.e + 'px'); cols.style.setProperty('--wd', E.larg.d + 'px'); };
  m.querySelectorAll('.div-col').forEach(dv => {
    dv.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      const lado = dv.dataset.lado; const x0 = ev.clientX; const w0 = E.larg[lado];
      dv.setPointerCapture(ev.pointerId); cols.classList.add('arrastando'); m.classList.add('arrastando');
      const mover = e2 => {
        const outro = E.larg[lado === 'e' ? 'd' : 'e'];
        let w = w0 + (lado === 'e' ? 1 : -1) * (e2.clientX - x0);
        w = Math.min(w, cols.clientWidth - outro - 360);
        E.larg[lado] = Math.round(Math.max(LIM[lado][0], Math.min(LIM[lado][1], w))); aplicar();
      };
      const soltar = () => { dv.removeEventListener('pointermove', mover); dv.removeEventListener('pointerup', soltar); cols.classList.remove('arrastando'); m.classList.remove('arrastando'); };
      dv.addEventListener('pointermove', mover); dv.addEventListener('pointerup', soltar);
    });
    dv.addEventListener('dblclick', () => { E.larg[dv.dataset.lado] = LARG_PADRAO[dv.dataset.lado]; aplicar(); });
  });
}

/* ================================ ações ================================ */
function atuar(id) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  a.especialista = EU; a.status = 'andamento'; a.ult = agora(); a.intervido = true;
  E.chegou = id; render(); E.chegou = null;
  aviso(`Você está atuando com <b>${a.analista}</b> · ${a.cliente}`);
}
function sair(id) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  a.especialista = null; a.intervido = true; render(); aviso('Atuação encerrada: o atendimento voltou para Em andamento.');
}
function chat(id) { const a = TODOS.find(x => x.id === id); aviso(`Abrindo a conversa interna com <b>${a.analista}</b>…`, 'fa-comment-dots'); }
function transferir(id, u) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  const de = a.analista;
  a.analista = u; a.carteira = ANA[u].eq; a.ult = agora();
  E.menuAloc = null; E.chegou = id; render(); E.chegou = null;
  aviso(`Atendimento transferido de <b>${de}</b> para <b>${u}</b>`, 'fa-exchange-alt');
}
function alocar(id, u) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  a.analista = u; a.carteira = ANA[u].eq; a.status = 'andamento'; a.primeira = Math.round(agora() - a.ini); a.ult = agora(); a.alocado = true;
  E.menuAloc = null; E.chegou = id; render(); E.chegou = null;
  aviso(`Atendimento alocado para <b>${u}</b>`);
}

/* ---------- arrastar e soltar os cards entre as etapas (aba Especialista) ---------- */
const ETAPA_CX = ['fila', 'inativos', 'intervencao', 'andamento', 'especialista', 'resolvidos'];
const etapaCaixa = cx => ETAPA_CX.find(k => cx.classList.contains(k));
/* o que pode ir para onde: nada volta para a fila; sem analista, só Em andamento ou Atuação (aloca antes) */
function podeSoltar(a, k) {
  const de = etapaDe(a);
  if (k === de || k === 'fila' || k === 'intervencao') return false;   // só o Vicenti coloca na Intervenção imediata
  if (de === 'intervencao') return k === 'especialista';                 // de lá, só para a atuação do especialista
  if (E.aba === 'geral' && de === 'inativos' && k === 'andamento') return false;   // os parados já estão em Em andamento
  if (!a.analista) return k === 'andamento' || k === 'especialista';
  return true;
}
function analistaLivre(a) {
  const st = x => ({ online: 0, ocupado: 1 })[x.st];
  const cand = ANALISTAS.filter(atende).sort((x, y) => (y.eq === a.carteira) - (x.eq === a.carteira) || st(x) - st(y));
  return (cand[0] || ANALISTAS[0]).u;
}
function moverPara(a, k) {
  const t = agora();
  if (!a.analista) alocarSilencioso(a, analistaLivre(a));
  a.alocado = true;
  if (k === 'especialista') { a.status = 'andamento'; a.fim = null; return atuar(a.id); }
  if (k === 'andamento') { const tinha = a.especialista; if (tinha) a.intervido = true; a.status = 'andamento'; a.especialista = null; a.fim = null; a.ult = t;
    E.chegou = a.id; render(); E.chegou = null;
    return aviso(tinha ? 'Atuação encerrada: o atendimento voltou para Em andamento.' : `Atendimento em andamento com <b>${a.analista}</b>`); }
  if (k === 'inativos') { a.status = 'inativo'; a.especialista = null; a.ult = t; render(); return aviso(`Atendimento de <b>${a.cliente}</b> marcado como parado.`, 'fa-pause'); }
  if (k === 'resolvidos') { a.status = 'resolvido'; a.fim = t; E.chegou = a.id; render(); E.chegou = null; return aviso(`Atendimento de <b>${a.cliente}</b> resolvido.`, 'fa-check'); }
}
function alocarSilencioso(a, u) { a.analista = u; a.carteira = ANA[u].eq; a.primeira = Math.round(agora() - a.ini); }
function limparArraste() {
  E.arraste = null;
  document.body.classList.remove('arrastando-tk');
  RAIZ.querySelectorAll('.card.arrastando').forEach(c => c.classList.remove('arrastando'));
  RAIZ.querySelectorAll('.kanban.arrastando-k').forEach(k => k.classList.remove('arrastando-k'));
  RAIZ.querySelectorAll('.caixa.alvo, .caixa.pode, .caixa.nao').forEach(c => c.classList.remove('alvo', 'pode', 'nao'));
}
RAIZ.addEventListener('dragstart', ev => {
  const c = ev.target.closest && ev.target.closest('.kanban:not(.junto) .card[data-card]');
  if (!c) return;
  const a = TODOS.find(x => x.id === c.dataset.card); if (!a) return;
  E.arraste = a.id; E.menuAloc = null;
  document.body.classList.add('arrastando-tk');
  ev.dataTransfer.effectAllowed = 'move';
  ev.dataTransfer.setData('text/plain', a.id);
  const kb = c.closest('.kanban');
  /* o fantasma do navegador é tirado do card antes de ele esmaecer */
  requestAnimationFrame(() => {
    c.classList.add('arrastando'); kb.classList.add('arrastando-k');
    kb.querySelectorAll('.caixa').forEach(cx => cx.classList.add(podeSoltar(a, etapaCaixa(cx)) ? 'pode' : 'nao'));
  });
});
RAIZ.addEventListener('dragover', ev => {
  if (!E.arraste) return;
  const cx = ev.target.closest && ev.target.closest('.kanban:not(.junto) .caixa');
  RAIZ.querySelectorAll('.caixa.alvo').forEach(x => { if (x !== cx) x.classList.remove('alvo'); });
  if (!cx || !cx.classList.contains('pode')) { ev.dataTransfer.dropEffect = 'none'; return; }
  ev.preventDefault(); ev.dataTransfer.dropEffect = 'move';
  cx.classList.add('alvo');
});
RAIZ.addEventListener('dragleave', ev => {
  const cx = ev.target.closest && ev.target.closest('.caixa.alvo');
  if (cx && !cx.contains(ev.relatedTarget)) cx.classList.remove('alvo');
});
RAIZ.addEventListener('drop', ev => {
  const cx = ev.target.closest && ev.target.closest('.kanban:not(.junto) .caixa.pode');
  const a = TODOS.find(x => x.id === E.arraste);
  if (!cx || !a) return limparArraste();
  ev.preventDefault();
  const k = etapaCaixa(cx);
  limparArraste();
  moverPara(a, k);
});
RAIZ.addEventListener('dragend', limparArraste);

/* ============================ eventos (delegados) ============================ */
RAIZ.addEventListener('click', ev => {
  /* o re-render tira o alvo do DOM: sem isto, o ouvinte do documento leria o clique como "fora" e fecharia o popover */
  ev.stopPropagation();
  const t = ev.target;
  const q = s => t.closest(s);
  let el;
  if ((el = q('[data-aba]'))) { if (E.aba !== el.dataset.aba) { E.aba = el.dataset.aba; E.drop = null; E.menuAloc = null; render(); } return; }
  if (q('#btFiltro')) { E.aberto = !E.aberto; E.drop = null; renderCab(); renderFiltros(); return; }
  if (q('#btAtualizar')) { const b = q('#btAtualizar'); b.classList.add('girando'); setTimeout(() => { b.classList.remove('girando'); render(); aviso('Painel atualizado'); }, 700); return; }
  if (q('[data-trinta]')) { abrirTrinta(); return; }
  if ((el = q('[data-ver-todos]'))) { abrirRankTodos(el.dataset.verTodos); return; }
  if ((el = q('[data-dia]'))) { abrirDia(el.dataset.dia); return; }
  if ((el = q('[data-info]'))) {
    const k = el.dataset.info; const abrir = !E.info.has(k);
    if (abrir) E.info.add(k); else E.info.delete(k);
    el.classList.toggle('on', abrir); el.setAttribute('aria-expanded', abrir);
    el.querySelector('i').className = 'fas ' + (abrir ? 'fa-times' : 'fa-info'); el.title = abrir ? 'Fechar explicação' : 'O que é esta etapa';
    el.closest('.caixa').querySelector('.info-k').classList.toggle('aberto', abrir);
    return;
  }
  if ((el = q('[data-grupo-bt]'))) {
    const id = el.dataset.grupoBt; const g = el.closest('.grupo-k'); const rec = !g.classList.contains('recolhido');
    if (g.hasAttribute('data-fechado')) { if (rec) E.recolhidos.delete('+' + id); else E.recolhidos.add('+' + id); }
    else if (rec) E.recolhidos.add(id); else E.recolhidos.delete(id);
    g.classList.remove('pronto'); g.classList.toggle('recolhido', rec);
    el.title = rec ? 'Expandir' : 'Recolher';
    clearTimeout(g._t); if (!rec) g._t = setTimeout(() => g.classList.add('pronto'), 260);
    return;
  }
  if ((el = q('[data-mais]'))) {
    /* abre e fecha sem redesenhar a coluna, para a altura deslizar */
    const k = '*' + el.dataset.mais; const abre = !E.recolhidos.has(k);
    if (abre) E.recolhidos.add(k); else E.recolhidos.delete(k);
    el.previousElementSibling.classList.toggle('aberto', abre);
    el.textContent = abre ? 'Mostrar menos' : `Ver mais ${el.dataset.n}`;
    return;
  }
  if ((el = q('[data-mh]'))) {
    E.mh = el.dataset.mh;
    const m = RAIZ.querySelector('#mapaH'); m.classList.toggle('so-fora', E.mh === 'fora');
    m.querySelectorAll('[data-mh]').forEach(x => x.classList.toggle('on', x === el)); return;
  }

  // dentro de um popover: tratar e não fechar
  if ((el = q('.op[data-op]'))) { alternar(E.drop, el.dataset.op); if (el.dataset.op.startsWith('q:')) E.busca = ''; render(); return; }
  if ((el = q('[data-limpar-campo]'))) { const k = el.dataset.limparCampo; if (k === 'mk') E.F.grp = []; if (k === 'ana') E.F.st = []; E.F[k] = []; E.busca = ''; render(); return; }
  if ((el = q('[data-mk]'))) { alternar('mk', el.dataset.mk); render(); return; }
  if ((el = q('[data-fst]'))) { alternar('st', el.dataset.fst); render(); return; }
  if ((el = q('[data-grp]'))) { alternar('grp', el.dataset.grp); render(); return; }
  if (q('[data-fechar-drop]')) { E.drop = null; E.busca = ''; renderFiltros(); return; }
  if ((el = q('[data-per]'))) { const k = el.dataset.per; E.F.per = { p: k, de: k === 'tarde' ? 720 : EXP_INI, ate: k === 'manha' ? 720 : EXP_FIM }; render(); return; }
  if ((el = q('[data-para]'))) { const [id, u] = el.dataset.para.split('|'); (E.menuModo === 'transf' ? transferir : alocar)(id, u); return; }
  if (q('[data-pop]')) return;

  if ((el = q('[data-drop]'))) { const k = el.dataset.drop; E.drop = E.drop === k ? null : k; E.busca = ''; renderFiltros(); return; }
  if ((el = q('[data-rm]'))) { const [k, v] = el.dataset.rm.split('|'); if (k === 'per') E.F.per = { ...PER_PADRAO }; else E.F[k] = E.F[k].filter(x => x !== v); render(); return; }
  if (q('[data-limpar]')) { E.F = FILTRO_VAZIO(); render(); return; }
  if ((el = q('[data-mk-det]'))) { abrirMarca(el.dataset.mkDet); return; }
  if ((el = q('[data-filtra]'))) { const [k, v] = el.dataset.filtra.split('|'); alternar(k, v); render(); aviso('Filtro aplicado em todas as abas: <b>' + esc(rotuloValor(k, v)) + '</b>', 'fa-filter'); return; }

  if ((el = q('[data-atuar]'))) { atuar(el.dataset.atuar); return; }
  if ((el = q('[data-sair]'))) { sair(el.dataset.sair); return; }
  if ((el = q('[data-chat]'))) { chat(el.dataset.chat); return; }
  if ((el = q('[data-alocar]'))) { const mesmo = E.menuAloc === el.dataset.alocar && E.menuModo === (el.dataset.modo || 'aloc');
    E.menuAloc = mesmo ? null : el.dataset.alocar; E.menuModo = el.dataset.modo || 'aloc'; render(); return; }
  if ((el = q('[data-pst]'))) { E.pSt = E.pSt === el.dataset.pst ? null : el.dataset.pst; renderCorpo(); return; }
  if ((el = q('[data-copiar]'))) { copiarProt(el.dataset.copiar); return; }
  if ((el = q('[data-card]'))) { E.menuAloc = null; abrirModal(el.dataset.card); return; }

  fecharFlutuantes();
});
document.addEventListener('click', ev => { if (!RAIZ.contains(ev.target)) fecharFlutuantes(); });
function fecharFlutuantes() {
  if (E.drop) { E.drop = null; renderFiltros(); }
  if (E.menuAloc) { E.menuAloc = null; renderCorpo(); }
}
function alternar(k, v) { const arr = E.F[k]; const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }

RAIZ.addEventListener('input', ev => {
  const i = ev.target.closest('[data-busca]');
  if (i) { E.busca = i.value; RAIZ.querySelector('.pop .lista').innerHTML = listaHTML(i.dataset.busca); }
});
RAIZ.addEventListener('keydown', ev => {
  const i = ev.target.closest('[data-busca]');
  if (i && ev.key === 'Enter' && i.dataset.busca === 'ass' && i.value.trim()) { alternar('ass', 'q:' + i.value.trim()); E.busca = ''; render(); }
  if (ev.key === 'Escape' && E.drop) { E.drop = null; renderFiltros(); }
});
RAIZ.addEventListener('change', ev => {
  const t = ev.target;
  if (t.matches('[data-de],[data-ate]')) {
    const [de, ate] = periodo();
    let nde = t.matches('[data-de]') ? +t.value : de, nate = t.matches('[data-ate]') ? +t.value : ate;
    if (nate <= nde) { if (t.matches('[data-de]')) nate = nde + 30; else nde = nate - 30; }
    E.F.per = { p: 'custom', de: nde, ate: nate }; render();
  }
  if (t.matches('[data-dia]') && t.value !== '2026-12-23') { t.value = '2026-12-23'; aviso('No protótipo só há dados de hoje (23/12).', 'fa-info-circle'); }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const m = document.querySelector('.tk-modal'); if (m) { const det = m.classList.contains('det'); m.remove(); if (det) renderCorpo(); } } });

/* ------------------------------ dica e aviso ------------------------------ */
const TIP = document.createElement('div'); TIP.className = 'tk-tip'; TIP.hidden = true; document.body.appendChild(TIP);
function dica(html, ev) {
  TIP.innerHTML = html; TIP.hidden = false;
  const w = TIP.offsetWidth, h = TIP.offsetHeight;
  let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
  if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
  TIP.style.left = x + 'px'; TIP.style.top = y + 'px';
}
function esconderDica() { TIP.hidden = true; }
/* uma dica só: o title nativo vira a dica da tela na hora do hover (sem isto, o card mostrava
   o assunto pelo navegador e, ao mesmo tempo, a dica do ícone por baixo do cursor) */
document.addEventListener('mouseover', ev => {
  for (let n = ev.target; n && n.nodeType === 1; n = n.parentElement) {
    if (!n.hasAttribute('title')) continue;
    if (!n.closest('.tk, .tk-modal')) break;
    const t = n.getAttribute('title'); n.removeAttribute('title');
    if (t) n.setAttribute('data-tip', esc(t));
  }
}, true);
document.addEventListener('mousemove', ev => {
  if (ev.target.id === 'alvoLinha') return;
  const el = ev.target.closest && ev.target.closest('[data-tip]');
  if (el) dica(el.getAttribute('data-tip'), ev); else esconderDica();
});
let tAviso;
function aviso(html, ic) {
  document.querySelectorAll('.tk-toast').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'tk-toast';
  d.innerHTML = `<i class="fas ${ic || 'fa-check-circle'}"></i><span>${html}</span>`;
  document.body.appendChild(d); clearTimeout(tAviso); tAviso = setTimeout(() => d.remove(), 3200);
}

/* ------------------------------ ao vivo ------------------------------ */
setInterval(() => { const r = document.getElementById('relogio'); if (r) r.textContent = relogio(); }, 1000);
/* a cada 30 s só o conteúdo e o cabeçalho se atualizam: filtros e rolagem ficam como estão */
setInterval(() => { if (!E.menuAloc && !E.arraste) { LA = filtrar(TODOS); renderCab(); renderAtivos(); renderCorpo(); } }, 30000);

/* o menu do Alocar flutua fixo: se a coluna rolar ou a janela mudar de tamanho, ele fecha */
const fecharMenuAloc = ev => {
  if (!E.menuAloc || (ev && ev.target.closest && ev.target.closest('.menu-aloc'))) return;
  E.menuAloc = null; RAIZ.querySelectorAll(':scope > .menu-aloc').forEach(m => m.remove());
};
RAIZ.addEventListener('scroll', fecharMenuAloc, true);
window.addEventListener('resize', () => fecharMenuAloc());

/* copiar o protocolo (cards e cabeçalho do detalhamento) */
function copiarProt(v) {
  (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).catch(() => {}).finally(() => aviso(`Protocolo <b>${v}</b> copiado`, 'fa-copy'));
}
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.tk-modal [data-copiar]'); if (b) { ev.stopPropagation(); copiarProt(b.dataset.copiar); } }, true);

montar();
render();
})();

