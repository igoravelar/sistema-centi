/* ==========================================================================
   TK150 · Tela de Atendimento (protótipo)
   A tela de trabalho do analista: à esquerda os atendimentos dele e os disponíveis
   da carteira, no centro o chat (a maior área), à direita o cliente e o atendimento.
   O Vicenti aparece em três lugares: a triagem no começo da conversa, a sugestão de
   resposta no campo de texto e o resumo estruturado na coluna da direita.
   Dados fictícios. O relógio começa às 14:35 e anda de verdade, para os tempos de
   espera mudarem na tela; alguns clientes respondem sozinhos durante a demonstração.
   ========================================================================== */
(function () {
'use strict';

const RAIZ = montarTelaTicket('tk150');
RAIZ.classList.add('at-raiz');

/* ------------------------------- utilitários ------------------------------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sem = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const pad = n => String(n).padStart(2, '0');
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const TECLA = MAC ? '⌘' : 'Ctrl';

/* relógio da demonstração: 14:35 na abertura, andando em tempo real */
const T0 = 14 * 3600 + 35 * 60;
const CARGA = Date.now();
const agora = () => T0 + Math.floor((Date.now() - CARGA) / 1000);
const seg = s => { const [h, m, x = 0] = s.split(':').map(Number); return h * 3600 + m * 60 + x; };
const hm = s => pad(Math.floor(s / 3600) % 24) + ':' + pad(Math.floor(s / 60) % 60);
const tempo = s => { s = Math.max(0, Math.round(s)); if (s < 60) return s + 's'; if (s < 3600) return Math.floor(s / 60) + ' min'; return Math.floor(s / 3600) + 'h' + pad(Math.floor(s / 60) % 60); };
const tempoLongo = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m < 60 ? `${m}min ${pad(s % 60)}s` : `${Math.floor(m / 60)}h ${pad(m % 60)}min`; };
const doisNomes = n => n.split(' ').filter(p => !/^(da|de|do|dos|das|e)$/i.test(p)).slice(0, 2).join(' ');
const primeiro = n => n.split(' ')[0];
const iniciais = n => doisNomes(n).split(' ').map(p => p[0]).join('').toUpperCase();

const EU = { nome: 'Carla Mendes', u: 'carla.mendes', equipe: 'Equipe 03' };
const META_RESPOSTA = 120;    // 2 min: meta da 1ª resposta do suporte
const ALERTA_RESPOSTA = 300;  // 5 min: espera já ruim
const INATIVO = 15 * 60;      // 15 min sem o cliente responder: inativo

/* print fictício de uma tela do ERP, para as mensagens com imagem */
function printSVG(tela = 'FP001', destaque = 2) {
  const linhas = Array.from({ length: 7 }, (_, i) =>
    `<rect x="96" y="${44 + i * 19}" width="${150 + (i * 37) % 60}" height="7" rx="3" fill="#D5DACB"/><rect x="${270 + (i % 3) * 6}" y="${44 + i * 19}" width="62" height="7" rx="3" fill="#E4E8DC"/>`).join('');
  const menu = Array.from({ length: 8 }, (_, i) => `<rect x="12" y="${40 + i * 16}" width="${48 + (i * 13) % 22}" height="6" rx="3" fill="${i === destaque ? '#8FBE2F' : '#C9CFBF'}"/>`).join('');
  return `<svg viewBox="0 0 380 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Print da ${tela}">
    <rect width="380" height="200" rx="8" fill="#F4F6EF"/><rect width="380" height="24" rx="8" fill="#5B6650"/><rect y="16" width="380" height="8" fill="#5B6650"/>
    <circle cx="14" cy="12" r="3.5" fill="#E9806B"/><circle cx="26" cy="12" r="3.5" fill="#E8C35A"/><circle cx="38" cy="12" r="3.5" fill="#9CC75A"/>
    <text x="56" y="16" font-family="system-ui,sans-serif" font-size="9" fill="#fff" font-weight="700">${tela}</text>
    <rect x="0" y="24" width="80" height="176" fill="#E8ECE1"/>${menu}${linhas}
    <rect x="90" y="${36 + destaque * 19}" width="252" height="22" rx="4" fill="none" stroke="#D9463A" stroke-width="2"/>
    <rect x="300" y="168" width="62" height="18" rx="4" fill="#8FBE2F"/><text x="331" y="180" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" fill="#fff" font-weight="700">Processar</text>
  </svg>`;
}

/* --------------------------------- dados --------------------------------- */
/* mensagens: de = c (cliente), a (analista), v (Vicenti para o cliente), n (nota interna),
   vp (Vicenti só para o analista), e (evento) */
const M = (de, t, tx, x = {}) => Object.assign({ de, s: seg(t), tx }, x);

const CONVERSAS = [
  {
    id: 'c1', dono: 'eu', nome: 'Ademir Ferreira Gomes', ent: 'Câmara Municipal de Uirapuru', carteira: 'Câmara de Uirapuru',
    equipe: 'Equipe 03', email: 'adecon.contabil@gmail.com', tel: '(62) 99812-4471',
    mod: 'PC', modNome: 'Prestação de Contas', tela: 'PC027', telaNome: 'Remessa de pagamentos', prot: '2026126227', ticket: '2026126227',
    assunto: 'Pagamentos não aparecem para envio no S-1210 do eSocial', ini: '11:02',
    perfil: 'Intermediário', humor: 'Ansioso', recorrente: 3, nao: 1,
    triResumo: 'Ao fechar a competência de dezembro no eSocial, os pagamentos aparecem como "aguardando envio" e não entram no S-1210.',
    tri: [
      ['v', '11:02', 'Oi, Ademir! Sou o Vicenti, agente de IA da Centi. Me conta o que está acontecendo?'],
      ['c', '11:03', 'Estou fechando a competência mensal no eSocial e aparece a mensagem 589, pedindo para informar pagamento.'],
      ['v', '11:03', 'Entendi. Em qual tela você está? E os pagamentos aparecem com qual situação?'],
      ['c', '11:04', 'PC027. Aparecem como aguardando envio.'],
      ['v', '11:05', 'Obrigado! Já separei o contexto e vou te conectar com um analista da Equipe 03.'],
    ],
    msgs: [
      M('e', '11:06', 'Você assumiu o atendimento'),
      M('a', '11:06', 'Olá, Ademir! Sou a Carla, do suporte Centi. Já li o que você conversou com o Vicenti. Você gerou a remessa bancária desses pagamentos?'),
      M('c', '11:12', 'Não gerei. Precisa?'),
      M('a', '11:25', 'Nesse caso, deve sempre gerar remessa bancária para eles, só para aparecerem os S-1210 para envio.'),
      M('c', '11:26', 'Qual tela mesmo que gero?'),
      M('a', '11:27', 'Acessa a FP031:\nSeleciona a Conta ID 2\nFolha > Seleciona todas\nProcessa a tela', { img: 'FP031' }),
      M('n', '11:29', 'Cliente da Uirapuru já abriu 3 chamados sobre S-1210 nesta semana. Vale sugerir o treinamento de fechamento do eSocial.', { autor: 'carla.mendes' }),
      M('c', '14:33', 'Gerei a remessa, mas o S-1210 continua com 2 servidores de fora. Pode ser porque eles foram desligados em novembro?'),
    ],
    sug: 'Pode ser, sim. Servidor desligado em novembro com pagamento em dezembro precisa do S-2299 enviado antes do S-1210. Consegue verificar na FP017 se o S-2299 deles foi aceito?',
    resp: ['Vou olhar na FP017.', 'Achei! O S-2299 de um deles foi rejeitado. Vou reenviar.', 'Agora foi! Obrigado, Carla.'],
    resumo: {
      prob: 'Pagamentos de dezembro não entram no S-1210: aparecem como "aguardando envio" na PC027.',
      feito: 'Orientado a gerar a remessa bancária na FP031 (Conta ID 2, todas as folhas). O cliente gerou, mas 2 servidores desligados em novembro continuam de fora.',
      prox: 'Verificar na FP017 se o S-2299 desses servidores foi aceito antes de reenviar o S-1210.',
    },
    classe: 'Orientação',
    hist: [
      { d: '26/12', tx: 'S-1210 rejeitado por CPF inválido', st: 'Resolvido', an: 'rafael.souza' },
      { d: '23/12', tx: 'Como reabrir a competência de novembro', st: 'Resolvido', an: 'carla.mendes' },
      { d: '22/12', tx: 'Mensagem 589 ao fechar o eSocial', st: 'Resolvido', an: 'kamilla.pereira' },
    ],
    artigos: [
      { t: 'Fechamento do eSocial: ordem dos eventos S-2299, S-1200 e S-1210', tela: 'FP017' },
      { t: 'Gerar remessa bancária de pagamentos', tela: 'FP031' },
      { t: 'Mensagem 589: pagamento não informado', tela: 'PC027' },
    ],
  },
  {
    id: 'c2', dono: 'eu', nome: 'Dalva Fonseca dos Santos', ent: 'Câmara Municipal de Perolândia', carteira: 'Câmara de Perolândia',
    equipe: 'Equipe 03', email: 'rh@camaraperolandia.go.gov.br', tel: '(64) 3632-1180',
    mod: 'FP', modNome: 'Folha de Pagamento', tela: 'FP001', telaNome: 'Cadastro de servidores', prot: '2026126035', ticket: '2026126035',
    assunto: 'Vincular modalidade de alteração ao cargo', ini: '09:48',
    perfil: 'Experiente', humor: 'Tranquilo', recorrente: 0, agradeceu: true,
    triResumo: 'Precisa vincular a modalidade "Alteração" a um cargo para registrar a mudança de jornada dos servidores.',
    tri: [
      ['v', '09:48', 'Oi, Dalva! Sou o Vicenti. Em que posso ajudar?'],
      ['c', '09:49', 'Preciso alterar a jornada de 3 servidores, mas a modalidade Alteração não aparece no cargo.'],
      ['v', '09:50', 'Entendi, é na FP001. Vou te conectar com um analista da Equipe 03.'],
    ],
    msgs: [
      M('e', '09:51', 'Você assumiu o atendimento'),
      M('a', '09:52', 'Olá, Dalva! Vou te mostrar o caminho. Enquanto isso, vincula pra mim essa modalidade alteração.', { img: 'FP001' }),
      M('a', '09:53', 'Acessa igualmente enviei no print, pela FP001 > Cargos > Acessa o cargo > Operações > Vincular Modalidade Alteração.'),
      M('c', '14:20', 'Pode ser assim? Vinculei no cargo de Assessor.'),
      M('a', '14:28', 'Isso mesmo! Agora é só registrar a alteração de jornada nos 3 servidores.'),
      M('c', '14:34:10', 'Deu certo agora! Muitíssimo obrigada'),
    ],
    sug: 'Que bom que deu certo, Dalva! Posso te ajudar em mais alguma coisa?',
    resp: ['Não, era só isso mesmo. Boas festas!'],
    resumo: {
      prob: 'A modalidade "Alteração" não aparecia no cargo para registrar a mudança de jornada.',
      feito: 'Orientada a vincular a modalidade pela FP001 > Cargos > Operações. Cliente vinculou e registrou a alteração.',
      prox: 'O cliente confirmou a solução: finalizar o atendimento como Finalizado.',
    },
    classe: 'Orientação',
    hist: [{ d: '15/12', tx: 'Cálculo do 13º com média de horas extras', st: 'Resolvido', an: 'denise.moreira' }],
    artigos: [{ t: 'Modalidades de alteração no cadastro de cargos', tela: 'FP001' }],
  },
  {
    id: 'c3', dono: 'eu', nome: 'Marcia Coelho Miranda', ent: 'Prefeitura de São Miguel do Araguaia', carteira: 'Prefeitura de São Miguel do Araguaia',
    equipe: 'Equipe 03', email: 'tributos@saomiguel.go.gov.br', tel: '(62) 3364-2207',
    mod: 'AR', modNome: 'Arrecadação', tela: 'AR044', telaNome: 'Emissão de guia DAM', prot: '2026126249', ticket: '2026126249',
    assunto: 'Guia DAM emitida com vencimento errado', ini: '13:58',
    perfil: 'Iniciante', humor: 'Irritada', recorrente: 1, nao: 2,
    triResumo: 'As guias DAM de ISS emitidas hoje saem com vencimento em 2025. Contribuintes estão reclamando no balcão.',
    tri: [
      ['v', '13:58', 'Oi, Marcia! Sou o Vicenti. Me conta o que aconteceu?'],
      ['c', '13:59', 'As guias estão saindo com vencimento errado!! Os contribuintes estão reclamando aqui no balcão.'],
      ['v', '14:00', 'Sinto muito pelo transtorno. Qual tela e qual tributo?'],
      ['c', '14:00', 'AR044, ISS.'],
      ['v', '14:01', 'Já te conecto com um analista. Ele vai ver o seu caso agora.'],
    ],
    msgs: [
      M('e', '14:02', 'Você assumiu o atendimento'),
      M('a', '14:03', 'Olá, Marcia! Sou a Carla. Consegue me mandar um print da guia com o vencimento?'),
      M('c', '14:26', 'Segue o print. Está saindo 10/01/2025.', { img: 'AR044' }),
      M('c', '14:27', 'Preciso disso resolvido rápido, por favor'),
    ],
    sug: 'Obrigada pelo print, Marcia! O vencimento vem do calendário fiscal de 2027, que ainda está com a data do ano passado. Vou te passar o caminho para corrigir na AR010 e reemitir as guias.',
    resp: ['Tá, me fala o caminho.', 'Corrigi! As novas guias já saem com 2027. Obrigada.'],
    resumo: {
      prob: 'Guias DAM de ISS emitidas na AR044 saem com vencimento em 10/01/2025.',
      feito: 'Cliente enviou o print da guia. Ainda sem orientação.',
      prox: 'Conferir o calendário fiscal de 2027 na AR010 e reemitir as guias do dia.',
    },
    classe: 'Investigação',
    hist: [{ d: '10/12', tx: 'Reprocessar o lançamento do IPTU 2027', st: 'Resolvido', an: 'victor.souza' }],
    artigos: [{ t: 'Calendário fiscal: virada de exercício', tela: 'AR010' }, { t: 'Reemitir guias DAM em lote', tela: 'AR044' }],
  },
  {
    id: 'c4', dono: 'eu', nome: 'Tiago Henrique Chalub', ent: 'Prefeitura de Caturaí', carteira: 'Prefeitura de Caturaí',
    equipe: 'Equipe 03', email: 'contabilidade@caturai.go.gov.br', tel: '(62) 3548-1102',
    mod: 'PC', modNome: 'Prestação de Contas', tela: 'PC001', telaNome: 'Envio Colare', prot: '2026126231', ticket: '2026126231',
    assunto: 'Envio ao Colare sai com o JSON incompleto', ini: '13:20',
    perfil: 'Experiente', humor: 'Tranquilo', recorrente: 0,
    triResumo: 'O arquivo do Colare do mês 11 é gerado sem o bloco de empenhos.',
    tri: [
      ['v', '13:20', 'Oi, Tiago! Sou o Vicenti. Como posso ajudar?'],
      ['c', '13:21', 'O JSON do Colare de novembro está saindo sem os empenhos.'],
      ['v', '13:22', 'Vou te conectar com um analista da Equipe 03.'],
    ],
    msgs: [
      M('e', '13:23', 'Você assumiu o atendimento'),
      M('a', '13:24', 'Olá, Tiago! Você consegue me dizer se os empenhos de novembro estão todos liquidados?'),
      M('c', '13:40', 'Estão sim.'),
      M('a', '14:12', 'Encontrei: faltava o parâmetro de exportação de empenhos na PC001 > Configurações. Marca a opção "Incluir empenhos" e gera de novo, por favor?'),
    ],
    sug: 'Tiago, conseguiu gerar o arquivo de novo? Se não tiver retorno, vou encerrar este atendimento, mas é só chamar o Vicenti que ele te conecta de novo.',
    resp: ['Gerei e agora vieram os empenhos. Valeu!'],
    resumo: {
      prob: 'O JSON do Colare de novembro é gerado sem o bloco de empenhos.',
      feito: 'Identificado o parâmetro "Incluir empenhos" desmarcado na PC001 > Configurações. Cliente orientado a marcar e gerar de novo.',
      prox: 'Cliente sem resposta há mais de 15 min: cobrar o retorno ou finalizar por inatividade.',
    },
    classe: 'Investigação',
    hist: [],
    artigos: [{ t: 'Parâmetros de exportação do Colare', tela: 'PC001' }],
  },
  {
    id: 'c5', dono: 'eu', nome: 'Zilma Divina Pereira', ent: 'Câmara Municipal de Cachoeira Dourada', carteira: 'Câmara de Cachoeira Dourada',
    equipe: 'Equipe 03', email: 'financeiro@camaracachoeira.go.gov.br', tel: '(64) 3553-1901',
    mod: 'CO', modNome: 'Contabilidade', tela: 'CO093', telaNome: 'Empenho', prot: '2026126218', ticket: '2026126218',
    assunto: 'Empenho não liquida: saldo de dotação insuficiente', ini: '13:45',
    perfil: 'Intermediário', humor: 'Tranquilo', recorrente: 2,
    triResumo: 'O empenho 1.204 não liquida e mostra "saldo de dotação insuficiente", mas a dotação tem saldo.',
    tri: [
      ['v', '13:45', 'Oi, Zilma! Sou o Vicenti. Me conta o que está acontecendo?'],
      ['c', '13:46', 'O empenho 1204 não liquida. Diz que o saldo da dotação é insuficiente, mas tem saldo.'],
      ['v', '13:47', 'Já te conecto com um analista da Equipe 03.'],
    ],
    msgs: [
      M('e', '13:48', 'Você assumiu o atendimento'),
      M('a', '13:49', 'Olá, Zilma! Qual é a ficha da dotação desse empenho?'),
      M('c', '14:05', 'Ficha 87.'),
      M('a', '14:30', 'A ficha 87 tem saldo, mas está com bloqueio de cota de dezembro. Na CO093 > Cotas, libera a cota de dezembro e tenta liquidar de novo?'),
    ],
    sug: 'Entendi, Zilma. Então pode ser a reserva de dotação: confere na CO093 > Reservas se a ficha 87 tem alguma reserva ativa?',
    resp: ['Tinha uma reserva antiga! Cancelei e liquidou. Obrigada!'],
    resumo: {
      prob: 'O empenho 1.204 não liquida por "saldo de dotação insuficiente", mas a ficha 87 tem saldo.',
      feito: 'Encontrado bloqueio de cota de dezembro na ficha 87. Cliente orientada a liberar a cota na CO093.',
      prox: 'Aguardar o retorno da cliente; se continuar, verificar reservas ativas na ficha.',
    },
    classe: 'Investigação',
    hist: [{ d: '18/12', tx: 'Anular empenho de exercício anterior', st: 'Resolvido', an: 'carla.mendes' }, { d: '02/12', tx: 'Balancete não fecha com o razão', st: 'Resolvido', an: 'ana.ribeiro' }],
    artigos: [{ t: 'Cotas e reservas de dotação', tela: 'CO093' }],
  },
  /* disponíveis da carteira: só a triagem, ainda sem analista */
  {
    id: 'c6', dono: 'fila', nome: 'Rosana Lima Barbosa', ent: 'Prefeitura de Itaberaí', carteira: 'Prefeitura de Itaberaí', equipe: 'Equipe 03',
    email: 'rh@itaberai.go.gov.br', tel: '(62) 3375-4410', mod: 'FP', modNome: 'Folha de Pagamento', tela: 'FP017', telaNome: 'eSocial', prot: '2026126262', ticket: '2026126262',
    assunto: 'Evento S-1200 rejeitado por duplicidade no eSocial', ini: '14:31', perfil: 'Intermediário', humor: 'Tranquila', recorrente: 0,
    triResumo: 'O S-1200 de dezembro de 12 servidores volta com o erro de duplicidade.',
    tri: [['v', '14:31', 'Oi, Rosana! Sou o Vicenti. Em que posso ajudar?'], ['c', '14:31', 'O S-1200 de dezembro está voltando como duplicado para 12 servidores.'], ['v', '14:32', 'Vou te conectar com um analista. Aguarde só um instante.']],
    msgs: [], sug: 'Olá, Rosana! Sou a Carla. Esse erro costuma acontecer quando o S-1200 já foi enviado e não foi retificado. Você enviou esses eventos antes?',
    resumo: { prob: 'S-1200 de dezembro rejeitado por duplicidade para 12 servidores.', feito: 'Vicenti coletou a tela e o evento.', prox: 'Verificar se houve envio anterior e orientar a retificação.' },
    classe: 'Investigação', hist: [], artigos: [{ t: 'Retificar eventos periódicos do eSocial', tela: 'FP017' }],
  },
  {
    id: 'c7', dono: 'fila', nome: 'João Pedro Alves', ent: 'Câmara Municipal de Goiatuba', carteira: 'Câmara de Goiatuba', equipe: 'Equipe 03',
    email: 'compras@camaragoiatuba.go.gov.br', tel: '(64) 3495-2280', mod: 'CM', modNome: 'Compras e Contratos', tela: 'CM033', telaNome: 'Contratos', prot: '2026126265', ticket: '2026126265',
    assunto: 'Aditivo de contrato não aparece no portal da transparência', ini: '14:33', perfil: 'Experiente', humor: 'Tranquilo', recorrente: 1,
    triResumo: 'O 2º aditivo do contrato 45/2026 foi cadastrado, mas não aparece no portal.',
    tri: [['v', '14:33', 'Oi, João Pedro! Sou o Vicenti. Como posso ajudar?'], ['c', '14:33', 'Cadastrei o aditivo do contrato 45/2026 e ele não aparece no portal da transparência.'], ['v', '14:34', 'Vou te conectar com um analista.']],
    msgs: [], sug: 'Olá, João Pedro! Sou a Carla. O aditivo já está com a situação "Publicado" na CM033?',
    resumo: { prob: 'Aditivo do contrato 45/2026 não aparece no portal da transparência.', feito: 'Vicenti coletou o contrato e a tela.', prox: 'Conferir a situação de publicação do aditivo.' },
    classe: 'Orientação', hist: [{ d: '20/12', tx: 'Cadastro de lote com cota para ME/EPP', st: 'Resolvido', an: 'kamilla.pereira' }], artigos: [{ t: 'Publicar aditivos no portal da transparência', tela: 'CM033' }],
  },
  {
    id: 'c8', dono: 'fila', nome: 'Luciana Barros Teixeira', ent: 'Prefeitura de Ceres', carteira: 'Prefeitura de Ceres', equipe: 'Equipe 03',
    email: 'contabil@ceres.go.gov.br', tel: '(62) 3323-1560', mod: 'PC', modNome: 'Prestação de Contas', tela: 'PC030', telaNome: 'SICONFI', prot: '2026126258', ticket: '2026126258',
    assunto: 'Matriz de saldos contábeis rejeitada no SICONFI', ini: '14:26', perfil: 'Experiente', humor: 'Ansiosa', recorrente: 4,
    triResumo: 'A MSC de novembro foi rejeitada no SICONFI. O prazo termina hoje.',
    tri: [['v', '14:26', 'Oi, Luciana! Sou o Vicenti. Em que posso ajudar?'], ['c', '14:26', 'A MSC de novembro foi rejeitada no SICONFI e o prazo é hoje!'], ['v', '14:27', 'Entendi a urgência. Vou te conectar com um analista agora.']],
    msgs: [], sug: 'Olá, Luciana! Sou a Carla e já estou vendo o seu caso. Qual é a mensagem de rejeição que o SICONFI mostra?',
    resumo: { prob: 'MSC de novembro rejeitada no SICONFI; prazo termina hoje.', feito: 'Vicenti coletou a tela e o mês.', prox: 'Pegar a mensagem de rejeição e conferir as contas na PC030.' },
    classe: 'Investigação', hist: [{ d: '28/12', tx: 'MSC de outubro com conta sem natureza', st: 'Resolvido', an: 'ana.ribeiro' }], artigos: [{ t: 'Rejeições comuns da MSC no SICONFI', tela: 'PC030' }],
  },
  {
    id: 'c9', dono: 'fila', nome: 'Eduardo Martins Rocha', ent: 'Fundo Municipal de Saúde de Jataí', carteira: 'Prefeitura de Jataí', equipe: 'Equipe 03',
    email: 'fms@jatai.go.gov.br', tel: '(64) 3632-8800', mod: 'CO', modNome: 'Contabilidade', tela: 'CO101', telaNome: 'Balancete', prot: '2026126267', ticket: '2026126267',
    assunto: 'Balancete de dezembro não fecha com o razão', ini: '14:34', perfil: 'Intermediário', humor: 'Tranquilo', recorrente: 0,
    triResumo: 'Diferença de R$ 1.240,00 entre o balancete e o razão da conta 1.1.1.',
    tri: [['v', '14:34', 'Oi, Eduardo! Sou o Vicenti. Como posso ajudar?'], ['c', '14:34', 'O balancete de dezembro tem uma diferença de 1.240 reais com o razão.'], ['v', '14:34', 'Vou te conectar com um analista.']],
    msgs: [], sug: 'Olá, Eduardo! Sou a Carla. A diferença aparece em qual conta?',
    resumo: { prob: 'Diferença de R$ 1.240,00 entre balancete e razão em dezembro.', feito: 'Vicenti coletou a tela e o valor.', prox: 'Identificar a conta e os lançamentos do dia.' },
    classe: 'Investigação', hist: [], artigos: [{ t: 'Conferência entre balancete e razão', tela: 'CO101' }],
  },
];

/* chega um novo cliente na fila durante a demonstração */
const NOVO_NA_FILA = {
  id: 'c10', dono: 'fila', nome: 'Paulo Henrique Rocha', ent: 'Prefeitura de Rio Verde', carteira: 'Prefeitura de Rio Verde', equipe: 'Equipe 03',
  email: 'tributos@rioverde.go.gov.br', tel: '(64) 3602-8500', mod: 'AR', modNome: 'Arrecadação', tela: 'AR010', telaNome: 'IPTU', prot: '2026126271', ticket: '2026126271',
  assunto: 'Reprocessar o lançamento do IPTU 2027', perfil: 'Experiente', humor: 'Tranquilo', recorrente: 0,
  triResumo: 'Precisa reprocessar o lançamento do IPTU 2027 depois de corrigir a planta genérica de valores.',
  tri: [], msgs: [], sug: 'Olá, Paulo! Sou a Carla. A planta genérica já foi atualizada na AR010?',
  resumo: { prob: 'Reprocessar o IPTU 2027 após correção da planta de valores.', feito: 'Vicenti coletou a tela.', prox: 'Confirmar a planta e orientar o reprocessamento.' },
  classe: 'Serviço', hist: [], artigos: [{ t: 'Reprocessamento do lançamento do IPTU', tela: 'AR010' }],
};

/* analistas e equipes para o Transferir */
const ANALISTAS = [
  { u: 'denise.moreira', eq: 'Equipe 03', st: 'livre' },
  { u: 'victor.souza', eq: 'Equipe 03', st: 'livre' },
  { u: 'rafael.souza', eq: 'Equipe 03', st: 'ocupado', n: 1 },
  { u: 'kamilla.pereira', eq: 'Equipe 03', st: 'ocupado', n: 2 },
  { u: 'warley.severo', eq: 'Equipe 03', st: 'pausa' },
  { u: 'ana.ribeiro', eq: 'Equipe 02', st: 'livre' },
  { u: 'marcos.lima', eq: 'Equipe 01', st: 'ocupado', n: 3 },
  { u: 'lucas.catini', eq: 'Equipe 03', st: 'indisp' },
  { u: 'joao.irber', eq: 'Equipe 03', st: 'indisp' },
];
const EQUIPES = [
  { nome: 'Equipe 01', area: 'Folha de Pagamento', on: 4, fila: 2 },
  { nome: 'Equipe 02', area: 'Contabilidade', on: 3, fila: 0 },
  { nome: 'Equipe 03', area: 'Prestação de Contas', on: 5, fila: 4 },
  { nome: 'Equipe 04', area: 'Arrecadação', on: 2, fila: 1 },
];
const ST_ANALISTA = { livre: ['Livre', 'ok'], ocupado: ['Em atendimento', 'at'], pausa: ['Pausa', 'pa'], indisp: ['Indisponível', 'in'] };

const RESPOSTAS = [
  { k: 'saudacao', t: 'Saudação', tx: 'Olá, {nome}! Sou a Carla, do suporte Centi. Já li o que você conversou com o Vicenti e vou te ajudar.' },
  { k: 'aguarde', t: 'Pedir um momento', tx: 'Vou verificar aqui e já te retorno, tudo bem? Leva só alguns minutos.' },
  { k: 'print', t: 'Pedir print', tx: 'Consegue me enviar um print da tela com a mensagem que aparece? Assim eu vejo exatamente o que está acontecendo.' },
  { k: 'acesso', t: 'Pedir acesso', tx: 'Posso acessar a sua base para verificar? Não vou alterar nada sem te avisar.' },
  { k: 'resolvido', t: 'Confirmar solução', tx: 'Que bom que deu certo, {nome}! Posso te ajudar em mais alguma coisa?' },
  { k: 'encerrar', t: 'Encerrar por inatividade', tx: 'Como não tive retorno, vou encerrar este atendimento. Se precisar, é só chamar o Vicenti que ele te conecta de novo.' },
];
const CLASSES = ['Orientação', 'Investigação', 'Serviço', 'Erro do sistema', 'Dúvida de legislação'];
const PAUSAS = ['Café', 'Almoço', 'Reunião', 'Treinamento', 'Pessoal'];

/* ------------------------------ estado da tela ------------------------------ */
const S = {
  sel: new URLSearchParams(location.search).has('vazio') ? null : 'c1',
  aba: 'meus', busca: '', status: 'disp', pausa: null,
  modo: 'resp', direita: true, respondendo: null, anexos: [],
  rascunhos: {}, sugFechada: {}, novasDesde: {}, recolhidos: new Set(), espiando: false,
  feitos: 12, tmaMin: 16, primeiraSeg: 108,
  /* VicentiFULL: 1 acesso por dia; depois de acionado, volta só depois de outros 2 atendimentos */
  ordAt: 0, fullEm: null,
};
const conv = id => CONVERSAS.find(c => c.id === id);
const meus = () => CONVERSAS.filter(c => c.dono === 'eu');
const fila = () => CONVERSAS.filter(c => c.dono === 'fila');
const atual = () => conv(S.sel);
/* número de cada atendimento no dia: os 12 finalizados vêm antes; os abertos seguem a ordem de início */
meus().slice().sort((a, b) => a.ini.localeCompare(b.ini)).forEach((c, i) => { c.ord = S.feitos + i + 1; });
S.ordAt = S.feitos + meus().length;
/* demonstração: o acesso do dia já foi usado no atendimento de Dalva (o 13º) */
(() => { const d = conv('c2'); if (d) { d.full = true; S.fullEm = { ord: d.ord, nome: d.nome }; } })();
const FULL_INTERVALO = 2;   // atendimentos que precisam passar antes de liberar de novo
function statusFull(c) {
  if (c.full) return { k: 'aqui', pill: 'Acionado aqui', tx: `Este é o ${c.ord}º atendimento. VicentiFULL já acionado nele.` };
  if (!S.fullEm) return { k: 'livre', pill: 'Disponível', tx: `Este é o ${c.ord}º atendimento. Seu acesso do dia está disponível.` };
  const libera = S.fullEm.ord + FULL_INTERVALO + 1;
  if (c.ord >= libera) return { k: 'livre', pill: 'Disponível', tx: `Este é o ${c.ord}º atendimento. Opção disponível.` };
  return { k: 'bloq', pill: `Libera no ${libera}º`, tx: `Este é o ${c.ord}º atendimento. Opção disponível apenas no ${libera}º.` };
}

/* situação de cada atendimento: quem deve a próxima mensagem e há quanto tempo */
function ultimaConversa(c) {
  for (let i = c.msgs.length - 1; i >= 0; i--) if (c.msgs[i].de === 'c' || c.msgs[i].de === 'a') return c.msgs[i];
  return null;
}
function situacao(c) {
  const t = agora();
  if (c.dono === 'fila') { const d = t - seg(c.ini); return { tipo: 'fila', desde: seg(c.ini), nivel: d > ALERTA_RESPOSTA ? 'ruim' : d > META_RESPOSTA ? 'at' : 'ok' }; }
  if (c.pausado) return { tipo: 'pausa', desde: c.pausado };
  const u = ultimaConversa(c);
  if (!u) return { tipo: 'voce', desde: seg(c.ini), nivel: 'ok' };
  const d = t - u.s;
  if (u.de === 'c') return { tipo: 'voce', desde: u.s, nivel: d > ALERTA_RESPOSTA ? 'ruim' : d > META_RESPOSTA ? 'at' : 'ok' };
  if (d > INATIVO) return { tipo: 'inativo', desde: u.s };
  return { tipo: 'cliente', desde: u.s };
}
function rotuloSituacao(c, st = situacao(c)) {
  const d = tempo(agora() - st.desde);
  return { fila: `na fila há ${d}`, voce: `esperando você há ${d}`, cliente: `aguardando o cliente há ${d}`, inativo: `parado há ${d}`, pausa: `contagem pausada há ${d}` }[st.tipo];
}

/* ------------------------------ ícones (Filled) ------------------------------ */
/* ícones Filled (fas); o copiar é sempre outline (far), como na TK151 */
const fa = (n, x = '') => `<i class="${/\bfar\b/.test(x) ? '' : 'fas '}fa-${n} ${x}"></i>`;
/* tela e protocolo: os mesmos desenhos dos cards da TK151 */
const svgIc = d => `<svg class="ic-svg" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  tela: svgIc('<path d="M3.5 3.5h17A1.5 1.5 0 0 1 22 5v10.5a1.5 1.5 0 0 1-1.5 1.5H14v2.5h3V22H7v-2.5h3V17H3.5A1.5 1.5 0 0 1 2 15.5V5a1.5 1.5 0 0 1 1.5-1.5z"/>'),
  prot: svgIc('<path fill-rule="evenodd" d="M5.5 2h13A1.5 1.5 0 0 1 20 3.5V22l-2.67-1.8L14.67 22 12 20.2 9.33 22l-2.66-1.8L4 22V3.5A1.5 1.5 0 0 1 5.5 2zM8 7v2h8V7H8zm0 4v2h8v-2H8zm0 4v2h5v-2H8z"/>'),
};
const ICO_VICENTI = '<svg class="ico-vc" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a1.5 1.5 0 0 1 1.5 1.5c0 .55-.3 1.03-.75 1.29V6H17a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h4.25V4.79A1.5 1.5 0 0 1 12 2zM9 11.25a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 11h1v5H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1zm20 0a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v-5h1z"/></svg>';

/* --------------------------------- montagem --------------------------------- */
RAIZ.innerHTML = `
  <div class="at-grade">
    <aside class="at-esq" id="esq"></aside>
    <section class="at-chat" id="chat"></section>
    <aside class="at-dir" id="dir"></aside>
  </div>
`;
const $esq = RAIZ.querySelector('#esq'), $chat = RAIZ.querySelector('#chat'), $dir = RAIZ.querySelector('#dir');

/* ------------------------------ coluna esquerda ------------------------------ */
function statusHTML() {
  const st = S.status;
  /* na pausa o selo diz só "Pausa"; o motivo fica no menu do status */
  const txt = st === 'disp' ? 'Disponível' : st === 'indisp' ? 'Indisponível' : 'Pausa';
  return `<button class="at-status st-${st}" data-acao="status" aria-haspopup="menu"><i class="pt"></i><span>${txt}</span>${fa('caret-down', 'car')}</button>`;
}
function montarEsq() {
  $esq.innerHTML = `
    <div class="esq-linha col-cab">
      <h2>Atendimentos</h2>
      <span id="st-wrap">${statusHTML()}</span>
    </div>
    <div class="esq-topo">
      <div class="esq-dia" id="esq-dia"></div>
      <div class="at-abas" role="tablist" id="abas"></div>
    </div>
    <div class="esq-lista" id="lista"></div>`;
  renderEsqDia(); renderAbas(); renderLista();
}
function renderEsqDia() {
  RAIZ.querySelector('#esq-dia').innerHTML =
    `<span data-tip="Atendimentos que você finalizou hoje">${fa('check-circle')} <b class="num">${S.feitos}</b> atendidos</span>
     <span data-tip="Tempo médio dos seus atendimentos hoje">${fa('stopwatch')} TMA <b class="num">${S.tmaMin} min</b></span>`;
}
function renderAbas() {
  const nVoce = meus().filter(c => situacao(c).tipo === 'voce').length;
  RAIZ.querySelector('#abas').innerHTML = `
    <button role="tab" class="at-aba ${S.aba === 'meus' ? 'ativa' : ''}" data-aba="meus" aria-selected="${S.aba === 'meus'}">Em andamento <span class="cont num ${nVoce ? 'alerta' : ''}" ${nVoce ? `data-tip="${nVoce} esperando a sua resposta"` : ''}>${meus().length}</span></button>
    <button role="tab" class="at-aba ${S.aba === 'fila' ? 'ativa' : ''}" data-aba="fila" aria-selected="${S.aba === 'fila'}">Disponíveis <span class="cont num">${fila().length}</span></button>`;
}
const casaBusca = c => !S.busca || sem([c.nome, c.ent, c.prot, c.assunto, c.tela, c.modNome].join(' ')).includes(sem(S.busca));

function ordemMeus() {
  const peso = { voce: 0, cliente: 1, pausa: 1, inativo: 2 };
  return meus().filter(casaBusca).map(c => ({ c, st: situacao(c) }))
    .sort((a, b) => peso[a.st.tipo] - peso[b.st.tipo] || a.st.desde - b.st.desde);
}
function chip(c, st) {
  const cls = st.tipo === 'voce' || st.tipo === 'fila' ? st.nivel : st.tipo;
  const ico = { voce: 'reply', fila: 'hourglass-half', cliente: 'clock', inativo: 'pause-circle', pausa: 'pause' }[st.tipo];
  return `<span class="chip-esp ${cls}" data-relogio="${c.id}" data-tip="${rotuloSituacao(c, st)}">${fa(ico)}<span class="num">${tempo(agora() - st.desde)}</span></span>`;
}
function cardHTML(c, st) {
  const u = c.msgs.length ? c.msgs[c.msgs.length - 1] : null;
  const rasc = S.rascunhos[c.id];
  const prev = rasc ? `<em class="rasc">${fa('pen')} Rascunho: ${esc(rasc)}</em>`
    : c.dono === 'fila' ? `<span class="tri">${ICO_VICENTI}${esc(c.triResumo)}</span>`
    : u ? `${u.de === 'a' ? '<b>Você:</b> ' : u.de === 'n' ? '<b>Nota:</b> ' : ''}${u.img ? fa('image') + ' ' : ''}${esc(u.tx)}` : '';
  return `<div class="at-card ${S.sel === c.id ? 'sel' : ''} ${c.nao ? 'nao-lido' : ''}" data-card="${c.id}" role="button" tabindex="0" aria-label="${esc(c.nome)}, ${rotuloSituacao(c, st)}">
    <div class="c1"><span class="nome">${esc(doisNomes(c.nome))}</span><span class="ent" data-tip="${esc(c.carteira)}">· ${esc(c.carteira.replace(/^(Prefeitura|Câmara|Fundo Municipal de Saúde) de /, ''))}</span><span class="esp"></span>${chip(c, st)}</div>
    <div class="c2"><span class="md" data-tip="Módulo · ${esc(c.modNome)}">${c.mod}</span><span class="sep">·</span><span class="ic" data-tip="Tela do atendimento">${IC.tela}</span><span class="tl" data-tip="${esc(c.telaNome)} · ${esc(c.modNome)}">${c.tela}</span><span class="sep">·</span><span class="ic" data-tip="Protocolo">${IC.prot}</span><span class="prot-cp"><b class="num">${c.prot}</b><button class="bt-copiar" data-copiar="${c.prot}" data-tip="Copiar protocolo">${fa('copy', 'far')}</button></span></div>
    <div class="c3"><span class="prev">${prev}</span>${c.nao ? `<span class="nao num" data-tip="${c.nao} mensagem(ns) nova(s)">${c.nao}</span>` : ''}</div>
    ${c.dono === 'fila' ? `<div class="c4">${c.recorrente ? `<span class="selo rec" data-tip="${c.recorrente} chamados nos últimos 7 dias">${fa('redo-alt')} recorrente</span>` : ''}<span class="selo">${esc(c.humor)}</span><span class="esp"></span><button class="bt bt-pri bt-p" data-assumir="${c.id}" ${S.status === 'indisp' ? 'disabled' : ''}>${fa('hand-paper')} Atender</button></div>` : ''}
  </div>`;
}
function renderLista() {
  const $l = RAIZ.querySelector('#lista');
  let h = '';
  if (S.aba === 'meus') {
    const itens = ordemMeus();
    const grupos = [['voce', 'Esperando você', 'reply'], ['cliente', 'Aguardando o cliente', 'clock'], ['inativo', 'Inativos', 'pause-circle']];
    for (const [k, t, ic] of grupos) {
      const g = itens.filter(x => (k === 'cliente' ? (x.st.tipo === 'cliente' || x.st.tipo === 'pausa') : x.st.tipo === k));
      if (!g.length) continue;
      h += grupoHTML(k, t, ic, g.length, g.map(x => cardHTML(x.c, x.st)).join(''));
    }
    if (!itens.length) h = vazioLista(S.busca ? 'Nenhum atendimento encontrado.' : 'Você não tem atendimentos em andamento.', S.busca ? 'Tente outro termo.' : 'Assuma um atendimento na aba Disponíveis.');
  } else {
    if (S.status === 'indisp') h += `<div class="aviso-indisp">${fa('moon')}<div><b>Você está indisponível.</b><br>Novos atendimentos não chegam para você.</div><button class="bt bt-pri bt-p" data-acao="ficar-disp">Ficar disponível</button></div>`;
    const itens = fila().filter(casaBusca).map(c => ({ c, st: situacao(c) })).sort((a, b) => a.st.desde - b.st.desde);
    h += itens.map(x => cardHTML(x.c, x.st)).join('');
    if (!itens.length) h += vazioLista(S.busca ? 'Nenhum atendimento encontrado.' : 'Nenhum atendimento na fila da carteira.', S.busca ? 'Tente outro termo.' : 'Novos chamados aparecem aqui.');
  }
  $l.innerHTML = h;
  renderAbas();
}
/* grupo recolhível, o mesmo accordion das colunas da TK151 */
function grupoHTML(k, rot, ic, n, itens) {
  const rec = S.recolhidos.has(k);
  return `<div class="grupo-k g-${k}${rec ? ' recolhido' : ' pronto'}" data-grupo="${k}">
    <button class="cab-g" data-grupo-bt="${k}" aria-expanded="${!rec}" data-tip="${rec ? 'Expandir' : 'Recolher'}">${fa(ic, 'lay')}<span class="nm">${rot}</span><span class="linha-g"></span><span class="n-g num">${n}</span>${fa('chevron-down', 'chev')}</button>
    <div class="corpo-g"><div class="lista-g">${itens}</div></div>
  </div>`;
}
const vazioLista = (t, s) => `<div class="lista-vazia"><span>${fa('comments')}</span><b>${t}</b><small>${s}</small></div>`;

/* --------------------------------- o chat --------------------------------- */
function renderChat() {
  const c = atual();
  pintarDir();
  if (!c) { $chat.innerHTML = vazioChatHTML(); renderDir(); return; }
  const daFila = c.dono === 'fila';
  $chat.innerHTML = `
    <header class="chat-cab">
      <div class="cab-tx">
        <h1 class="cab-tit"><span class="tit-tx" data-acao="editar-titulo" data-tip="${esc(c.assunto)}<br><small>${c.tituloEditado ? 'Título editado por você' : 'Título sugerido pelo Vicenti'} · clique para editar</small>">${esc(c.assunto)}</span><button class="bt-ic p tit-ed" data-acao="editar-titulo" data-todo="1" data-tip="Editar o título">${fa('pen')}</button></h1>
      </div>
      <div class="cab-acoes">
        ${daFila ? `<button class="bt bt-pri" data-assumir="${c.id}" ${S.status === 'indisp' ? 'disabled' : ''}>${fa('hand-paper')} Assumir atendimento</button>` : `
        <button class="bt bt-cont bt-quad ${c.pausado ? 'on' : ''}" data-acao="pausar" aria-pressed="${!!c.pausado}" data-tip="${c.pausado ? '<b>Retomar contagem</b><br>Volta a contar o tempo de espera' : '<b>Pausar contagem</b><br>Para de contar o tempo de espera enquanto você investiga'}">${fa(c.pausado ? 'play' : 'pause')}</button>
        <button class="bt bt-cont" data-acao="transferir">${fa('exchange-alt')} Transferir</button>
        <button class="bt bt-pri" data-acao="finalizar">${fa('check-circle')} Finalizar</button>`}
      </div>
    </header>
    <div class="chat-meio"><div class="chat-rolo" id="rolo"><div class="chat-col" id="msgs"></div></div>
    <button class="ir-fim" id="ir-fim" data-acao="ir-fim" hidden data-tip="Ir para a última mensagem">${fa('arrow-down')} <span>Novas mensagens</span></button></div>
    ${daFila ? `<div class="chat-assumir">${ICO_VICENTI}<span>Este atendimento ainda está na fila da carteira. <b>Assuma para responder ao cliente.</b></span><button class="bt bt-pri" data-assumir="${c.id}" ${S.status === 'indisp' ? 'disabled' : ''}>${fa('hand-paper')} Assumir</button></div>` : composerHTML(c)}`;
  renderMsgs('abrir');
  if (!daFila) ligarComposer(c);
  renderDir();
  const r = RAIZ.querySelector('#rolo');
  r.addEventListener('scroll', () => { const longe = r.scrollHeight - r.scrollTop - r.clientHeight > 160; const b = RAIZ.querySelector('#ir-fim'); if (b) { b.hidden = !longe; if (!longe) b.classList.remove('novas'); } });
}

function triagemHTML(c) {
  const ini = c.tri.length ? c.tri[0][1] : c.ini, fim = c.tri.length ? c.tri[c.tri.length - 1][1] : c.ini;
  return `<section class="triagem" id="triagem">
    <div class="tri-cab">
      <span class="tri-ic">${ICO_VICENTI}</span>
      <div class="tri-tx">
        <small>Triagem do Vicenti · ${ini}–${fim}</small>
        <p>${esc(c.triResumo)}</p>
        <div class="tri-selos">
          <span class="selo">${fa('user-graduate')} ${esc(c.perfil)}</span>
          <span class="selo humor-${sem(c.humor).replace(/a$/, 'o')}">${fa(/irritad/i.test(c.humor) ? 'angry' : /ansios/i.test(c.humor) ? 'meh' : 'smile')} ${esc(c.humor)}</span>
          ${c.recorrente ? `<span class="selo rec">${fa('redo-alt')} ${c.recorrente} chamados em 7 dias</span>` : ''}
          <span class="selo">${IC.tela} ${c.tela}</span>
        </div>
      </div>
    </div>
    ${c.tri.length ? `<button class="tri-bt" data-acao="triagem" aria-expanded="false">${fa('chevron-down')} <span>Ver a conversa com o Vicenti</span> <small>${c.tri.length} mensagens</small></button>
    <div class="tri-corpo"><div class="tri-dentro">${c.tri.map(([de, t, tx]) => `<div class="tri-m ${de}"><b>${de === 'v' ? 'Vicenti' : esc(primeiro(c.nome))}</b><span>${esc(tx)}</span><time>${t}</time></div>`).join('')}</div></div>` : ''}
  </section>`;
}
function bolhaHTML(c, m, i, ant) {
  if (m.de === 'e') return `<div class="evento">${fa(m.ico || 'info-circle')}<span>${esc(m.tx)} · ${hm(m.s)}</span></div>`;
  const mesmo = ant && ant.de === m.de && ant.de !== 'e' && m.s - ant.s < 180 && !m.cita;
  const autor = { c: esc(c.nome), a: 'Você', v: 'Vicenti', n: 'Conversa interna', vp: m.full ? 'VicentiFULL · só você vê' : 'Vicenti · só você vê' }[m.de];
  const cls = { c: 'cli', a: 'eu', v: 'vc', n: 'nota', vp: 'vcp' }[m.de];
  const ic = m.de === 'n' ? fa('user-shield') : m.de === 'vp' || m.de === 'v' ? ICO_VICENTI : '';
  const cita = m.cita ? `<div class="cita"><b>${esc(m.cita.autor)}</b>${esc(m.cita.tx)}</div>` : '';
  const img = m.img ? `<button class="m-img" data-img="${m.img}" data-tip="Ampliar">${printSVG(m.img, m.img === 'AR044' ? 4 : 2)}</button>` : '';
  const arq = m.arq ? `<div class="m-arq">${fa('file-alt')}<span>${esc(m.arq)}</span></div>` : '';
  const fotos = (m.anexos || []).filter(x => x.foto), arqs = (m.anexos || []).filter(x => !x.foto);
  const fotoCola = (m.foto ? `<img class="m-foto" src="${m.foto}" alt="Imagem enviada">` : '')
    + (fotos.length ? `<div class="m-fotos${fotos.length > 1 ? ' varias' : ''}">${fotos.map(x => `<img class="m-foto" src="${x.foto}" alt="${esc(x.nome)}" title="${esc(x.nome)}">`).join('')}</div>` : '')
    + arqs.map(x => `<div class="m-arq">${fa('file-alt')}<span>${esc(x.nome)}</span></div>`).join('');
  return `<div class="msg ${cls} ${mesmo ? 'cont' : ''}" data-i="${i}">
    ${mesmo ? '' : `<div class="m-autor">${ic}<span>${autor}</span>${m.de === 'n' ? '<em>o cliente não vê</em>' : ''}</div>`}
    <div class="m-linha">
      <div class="bolha">${cita}${fotoCola}${img}${arq}${m.tx ? `<div class="m-tx">${esc(m.tx).replace(/\n/g, '<br>')}</div>` : ''}</div>
      <div class="m-acoes">
        ${m.de === 'c' || m.de === 'a' ? `<button data-responder="${i}" data-tip="Responder citando">${fa('reply')}</button>` : ''}
        <button data-copiar-msg="${i}" data-tip="Copiar texto">${fa('copy', 'far')}</button>
      </div>
    </div>
    <time>${hm(m.s)}</time>
  </div>`;
}
function renderMsgs(como) {
  const c = atual(); if (!c) return;
  const $m = RAIZ.querySelector('#msgs'); if (!$m) return;
  const r = RAIZ.querySelector('#rolo');
  const perto = r.scrollHeight - r.scrollTop - r.clientHeight < 160;
  const novas = S.novasDesde[c.id];
  let h = triagemHTML(c) + `<div class="dia"><span>Hoje · 29/12/2026</span></div>`;
  c.msgs.forEach((m, i) => {
    if (novas != null && i === novas) h += `<div class="novas" id="novas"><span>${fa('bell')} Novas mensagens</span></div>`;
    h += bolhaHTML(c, m, i, c.msgs[i - 1]);
  });
  if (c.digitando) h += `<div class="msg cli digitando"><div class="m-autor"><span>${esc(c.nome)}</span></div><div class="bolha"><i></i><i></i><i></i></div></div>`;
  if (c.vcPensando) h += `<div class="msg vcp digitando"><div class="m-autor">${ICO_VICENTI}<span>Vicenti está pensando…</span></div><div class="bolha"><i></i><i></i><i></i></div></div>`;
  $m.innerHTML = h;
  if (como === 'abrir') {
    const alvo = RAIZ.querySelector('#novas');
    if (alvo) r.scrollTop = alvo.offsetTop - 80; else r.scrollTop = r.scrollHeight;
  } else if (como === 'fim' || perto) {
    r.scrollTo({ top: r.scrollHeight, behavior: como === 'fim' ? 'smooth' : 'auto' });
  } else if (como === 'nova') {
    const b = RAIZ.querySelector('#ir-fim'); if (b) { b.hidden = false; b.classList.add('novas'); }
  }
}

/* ------------------------------ campo de mensagem ------------------------------ */
function composerHTML(c) {
  return `<footer class="composer modo-${S.modo}" id="composer">
    <div class="cmp-caixa">
      <div class="cmp-cita" id="cmp-cita" hidden></div>
      <div class="cmp-anexo" id="cmp-anexo" hidden></div>
      <div class="cmp-linha">
        <textarea id="ta" rows="1" placeholder=""></textarea>
        <div class="cmp-barra">
          <button class="bt-ic" data-acao="respostas" data-tip="Respostas rápidas <kbd>/</kbd>">${fa('bolt')}</button>
          <button class="bt-ic vc" data-acao="vicenti" data-tip="Perguntar ao Vicenti<br><small>só você vê a resposta</small>">${ICO_VICENTI}</button>
          <button class="bt-ic nota" data-acao="nota" id="bt-nota" aria-pressed="false">${fa('user-shield')}</button>
          <button class="bt-ic" data-acao="anexar" data-tip="Anexar arquivo ou imagem<br><small>ou cole um print no campo</small>">${fa('paperclip')}</button>
          <button class="bt-ic" data-acao="audio" data-tip="Gravar áudio">${fa('microphone')}</button>
          <button class="bt bt-pri bt-enviar" data-acao="enviar" id="bt-enviar" aria-label="Enviar">${fa('paper-plane')}</button>
        </div>
      </div>
      <div class="cmp-menu" id="cmp-menu" hidden role="listbox"></div>
      <input type="file" id="arquivo" multiple hidden>
    </div>
    <p class="cmp-ia">O Vicenti pode cometer erros. Confira as informações importantes antes de enviar.</p>
  </footer>`;
}
let $ta = null;
function ligarComposer(c) {
  $ta = RAIZ.querySelector('#ta');
  $ta.value = S.rascunhos[c.id] || '';
  pintarModo(); autoAltura(); pintarCita(); pintarAnexo();
  $ta.addEventListener('input', () => {
    autoAltura();
    const v = $ta.value;
    if (v.trim()) S.rascunhos[c.id] = v; else delete S.rascunhos[c.id];
    if (/^\/\S*$/.test(v)) abrirMenuRespostas(v.slice(1)); else fecharMenu();
  });
  $ta.addEventListener('blur', () => setTimeout(() => renderLista(), 150));
  $ta.addEventListener('keydown', e => {
    const menu = RAIZ.querySelector('#cmp-menu');
    if (!menu.hidden) {
      const itens = [...menu.querySelectorAll('[data-resp]')];
      let i = itens.findIndex(x => x.classList.contains('foco'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length; itens.forEach((x, j) => x.classList.toggle('foco', j === i)); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); if (itens[i]) usarResposta(itens[i].dataset.resp); return; }
      if (e.key === 'Escape') { e.preventDefault(); fecharMenu(); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); }
  });
  $ta.addEventListener('paste', e => {
    const itens = [...(e.clipboardData?.items || [])].filter(x => x.type.startsWith('image/'));
    if (!itens.length) return;
    e.preventDefault();
    itens.forEach(it => { const f = it.getAsFile(); const n = S.anexos.filter(a => /^print-colado/.test(a.nome)).length;
      S.anexos.push({ nome: n ? `print-colado-${n + 1}.png` : 'print-colado.png', foto: URL.createObjectURL(f) }); });
    pintarAnexo();
  });
  RAIZ.querySelector('#arquivo').addEventListener('change', e => {
    const fs = [...e.target.files]; if (!fs.length) return;
    fs.forEach(f => S.anexos.push(f.type.startsWith('image/') ? { nome: f.name, foto: URL.createObjectURL(f) } : { nome: f.name }));
    pintarAnexo(); e.target.value = '';
  });
}
function pintarModo() {
  const cmp = RAIZ.querySelector('#composer'); if (!cmp) return;
  cmp.className = `composer modo-${S.modo}`;
  const c = atual(), nota = S.modo === 'nota';
  $ta.placeholder = nota ? 'Conversa interna com a equipe. O cliente não vê.' : `Responder a ${primeiro(c.nome)}…`;
  const bn = RAIZ.querySelector('#bt-nota');
  bn.setAttribute('aria-pressed', String(nota));
  bn.dataset.tip = nota ? '<b>Conversa interna ligada</b><br>clique para voltar a responder ao cliente' : 'Conversa interna<br><small>só a equipe vê · Alt+N</small>';
  const be = RAIZ.querySelector('#bt-enviar');
  be.dataset.tip = nota ? 'Salvar nota <kbd>Enter</kbd>' : 'Enviar <kbd>Enter</kbd>';
  be.setAttribute('aria-label', nota ? 'Salvar nota' : 'Enviar');
}
function autoAltura() { if (!$ta) return; $ta.style.height = 'auto'; $ta.style.height = Math.min($ta.scrollHeight, 168) + 'px'; }
function pintarCita() {
  const el = RAIZ.querySelector('#cmp-cita'); if (!el) return;
  const r = S.respondendo;
  el.hidden = !r;
  el.innerHTML = r ? `${fa('reply')}<div><b>Respondendo a ${esc(r.autor)}</b><span>${esc(r.tx)}</span></div><button class="bt-ic p" data-acao="sem-cita" data-tip="Cancelar">${fa('times')}</button>` : '';
}
function pintarAnexo() {
  const el = RAIZ.querySelector('#cmp-anexo'); if (!el) return;
  const L = S.anexos;
  el.hidden = !L.length;
  /* um quadro por anexo, com o x para tirar só aquele, e um quadro para juntar mais */
  el.innerHTML = L.length ? L.map((a, i) => `<div class="anx" data-tip="${esc(a.nome)}">
      ${a.foto ? `<img src="${a.foto}" alt="">` : `<span class="anx-arq">${fa('file-alt')}</span>`}
      <small>${esc(a.nome)}</small>
      <button class="anx-x" data-acao="sem-anexo" data-i="${i}" data-tip="Remover ${esc(a.nome)}">${fa('times')}</button></div>`).join('')
    + `<button class="anx anx-mais" data-acao="anexar" data-tip="Anexar mais arquivos">${fa('plus')}<small>Adicionar</small></button>`
    + (L.length > 1 ? `<span class="anx-tot">${L.length} anexos</span>` : '') : '';
}
function abrirMenuRespostas(filtro = '') {
  const menu = RAIZ.querySelector('#cmp-menu'); if (!menu) return;
  const c = atual();
  const itens = RESPOSTAS.filter(r => !filtro || sem(r.k + ' ' + r.t).includes(sem(filtro)));
  if (!itens.length) { fecharMenu(); return; }
  menu.innerHTML = `<div class="menu-tit">${fa('bolt')} Respostas prontas <small>↑↓ para escolher · Enter para usar</small></div>` +
    itens.map((r, i) => `<button class="${i === 0 ? 'foco' : ''}" data-resp="${r.k}" role="option"><b>/${r.k}</b><span>${esc(r.t)}</span><small>${esc(r.tx.replace('{nome}', primeiro(c.nome)))}</small></button>`).join('');
  menu.hidden = false;
}
function fecharMenu() { const m = RAIZ.querySelector('#cmp-menu'); if (m) m.hidden = true; }
function usarResposta(k) {
  const r = RESPOSTAS.find(x => x.k === k), c = atual();
  $ta.value = r.tx.replace('{nome}', primeiro(c.nome));
  S.rascunhos[c.id] = $ta.value;
  fecharMenu(); autoAltura(); $ta.focus();
  $ta.setSelectionRange($ta.value.length, $ta.value.length);
}

function enviar() {
  const c = atual(); if (!c || c.dono !== 'eu') return;
  const tx = $ta.value.trim();
  if (!tx && !S.anexos.length) { $ta.focus(); return; }
  const m = { de: S.modo === 'nota' ? 'n' : 'a', s: agora(), tx };
  if (S.respondendo) m.cita = S.respondendo;
  if (S.anexos.length) m.anexos = S.anexos.slice();
  c.msgs.push(m);
  if (m.de === 'a') { c.pausado = null; S.sugFechada[c.id] = true; }
  delete S.rascunhos[c.id];
  delete S.novasDesde[c.id];
  S.respondendo = null; S.anexos = [];
  $ta.value = ''; autoAltura(); pintarCita(); pintarAnexo();
  renderMsgs('fim'); renderLista();
  if (m.de === 'a') simularResposta(c);
}

/* o cliente responde sozinho, para a demonstração mostrar o "digitando" e a espera recomeçar */
function simularResposta(c) {
  if (!c.resp || !c.resp.length || c.simulando) return;
  c.simulando = true;
  setTimeout(() => {
    if (c.dono !== 'eu') { c.simulando = false; return; }
    c.digitando = true; if (S.sel === c.id) renderMsgs();
    setTimeout(() => {
      c.digitando = false; c.simulando = false;
      if (c.dono !== 'eu') return;
      const tx = c.resp.shift();
      receber(c, tx);
      if (/obrigad|valeu/i.test(tx)) { c.agradeceu = true; c.sug = `Que bom que deu certo, ${primeiro(c.nome)}! Posso te ajudar em mais alguma coisa?`; S.sugFechada[c.id] = false; }
    }, 3200);
  }, 1800);
}
function receber(c, tx) {
  c.msgs.push({ de: 'c', s: agora(), tx });
  if (S.sel === c.id && !document.hidden) {
    renderMsgs('nova');
    
  } else {
    c.nao = (c.nao || 0) + 1;
    if (S.novasDesde[c.id] == null) S.novasDesde[c.id] = c.msgs.length - 1;
    piscarTitulo(c);
  }
  renderLista();
}

/* ------------------------------ coluna direita ------------------------------ */
/* coluna da direita: fixa, ou recolhida num trilho estreito (como o menu do sistema recolhido).
   Recolhida, abre por cima do chat ao passar o mouse nas setas e fecha ao sair; clicar nas
   setas fixa a coluna de novo */
$dir.innerHTML = `
  <div class="dir-trilho">
    <div class="tr-cab col-cab"><button class="bt-ic dir-abrir" data-acao="fixar-dir" aria-label="Fixar o painel do cliente" data-tip="Fixar o painel do cliente">${fa('angle-double-left')}</button></div>
    <button class="tr-ic" data-acao="ir-sec" data-sec="0" data-tip="Cliente">${fa('user')}</button>
    <button class="tr-ic" data-acao="ir-sec" data-sec="1" data-tip="Atendimento">${IC.prot}</button>
    <button class="tr-ic vc" data-acao="ir-sec" data-sec="2" data-tip="Resumo do Vicenti">${ICO_VICENTI}</button>
    <button class="tr-ic" data-acao="ir-sec" data-sec="3" data-tip="Últimos atendimentos">${fa('history')}</button>
    <button class="tr-ic" data-acao="ir-sec" data-sec="4" data-tip="Trilhas de conhecimento sugeridas">${fa('graduation-cap')}</button>
  </div>
  <div class="dir-painel" id="dir-painel"></div>`;
const $painel = $dir.querySelector('#dir-painel');
let tEspia = null;
function pintarDir() {
  const grade = RAIZ.querySelector('.at-grade');
  grade.classList.toggle('dir-rec', !S.direita);
  grade.classList.toggle('sem-conv', !atual());
  $dir.classList.toggle('espiando', !S.direita && S.espiando);
}
/* ícones da barra recolhida: abrem o painel por cima do chat e rolam suavemente até a seção, que pisca de leve */
function irParaSecao(i) {
  clearTimeout(tEspia); travaEspia = false;
  const abrindo = !S.espiando;
  if (abrindo) { S.espiando = true; pintarDir(); }
  const secs = $painel.querySelectorAll('.dir-sec'); const sec = secs[i]; if (!sec) return;
  $dir.querySelectorAll('.tr-ic').forEach((b, k) => b.classList.toggle('on', k === i));
  /* com o painel ainda escondido o navegador ignora a rolagem: espera ele aparecer */
  const rolar = () => {
    const alvo = i === 0 ? 0 : $painel.scrollTop + sec.getBoundingClientRect().top - $painel.getBoundingClientRect().top - 8;
    $painel.scrollTo({ top: alvo, behavior: 'smooth' });
    sec.classList.remove('ancorada'); void sec.offsetWidth; sec.classList.add('ancorada');
  };
  if (abrindo) setTimeout(rolar, 60); else rolar();
}
function espiar(on) {
  clearTimeout(tEspia);
  if (S.direita) return;
  tEspia = setTimeout(() => { S.espiando = on; pintarDir(); }, on ? 60 : 280);
}
/* ao recolher, a barra fica sob o mouse: só abre de novo depois que o mouse sair dela e voltar */
let travaEspia = false;
function travarEspiar() {
  travaEspia = true;
  const solta = ev => {
    const r = $dir.querySelector('.dir-trilho').getBoundingClientRect();
    const fora = ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
    if (fora) { travaEspia = false; document.removeEventListener('mousemove', solta); }
  };
  document.addEventListener('mousemove', solta);
}
/* qualquer ponto da barra recolhida abre o painel por cima do chat */
$dir.querySelector('.dir-trilho').addEventListener('mouseenter', () => { if (!travaEspia) espiar(true); });
$dir.addEventListener('mouseleave', () => espiar(false));
$painel.addEventListener('mouseenter', () => { if (S.espiando) espiar(true); });
/* trilhas da Central de Treinamentos: vídeos ligados ao assunto e à tela do atendimento */
const TRILHA_MOD = { FP: 'Folha de Pagamento', PC: 'Prestação de Contas', AR: 'Arrecadação', CO: 'Contabilidade', CM: 'Compras e Licitações', ED: 'Educação' };
const VIDEO_EXTRA = {
  FP: ['Rotina mensal da folha, do cálculo ao eSocial', 'Conferindo os relatórios antes de fechar a competência'],
  PC: ['Como montar a remessa de prestação de contas', 'Lendo os relatórios de inconsistência'],
  AR: ['Calendário tributário e geração de guias', 'Baixas e conciliação da arrecadação'],
  CO: ['Execução orçamentária no dia a dia', 'Conferências de fim de mês na contabilidade'],
  CM: ['Do pedido ao contrato: o fluxo de compras', 'Publicações obrigatórias no portal da transparência'],
};
function videosDe(c) {
  const mod = (c.artigos[0] ? c.artigos[0].tela : c.tela || 'FP').slice(0, 2);
  const base = c.artigos.map(a => ({ t: a.t, tela: a.tela }));
  (VIDEO_EXTRA[mod] || []).forEach(t => { if (base.length < 3) base.push({ t, tela: mod }); });
  return { mod, lista: base.map((v, i) => {
    const h = [...(v.t + c.id)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7);
    return { ...v, dur: `${3 + h % 9}:${pad(h % 60)}`, nivel: i === 0 ? 'Essencial' : h % 2 ? 'Intermediário' : 'Iniciante' };
  }) };
}
function trilhaHTML(c) {
  const { mod, lista } = videosDe(c);
  const min = lista.reduce((n, v) => n + parseInt(v.dur), 0);
  return `<p class="trilha-sub">Trilha <b>${TRILHA_MOD[mod] || 'Centi'}</b> · ${lista.length} vídeos · ${min} min</p>
    <ul class="videos">${lista.map((v, i) => `<li>
      <button class="vid-thumb" data-acao="video" data-i="${i}" data-tip="Assistir">${fa('play')}<small>${v.dur}</small></button>
      <div class="vid-tx"><span>${esc(v.t)}</span><small>${v.tela} · ${v.nivel}</small></div>
      <button class="bt-ic vid-env" data-acao="enviar-video" data-i="${i}" data-tip="Enviar o vídeo ao cliente no chat">${fa('paper-plane')}</button></li>`).join('')}</ul>`;
}
function renderDir() {
  const c = atual(); if (!c) { $painel.innerHTML = ''; return; }
  const u = ultimaConversa(c);
  $painel.innerHTML = `
    <div class="cli-topo col-cab">
      <span class="av">${fa('user')}</span>
      <div class="cli-nome"><h3 data-tip="${esc(c.nome)}">${esc(c.nome)}</h3><small>${esc(c.ent)}</small></div>
      <span class="div-v"></span>
      <button class="bt-ic dir-recolher" data-acao="recolher-dir" aria-label="Recolher o painel do cliente" data-tip="Recolher o painel">${fa('angle-double-right')}</button>
    </div>
    <section class="dir-sec cli">
      <div class="cli-selos">
        ${c.recorrente ? `<span class="selo rec" data-tip="Chamados deste cliente nos últimos 7 dias">${fa('redo-alt')} recorrente · ${c.recorrente} em 7 dias</span>` : ''}
        <span class="selo">${fa('user-graduate')} ${esc(c.perfil)}</span>
        <span class="selo humor-${sem(c.humor).replace(/a$/, 'o')}" data-tip="Humor lido pelo Vicenti na conversa">${fa(/irritad/i.test(c.humor) ? 'angry' : /ansios/i.test(c.humor) ? 'meh' : 'smile')} ${esc(c.humor)}</span>
        <span class="selo vc">${ICO_VICENTI} veio do Vicenti</span>
      </div>
      <ul class="cli-dados">
        <li>${fa('envelope')}<span>${esc(c.email)}</span><button class="bt-copiar" data-copiar="${esc(c.email)}" data-tip="Copiar e-mail">${fa('copy', 'far')}</button></li>
        <li>${fa('phone-alt')}<span class="num">${esc(c.tel)}</span><button class="bt-copiar" data-copiar="${esc(c.tel)}" data-tip="Copiar telefone">${fa('copy', 'far')}</button></li>
        <li>${fa('briefcase')}<span>${esc(c.carteira)}</span></li>
        <li>${fa('users')}<span>${esc(c.equipe)}</span></li>
      </ul>
    </section>
    <section class="dir-sec">
      <h4 class="sec-tit">${IC.prot} Atendimento</h4>
      <dl class="at-dados">
        <div><dt>Protocolo</dt><dd class="cp-hover"><b class="num">${c.prot}</b><button class="bt-copiar" data-copiar="${c.prot}" data-tip="Copiar protocolo">${fa('copy', 'far')}</button></dd></div>
        <div><dt>Status</dt><dd><span class="selo ${c.dono === 'fila' ? 'at' : 'ok'}"><i class="pt"></i>${c.dono === 'fila' ? 'Na fila' : 'Em andamento'}</span></dd></div>
        <div><dt>Módulo</dt><dd><span class="tag-mod" data-tip="${esc(c.modNome)}">${c.mod}</span></dd></div>
        <div><dt>Tela</dt><dd>${c.tela}</dd></div>
        <div><dt>Início</dt><dd class="num">${c.ini || hm(seg(c.ini || '14:35'))}</dd></div>
        <div><dt>Tempo total</dt><dd class="num"><span data-relogio-total="${c.id}">${tempo(agora() - seg(c.ini))}</span></dd></div>
      </dl>
    </section>
    <section class="dir-sec resumo">
      <div class="sec-cab sec-tit"><h4>${ICO_VICENTI} Resumo do Vicenti</h4>
        <span class="esp"></span>
        <button class="bt-ic p" data-acao="copiar-resumo" data-tip="Copiar o resumo">${fa('copy', 'far')}</button>
        <button class="bt-ic p" data-acao="recarregar-resumo" data-tip="Atualizar o resumo com as últimas mensagens">${fa('sync-alt')}</button>
      </div>
      <fieldset class="rs-bloco"><legend>${fa('exclamation-circle')} Problema</legend><p>${esc(c.resumo.prob)}</p></fieldset>
      <fieldset class="rs-bloco"><legend>${fa('check-circle')} O que já foi feito</legend><p>${esc(c.resumo.feito)}</p></fieldset>
      <fieldset class="rs-bloco prox"><legend>${fa('arrow-circle-right')} Próximo passo sugerido</legend><p>${esc(c.resumo.prox)}</p></fieldset>
      <small class="rs-quando">Atualizado às ${hm(u ? u.s : seg(c.ini))}</small>
    </section>
    <section class="dir-sec">
      <h4 class="sec-tit">${fa('history')} Últimos atendimentos do cliente</h4>
      ${c.hist.length ? `<ul class="hist">${c.hist.map(h => `<li><button data-acao="historico"><span class="d num">${h.d}</span><span class="t">${esc(h.tx)}</span><small>${h.st} · ${h.an}</small></button></li>`).join('')}</ul>` : '<p class="nada">Primeiro atendimento deste cliente nos últimos 90 dias.</p>'}
    </section>
    <section class="dir-sec">
      <h4 class="sec-tit">${fa('graduation-cap')} Trilhas de conhecimento sugeridas</h4>
      ${trilhaHTML(c)}
    </section>`;
}

/* ------------------------------ tela sem conversa ------------------------------ */
function vazioChatHTML() {
  const h = Math.floor(agora() / 3600);
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const nVoce = meus().filter(c => situacao(c).tipo === 'voce').length;
  return `<div class="chat-vazio">
    <span class="cv-ic">${fa('inbox')}</span>
    <h1>${saud}, ${primeiro(EU.nome)}!</h1>
    <p>${S.status === 'indisp' ? 'Você está <b>indisponível</b>: novos atendimentos não chegam para você.' : nVoce ? `Você tem <b>${nVoce} cliente(s) esperando a sua resposta</b>.` : meus().length ? 'Escolha um atendimento na lista para continuar.' : 'Nenhum atendimento com você agora.'}</p>
    <div class="cv-acoes">
      ${S.status !== 'disp' ? `<button class="bt bt-pri bt-g" data-acao="ficar-disp">${fa('toggle-on')} Ficar disponível</button>` : ''}
      ${nVoce ? `<button class="bt bt-pri bt-g" data-acao="proximo">${fa('reply')} Responder o próximo</button>` : ''}
      ${fila().length ? `<button class="bt bt-cont bt-g" data-acao="ver-fila">${fa('inbox')} Ver disponíveis (${fila().length})</button>` : ''}
    </div>
    <div class="cv-dia">
      <div><small>Atendidos hoje</small><b class="num">${S.feitos}</b></div>
      <div><small>Tempo médio</small><b class="num">${S.tmaMin} min</b></div>
      <div><small>1ª resposta média</small><b class="num ${S.primeiraSeg <= META_RESPOSTA ? 'bom' : 'ruim'}">${Math.floor(S.primeiraSeg / 60)}'${pad(S.primeiraSeg % 60)}''</b><em>meta 2 min</em></div>
      <div><small>Fila da carteira</small><b class="num">${fila().length}</b></div>
    </div>
    <p class="cv-atalhos"><kbd>Alt</kbd>+<kbd>↑</kbd><kbd>↓</kbd> trocar de conversa · <a href="#" data-acao="atalhos">todos os atalhos</a></p>
  </div>`;
}

/* --------------------------------- ações --------------------------------- */
function selecionar(id) {
  const c = conv(id); if (!c) return;
  if (S.sel && $ta && atual()) { const v = $ta.value; if (v.trim()) S.rascunhos[S.sel] = v; }
  if (S.sel !== id) { if (S.sel) delete S.novasDesde[S.sel]; S.respondendo = null; S.anexos = []; S.modo = 'resp'; }
  if (c.nao) { if (S.novasDesde[id] == null) S.novasDesde[id] = Math.max(0, c.msgs.length - c.nao); c.nao = 0; }
  S.sel = id;
  if (c.dono === 'fila' && S.aba !== 'fila') S.aba = 'fila';
  if (c.dono === 'eu' && S.aba !== 'meus') S.aba = 'meus';
  pararPisca();
  renderLista(); renderChat();
  if ($ta && c.dono === 'eu') $ta.focus({ preventScroll: true });
}
function assumir(id) {
  const c = conv(id); if (!c || S.status === 'indisp') return;
  c.dono = 'eu'; c.ord = ++S.ordAt;
  c.msgs.push({ de: 'e', s: agora(), tx: 'Você assumiu o atendimento', ico: 'hand-paper' });
  S.aba = 'meus';
  toast(`${fa('hand-paper')} Você assumiu o atendimento de <b>${esc(doisNomes(c.nome))}</b>.`);
  renderEsqDia(); selecionar(id);
}
function proximo(passo) {
  const lista = S.aba === 'meus' ? ordemMeus().map(x => x.c.id) : fila().filter(casaBusca).map(c => c.id);
  if (!lista.length) return;
  const i = lista.indexOf(S.sel);
  selecionar(lista[i < 0 ? 0 : (i + passo + lista.length) % lista.length]);
}
function sair(c, msg) {
  CONVERSAS.splice(CONVERSAS.indexOf(c), 1);
  delete S.rascunhos[c.id];
  const prox = ordemMeus()[0];
  S.sel = prox && situacao(prox.c).tipo === 'voce' ? prox.c.id : null;
  toast(msg);
  renderEsqDia(); renderLista(); renderChat();
}
function pausar() {
  const c = atual();
  if (c.pausado) { c.pausado = null; c.msgs.push({ de: 'e', s: agora(), tx: 'Você retomou a contagem do tempo', ico: 'play' }); }
  else { c.pausado = agora(); c.msgs.push({ de: 'e', s: agora(), tx: 'Você pausou a contagem do tempo', ico: 'pause' }); }
  renderChat(); renderLista();
}
function copiar(tx, rot = 'Copiado', bt) {
  try { navigator.clipboard.writeText(tx).catch(() => {}); } catch {}
  /* sem janela de aviso: o ícone vira um ✓ por um instante */
  if (bt) { const i = bt.querySelector('i'); if (i) { const c = i.className; i.className = 'fas fa-check'; bt.classList.add('copiado'); setTimeout(() => { i.className = c; bt.classList.remove('copiado'); }, 1200); } }
}

/* título do atendimento: sugerido pelo Vicenti na triagem, o analista pode reescrever.
   Pelo ícone, o texto todo fica selecionado (é só digitar o novo); clicando no título,
   o cursor fica no ponto clicado, para incluir ou apagar só um trecho */
function editarTitulo(ev) {
  const c = atual(); if (!c) return;
  const h = RAIZ.querySelector('.cab-tit'); if (!h || h.classList.contains('editando')) return;
  const tx = h.querySelector('.tit-tx');
  let pos = null;
  if (ev) {
    const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(ev.clientX, ev.clientY)
      : (document.caretPositionFromPoint && (p => p && { startContainer: p.offsetNode, startOffset: p.offset })(document.caretPositionFromPoint(ev.clientX, ev.clientY)));
    if (r && tx.contains(r.startContainer)) pos = r.startOffset;
  }
  $dica.classList.remove('on');
  h.classList.add('editando');
  h.innerHTML = `<input class="tit-in" value="${esc(c.assunto)}" maxlength="140" aria-label="Título do atendimento"><button class="bt-ic p tit-ok" data-tip="Salvar (Enter)">${fa('check')}</button>`;
  const inp = h.querySelector('input');
  inp.focus();
  if (pos == null) inp.select(); else inp.setSelectionRange(pos, pos);
  let feito = false;
  const fechar = salvar => {
    if (feito) return; feito = true;
    const v = inp.value.trim();
    if (salvar && v && v !== c.assunto) {
      c.assunto = v; c.tituloEditado = true;
      c.msgs.push({ de: 'e', s: agora(), tx: 'Você editou o título do atendimento', ico: 'pen' });
      toast(`${fa('pen')} Título atualizado.`, { curto: true });
    }
    const texto = $ta ? $ta.value : '';
    renderChat();
    if ($ta) { $ta.value = texto; autoAltura(); }
  };
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); fechar(true); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(false); }
  });
  inp.addEventListener('blur', () => setTimeout(() => fechar(true), 120));
  h.querySelector('.tit-ok').addEventListener('mousedown', e => { e.preventDefault(); fechar(true); });
}

/* Vicenti só para o analista: resumo, próxima resposta, base de conhecimento */
function acionarFull() {
  const c = atual(); if (!c || statusFull(c).k !== 'livre') return;
  c.full = true; S.fullEm = { ord: c.ord, nome: c.nome };
  c.msgs.push({ de: 'n', s: agora(), tx: '@VicentiFULL Analise este atendimento por completo' });
  c.vcPensando = true; renderMsgs('fim');
  setTimeout(() => {
    c.vcPensando = false;
    c.msgs.push({ de: 'vp', s: agora(), full: true, tx: `Análise completa do atendimento:\n\n${c.resumo.prob}\n\nO que já foi feito: ${c.resumo.feito}\n\nCaminho recomendado: ${c.resumo.prox}`
      + (c.artigos && c.artigos.length ? '\n\nArtigos que ajudam:\n' + c.artigos.map(a => `• ${a.t} (${a.tela})`).join('\n') : '') });
    if (S.sel === c.id) renderMsgs('fim');
  }, 1800);
}
function perguntarVicenti(tipo) {
  const c = atual();
  const pedido = { resumo: 'Resuma a conversa até aqui', proxima: 'Sugira a próxima resposta', base: 'Busque na base de conhecimento' }[tipo];
  c.msgs.push({ de: 'n', s: agora(), tx: `@Vicenti ${pedido}` });
  c.vcPensando = true; renderMsgs('fim');
  setTimeout(() => {
    c.vcPensando = false;
    const tx = tipo === 'resumo' ? `${c.resumo.prob}\n\nJá feito: ${c.resumo.feito}\n\nPróximo passo: ${c.resumo.prox}`
      : tipo === 'proxima' ? c.sug
      : 'Encontrei estes artigos:\n' + c.artigos.map(a => `• ${a.t} (${a.tela})`).join('\n');
    c.msgs.push({ de: 'vp', s: agora(), tx });
    if (S.sel === c.id) renderMsgs('fim');
  }, 1400);
}

/* --------------------------------- popovers --------------------------------- */
let $pop = null;
function fecharPop() { if ($pop) { $pop.remove(); $pop = null; } }
function abrirPop(ancora, html, onClick, alinhar = 'esq') {
  fecharPop();
  $pop = document.createElement('div');
  $pop.className = 'at-pop';
  $pop.innerHTML = html;
  RAIZ.appendChild($pop);
  const r = ancora.getBoundingClientRect(), pr = $pop.getBoundingClientRect();
  let top = r.bottom + 6;
  if (top + pr.height > innerHeight - 8) top = r.top - pr.height - 6;
  let left = alinhar === 'dir' ? r.right - pr.width : r.left;
  left = Math.max(8, Math.min(left, innerWidth - pr.width - 8));
  Object.assign($pop.style, { top: top + 'px', left: left + 'px' });
  $pop.addEventListener('click', e => { const b = e.target.closest('[data-op]'); if (b) { onClick(b.dataset.op, b); } });
  const f = $pop.querySelector('button'); if (f) f.focus({ preventScroll: true });
}
function popStatus(bt) {
  abrirPop(bt, `
    <button data-op="disp" class="${S.status === 'disp' ? 'on' : ''}"><i class="pt ok"></i>Disponível<small>Recebe novos atendimentos</small></button>
    <div class="pop-sub"><span><i class="pt pa"></i>Pausa</span>${PAUSAS.map(p => `<button data-op="pausa:${p}" class="${S.pausa && S.pausa.motivo === p ? 'on' : ''}">${p}</button>`).join('')}</div>
    <button data-op="indisp" class="${S.status === 'indisp' ? 'on' : ''}"><i class="pt in"></i>Indisponível<small>Não recebe novos atendimentos</small></button>`,
  op => {
    if (op.startsWith('pausa:')) { S.status = 'pausa'; S.pausa = { motivo: op.slice(6), ini: agora() }; toast(`${fa('coffee')} Pausa iniciada: ${op.slice(6)}. A sua fila fica parada.`); }
    else { S.status = op; S.pausa = null; toast(op === 'disp' ? `${fa('check-circle')} Você está disponível.` : `${fa('moon')} Você está indisponível.`); }
    fecharPop(); pintarStatus();
  });
}
function pintarStatus() { RAIZ.querySelector('#st-wrap').innerHTML = statusHTML(); renderLista(); if (!atual()) renderChat(); else if (atual().dono === 'fila') renderChat(); }
function popVicenti(bt) {
  abrirPop(bt, `<div class="pop-tit vc-tit">${ICO_VICENTI} Perguntar ao Vicenti <small>a resposta fica só para você</small></div>
    <button data-op="resumo" class="op-vc">${fa('align-left')}Resumir a conversa</button>
    ${(() => { const f = statusFull(atual());
      return `<button data-op="full" class="op-vc op-full ${f.k}" ${f.k === 'livre' ? '' : 'disabled aria-disabled="true"'}>${fa('rocket')}<span class="of-t">Acionar o VicentiFULL</span><span class="full-st ${f.k}">${f.k === 'livre' ? fa('check-circle') : f.k === 'aqui' ? fa('check-double') : fa('lock')}${f.pill}</span></button><p class="op-nota">${f.tx}</p>`; })()}`,
    op => { fecharPop(); if (op === 'full') acionarFull(); else perguntarVicenti(op); });
}

/* --------------------------------- modais --------------------------------- */
function modal({ cls = '', tit, sub = '', corpo, rodape }) {
  fecharPop();
  const el = document.createElement('div');
  el.className = 'at-modal-fundo';
  el.innerHTML = `<div class="at-modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(tit)}">
    <header><div><h2>${tit}</h2>${sub ? `<small>${sub}</small>` : ''}</div><button class="bt-ic" data-fechar data-tip="Fechar (Esc)">${fa('times')}</button></header>
    <div class="m-corpo">${corpo}</div>
    ${rodape ? `<footer>${rodape}</footer>` : ''}
  </div>`;
  RAIZ.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const fechar = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 180); if ($ta) $ta.focus({ preventScroll: true }); };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-fechar]')) fechar(); });
  el.fechar = fechar;
  return el;
}
const modalAberto = () => RAIZ.querySelector('.at-modal-fundo');

function modalFinalizar() {
  const c = atual();
  const inativo = situacao(c).tipo === 'inativo';
  const pre = inativo ? 'inativo' : 'finalizado';
  const sugere = c.agradeceu ? 'O cliente agradeceu e confirmou a solução.' : inativo ? 'O cliente está sem responder há mais de 15 minutos.' : '';
  const op = (v, ic, t, d, dis) => `<label class="opcao ${dis ? 'dis' : ''}"><input type="radio" name="fim" value="${v}" ${v === pre ? 'checked' : ''} ${dis ? 'disabled' : ''}>
    <span class="op-ic">${fa(ic)}</span><span class="op-tx"><b>${t}</b><small>${d}</small></span>${v === pre && sugere ? `<span class="op-sug">${ICO_VICENTI} sugerido</span>` : ''}</label>`;
  const el = modal({
    cls: 'm-fim', tit: 'Finalizar atendimento',
    corpo: `
      ${sugere ? `<div class="m-sug">${ICO_VICENTI}<span><b>Vicenti:</b> ${sugere}</span></div>` : ''}
      <p class="m-perg">Como você quer encerrar este atendimento?</p>
      <div class="opcoes">
        ${op('finalizado', 'check-circle', 'Finalizado', 'Encerra o chat e o ticket. Use quando a dúvida foi resolvida.')}
        ${op('andamento', 'spinner', 'Em andamento', 'Encerra o chat e mantém o ticket em andamento na sua fila. Use quando ainda há trabalho a fazer.')}
        ${op('inativo', 'user-clock', 'Finalizar por inatividade', inativo ? 'Encerra o chat e o ticket porque o cliente não respondeu.' : 'Disponível depois de 15 minutos sem resposta do cliente.', !inativo)}
      </div>
      <label class="campo"><span>Classificação do assunto <em class="sug-ic-tx">${ICO_VICENTI} sugerida pelo Vicenti</em></span>
        <select id="fim-classe">${CLASSES.map(k => `<option ${k === c.classe ? 'selected' : ''}>${k}</option>`).join('')}</select>
      </label>
      <label class="campo"><span>Observação para o ticket <em>opcional</em></span>
        <textarea id="fim-obs" rows="2" placeholder="Ex.: orientado a gerar a remessa na FP031."></textarea>
      </label>`,
    rodape: `<button class="bt bt-cont" data-fechar>Cancelar</button><button class="bt bt-pri" id="fim-ok">${fa('check-circle')} Finalizar</button>`,
  });
  el.querySelector('#fim-ok').addEventListener('click', () => {
    const v = el.querySelector('input[name="fim"]:checked').value;
    const cls = el.querySelector('#fim-classe').value;
    el.fechar();
    S.feitos++;
    const txt = { finalizado: 'finalizado: chat e ticket encerrados', andamento: 'encerrado: o ticket continua em andamento', inativo: 'finalizado por inatividade' }[v];
    sair(c, `${fa('check-circle')} Atendimento de <b>${esc(doisNomes(c.nome))}</b> ${txt} · ${cls}.`);
  });
}

function modalTransferir() {
  const c = atual();
  let destino = null, aba = 'analista';
  const el = modal({
    cls: 'm-transf', tit: 'Transferir atendimento', sub: `${esc(c.nome)} · protocolo ${c.prot}`,
    corpo: `
      <div class="seg" role="tablist"><button data-seg="analista" class="on">${fa('user')} Para um analista</button><button data-seg="equipe">${fa('users')} Para uma equipe</button></div>
      <label class="at-busca p">${fa('search')}<input type="search" id="tf-busca" placeholder="Buscar analista"></label>
      <div class="tf-lista" id="tf-lista"></div>
      <label class="campo"><span>Nota de passagem <em>obrigatória · quem recebe lê antes de responder</em></span>
        <textarea id="tf-nota" rows="3" placeholder="O que o cliente precisa e o que você já fez."></textarea>
      </label>
      <button class="bt bt-cont bt-p" id="tf-gerar">${ICO_VICENTI} Escrever com o resumo do Vicenti</button>`,
    rodape: `<button class="bt bt-cont" data-fechar>Cancelar</button><button class="bt bt-pri" id="tf-ok" disabled>${fa('exchange-alt')} Transferir</button>`,
  });
  const $l = el.querySelector('#tf-lista'), $b = el.querySelector('#tf-busca'), $n = el.querySelector('#tf-nota'), $ok = el.querySelector('#tf-ok');
  const pode = () => { $ok.disabled = !(destino && $n.value.trim().length >= 10); };
  const pinta = () => {
    const q = sem($b.value);
    if (aba === 'analista') {
      const ordem = { livre: 0, ocupado: 1, pausa: 2, indisp: 3 };
      $l.innerHTML = ANALISTAS.filter(a => !q || sem(a.u + ' ' + a.eq).includes(q)).sort((a, b) => ordem[a.st] - ordem[b.st]).map(a => {
        const [t, k] = ST_ANALISTA[a.st];
        const dis = a.st === 'indisp';
        return `<label class="tf-item ${dis ? 'dis' : ''}"><input type="radio" name="tf" value="${a.u}" ${destino === a.u ? 'checked' : ''} ${dis ? 'disabled' : ''}>
          <span class="av p">${a.u.split('.').map(p => p[0]).join('').toUpperCase()}</span><span class="tf-tx"><b>${a.u}</b><small>${a.eq}</small></span>
          <span class="selo ${k}"><i class="pt"></i>${t}${a.n ? ` · ${a.n}` : ''}</span></label>`;
      }).join('') || '<p class="nada">Nenhum analista encontrado.</p>';
    } else {
      $l.innerHTML = EQUIPES.filter(e => !q || sem(e.nome + ' ' + e.area).includes(q)).map(e => `<label class="tf-item"><input type="radio" name="tf" value="${e.nome}" ${destino === e.nome ? 'checked' : ''}>
        <span class="av p eq">${fa('users')}</span><span class="tf-tx"><b>${e.nome}</b><small>${e.area}</small></span>
        <span class="tf-info"><span class="selo ok"><i class="pt"></i>${e.on} online</span><small>${e.fila} na fila</small></span></label>`).join('');
    }
  };
  pinta();
  $b.addEventListener('input', pinta);
  $l.addEventListener('change', e => { destino = e.target.value; pode(); });
  $n.addEventListener('input', pode);
  el.querySelectorAll('[data-seg]').forEach(b => b.addEventListener('click', () => {
    aba = b.dataset.seg; destino = null;
    el.querySelectorAll('[data-seg]').forEach(x => x.classList.toggle('on', x === b));
    $b.placeholder = aba === 'analista' ? 'Buscar analista' : 'Buscar equipe';
    pinta(); pode();
  }));
  el.querySelector('#tf-gerar').addEventListener('click', () => { $n.value = `${c.resumo.prob}\nJá feito: ${c.resumo.feito}\nPróximo passo: ${c.resumo.prox}`; pode(); $n.focus(); });
  $ok.addEventListener('click', () => { el.fechar(); sair(c, `${fa('exchange-alt')} Atendimento de <b>${esc(doisNomes(c.nome))}</b> transferido para <b>${esc(destino)}</b>.`); });
  setTimeout(() => $b.focus(), 50);
}

function modalImagem(tela) {
  modal({ cls: 'm-img', tit: `Print da ${tela}`, corpo: `<div class="img-grande">${printSVG(tela, tela === 'AR044' ? 4 : 2)}</div>` });
}
function modalAtalhos() {
  const k = (...t) => t.map(x => `<kbd>${x}</kbd>`).join('+');
  const A = [
    [k('Alt', '↑') + ' ' + k('Alt', '↓'), 'Conversa anterior / próxima'],
    [k('Enter'), 'Enviar a mensagem'],
    [k('Shift', 'Enter'), 'Quebrar linha'],
    [k('/'), 'Respostas prontas (no começo do texto)'],
    [k('Alt', 'N'), 'Alternar entre Responder e Conversa interna'],
    [k('Esc'), 'Fechar janelas e menus'],
    [k('?'), 'Mostrar esta lista'],
  ];
  modal({ cls: 'm-atalhos', tit: 'Atalhos de teclado', corpo: `<dl class="atalhos">${A.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>` });
}

/* --------------------------------- avisos --------------------------------- */
/* esta tela não mostra janelas de notificação: os avisos ficam nos próprios elementos (contadores, ícones) */
function toast() { /* sem janelas suspensas */ }
const TITULO = document.title;
let pisca = null;
function piscarTitulo(c) {
  pararPisca();
  let on = false;
  pisca = setInterval(() => { on = !on; document.title = on ? `● Nova mensagem · ${doisNomes(c.nome)}` : TITULO; }, 1000);
}
function pararPisca() { if (pisca) { clearInterval(pisca); pisca = null; document.title = TITULO; } }
window.addEventListener('focus', () => { const c = atual(); if (c && !c.nao) pararPisca(); });

/* --------------------------------- eventos --------------------------------- */
RAIZ.addEventListener('click', e => {
  const t = e.target;
  if ($pop && !t.closest('.at-pop') && !t.closest('[data-acao="status"],[data-acao="vicenti"]')) fecharPop();
  const assumirBt = t.closest('[data-assumir]');
  if (assumirBt) { e.stopPropagation(); assumir(assumirBt.dataset.assumir); return; }
  const cp = t.closest('[data-copiar]');
  if (cp) { copiar(cp.dataset.copiar, 'Copiado', cp); return; }
  const gbt = t.closest('[data-grupo-bt]');
  if (gbt) {
    const k = gbt.dataset.grupoBt, g = gbt.closest('.grupo-k'), rec = !g.classList.contains('recolhido');
    if (rec) S.recolhidos.add(k); else S.recolhidos.delete(k);
    g.classList.remove('pronto'); g.classList.toggle('recolhido', rec);
    gbt.setAttribute('aria-expanded', String(!rec)); gbt.dataset.tip = rec ? 'Expandir' : 'Recolher';
    clearTimeout(g._t); if (!rec) g._t = setTimeout(() => g.classList.add('pronto'), 260);
    return;
  }
  const card = t.closest('[data-card]');
  if (card) { selecionar(card.dataset.card); return; }
  const aba = t.closest('[data-aba]');
  if (aba) { S.aba = aba.dataset.aba; renderLista(); return; }
  const cpm = t.closest('[data-copiar-msg]');
  if (cpm) { copiar(atual().msgs[+cpm.dataset.copiarMsg].tx || '', 'Mensagem copiada', cpm); return; }
  const rsp = t.closest('[data-responder]');
  if (rsp) { const c = atual(), m = c.msgs[+rsp.dataset.responder]; S.respondendo = { autor: m.de === 'c' ? doisNomes(c.nome) : 'você', tx: (m.tx || 'imagem').slice(0, 140) }; S.modo = 'resp'; pintarModo(); pintarCita(); $ta.focus(); return; }
  const img = t.closest('[data-img]');
  if (img) { modalImagem(img.dataset.img); return; }
  const resp = t.closest('[data-resp]');
  if (resp) { usarResposta(resp.dataset.resp); return; }
  const a = t.closest('[data-acao]');
  if (!a) return;
  const c = atual();
  switch (a.dataset.acao) {
    case 'status': $pop ? fecharPop() : popStatus(a); break;
    case 'ficar-disp': S.status = 'disp'; S.pausa = null; pintarStatus(); toast(`${fa('check-circle')} Você está disponível.`); break;
    case 'ver-fila': S.aba = 'fila'; renderLista(); break;
    case 'proximo': { const p = ordemMeus()[0]; if (p) selecionar(p.c.id); break; }
    case 'recolher-dir': clearTimeout(tEspia); travarEspiar(); S.direita = false; S.espiando = false; $dica.classList.remove('on'); pintarDir(); break;
    case 'ir-sec': irParaSecao(+a.dataset.sec); break;
    case 'fixar-dir': clearTimeout(tEspia); S.direita = true; S.espiando = false; $dica.classList.remove('on'); pintarDir(); break;
    case 'triagem': { const s = RAIZ.querySelector('#triagem'); const ab = s.classList.toggle('aberta'); a.setAttribute('aria-expanded', ab); a.querySelector('span').textContent = ab ? 'Ocultar a conversa com o Vicenti' : 'Ver a conversa com o Vicenti'; break; }
    case 'pausar': pausar(); break;
    case 'finalizar': modalFinalizar(); break;
    case 'transferir': modalTransferir(); break;
    case 'respostas': { const m = RAIZ.querySelector('#cmp-menu'); if (m.hidden) abrirMenuRespostas(); else fecharMenu(); break; }
    case 'anexar': RAIZ.querySelector('#arquivo').click(); break;
    case 'nota': S.modo = S.modo === 'nota' ? 'resp' : 'nota'; pintarModo(); $ta.focus(); break;
    case 'vicenti': $pop ? fecharPop() : popVicenti(a); break;
    case 'audio': toast(`${fa('microphone')} Gravação de áudio: fica para a próxima versão do protótipo.`); break;
    case 'enviar': enviar(); break;
    case 'sem-cita': S.respondendo = null; pintarCita(); $ta.focus(); break;
    case 'sem-anexo': S.anexos.splice(+a.dataset.i, 1); pintarAnexo(); break;
    case 'ir-fim': { const r = RAIZ.querySelector('#rolo'); r.scrollTo({ top: r.scrollHeight, behavior: 'smooth' }); break; }
    case 'copiar-resumo': copiar(`Problema: ${c.resumo.prob}\nJá feito: ${c.resumo.feito}\nPróximo passo: ${c.resumo.prox}`, 'Resumo copiado', a); break;
    case 'recarregar-resumo': { a.classList.add('girando'); setTimeout(() => { a.classList.remove('girando'); renderDir(); toast(`${ICO_VICENTI} Resumo atualizado com as últimas mensagens.`, { curto: true }); }, 900); break; }
    case 'historico': toast(`${fa('history')} Abriria a conversa do atendimento anterior.`); break;
    case 'video': toast(`${fa('play-circle')} Abriria o vídeo na Central de Treinamentos.`); break;
    case 'enviar-video': {
      if (!c || c.dono === 'fila') { toast(`${fa('info-circle')} Assuma o atendimento para enviar o vídeo.`); break; }
      const v = videosDe(c).lista[+a.dataset.i];
      const tx = `Este vídeo da Central de Treinamentos pode ajudar: "${v.t}" (${v.dur}) · treinamentos.centi.com.br/v/${sem(v.tela).toLowerCase()}-${+a.dataset.i + 1}`;
      $ta.value = ($ta.value.trim() ? $ta.value.trim() + '\n\n' : '') + tx; S.rascunhos[c.id] = $ta.value; S.modo = 'resp'; pintarModo(); autoAltura();
      $ta.focus(); $ta.setSelectionRange($ta.value.length, $ta.value.length); toast(`${fa('paper-plane')} Link do vídeo colocado na resposta. Revise e envie.`, { curto: true }); break;
    }
    case 'atalhos': e.preventDefault(); modalAtalhos(); break;
    case 'editar-titulo': editarTitulo(a.dataset.todo ? null : e); break;
  }
});
RAIZ.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-card]')) { e.preventDefault(); selecionar(e.target.dataset.card); }
});
document.addEventListener('keydown', e => {
  const mod = MAC ? e.metaKey : e.ctrlKey;
  const digitando = !!(e.target.matches && e.target.matches('input, textarea, select'));
  if (e.key === 'Escape') {
    if ($pop) { fecharPop(); return; }
    const m = modalAberto(); if (m) { m.fechar(); return; }
    if (S.respondendo) { S.respondendo = null; pintarCita(); return; }
  }
  if (modalAberto()) return;
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); proximo(e.key === 'ArrowDown' ? 1 : -1); return; }
  if (e.altKey && (e.code === 'KeyN') && $ta && atual() && atual().dono === 'eu') { e.preventDefault(); S.modo = S.modo === 'nota' ? 'resp' : 'nota'; pintarModo(); $ta.focus(); return; }
  if (!digitando && e.key === '?') { e.preventDefault(); modalAtalhos(); }
});

/* dica única (o title nativo duplicaria): data-tip vira um balão ao passar o mouse */
const $dica = document.createElement('div');
$dica.className = 'at-dica'; RAIZ.appendChild($dica);
RAIZ.addEventListener('mouseover', e => {
  const el = e.target.closest('[data-tip]');
  if (!el) { $dica.classList.remove('on'); return; }
  $dica.innerHTML = el.dataset.tip;
  const r = el.getBoundingClientRect();
  $dica.classList.add('on');
  const d = $dica.getBoundingClientRect();
  let top = r.top - d.height - 8; if (top < 8) top = r.bottom + 8;
  $dica.style.top = top + 'px';
  $dica.style.left = Math.max(8, Math.min(r.left + r.width / 2 - d.width / 2, innerWidth - d.width - 8)) + 'px';
});
RAIZ.addEventListener('mouseleave', () => $dica.classList.remove('on'));
RAIZ.addEventListener('mousedown', () => $dica.classList.remove('on'));

/* --------------------------------- relógio --------------------------------- */
let tique = 0;
setInterval(() => {
  tique++;
  RAIZ.querySelectorAll('[data-relogio]').forEach(el => {
    const c = conv(el.dataset.relogio); if (!c) return;
    const st = situacao(c);
    const cls = st.tipo === 'voce' || st.tipo === 'fila' ? st.nivel : st.tipo;
    el.className = `chip-esp ${cls}`;
    el.querySelector('.num').textContent = tempo(agora() - st.desde);
    el.dataset.tip = rotuloSituacao(c, st);
  });
  RAIZ.querySelectorAll('[data-relogio-total]').forEach(el => { const c = conv(el.dataset.relogioTotal); if (c) el.textContent = tempo(agora() - seg(c.ini)); });
  const p = RAIZ.querySelector('[data-relogio-pausa]');
  if (p && S.pausa) { const d = agora() - S.pausa.ini; p.textContent = `${Math.floor(d / 60)}:${pad(d % 60)}`; }
  if (tique % 15 === 0 && !(document.activeElement && document.activeElement.closest('#lista'))) renderLista();
}, 1000);

/* roteiro da demonstração: clientes que respondem e um novo chamado na fila */
setTimeout(() => { const c = conv('c5'); if (c && c.dono === 'eu') receber(c, 'Liberei a cota de dezembro, mas ainda aparece saldo insuficiente.'); }, 25000);
setTimeout(() => {
  if (conv('c10')) return;
  NOVO_NA_FILA.ini = hm(agora()); NOVO_NA_FILA.tri = [['v', hm(agora()), 'Oi, Paulo! Sou o Vicenti. Como posso ajudar?'], ['c', hm(agora()), 'Preciso reprocessar o IPTU 2027 depois de corrigir a planta de valores.']];
  CONVERSAS.push(NOVO_NA_FILA);
  toast(`${fa('inbox')} Novo atendimento na fila da carteira: <b>Paulo Rocha</b> · AR010.`, { abrir: 'c10' });
  renderEsqDia(); renderLista();
}, 50000);
setTimeout(() => { const c = conv('c4'); if (c && c.dono === 'eu') receber(c, 'Desculpa a demora, estava em reunião. Vou gerar de novo agora.'); }, 80000);

/* --------------------------------- início --------------------------------- */
montarEsq();
if (S.sel) selecionar(S.sel); else renderChat();
})();
