/* ==========================================================================
   Telas do menu Ticket (TK150, TK151): o shell (menu, abas) e a chave do modo escuro,
   iguais nas duas telas. Cada tela chama montarTelaTicket('tk150' | 'tk151') e recebe
   o elemento .tk onde se desenha.
   ========================================================================== */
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
      { nome: 'TK150 Tela Atendimento', ico: 'balao', href: 'tk150.html', paginas: ['tk150.html'] },
      { nome: 'TK151 Painel Atendimentos', ico: 'pizza', href: 'tk151.html', paginas: ['tk151.html'] },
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
ABAS.tk150 = { cod: 'TK150', rotulo: 'Tela Atendimento', href: 'tk150.html', fechavel: true };
ABAS.tk151 = { cod: 'TK151', rotulo: 'Painel de Atendimentos', href: 'tk151.html', fechavel: true };
/* a tela fica em _telas-ticket: marca e Início apontam para o protótipo em ../app */
ABAS.home.href = '../app/prototipo.html';

function montarTelaTicket(atual) {
const main = montarShell(atual, {
  modulos: MODULOS_TICKET, contexto: 'ticket',
  marca: { src: '../app/assets/img/marca-centi.png', alt: 'Centi' },
});
const tela = document.createElement('div');
tela.className = 'tela';
tela.innerHTML = '<div class="tk" id="tk"></div>';
main.appendChild(tela);
ligarChaveTema();
return document.getElementById('tk');
}

/* chave do modo escuro: o ícone "Alternar exibição" da barra de abas liga e desliga o tema escuro.
   Por enquanto o escuro vale só para as telas do menu Ticket: a escolha fica numa chave própria
   (centi:tema-ticket), sem mexer no tema das Preferências, que vale para as outras telas */
const CHAVE_TEMA_TICKET = 'centi:tema-ticket';
const ICO_CHAVE = {
  off: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="8" cy="12" r="3" fill="currentColor"/>',
  // ligado: a pílula cheia com o furo da bolinha à direita (evenodd, sem cores escritas, que o tema trocaria)
  on: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M7 7h10a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10zM13 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0z"/>',
};
function temaTicket() { try { return localStorage.getItem(CHAVE_TEMA_TICKET); } catch { return null; } }
function ligarChaveTema() {
  const bt = document.querySelector('.doctabs-controles button[title="Alternar exibição"]');
  if (!bt || typeof aplicarAparencia !== 'function') return;
  const fonte = () => (typeof lerPrefs === 'function' ? lerPrefs().fonte : 0);
  // a versão anterior gravava o escuro nas Preferências (e escurecia as outras telas): passa para a chave do Ticket, uma vez
  try {
    if (!localStorage.getItem('centi:tema-ticket-migrado')) {
      const p = lerPrefs();
      if (p.tema === 'escuro' && temaTicket() == null) { localStorage.setItem(CHAVE_TEMA_TICKET, 'escuro'); p.tema = 'claro'; gravarPrefs(p); }
      localStorage.setItem('centi:tema-ticket-migrado', '1');
    }
  } catch {}
  // o shell já aplicou o tema das Preferências; nas telas do Ticket vale o tema do Ticket
  aplicarAparencia(temaTicket() === 'escuro' ? 'escuro' : 'claro', fonte());
  const escuro = () => document.documentElement.dataset.tema === 'escuro';
  const pinta = () => {
    const e = escuro();
    bt.title = e ? 'Voltar para o modo claro' : 'Ativar o modo escuro';
    bt.setAttribute('aria-pressed', String(e));
    bt.classList.toggle('chave-on', e);
    bt.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO_CHAVE[e ? 'on' : 'off']}</svg>`;
  };
  bt.addEventListener('click', () => {
    const novo = escuro() ? 'claro' : 'escuro';
    try { localStorage.setItem(CHAVE_TEMA_TICKET, novo); } catch {}
    document.documentElement.classList.add('trocando-tema');
    aplicarAparencia(novo, fonte());
    pinta();
    setTimeout(() => document.documentElement.classList.remove('trocando-tema'), 350);
  });
  pinta();
}
