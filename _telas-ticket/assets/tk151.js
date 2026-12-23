/* ==========================================================================
   TK151 · Painel de Atendimentos (protótipo)
   Aba Indicadores: leitura do dia. Aba Atuação: kanban em que o especialista
   acompanha os atendimentos e entra junto com o analista (botão ATUAR).
   Os dados são fictícios, gerados com semente fixa: as duas abas leem a mesma
   lista, então todo filtro vale para as duas.
   ========================================================================== */
(function () {
'use strict';

/* --------------------------- shell do app Ticket --------------------------- */
Object.assign(ICO, {
  ticket:   '<path d="M3 7h18v3.2a1.8 1.8 0 0 0 0 3.6V17H3v-3.2a1.8 1.8 0 0 0 0-3.6z"/><line x1="14" y1="7" x2="14" y2="17" stroke-dasharray="2 2.2"/>',
  dados:    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><polyline points="7,9 10,12 7,15"/><line x1="12" y1="15" x2="17" y2="15"/>',
  relat:    '<path d="M3 3v18h18"/><line x1="8" y1="16" x2="8" y2="11"/><line x1="13" y1="16" x2="13" y2="7"/><line x1="18" y1="16" x2="18" y2="13"/>',
  servidor: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><line x1="7" y1="6.5" x2="7.01" y2="6.5"/><line x1="7" y1="17.5" x2="7.01" y2="17.5"/>',
  mapa:     '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>',
  balao:    '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  pizza:    '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
});

const MODULOS_TICKET = [
  { nome: 'Ticket', ico: 'ticket', subs: [
      { nome: 'Atendimento (TK150)', ico: 'balao' },
      { nome: 'Painel de Atendimentos', ico: 'pizza', href: 'tk151.html', paginas: ['tk151.html'] },
    ] },
  { nome: 'Dados Mestres',   ico: 'dados' },
  { nome: 'Gerais',          ico: 'gerais' },
  { nome: 'Configurações',   ico: 'engrenagens' },
  { nome: 'DevOps',          ico: 'terminal' },
  { nome: 'Relatórios',      ico: 'relat' },
  { nome: 'Infraestrutura',  ico: 'servidor' },
  { nome: 'Registro Viagem', ico: 'mapa' },
  { nome: 'CRM',             ico: 'pessoas' },
  { nome: 'Financeiro',      ico: 'financeiro' },
  { nome: 'GED',             ico: 'pasta' },
];
ABAS.tk151 = { cod: 'TK151', rotulo: 'Painel de Atendimentos', href: 'tk151.html', fechavel: true };
/* a tela fica em _telas-ticket: marca e Início apontam para o protótipo em ../app */
ABAS.home.href = '../app/prototipo.html';

const main = montarShell('tk151', {
  modulos: MODULOS_TICKET, contexto: 'ticket',
  marca: { src: '../app/assets/img/marca-centi.png', alt: 'Centi' },
});
const tela = document.createElement('div');
tela.className = 'tela';
tela.innerHTML = '<div class="tk" id="tk"></div>';
main.appendChild(tela);
const RAIZ = document.getElementById('tk');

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
/* expediente do suporte: 08:00 às 17:30 (vale para as duas abas) */
const EXP_INI = 8 * 60, EXP_FIM = 17 * 60 + 30;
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
  ['carla.mendes', 'EQUIPE 02', 'online', .4], ['diego.prado', 'EQUIPE 02', 'ocupado', .1],
  ['elisa.moura', 'EQUIPE 03', 'ocupado', .5], ['felipe.rocha', 'EQUIPE 03', 'online', .25],
  ['gabriela.nunes', 'EQUIPE 04', 'ocupado', .35], ['hugo.leal', 'EQUIPE 04', 'indisponivel', .05],
  ['iara.campos', 'EQUIPE 05', 'ocupado', .45], ['joao.vidal', 'EQUIPE 05', 'online', .2],
  ['karina.lopes', 'EQUIPE 06', 'ocupado', .3], ['lucas.freire', 'EQUIPE 06', 'indisponivel', .1],
  ['marcos.brito', 'EQUIPE 03', 'ocupado', .6], ['nadia.souza', 'EQUIPE 02', 'online', .2],
].map(([u, eq, st, vf]) => ({ u, eq, st, vf }));
ANALISTAS.forEach((a, i) => { a.desde = AGORA_BASE - (6 + (i * 53) % 170); });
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
  ['PERGUNTA_IGNORADA_VICENTI', 'Pergunta ignorada pelo ViCenti', 'CON', 'leve', 'Na triagem, o ViCenti deixou uma pergunta sem resposta.'],
  ['DESCOBERTA', 'Descoberta', 'CON', 'positiva', 'O analista encontrou a causa real do problema.'],
  ['PASSO_A_PASSO', 'Passo a passo', 'CON', 'positiva', 'Orientação clara, com tela e caminho completos.'],
  ['BOA_CONDUCAO', 'Boa condução', 'CON', 'positiva', 'Conversa objetiva, cordial e com fechamento confirmado.'],
  ['RETORNO_PROATIVO', 'Retorno proativo', 'CON', 'positiva', 'O analista voltou ao cliente antes de ser cobrado.'],
  ['USAR_VICENTIFULL', 'Usar VicentiFULL', 'SUG', 'critica', 'O VicentiFULL tem base para este caso e não foi acionado.'],
  ['ATENDIMENTO_EVITAVEL', 'Atendimento evitável', 'SUG', 'atencao', 'O próprio ViCenti poderia ter resolvido sem escalar.'],
  ['RESPOSTA_EXISTE', 'Resposta já existia', 'SUG', 'atencao', 'Há artigo ou atendimento anterior com a solução.'],
  ['VICENTIFULL_USADO', 'VicentiFULL usado', 'SUG', 'info', 'O analista acionou o VicentiFULL na triagem.'],
  ['SEM_RESPOSTA_CLIENTE', 'Sem resposta do cliente', 'CLI', 'leve', 'O cliente parou de responder.'],
  ['MUDANCA_ASSUNTO', 'Mudança de assunto', 'CLI', 'leve', 'O cliente trouxe outro problema no meio da conversa.'],
  ['PROBLEMA_ERRADO', 'Problema errado', 'CLI', 'leve', 'O cliente descreveu um problema diferente do real.'],
  ['CLIENTE_TROUXE_CAUSA', 'Cliente trouxe a causa', 'CLI', 'positiva', 'O cliente já chegou com a causa identificada.'],
].map(([c, n, g, gr, d]) => ({ c, n, g, gr, d }));
const MK = Object.fromEntries(MARCAS.map(m => [m.c, m]));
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
      canal: pesado(['ViCenti', 'Telefone', 'E-mail', 'WhatsApp'], x => ({ ViCenti: 82, Telefone: 11, 'E-mail': 4, WhatsApp: 3 })[x]),
      vf, vfHora: vf ? ini + primeira + 1 + Math.round(rnd() * 6) : null,
      marcas,
      rodadas: 2 + Math.floor(rnd() * 9),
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
const FILTRO_VAZIO = () => ({ mod: [], cart: [], ana: [], ass: [], cli: [], comp: [], mk: [], grp: [], per: { ...PER_PADRAO } });
const guardado = lerEstado('tk151');
const E = {
  aba: guardado ? guardado.aba : 'indicadores',
  aberto: guardado ? guardado.aberto : false,
  F: guardado ? guardado.F : FILTRO_VAZIO(),
  drop: null, busca: '', menuAloc: null, stSel: 'online', info: new Set(), recolhidos: new Set(),
  geral: guardado && guardado.geral === false ? false : true,
  larg: (guardado && guardado.larg) || { e: 340, d: 390 },
};
/* atalhos de endereço para revisão: ?aba=atuacao&filtros=1 */
const URLP = new URLSearchParams(location.search);
if (URLP.get('aba')) E.aba = URLP.get('aba');
if (URLP.get('filtros')) E.aberto = URLP.get('filtros') === '1';
if (guardado && guardado.atuacoes) {
  guardado.atuacoes.forEach(([id, esp, an, st]) => { const a = TODOS.find(x => x.id === id); if (a) { a.especialista = esp; a.analista = an; a.status = st; } });
}
if (E.F.per && E.F.per.p === 'dia') E.F.per = { ...PER_PADRAO };
guardarEstadoAoSair('tk151', () => ({
  aba: E.aba, aberto: E.aberto, F: E.F, geral: E.geral, larg: E.larg,
  atuacoes: TODOS.filter(a => a.especialista || a.alocado).map(a => [a.id, a.especialista, a.analista, a.status]),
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
  if (k === 'ana')  return ANALISTAS.map(a => ({ v: a.u, t: a.u, sub: a.eq + ' · ' + ({ online: 'livre', ocupado: 'em atendimento', indisponivel: 'indisponível' })[a.st], q: cont(x => x.analista === a.u) }));
  if (k === 'ass')  return PROBLEMAS.map(p => ({ v: p.id, t: p.tit, sub: p.tela + ' · ' + p.area, q: cont(a => a.prob === p.id) }));
  if (k === 'cli')  return CLIENTES.slice().sort().map(c => ({ v: c, t: c, q: cont(a => a.cliente === c) }));
  if (k === 'comp') return COMPORTAMENTOS.map(([n, f]) => ({ v: n, t: n, q: cont(f) }));
  return [];
}
function rotuloValor(k, v) {
  if (k === 'ass') return v.startsWith('q:') ? 'contém “' + v.slice(2) + '”' : PROB[v].tit;
  if (k === 'mk') return MK[v].n;
  if (k === 'grp') return 'Todos de ' + GRUPOS.find(g => g.k === v).n;
  return v;
}
const qtdFiltros = () => CAMPOS.reduce((s, c) => s + E.F[c.k].length, 0) + E.F.mk.length + E.F.grp.length + (perAtivo() ? 1 : 0);

/* ================================= render ================================= */
/* A tela é montada uma vez; depois cada parte se atualiza no lugar. Recriar
   tudo a cada clique fazia o painel de filtros piscar (a animação de entrada
   rodava de novo), zerava a rolagem e puxava a tela para cima. */
let LA = [];   // lista filtrada atual

function montar() {
  RAIZ.innerHTML = `
    <div class="tk-cab">
      <div class="tk-titulo">
        <h1>Painel de Atendimentos</h1>
        <div class="tk-sub"><span class="ao-vivo">Ao vivo</span><span>· atualizado às <span id="relogio">${relogio()}</span></span></div>
      </div>
      <div class="esp"></div>
      <div class="tk-acoes">
        <div class="tk-abas" role="tablist">
          <button class="tk-aba" data-aba="indicadores" role="tab"><i class="fas fa-chart-pie"></i>Indicadores</button>
          <button class="tk-aba" data-aba="atuacao" role="tab"><i class="fas fa-hands-helping"></i>Atuação<span class="cont" hidden></span></button>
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
      </div>
      <div class="tk-marcas">
        <div class="tit"><i class="fas fa-robot vf"></i>Classificações do VicentiFULL <span style="font-weight:400;color:var(--tx3)">· clique para filtrar; o grupo marca todas as do grupo</span></div>
        ${GRUPOS.map(g => `<div class="grupo-m">
          <button class="g" data-grp="${g.k}" data-tip="Atendimentos com qualquer marcação de ${g.n}"><span>${g.n}</span><b></b></button>
          ${MARCAS.filter(m => m.g === g.k).map(m => `<button class="mk ${m.gr}" data-mk="${m.c}" data-tip="${esc(m.d)}"><span class="ponto ${m.gr}"></span>${esc(m.n)} <b></b></button>`).join('')}
        </div>`).join('')}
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
  const n = LA.filter(a => a.status === 'andamento' && !a.especialista && nivelUrg(a) === 'urg').length;
  const c = RAIZ.querySelector('.tk-aba .cont');
  c.hidden = !n; c.textContent = n; c.dataset.tip = n + ' atendimento(s) com alerta grave e sem especialista';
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
    v.textContent = vals.length === 0 ? c.ph : vals.length === 1 ? rotuloValor(c.k, vals[0]) : rotuloValor(c.k, vals[0]) + ' e mais ' + (vals.length - 1);
    v.classList.toggle('vazio', !vals.length);
    const n = f.querySelector('.n'); n.hidden = vals.length < 2; n.textContent = vals.length;
    syncPop(f, c.k);
  });
  const fp = RAIZ.querySelector('.fcampo[data-campo="per"]');
  fp.querySelector('.val').textContent = textoPeriodo();
  syncPop(fp, 'per');

  const base = filtrar(TODOS, 'mk');
  RAIZ.querySelectorAll('.tk-marcas [data-grp]').forEach(b => {
    const k = b.dataset.grp;
    b.querySelector('b').textContent = base.filter(a => a.marcas.some(m => MK[m].g === k)).length;
    b.classList.toggle('on', E.F.grp.includes(k));
  });
  RAIZ.querySelectorAll('.tk-marcas [data-mk]').forEach(b => {
    const k = b.dataset.mk; const q = base.filter(a => a.marcas.includes(k)).length;
    b.querySelector('b').textContent = q;
    b.classList.toggle('on', E.F.mk.includes(k));
    b.classList.toggle('zero', !q);
  });
}
/* o popover fica no lugar: abrir insere, fechar remove, o resto só troca a lista */
function syncPop(f, k) {
  f.querySelector('.sel').classList.toggle('on', E.drop === k);
  const pop = f.querySelector('.pop');
  if (E.drop !== k) { if (pop) pop.remove(); return; }
  if (!pop) {
    f.insertAdjacentHTML('beforeend', k === 'per' ? `<div class="pop periodo" data-pop>${periodoHTML()}</div>` : popHTML(k));
    const i = f.querySelector('.pop .busca input');
    if (i) i.focus({ preventScroll: true });   // sem preventScroll o foco rolava a tela para cima
    return;
  }
  if (k === 'per') { pop.innerHTML = periodoHTML(); return; }
  const inp = pop.querySelector('[data-busca]'); if (inp && inp.value !== E.busca) inp.value = E.busca;
  const lista = pop.querySelector('.lista'); const st = lista.scrollTop;
  lista.innerHTML = listaHTML(k); lista.scrollTop = st;
}

function popHTML(k) {
  return `<div class="pop" data-pop>
    <div class="busca"><i class="fas fa-search"></i><input type="text" placeholder="${k === 'ass' ? 'Pesquisar assunto (contendo…)' : 'Pesquisar'}" value="${esc(E.busca)}" data-busca="${k}"></div>
    ${k === 'ass' ? '<div class="dica">Digite e tecle Enter para filtrar por “contém”.</div>' : ''}
    <div class="lista">${listaHTML(k)}</div>
    <div class="rodape"><button data-limpar-campo="${k}">Limpar</button><button data-fechar-drop>Concluir</button></div>
  </div>`;
}
function listaHTML(k) {
  const q = sem(E.busca.trim());
  const ops = opcoes(k).filter(o => !q || sem(o.t + ' ' + (o.sub || '')).includes(q));
  let h = '';
  if (k === 'ass' && q) h += `<div class="op contem" data-op="q:${esc(E.busca.trim())}"><i class="fas fa-search"></i><span class="txt">Contendo “${esc(E.busca.trim())}”</span></div>`;
  h += ops.map(o => `<div class="op${E.F[k].includes(o.v) ? ' marcada' : ''}" data-op="${esc(o.v)}">
      <span class="ck"><i class="fas fa-check"></i></span>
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
      ${[8, 10, 12, 14, 16].map(h => `<span class="h" style="left:${x(h * 60)}%">${h}h</span>`).join('')}<span class="h" style="left:100%">17h30</span></div>`;
}

/* ------------------------- badges de filtros ativos ------------------------- */
function renderAtivos() { RAIZ.querySelector('#ativos').innerHTML = ativosHTML(LA); }
function ativosHTML(L) {
  const chips = [];
  CAMPOS.forEach(c => E.F[c.k].forEach(v => chips.push(`<span class="chip"><span class="k">${c.n}:</span>${esc(rotuloValor(c.k, v))}<button data-rm="${c.k}|${esc(v)}" title="Remover"><i class="fas fa-times"></i></button></span>`)));
  if (perAtivo()) chips.push(`<span class="chip"><span class="k">Período:</span>${esc(textoPeriodo())}<button data-rm="per|" title="Remover"><i class="fas fa-times"></i></button></span>`);
  E.F.grp.forEach(v => chips.push(`<span class="chip vf"><i class="fas fa-robot" style="color:var(--az)"></i>${esc(rotuloValor('grp', v))}<button data-rm="grp|${v}"><i class="fas fa-times"></i></button></span>`));
  E.F.mk.forEach(v => chips.push(`<span class="chip vf"><span class="ponto ${MK[v].gr}" style="width:7px;height:7px;border-radius:50%;display:inline-block"></span>${esc(MK[v].n)}<button data-rm="mk|${v}"><i class="fas fa-times"></i></button></span>`));
  const resumo = `<span class="resumo"><b>${L.length}</b> de ${TODOS.length} atendimentos do dia · ${esc(textoPeriodo())}</span>`;
  if (!chips.length) return `<div class="tk-ativos"><span class="rot">Visão global · todos os módulos</span><span class="esc"></span>${resumo}</div>`;
  return `<div class="tk-ativos"><span class="rot">Filtrando por</span>${chips.join('')}<button class="limpar" data-limpar>Limpar tudo</button><span class="esc"></span>${resumo}</div>`;
}

/* ------------------------------ corpo ------------------------------ */
/* troca o conteúdo mantendo a rolagem (da página e de cada coluna do kanban) */
function renderCorpo() {
  const rolo = RAIZ.querySelector('#rolo'); const corpo = RAIZ.querySelector('#corpo');
  RAIZ.querySelectorAll(':scope > .menu-aloc').forEach(m => m.remove());
  const kan = E.aba === 'atuacao';
  const mesma = corpo.dataset.vista === E.aba;
  const topo = mesma ? rolo.scrollTop : 0;
  const cols = mesma && kan ? [...corpo.querySelectorAll('.cards')].map(c => c.scrollTop) : [];
  rolo.classList.toggle('kanban-modo', kan);
  corpo.dataset.vista = E.aba;
  corpo.innerHTML = kan ? kanbanHTML(LA) : indicadoresHTML(LA);
  rolo.scrollTop = topo;
  corpo.querySelectorAll('.cards').forEach((c, i) => { if (cols[i]) c.scrollTop = cols[i]; });
  if (!kan) ligarLinha(LA);
  if (kan) posicionarMenuAloc();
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
  const esperaMedia = atendidos.length ? soma(atendidos, a => a.primeira) / atendidos.length : 0;
  const maiorFila = fila.length ? Math.max(...fila.map(a => agora() - a.ini)) : 0;
  const vf = L.filter(a => a.vf).length;
  const sugeridos = L.filter(a => a.marcas.includes('USAR_VICENTIFULL')).length;
  const ontemMesmaHora = Math.round(L.length * 1.09);
  const delta = L.length ? Math.round((L.length - ontemMesmaHora) * 100 / ontemMesmaHora) : 0;

  const kpi = (ic, cor, rot, val, det, extra) => `<div class="cartao kpi"><div class="k-tit">${rot}</div>
    <div class="k-corpo"><span class="ic ${cor}"><i class="fas ${ic}"></i></span><span class="val num">${val}</span>${extra || ''}</div>
    <div class="k-rod">${det}</div></div>`;

  return `
  <div class="kpis">
    ${kpi('fa-ticket-alt', '', 'Atendimentos no dia', L.length, `<span class="delta ${delta > 0 ? 'sobe' : 'desce'}"><i class="fas fa-arrow-${delta > 0 ? 'up' : 'down'}"></i>${Math.abs(delta)}%</span> vs. ontem até ${hhmm(agora())}`, sparkHTML(L))}
    ${kpi('fa-headset', 'az', 'Em andamento agora', andam.length, `${andam.filter(a => a.especialista).length} com especialista · ${L.filter(a => a.status === 'inativo').length} inativos`)}
    ${kpi('fa-hourglass-half', 've', 'Fila de espera', fila.length, fila.length ? `maior espera ${dur(maiorFila)}` : 'ninguém esperando')}
    ${kpi('fa-stopwatch', 'la', 'Espera até a 1ª resposta', esperaMedia.toFixed(1).replace('.', ',') + '<small>min</small>', `média de ${atendidos.length} atendimentos`)}
    ${kpi('fa-robot', 'vi', 'VicentiFULL acionado', vf + `<small>${pct(vf, atendidos.length)}%</small>`, `${sugeridos} vezes sugerido e não usado`)}
  </div>

  <div class="grade" style="margin-top:16px">
    <div class="cartao c8">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-chart-area"></i></span>Volume de atendimentos por hora</h3><span class="esp"></span>
        <div class="legenda"><span><i class="ln" style="background:#7FA21C"></i>Hoje</span><span><i class="ln" style="background:#3E7FD0"></i>Ontem</span><span style="color:#9EA393"><i class="ln tr"></i><span style="color:var(--tx2)">Anteontem</span></span></div></div>
      <div id="linha">${linhaSVG(L)}</div>
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-tachometer-alt"></i></span>Ritmo do dia</h3></div>
      <div class="gauges">
        ${gauge(pct(resolv.length, L.length), 'Resolução', `${resolv.length} de ${L.length} resolvidos`, '#7FA21C', 60)}
        ${gauge(pct(atendidos.filter(a => a.primeira <= 5).length, atendidos.length), '1ª resposta ≤ 5 min', 'meta: 80%', '#3E7FD0', 80)}
      </div>
      <div class="divisor"></div>
      <div class="mini-linhas">
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--v);font-size:8px;margin-right:6px"></i>Resolvidos sem especialista</span><b>${resolv.filter(a => !a.especialista).length}</b></div>
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--vi);font-size:8px;margin-right:6px"></i>Com atuação de especialista</span><b>${L.filter(a => a.especialista).length}</b></div>
        <div class="ml"><span><i class="fas fa-circle" style="color:var(--la);font-size:8px;margin-right:6px"></i>Clientes recorrentes no dia</span><b>${L.filter(a => a.recorrente).length}</b></div>
      </div>
    </div>

    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-layer-group"></i></span>Atendimentos por módulo</h3><span class="esp"></span><span class="nota">clique para filtrar</span></div>
      ${modulosHTML(L)}
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic az"><i class="fas fa-user-friends"></i></span>Analistas agora</h3></div>
      <div id="anaCorpo">${analistasHTML()}</div>
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic vi"><i class="fas fa-shapes"></i></span>Natureza do atendimento</h3></div>
      ${naturezaHTML(L)}
    </div>

    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic"><i class="fas fa-trophy"></i></span>Ranking de atendimentos do dia</h3></div>
      ${rankingHTML(L)}
    </div>
    <div class="cartao c6">
      <div class="cab-c"><h3><span class="ic az"><i class="fas fa-robot"></i></span>Quem mais aciona o VicentiFULL</h3></div>
      ${rankingVfHTML(L)}
    </div>

    <div class="cartao c8">
      <div class="cab-c"><h3><span class="ic la"><i class="fas fa-clone"></i></span>Mesmo problema, vários clientes</h3><span class="esp"></span><span class="nota">classificação do VicentiFULL · clique para ver os atendimentos</span></div>
      ${ondasHTML(L)}
    </div>
    <div class="cartao c4">
      <div class="cab-c"><h3><span class="ic ro"><i class="fas fa-building"></i></span>Clientes com mais chamados</h3></div>
      ${clientesHTML(L)}
    </div>

    <div class="cartao c12">
      <div class="cab-c"><h3><span class="ic az"><i class="fas fa-tags"></i></span>O que o VicentiFULL marcou hoje</h3><span class="esp"></span><span class="nota">clique numa marcação para filtrar as duas abas</span></div>
      ${marcasDiaHTML(L)}
    </div>
  </div>`;
}

/* linha: hoje, ontem e anteontem, por hora */
const HORAS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];   // 17h = 17:00 às 17:30
const ONTEM = [14, 17, 15, 11, 7, 11, 13, 11, 8, 4];
const ANTEONTEM = [11, 14, 15, 10, 6, 9, 11, 12, 7, 3];
function series(L) {
  const f = TODOS.length ? L.length / TODOS.length : 0;
  const hAgora = Math.floor(agora() / 60);
  const hoje = HORAS.map(h => h <= hAgora ? L.filter(a => Math.floor(a.ini / 60) === h).length : null);
  return [
    { n: 'Hoje', c: '#7FA21C', d: hoje },
    { n: 'Ontem', c: '#3E7FD0', d: ONTEM.map(v => Math.round(v * f)) },
    { n: 'Anteontem', c: '#9EA393', d: ANTEONTEM.map(v => Math.round(v * f)), tr: true },
  ];
}
const LW = 760, LH = 230, LP = { l: 34, r: 12, t: 12, b: 28 };
function linhaSVG(L) {
  const S = series(L);
  const max = Math.max(4, ...S.flatMap(s => s.d.filter(v => v != null)));
  const topo = Math.ceil(max / 4) * 4;
  const X = i => LP.l + i * (LW - LP.l - LP.r) / (HORAS.length - 1);
  const Y = v => LP.t + (1 - v / topo) * (LH - LP.t - LP.b);
  const caminho = d => { let p = ''; d.forEach((v, i) => { if (v == null) return; if (!p) { p = `M${X(i)},${Y(v)}`; return; } const x0 = X(i - 1), y0 = Y(d[i - 1]), x1 = X(i), y1 = Y(v), mx = (x0 + x1) / 2; p += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`; }); return p; };
  const grade = [0, .25, .5, .75, 1].map(k => `<line class="grade-l" x1="${LP.l}" x2="${LW - LP.r}" y1="${Y(topo * k)}" y2="${Y(topo * k)}"/><text class="eixo" x="${LP.l - 8}" y="${Y(topo * k) + 3.5}" text-anchor="end">${Math.round(topo * k)}</text>`).join('');
  const eixoX = HORAS.map((h, i) => `<text class="eixo" x="${X(i)}" y="${LH - 8}" text-anchor="middle">${String(h).padStart(2, '0')}h</text>`).join('');
  const hoje = S[0].d; const ult = hoje.reduce((k, v, i) => v != null ? i : k, 0);
  const area = caminho(hoje) + ` L${X(ult)},${Y(0)} L${X(0)},${Y(0)} Z`;
  return `<svg class="linha-svg" viewBox="0 0 ${LW} ${LH}" style="height:auto" role="img" aria-label="Volume de atendimentos por hora: hoje, ontem e anteontem">
    <defs><linearGradient id="gHoje" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9C95C" stop-opacity=".35"/><stop offset="1" stop-color="#A9C95C" stop-opacity="0"/></linearGradient></defs>
    ${grade}${eixoX}
    <path d="${area}" fill="url(#gHoje)"/>
    ${S.slice().reverse().map(s => `<path d="${caminho(s.d)}" fill="none" stroke="${s.c}" stroke-width="${s.n === 'Hoje' ? 2.5 : 2}" stroke-linecap="round" ${s.tr ? 'stroke-dasharray="4 4"' : ''}/>`).join('')}
    <circle cx="${X(ult)}" cy="${Y(hoje[ult])}" r="5" fill="#7FA21C" stroke="#fff" stroke-width="2"/>
    <text x="${X(ult) + 9}" y="${Y(hoje[ult]) - 8}" font-size="11.5" font-weight="700" fill="#2F3428">${hoje[ult]} agora</text>
    <g id="cruz" style="display:none"><line class="cruz" y1="${LP.t}" y2="${LH - LP.b}"/>${S.map((s, k) => `<circle r="4.5" fill="${s.c}" stroke="#fff" stroke-width="2" data-k="${k}"/>`).join('')}</g>
    <rect id="alvoLinha" x="${LP.l}" y="0" width="${LW - LP.l - LP.r}" height="${LH - LP.b}" fill="transparent"/>
  </svg>`;
}
function ligarLinha(L) {
  const svgEl = RAIZ.querySelector('.linha-svg'); if (!svgEl) return;
  const S = series(L); const alvo = svgEl.querySelector('#alvoLinha'); const cruz = svgEl.querySelector('#cruz');
  const max = Math.max(4, ...S.flatMap(s => s.d.filter(v => v != null))); const topo = Math.ceil(max / 4) * 4;
  const X = i => LP.l + i * (LW - LP.l - LP.r) / (HORAS.length - 1);
  const Y = v => LP.t + (1 - v / topo) * (LH - LP.t - LP.b);
  alvo.addEventListener('mousemove', ev => {
    const r = svgEl.getBoundingClientRect(); const x = (ev.clientX - r.left) * LW / r.width;
    const i = Math.max(0, Math.min(HORAS.length - 1, Math.round((x - LP.l) / ((LW - LP.l - LP.r) / (HORAS.length - 1)))));
    cruz.style.display = ''; cruz.querySelector('line').setAttribute('x1', X(i)); cruz.querySelector('line').setAttribute('x2', X(i));
    cruz.querySelectorAll('circle').forEach(c => { const v = S[+c.dataset.k].d[i]; c.style.display = v == null ? 'none' : ''; if (v != null) { c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(v)); } });
    dica(`<b>${String(HORAS[i]).padStart(2, '0')}h às ${HORAS[i] === 17 ? '17h30' : String(HORAS[i] + 1).padStart(2, '0') + 'h'}</b>` + S.map(s => `<div class="lt"><i style="background:${s.c}"></i>${s.n}: <b>${s.d[i] == null ? '—' : s.d[i]}</b></div>`).join(''), ev);
  });
  alvo.addEventListener('mouseleave', () => { cruz.style.display = 'none'; esconderDica(); });
}

/* velocímetro (meia-lua) com marca da meta */
function gauge(p, rot, det, cor, meta) {
  const cx = 100, cy = 98, r = 76;
  const pt = a => [cx + r * Math.cos(a * Math.PI / 180), cy - r * Math.sin(a * Math.PI / 180)];
  const arco = (a0, a1) => { const [x0, y0] = pt(a0), [x1, y1] = pt(a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };
  const fim = 180 - 180 * Math.min(100, p) / 100;
  const am = 180 - 180 * meta / 100; const [mx0, my0] = [cx + (r - 13) * Math.cos(am * Math.PI / 180), cy - (r - 13) * Math.sin(am * Math.PI / 180)]; const [mx1, my1] = [cx + (r + 13) * Math.cos(am * Math.PI / 180), cy - (r + 13) * Math.sin(am * Math.PI / 180)];
  return `<div class="gauge" data-tip="${esc(rot)}: <b>${p}%</b><br>${esc(det)} · meta ${meta}%">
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
    <span class="cod">${m}</span><span class="tr"><i style="width:${q * 100 / max}%;background:${['#7FA21C', '#94B53A', '#A9C95C', '#BCD67E', '#CDE19A'][Math.min(4, i)]}"></i></span><span class="q num">${q}</span></div>`).join('')}</div>`;
}

function rosca(itens, centroN, centroT) {
  const tot = soma(itens, x => x.v); const R = 58, C = 2 * Math.PI * R; let ac = 0;
  const segs = tot ? itens.filter(x => x.v).map(x => { const len = x.v / tot * C; const g = itens.filter(y => y.v).length > 1 ? 3 : 0; const s = `<circle cx="75" cy="75" r="${R}" fill="none" stroke="${x.c}" stroke-width="18" stroke-dasharray="${Math.max(0, len - g)} ${C}" stroke-dashoffset="${-ac}" transform="rotate(-90 75 75)" data-tip="<b>${esc(x.n)}</b>: ${x.v} (${pct(x.v, tot)}%)"/>`; ac += len; return s; }).join('') : '';
  return `<div class="rosca"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#F0F2EB" stroke-width="18"/>${segs}
    <text class="centro-n" x="75" y="80" text-anchor="middle">${centroN}</text><text class="centro-t" x="75" y="97" text-anchor="middle">${centroT}</text></svg>
    <div class="itens">${itens.map(x => `<div class="it${x.k ? ' clic' + (E.stSel === x.k ? ' escolhido' : '') : ''}"${x.k ? ` data-st="${x.k}"` : ''}${x.tip ? ` data-tip="${esc(x.tip)}"` : ''}><i class="qd" style="background:${x.c}"></i>${esc(x.n)}<span class="n num">${x.v}</span><span class="p">${pct(x.v, tot)}%</span></div>`).join('')}</div></div>`;
}
const ST_ANA = [{ k: 'online', n: 'Livre', c: '#8FBE2F' }, { k: 'ocupado', n: 'Em atendimento', c: '#E0812C' }, { k: 'indisponivel', n: 'Indisponível', c: '#C9CDBE' }];
function analistasVisiveis() {
  const F = E.F;
  return ANALISTAS.filter(a => (!F.cart.length || F.cart.includes(a.eq)) && (!F.ana.length || F.ana.includes(a.u)));
}
function analistasHTML() {
  const lista = analistasVisiveis();
  const c = st => lista.filter(a => a.st === st).length;
  return rosca(ST_ANA.map(s => ({ ...s, v: c(s.k) })), lista.length, 'ATIVOS') + `
    <div class="divisor"></div>
    <div class="ana-anim"><div class="ana-bloco">${listaAnaHTML()}</div></div>`;
}
/* nomes do status escolhido (a parte que troca com animação) */
function listaAnaHTML() {
  const sel = ST_ANA.find(s => s.k === E.stSel);
  const nomes = analistasVisiveis().filter(a => a.st === sel.k).sort((a, b) => a.desde - b.desde);
  const curso = u => TODOS.filter(x => x.analista === u && x.status === 'andamento').length;
  return `<div class="ana-cab"><i class="qd" style="background:${sel.c}"></i><b>${sel.n}</b><span>· ${nomes.length} analista${nomes.length === 1 ? '' : 's'}</span><span class="esp"></span><span class="nota">tempo no status</span></div>
    <div class="ana-lista">${nomes.length ? nomes.map(a => `<div class="ana-it">
      <span class="avatar p">${iniciais(a.u)}</span>
      <div class="ana-nm"><b>${a.u}</b><small>${a.eq}${sel.k === 'ocupado' ? ' · ' + curso(a.u) + ' em curso' : ''}</small></div>
      <span class="ana-t" data-tip="Neste status desde ${hhmm(a.desde)}"><i class="far fa-clock"></i>${dur(agora() - a.desde)}</span></div>`).join('')
      : '<div class="ana-vazio">Nenhum analista neste status.</div>'}</div>`;
}
/* troca de status: os nomes somem, a caixa muda de altura deslizando e os novos aparecem */
function trocarListaAna() {
  const anim = RAIZ.querySelector('#anaCorpo .ana-anim'); if (!anim) return;
  const bloco = anim.querySelector('.ana-bloco');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { bloco.innerHTML = listaAnaHTML(); return; }
  anim.style.height = anim.offsetHeight + 'px';
  bloco.classList.add('saindo');
  clearTimeout(anim._t);
  anim._t = setTimeout(() => {
    bloco.innerHTML = listaAnaHTML();
    anim.style.height = bloco.offsetHeight + 'px';
    bloco.classList.remove('saindo');
    anim._t = setTimeout(() => { anim.style.height = ''; }, 320);
  }, 160);
}
/* minigráfico ao lado do total: os últimos 30 dias; o clique abre o gráfico em barras */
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
    const bx = P.l + i * passo + 3, y = Y(x.v), cor = x.hoje ? '#7FA21C' : x.fds ? '#DCE7C0' : '#A9C95C';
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
      <div class="legenda" style="justify-content:flex-end;margin:4px 0 6px">
        <span><i class="qd" style="background:#A9C95C"></i>Dia útil</span><span><i class="qd" style="background:#DCE7C0"></i>Fim de semana</span>
        <span><i class="qd" style="background:#7FA21C"></i>Hoje (parcial)</span><span><i class="ln tr" style="color:#5C6A35"></i>Média dos dias úteis</span></div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Atendimentos por dia nos últimos 30 dias">
        ${grade}${barras}
        <line x1="${P.l}" x2="${W - P.r}" y1="${ym}" y2="${ym}" stroke="#5C6A35" stroke-width="1.5" stroke-dasharray="5 4" pointer-events="none"/>
        
      </svg>
    </div></div>`;
  document.body.appendChild(m);
  m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-fechar-modal]')) m.remove(); });
}
function naturezaHTML(L) {
  const c = k => L.filter(a => PROB[a.prob].classe === k).length;
  const canais = ['ViCenti', 'Telefone', 'E-mail', 'WhatsApp'].map(k => [k, L.filter(a => a.canal === k).length]);
  return rosca([
    { n: 'Investigar', v: c('Investigar'), c: '#3E7FD0', tip: '<b>Investigar</b><br>Algo não bate: é preciso olhar a base do cliente ou o código.' },
    { n: 'Orientar', v: c('Orientar'), c: '#7FA21C', tip: '<b>Orientar</b><br>O cliente quer saber como fazer ou onde fica.' },
    { n: 'Serviço', v: c('Serviço'), c: '#8A63C9', tip: '<b>Serviço</b><br>Pedido para a Centi executar algo pelo cliente.' }], L.length, 'NO DIA')
    + `<div class="divisor"></div><div class="mini-linhas">${canais.map(([k, v]) => `<div class="ml"><span>Entrada por ${k}</span><b class="num">${v} <span style="color:var(--tx3);font-weight:400">· ${pct(v, L.length)}%</span></b></div>`).join('')}</div>`;
}

function porAnalista(L) {
  const m = {};
  L.filter(a => a.analista).forEach(a => { const x = m[a.analista] = m[a.analista] || { u: a.analista, n: 0, res: 0, durs: [], vf: 0, sug: 0, pos: 0 }; x.n++; if (a.status === 'resolvido') { x.res++; x.durs.push(a.fim - a.ini); } if (a.vf) x.vf++; if (a.marcas.includes('USAR_VICENTIFULL')) x.sug++; x.pos += a.marcas.filter(k => MK[k].gr === 'positiva').length; });
  return Object.values(m);
}
function rankingHTML(L) {
  const R = porAnalista(L).sort((a, b) => b.n - a.n || b.res - a.res).slice(0, 8);
  if (!R.length) return vazio('Sem atendimentos para ranquear.');
  const max = R[0].n;
  return `<table class="rank"><thead><tr><th style="width:38px">#</th><th>Especialista</th><th class="d">Atendimentos</th><th class="d">Resolvidos</th><th class="d">Tempo médio</th><th class="d">Destaque</th></tr></thead><tbody>
  ${R.map((r, i) => `<tr data-filtra="ana|${r.u}" style="cursor:pointer"><td><span class="pos p${i + 1}">${i + 1}</span></td>
    <td><div class="pessoa"><span class="avatar p">${iniciais(r.u)}</span><div><div class="nm">${r.u}</div><div class="eq">${ANA[r.u].eq}</div></div></div></td>
    <td class="d"><div class="inline-bar"><span class="tr"><i style="width:${r.n * 100 / max}%;background:#A9C95C"></i></span><b class="num">${r.n}</b></div></td>
    <td class="d num">${r.res}</td><td class="d num">${r.durs.length ? dur(soma(r.durs, x => x) / r.durs.length) : '—'}</td>
    <td class="d">${r.pos >= 2 ? `<span class="selo v"><i class="fas fa-thumbs-up"></i>${r.pos} boas práticas</span>` : '<span style="color:var(--tx3)">—</span>'}</td></tr>`).join('')}
  </tbody></table>`;
}
function rankingVfHTML(L) {
  const R = porAnalista(L).sort((a, b) => b.vf - a.vf || (b.vf / b.n) - (a.vf / a.n)).slice(0, 8);
  if (!R.length) return vazio('Sem atendimentos para ranquear.');
  const max = Math.max(1, R[0].vf);
  return `<table class="rank"><thead><tr><th style="width:38px">#</th><th>Especialista</th><th class="d">Acionamentos</th><th class="d">% dos atend.</th><th class="d">Sugerido, não usado</th></tr></thead><tbody>
  ${R.map((r, i) => `<tr data-filtra="ana|${r.u}" style="cursor:pointer"><td><span class="pos p${i + 1}">${i + 1}</span></td>
    <td><div class="pessoa"><span class="avatar p" style="background:var(--az-s);color:var(--az)">${iniciais(r.u)}</span><div><div class="nm">${r.u}</div><div class="eq">${ANA[r.u].eq}</div></div></div></td>
    <td class="d"><div class="inline-bar"><span class="tr"><i style="width:${r.vf * 100 / max}%;background:#7FA8E0"></i></span><b class="num">${r.vf}</b></div></td>
    <td class="d num">${pct(r.vf, r.n)}%</td>
    <td class="d">${r.sug ? `<span class="selo la" data-tip="O VicentiFULL tinha base para resolver e não foi acionado"><i class="fas fa-magic"></i>${r.sug}</span>` : '<span class="selo v"><i class="fas fa-check"></i>0</span>'}</td></tr>`).join('')}
  </tbody></table>`;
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
        ${o.clis.length >= 4 ? '<span class="selo la"><i class="fas fa-water"></i>onda do dia</span>' : ''}</div></div>
      <div class="clis">${o.clis.slice(0, 4).map(c => `<span>${c}</span>`).join('')}${o.clis.length > 4 ? `<span>+${o.clis.length - 4}</span>` : ''}</div>
    </div>`; }).join('')}</div>`;
}
function clientesHTML(L) {
  const g = {};
  L.forEach(a => { const x = g[a.cliente] = g[a.cliente] || { c: a.cliente, n: 0, mods: new Set() }; x.n++; x.mods.add(a.mod); });
  const R = Object.values(g).sort((a, b) => b.n - a.n).slice(0, 8);
  if (!R.length) return vazio('Sem clientes com estes filtros.');
  return `<table class="rank"><tbody>${R.map((r, i) => `<tr data-filtra="cli|${r.c}" style="cursor:pointer"><td style="width:38px"><span class="pos p${i + 1}">${i + 1}</span></td>
    <td><b style="font-weight:600">${r.c}</b><div style="display:flex;gap:4px;margin-top:3px">${[...r.mods].map(m => `<span class="tag-mod">${m}</span>`).join('')}</div></td>
    <td class="d"><b class="num" style="font-size:15px">${r.n}</b></td></tr>`).join('')}</tbody></table>`;
}
function marcasDiaHTML(L) {
  const COR = { critica: '#E08A7C', atencao: '#EDB27A', leve: '#C9CDBE', positiva: '#A9C95C', info: '#7FA8E0' };
  return `<div class="mk-grupos">${GRUPOS.map(g => {
    const ms = MARCAS.filter(m => m.g === g.k).map(m => [m, L.filter(a => a.marcas.includes(m.c)).length]).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...ms.map(x => x[1]));
    return `<div><h4>${g.n}<span>${soma(ms, x => x[1])}</span></h4>${ms.map(([m, q]) => `<div class="linha-mk" data-filtra="mk|${m.c}" data-tip="${esc(m.d)}"><span>${esc(m.n)}</span><span class="tr"><i style="width:${q * 100 / max}%;background:${COR[m.gr]}"></i></span><b class="num">${q}</b></div>`).join('')}</div>`;
  }).join('')}</div>`;
}
const vazio = t => `<div style="padding:26px 10px;text-align:center;color:var(--tx3)"><i class="fas fa-inbox" style="font-size:20px;display:block;margin-bottom:8px;opacity:.6"></i>${t}</div>`;

/* ============================ ABA 2 · ATUAÇÃO ============================ */
/* o que é cada etapa: aparece ao clicar no "i" da barra de título */
const ETAPAS = {
  fila: { t: 'Fila de espera', ic: 'fa-hourglass-half', vz: 'Ninguém na fila agora.',
    info: 'Atendimentos que o ViCenti já triou e escalou e que esperam um analista assumir. Ficam por ordem de chegada, e o tempo muda de cor quando a espera passa de 7 e de 15 minutos. Use Alocar para entregar o caso a um analista, de preferência da carteira do cliente.' },
  inativos: { t: 'Inativos', ic: 'fa-pause-circle', vz: 'Nenhum atendimento parado.',
    info: 'Atendimentos que já têm analista, mas estão sem nenhuma mensagem há mais de 40 minutos. Pode ser o cliente que deixou de responder ou o analista que não voltou à conversa. Vale conferir e, se for o caso, ATUAR para destravar.' },
  andamento: { t: 'Em andamento', ic: 'fa-comments', vz: 'Nenhum atendimento em andamento.',
    info: 'Conversas ativas entre analista e cliente. A ordem segue a urgência calculada pelo VicentiFULL, que soma as marcações graves, o ânimo do cliente e o tempo. Os primeiros cards de cada carteira são os que mais pedem um especialista; ATUAR coloca você junto com o analista.' },
  especialista: { t: 'Atuação especialista', ic: 'fa-hands-helping', vz: 'Clique em <b>ATUAR</b> num atendimento para entrar junto com o analista.',
    info: 'Atendimentos em que um especialista entrou junto com o analista. O card mostra quem está atuando e com quem. A conversa interna serve para orientar o analista sem o cliente ver, e Encerrar atuação devolve o caso para Em andamento.' },
  resolvidos: { t: 'Resolvidos', ic: 'fa-check-circle', vz: 'Nenhum atendimento resolvido.',
    info: 'Atendimentos encerrados hoje, do mais recente para o mais antigo, com o tempo total e a principal marcação do VicentiFULL. Serve para revisar a condução dos casos e reconhecer as boas práticas da equipe.' },
};

function kanbanHTML(L) {
  const t = agora();
  const fila = L.filter(a => a.status === 'fila').sort((a, b) => a.ini - b.ini);
  const inat = L.filter(a => a.status === 'inativo').sort((a, b) => a.ult - b.ult);
  const andam = L.filter(a => a.status === 'andamento' && !a.especialista).sort((a, b) => urg(b) - urg(a) || a.ini - b.ini);
  const esp = L.filter(a => a.status === 'andamento' && a.especialista).sort((a, b) => (b.especialista === EU) - (a.especialista === EU) || urg(b) - urg(a));
  const res = L.filter(a => a.status === 'resolvido').sort((a, b) => b.fim - a.fim);
  return `<div class="kanban">
    <div class="col">${caixaHTML('fila', fila, a => cardHTML(a, 'fila', t))}${caixaHTML('inativos', inat, a => cardComp(a, 'inativo', t))}</div>
    <div class="col">${caixaHTML('andamento', andam, a => cardHTML(a, 'andamento', t))}</div>
    <div class="col">${caixaHTML('especialista', esp, a => cardHTML(a, 'esp', t))}</div>
    <div class="col">${caixaHTML('resolvidos', res, a => cardComp(a, 'resolvido', t))}</div>
  </div>`;
}
/* caixa da etapa: barra de título forte, explicação recolhível e cards agrupados por carteira
   (a ordem de cada etapa se mantém dentro do grupo) */
function caixaHTML(k, lista, fn) {
  const e = ETAPAS[k]; const info = E.info.has(k);
  const grupos = {};
  lista.forEach(a => { (grupos[a.carteira] = grupos[a.carteira] || []).push(a); });
  const corpo = lista.length ? Object.keys(grupos).sort().map(c => {
    const id = k + '|' + c; const rec = E.recolhidos.has(id);
    return `<div class="grupo-k${rec ? ' recolhido' : ' pronto'}" data-grupo="${id}">
      <button class="cab-g" data-grupo-bt="${id}" title="${rec ? 'Expandir' : 'Recolher'} ${c}"><i class="fas fa-layer-group lay"></i><span class="nm">${c}</span><span class="linha-g"></span><span class="n-g num">${grupos[c].length}</span><i class="fas fa-chevron-down chev"></i></button>
      <div class="corpo-g"><div class="lista-g">${grupos[c].map(fn).join('')}</div></div>
    </div>`;
  }).join('') : `<div class="vazio">${e.vz}</div>`;
  return `<div class="caixa ${k}">
    <div class="cab-k"><span class="ic"><i class="fas ${e.ic}"></i></span><h3>${e.t}</h3><span class="esp"></span>
      <button class="bt-info${info ? ' on' : ''}" data-info="${k}" title="${info ? 'Fechar explicação' : 'O que é esta etapa'}" aria-expanded="${info}"><i class="fas ${info ? 'fa-times' : 'fa-info'}"></i></button>
      <span class="n num">${lista.length}</span></div>
    <div class="info-k${info ? ' aberto' : ''}"><div><p>${e.info}</p></div></div>
    <div class="cards">${corpo}</div></div>`;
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

function cardHTML(a, tipo, t) {
  const p = PROB[a.prob]; const nv = nivelUrg(a);
  let tempo;
  if (tipo === 'fila') { const w = t - a.ini; tempo = `<span class="tempo ${w > 15 ? 'alto' : w > 7 ? 'medio' : ''}" data-tip="Esperando desde ${hhmm(a.ini)}"><i class="fas fa-hourglass-half"></i>${dur(w)}</span>`; }
  else tempo = `<span class="tempo" data-tip="Início às ${hhmm(a.ini)} · ${a.rodadas} rodadas de conversa"><i class="far fa-clock"></i>${dur(t - a.ini)}</span>`;
  const alta = nv === 'urg' ? '<span class="selo ve" style="padding:1px 7px">Alta</span>' : '';
  const dupla = tipo === 'esp' ? `<div class="dupla"><i class="fas fa-hands-helping"></i>
      <span><b>${a.especialista}</b>${a.especialista === EU ? '<span class="voce">você</span>' : ''} atuando com <b>${a.analista}</b></span></div>` : '';
  let acoes;
  if (tipo === 'fila') acoes = `<button class="bt-card" data-alocar="${a.id}"><i class="fas fa-user-plus"></i>Alocar</button>`;
  else if (tipo === 'andamento') acoes = `<button class="bt-card ic-so" data-chat="${a.id}" data-tip="Conversa interna com ${a.analista}"><i class="fas fa-comment-dots"></i></button><button class="bt-card atuar" data-atuar="${a.id}"><i class="fas fa-hands-helping"></i>ATUAR</button>`;
  else acoes = `<button class="bt-card ic-so" data-chat="${a.id}" data-tip="Conversa interna com ${a.analista}"><i class="fas fa-comment-dots"></i></button>${a.especialista === EU ? `<button class="bt-card sair" data-sair="${a.id}"><i class="fas fa-sign-out-alt"></i>Encerrar atuação</button>` : ''}`;
  const quem = a.analista ? `<span class="avatar p">${iniciais(a.analista)}</span><span class="quem">${a.analista}</span>` : `<span class="quem"><i class="fas fa-users" style="color:var(--tx3);margin-right:5px"></i>${a.carteira}</span>`;
  return `<div class="card ${nv}${E.chegou === a.id ? ' chegou' : ''}" data-card="${a.id}">
    ${dupla}
    <div class="l1">${tags(a)}${alta}${tempo}</div>
    <div class="tit">${esc(p.tit)}</div>
    <div class="cli"><i class="fas fa-building" style="color:var(--tx3);font-size:11px"></i>${a.cliente} · ${a.contato}${humorHTML(a)}</div>
    ${(() => { const s = sinaisHTML(a); return s ? `<div class="sinais">${s}</div>` : ''; })()}
    <div class="rod">${tipo === 'esp' ? '' : quem}<span class="esp"></span>${acoes}</div>
    ${E.menuAloc === a.id ? menuAlocHTML(a) : ''}
  </div>`;
}
function cardComp(a, tipo, t) {
  const p = PROB[a.prob];
  const tempo = tipo === 'inativo'
    ? `<span class="tempo medio" data-tip="Última mensagem às ${hhmm(a.ult)}"><i class="fas fa-pause"></i>parado há ${dur(t - a.ult)}</span>`
    : `<span class="tempo" data-tip="Resolvido às ${hhmm(a.fim)}"><i class="fas fa-check-circle" style="color:var(--v)"></i>${hhmm(a.fim)} · ${dur(a.fim - a.ini)}</span>`;
  const s = sinaisHTML(a, 1);
  return `<div class="card comp" data-card="${a.id}">
    <div class="l1">${tags(a)}${tempo}</div>
    <div class="tit">${esc(p.tit)}</div>
    <div class="cli">${a.cliente} · ${a.contato}${humorHTML(a)}</div>
    <div class="rod"><span class="avatar p">${iniciais(a.analista)}</span><span class="quem">${a.analista}</span><span class="esp"></span>${s}
      ${tipo === 'inativo' ? `<button class="bt-card atuar" data-atuar="${a.id}" style="height:26px;padding:0 10px">ATUAR</button>` : ''}</div>
  </div>`;
}
function menuAlocHTML(a) {
  const carga = u => TODOS.filter(x => x.analista === u && x.status === 'andamento').length;
  const lista = ANALISTAS.filter(x => x.st !== 'indisponivel').sort((x, y) => (y.eq === a.carteira) - (x.eq === a.carteira) || carga(x.u) - carga(y.u));
  return `<div class="menu-aloc" data-pop><div class="t">Alocar para · ${a.carteira} primeiro</div>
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
const ESPERA = { tri: 'triagem do ViCenti', conv: 'conversa andando', agcli: 'esperando o cliente', esp15: 'cliente esperando 15–30 min', esp30: 'cliente esperando mais de 30 min' };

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
  msg(a.ini, 'c', pick2(r, ['Boa tarde, preciso de ajuda', 'Oi, bom dia', 'Olá, estou com um problema no sistema']));
  msg(a.ini, 'v', `Oi! Sou o Vicenti, agente de IA da Centi. Faço umas perguntas rápidas pra entender seu caso e já te conecto com o analista certo, sem você precisar repetir tudo depois. O que você precisa fazer e em qual tela?`);
  msg(a.ini + .5, 'c', `${p.tit}. É na ${p.tela}.`);
  msg(a.ini + 1, 'v', `Entendi. Já separei o contexto da ${p.tela} e vou te conectar com a ${a.carteira}.`);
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
  const perfil = `<div class="pf-quem"><span class="pf-av">${a.contato.charAt(0)}</span><div><b>${a.contato}</b><small>contato de <b>${a.cliente}</b></small></div></div>
    <div class="pf-chips"><span><i class="fas fa-building"></i>${a.cliente}</span><span><i class="fas fa-layer-group"></i>${a.carteira}</span>
      <span>${humorHTML(a)}${HUMOR[a.humor].t}</span><span><i class="fas fa-comment"></i>${a.canal}</span></div>
    <div class="pf-lidar"><b>Como lidar:</b> ${esc(dica)}<br><span class="atn"><b>Atenção:</b> ${esc(P.atencao)}</span></div>
    ${grupo('Como atender', 'IA, pelas mensagens', 'ia', P.ia)}${grupo('Uso do sistema', 'dados · 30 dias', 'dado', P.uso)}${grupo('No suporte', 'dados · 90 dias', 'dado', P.sup)}`;

  /* ---- conversa ---- */
  const quem = m => m.q === 'c' ? a.contato : m.q === 'v' ? 'ViCenti' : a.analista;
  const conversa = C.map(m => m.q === 'sis'
      ? `<div class="msg sis${m.tk ? ' tkab' : ''}${m.vf ? ' vf' : ''}${m.esp ? ' esp' : ''}" data-txt="${esc(m.txt.toLowerCase())}"><span class="hora">${hhmm(m.t)}</span><span class="pino"><i class="fas ${m.ic}"></i></span><span class="txt">${esc(m.txt)}</span></div>`
      : m.q === 'mk'
      ? `<div class="msg nt" data-txt="${esc((MK[m.mk].n + ' ' + m.txt).toLowerCase())}"><span class="hora"></span><span class="pino"></span><div class="nota ${MK[m.mk].gr}"><span class="sinal ${MK[m.mk].gr}">${esc(MK[m.mk].n)}</span><span>${hhmm(m.t)} · ${esc(m.txt)}</span></div></div>`
      : `<div class="msg ${m.q}" data-txt="${esc(m.txt.toLowerCase())}"><span class="hora">${hhmm(m.t)}<small>${quem(m)}</small></span><span class="pino"></span><div class="balao">${esc(m.txt)}</div></div>`).join('');

  /* ---- resumo do atendimento ---- */
  const feito = a.status === 'fila' ? 'Ainda sem analista: o ViCenti coletou o contexto e a tela.' : a.status === 'resolvido' ? `${a.analista} indicou o caminho na ${p.tela} e acompanhou até o cliente confirmar.` : `${a.analista} está reproduzindo o cenário na ${p.tela} com o cliente.`;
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
    ${ants.map(x => `<div class="rs-ant"><b>${x.prot}</b> ${x.dia} · ${x.an}<small>${esc(p.area.toUpperCase())}</small></div>`).join('')}
    <div class="rs-marcas" id="det-marcas">${marcasJulgHTML(a)}</div>`;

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
      <div class="tt"><h2><span class="num">${a.prot}</span> · TK <span class="num">${a.tk}</span></h2><small>Detalhamento do atendimento</small></div>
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
      ${a.analista ? `<button class="bt-d" data-d-chat><i class="fas fa-comment-dots"></i>Conversa interna com ${a.analista}</button>` : ''}
      ${botaoPri}</footer>
  </div>`;
  document.body.appendChild(m);
  const conv = m.querySelector('.conversa-d'); conv.scrollTop = conv.scrollHeight;
  ligarDivisores(m);
  arrumarMarcos(m);

  const fechar = () => m.remove();
  m.addEventListener('click', ev => {
    const q = s => ev.target.closest(s);
    if (ev.target === m || q('[data-fechar-modal]')) return fechar();
    if (q('[data-geral]')) { E.geral = !E.geral; m.querySelector('.det-geral').classList.toggle('fechado', !E.geral); return; }
    if (q('[data-d-atuar]')) { atuar(a.id); return abrirModal(a.id); }
    if (q('[data-d-sair]')) { sair(a.id); return abrirModal(a.id); }
    if (q('[data-d-chat]')) return chat(a.id);
    if (q('[data-d-alocar]')) { fechar(); E.aba = 'atuacao'; E.menuAloc = a.id; render(); return; }
    let el;
    if ((el = q('[data-julgar]'))) { const [k, v] = el.dataset.julgar.split('|'); const J = JULG[a.id] = JULG[a.id] || {}; J[k] = J[k] === +v ? 0 : +v; m.querySelector('#det-marcas').innerHTML = marcasJulgHTML(a); return; }
    if (q('[data-julgar-todas]')) { const J = JULG[a.id] = JULG[a.id] || {}; a.marcas.forEach(k => { J[k] = 1; }); m.querySelector('#det-marcas').innerHTML = marcasJulgHTML(a); }
  });
  m.querySelector('[data-busca-c]').addEventListener('input', ev => {
    const t = ev.target.value.trim().toLowerCase(); let n = 0, prim = null;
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
  a.especialista = EU; a.status = 'andamento'; a.ult = agora();
  E.chegou = id; render(); E.chegou = null;
  aviso(`Você está atuando com <b>${a.analista}</b> · ${a.cliente}`);
}
function sair(id) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  a.especialista = null; render(); aviso('Atuação encerrada: o atendimento voltou para Em andamento.');
}
function chat(id) { const a = TODOS.find(x => x.id === id); aviso(`Abrindo a conversa interna com <b>${a.analista}</b>…`, 'fa-comment-dots'); }
function alocar(id, u) {
  const a = TODOS.find(x => x.id === id); if (!a) return;
  a.analista = u; a.carteira = ANA[u].eq; a.status = 'andamento'; a.primeira = Math.round(agora() - a.ini); a.ult = agora(); a.alocado = true;
  E.menuAloc = null; E.chegou = id; render(); E.chegou = null;
  aviso(`Atendimento alocado para <b>${u}</b>`);
}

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
  if ((el = q('[data-info]'))) {
    const k = el.dataset.info; const abrir = !E.info.has(k);
    if (abrir) E.info.add(k); else E.info.delete(k);
    el.classList.toggle('on', abrir); el.setAttribute('aria-expanded', abrir);
    el.querySelector('i').className = 'fas ' + (abrir ? 'fa-times' : 'fa-info'); el.title = abrir ? 'Fechar explicação' : 'O que é esta etapa';
    el.closest('.caixa').querySelector('.info-k').classList.toggle('aberto', abrir);
    return;
  }
  if ((el = q('[data-grupo-bt]'))) {
    const id = el.dataset.grupoBt; const g = el.closest('.grupo-k'); const rec = !E.recolhidos.has(id);
    if (rec) E.recolhidos.add(id); else E.recolhidos.delete(id);
    g.classList.remove('pronto'); g.classList.toggle('recolhido', rec);
    el.title = (rec ? 'Expandir ' : 'Recolher ') + id.split('|')[1];
    clearTimeout(g._t); if (!rec) g._t = setTimeout(() => g.classList.add('pronto'), 260);
    return;
  }
  if ((el = q('[data-st]'))) {
    if (E.stSel === el.dataset.st) return;
    E.stSel = el.dataset.st;
    RAIZ.querySelectorAll('#anaCorpo [data-st]').forEach(x => x.classList.toggle('escolhido', x.dataset.st === E.stSel));
    trocarListaAna(); return;
  }

  // dentro de um popover: tratar e não fechar
  if ((el = q('.op[data-op]'))) { alternar(E.drop, el.dataset.op); if (el.dataset.op.startsWith('q:')) E.busca = ''; render(); return; }
  if ((el = q('[data-limpar-campo]'))) { E.F[el.dataset.limparCampo] = []; E.busca = ''; render(); return; }
  if (q('[data-fechar-drop]')) { E.drop = null; E.busca = ''; renderFiltros(); return; }
  if ((el = q('[data-per]'))) { const k = el.dataset.per; E.F.per = { p: k, de: k === 'tarde' ? 720 : EXP_INI, ate: k === 'manha' ? 720 : EXP_FIM }; render(); return; }
  if ((el = q('[data-para]'))) { const [id, u] = el.dataset.para.split('|'); alocar(id, u); return; }
  if (q('[data-pop]')) return;

  if ((el = q('[data-drop]'))) { const k = el.dataset.drop; E.drop = E.drop === k ? null : k; E.busca = ''; renderFiltros(); return; }
  if ((el = q('[data-mk]'))) { alternar('mk', el.dataset.mk); render(); return; }
  if ((el = q('[data-grp]'))) { alternar('grp', el.dataset.grp); render(); return; }
  if ((el = q('[data-rm]'))) { const [k, v] = el.dataset.rm.split('|'); if (k === 'per') E.F.per = { ...PER_PADRAO }; else E.F[k] = E.F[k].filter(x => x !== v); render(); return; }
  if (q('[data-limpar]')) { E.F = FILTRO_VAZIO(); render(); return; }
  if ((el = q('[data-filtra]'))) { const [k, v] = el.dataset.filtra.split('|'); alternar(k, v); render(); aviso('Filtro aplicado nas duas abas: <b>' + esc(rotuloValor(k, v)) + '</b>', 'fa-filter'); return; }

  if ((el = q('[data-atuar]'))) { atuar(el.dataset.atuar); return; }
  if ((el = q('[data-sair]'))) { sair(el.dataset.sair); return; }
  if ((el = q('[data-chat]'))) { chat(el.dataset.chat); return; }
  if ((el = q('[data-alocar]'))) { E.menuAloc = E.menuAloc === el.dataset.alocar ? null : el.dataset.alocar; render(); return; }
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
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const m = document.querySelector('.tk-modal'); if (m) m.remove(); } });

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
setInterval(() => { if (!E.menuAloc) { LA = filtrar(TODOS); renderCab(); renderAtivos(); renderCorpo(); } }, 30000);

/* o menu do Alocar flutua fixo: se a coluna rolar ou a janela mudar de tamanho, ele fecha */
const fecharMenuAloc = ev => {
  if (!E.menuAloc || (ev && ev.target.closest && ev.target.closest('.menu-aloc'))) return;
  E.menuAloc = null; RAIZ.querySelectorAll(':scope > .menu-aloc').forEach(m => m.remove());
};
RAIZ.addEventListener('scroll', fecharMenuAloc, true);
window.addEventListener('resize', () => fecharMenuAloc());

montar();
render();
})();
