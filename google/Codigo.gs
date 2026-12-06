/**
 * Vapor do Bom — servidor da loja no Google (Apps Script + Planilha + Drive).
 *
 * O site (GitHub Pages) chama este script para:
 *   - criar pedidos, enviar comprovante e conversar no chat do pedido (qualquer pessoa, com o código do pedido);
 * e o PAINEL (esta mesma URL, aberta por você logado no Google) mostra pedidos, endereços, comprovantes e o chat.
 *
 * Instalação: veja google/COMO-INSTALAR.md
 */

var ABAS = {
  pedidos: ['id', 'token', 'criado_em', 'status', 'nome', 'whatsapp', 'email', 'cep', 'endereco', 'numero', 'complemento',
    'bairro', 'cidade', 'uf', 'itens', 'itens_json', 'subtotal', 'total_pix', 'pagamento', 'frete', 'comprovante_id',
    'rastreio', 'obs_cliente', 'atualizado_em', 'nao_lidas_loja', 'mostrar_vitrine'],
  mensagens: ['pedido_id', 'criado_em', 'autor', 'texto', 'anexo_id'],
  vitrine: ['id', 'criado_em', 'nome', 'cidade', 'produto', 'origem', 'pedido_id']
};
var STATUS = {
  aguardando: 'Aguardando pagamento',
  comprovante: 'Comprovante enviado',
  pago: 'Pagamento confirmado',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado'
};

/* ======================= instalação ======================= */

/** Rode UMA vez pelo editor (botão Executar). Cria as abas, a pasta de comprovantes e guarda o dono. */
function instalar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ABAS).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
    if (sh.getLastRow() === 0) {
      sh.appendRow(ABAS[nome]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, ABAS[nome].length).setFontWeight('bold').setBackground('#8618DC').setFontColor('#ffffff');
    }
  });
  var padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && ss.getSheets().length > 1) ss.deleteSheet(padrao);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PASTA_ID')) {
    var pasta = DriveApp.createFolder('Vapor do Bom — comprovantes');
    props.setProperty('PASTA_ID', pasta.getId());
  }
  props.setProperty('DONO', Session.getEffectiveUser().getEmail());
  if (!props.getProperty('PROXIMO_ID')) props.setProperty('PROXIMO_ID', '1001');
  Logger.log('Pronto! Dono: ' + props.getProperty('DONO') + ' · Pasta: ' + props.getProperty('PASTA_ID'));
}

/* ======================= entrada (site e painel) ======================= */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.acao) return json(rotear(p.acao, p));
  if (!ehDono()) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:40px">Esta é a área da loja. ' +
      'Entre com a conta Google da Vapor do Bom.</p>').setTitle('Vapor do Bom');
  }
  return HtmlService.createTemplateFromFile('Painel').evaluate()
    .setTitle('Painel · Vapor do Bom')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

/** O site envia JSON como texto (sem cabeçalhos especiais, para não precisar de CORS extra). */
function doPost(e) {
  var dados = {};
  try { dados = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json({ ok: false, erro: 'Dados inválidos.' }); }
  return json(rotear(dados.acao, dados));
}

function rotear(acao, d) {
  try {
    switch (acao) {
      case 'criar_pedido': return criarPedido(d);
      case 'ver_pedido': return verPedido(d);
      case 'enviar_mensagem': return mensagemCliente(d);
      case 'enviar_comprovante': return comprovanteCliente(d);
      case 'vitrine': return vitrinePublica();
      case 'ping': return { ok: true };
      default: return { ok: false, erro: 'Ação desconhecida.' };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, erro: 'Erro no servidor. Tente de novo em instantes.' };
  }
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ======================= cliente ======================= */

function criarPedido(d) {
  if (d.site) return { ok: false, erro: 'Erro.' }; // campo escondido anti-robô
  var c = d.cliente || {};
  var req = ['nome', 'whatsapp', 'cep', 'endereco', 'numero', 'bairro', 'cidade', 'uf'];
  for (var i = 0; i < req.length; i++) {
    if (!limpo(c[req[i]], 120)) return { ok: false, erro: 'Preencha: ' + req[i] + '.' };
  }
  var itens = (Array.isArray(d.itens) ? d.itens.slice(0, 60) : []).map(function (it) {
    return { id: it.id, nome: limpo(it.nome, 200), opcao: limpo(it.opcao, 200), qtd: it.qtd, preco: it.preco, img: /^assets\/[\w\-\/.]+$/.test(String(it.img || '')) ? it.img : '' };
  });
  if (!itens.length) return { ok: false, erro: 'Carrinho vazio.' };
  var linhas = [], subtotal = 0;
  itens.forEach(function (it) {
    var q = Math.max(1, Math.min(99, parseInt(it.qtd, 10) || 1));
    var pr = Math.max(0, Math.min(100000, Number(it.preco) || 0));
    subtotal += q * pr;
    linhas.push(q + 'x ' + limpo(it.nome, 200) + (it.opcao ? ' (' + limpo(it.opcao, 200) + ')' : '') + ' — R$ ' + pr.toFixed(2).replace('.', ','));
  });
  subtotal = Math.round(subtotal * 100) / 100;
  var totalPix = Math.round(Number(d.total_pix) * 100) / 100 || subtotal;

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var props = PropertiesService.getScriptProperties();
  var id = parseInt(props.getProperty('PROXIMO_ID') || '1001', 10);
  props.setProperty('PROXIMO_ID', String(id + 1));
  var token = Utilities.getUuid().replace(/-/g, '');
  var agora = new Date();
  aba('pedidos').appendRow([id, token, agora, 'aguardando', limpo(c.nome, 120), limpo(c.whatsapp, 30), limpo(c.email, 120),
    limpo(c.cep, 12), limpo(c.endereco, 160), limpo(c.numero, 20), limpo(c.complemento, 80), limpo(c.bairro, 80),
    limpo(c.cidade, 80), limpo(c.uf, 2).toUpperCase(), linhas.join('\n'), JSON.stringify(itens).slice(0, 40000),
    subtotal, totalPix, limpo(d.pagamento, 20) || 'Pix', limpo(d.frete, 40), '', '', limpo(d.obs, 500), agora, 0, d.vitrine ? 'sim' : 'nao']);
  lock.releaseLock();

  avisarDono('Novo pedido #' + id + ' — R$ ' + totalPix.toFixed(2).replace('.', ','),
    'Cliente: ' + c.nome + '\nWhatsApp: ' + c.whatsapp + '\n\n' + linhas.join('\n') + '\n\nTotal no Pix: R$ ' + totalPix.toFixed(2).replace('.', ','));
  return { ok: true, id: id, token: token };
}

function verPedido(d) {
  var r = acharPedido(d.id, d.token);
  if (!r) return { ok: false, erro: 'Pedido não encontrado.' };
  return { ok: true, pedido: publico(r.obj), mensagens: mensagens(r.obj.id, false) };
}

function mensagemCliente(d) {
  var r = acharPedido(d.id, d.token);
  if (!r) return { ok: false, erro: 'Pedido não encontrado.' };
  var t = limpo(d.texto, 1000);
  if (!t) return { ok: false, erro: 'Mensagem vazia.' };
  if (contarRecentes(r.obj.id) > 30) return { ok: false, erro: 'Muitas mensagens seguidas. Aguarde um pouco.' };
  aba('mensagens').appendRow([r.obj.id, new Date(), 'cliente', t, '']);
  marcarNaoLida(r);
  avisarDono('Mensagem no pedido #' + r.obj.id, r.obj.nome + ': ' + t);
  return { ok: true, mensagens: mensagens(r.obj.id, false) };
}

function comprovanteCliente(d) {
  var r = acharPedido(d.id, d.token);
  if (!r) return { ok: false, erro: 'Pedido não encontrado.' };
  var m = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,(.+)$/.exec(String(d.arquivo || ''));
  if (!m) return { ok: false, erro: 'Envie uma foto (JPG/PNG) ou PDF.' };
  var bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 8 * 1024 * 1024) return { ok: false, erro: 'Arquivo muito grande (máx. 8 MB).' };
  var ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[m[1]];
  var pasta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PASTA_ID'));
  var arq = pasta.createFile(Utilities.newBlob(bytes, m[1], 'pedido-' + r.obj.id + '-' + Date.now() + '.' + ext));
  var sh = aba('pedidos');
  sh.getRange(r.linha, col('pedidos', 'comprovante_id')).setValue(arq.getId());
  if (r.obj.status === 'aguardando') sh.getRange(r.linha, col('pedidos', 'status')).setValue('comprovante');
  sh.getRange(r.linha, col('pedidos', 'atualizado_em')).setValue(new Date());
  aba('mensagens').appendRow([r.obj.id, new Date(), 'cliente', 'Comprovante de pagamento enviado.', arq.getId()]);
  marcarNaoLida(r);
  avisarDono('Comprovante recebido — pedido #' + r.obj.id, r.obj.nome + ' enviou o comprovante. Abra o painel para conferir.');
  return { ok: true, pedido: publico(acharPedido(d.id, d.token).obj), mensagens: mensagens(r.obj.id, false) };
}

/* ======================= painel (somente o dono) ======================= */

function ehDono() {
  var dono = PropertiesService.getScriptProperties().getProperty('DONO');
  var quem = Session.getActiveUser().getEmail();
  return !!dono && !!quem && quem.toLowerCase() === dono.toLowerCase();
}

function exigirDono() {
  if (!ehDono()) throw new Error('Acesso negado.');
}

function painelListar() {
  exigirDono();
  var sh = aba('pedidos'), n = sh.getLastRow();
  if (n < 2) return [];
  var cab = ABAS.pedidos, vals = sh.getRange(2, 1, n - 1, cab.length).getValues();
  return vals.map(function (v) {
    var o = obj(cab, v);
    var itens = String(o.itens || '').split('\n');
    return { id: o.id, criado_em: iso(o.criado_em), status: o.status, nome: o.nome, whatsapp: o.whatsapp, cidade: o.cidade, uf: o.uf,
      total_pix: Number(o.total_pix) || 0, pagamento: o.pagamento, nao_lidas: Number(o.nao_lidas_loja) || 0, atualizado_em: iso(o.atualizado_em),
      resumo: itens[0] ? itens[0].replace(/ — R\$.*$/, '') + (itens.length > 1 ? ' +' + (itens.length - 1) : '') : '', tem_comprovante: !!o.comprovante_id };
  }).reverse();
}

function painelPedido(id) {
  exigirDono();
  var r = acharPedido(id, null, true);
  if (!r) throw new Error('Pedido não encontrado.');
  aba('pedidos').getRange(r.linha, col('pedidos', 'nao_lidas_loja')).setValue(0);
  var o = r.obj, out = {};
  ABAS.pedidos.forEach(function (k) { if (k !== 'token') out[k] = o[k] instanceof Date ? iso(o[k]) : o[k]; });
  out.status_rotulo = STATUS[o.status] || o.status;
  return { pedido: out, mensagens: mensagens(o.id, true) };
}

function painelArquivo(fileId) {
  exigirDono();
  var f = DriveApp.getFileById(fileId), b = f.getBlob();
  return { tipo: b.getContentType(), dados: Utilities.base64Encode(b.getBytes()), nome: f.getName(), url: f.getUrl() };
}

function painelStatus(id, status, rastreio) {
  exigirDono();
  if (!STATUS[status]) throw new Error('Status inválido.');
  var r = acharPedido(id, null, true), sh = aba('pedidos');
  sh.getRange(r.linha, col('pedidos', 'status')).setValue(status);
  if (rastreio !== undefined && rastreio !== null) sh.getRange(r.linha, col('pedidos', 'rastreio')).setValue(limpo(rastreio, 80));
  sh.getRange(r.linha, col('pedidos', 'atualizado_em')).setValue(new Date());
  if (status === 'pago' && r.obj.mostrar_vitrine === 'sim') vitrineDoPedido(r.obj);
  var aviso = { pago: 'Pagamento confirmado! Já estamos separando o seu pedido.', enviado: 'Pedido enviado!' + (rastreio ? ' Código de rastreio: ' + rastreio : ''),
    entregue: 'Pedido entregue. Obrigado pela compra!', cancelado: 'Pedido cancelado.' }[status];
  if (aviso) aba('mensagens').appendRow([r.obj.id, new Date(), 'loja', aviso, '']);
  return painelPedido(id);
}

function painelMensagem(id, texto) {
  exigirDono();
  var r = acharPedido(id, null, true), t = limpo(texto, 1000);
  if (!t) throw new Error('Mensagem vazia.');
  aba('mensagens').appendRow([r.obj.id, new Date(), 'loja', t, '']);
  aba('pedidos').getRange(r.linha, col('pedidos', 'atualizado_em')).setValue(new Date());
  return painelPedido(id);
}

/* ---------- vitrine de vendas (prova social com compras reais) ---------- */

function primeiroNome(n) { var p = String(n || '').trim().split(/\s+/)[0] || ''; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }

function vitrineDoPedido(o) {
  var sh = aba('vitrine'), n = sh.getLastRow();
  if (n > 1 && sh.getRange(2, 7, n - 1, 1).getValues().some(function (v) { return Number(v[0]) === Number(o.id); })) return;
  var item = String(o.itens || '').split('\n')[0].replace(/^\d+x\s*/, '').replace(/\s+—\s+R\$.*$/, '').replace(/\s*\(.*\)\s*$/, '');
  sh.appendRow([Utilities.getUuid().slice(0, 8), new Date(), primeiroNome(o.nome), limpo(o.cidade, 60) + (o.uf ? '/' + o.uf : ''), limpo(item, 120), 'site', o.id]);
  CacheService.getScriptCache().remove('vitrine');
}

function vitrinePublica() {
  var cache = CacheService.getScriptCache(), c = cache.get('vitrine');
  if (c) return JSON.parse(c);
  var sh = aba('vitrine'), n = sh.getLastRow(), lista = [];
  if (n > 1) {
    lista = sh.getRange(2, 1, n - 1, ABAS.vitrine.length).getValues()
      .map(function (v) { return obj(ABAS.vitrine, v); })
      .filter(function (o) { return o.nome && o.produto && o.criado_em instanceof Date && o.criado_em.getTime() <= Date.now(); })
      .sort(function (a, b) { return b.criado_em - a.criado_em; });
  }
  var dia = Date.now() - 864e5;
  var out = { ok: true, total24h: lista.filter(function (o) { return o.criado_em.getTime() > dia; }).length,
    compras: lista.slice(0, 15).map(function (o) { return { nome: primeiroNome(o.nome), cidade: o.cidade, produto: o.produto, em: iso(o.criado_em) }; }) };
  cache.put('vitrine', JSON.stringify(out), 120);
  return out;
}

function painelVitrine() {
  exigirDono();
  var sh = aba('vitrine'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, ABAS.vitrine.length).getValues().map(function (v) {
    var o = obj(ABAS.vitrine, v); o.criado_em = iso(o.criado_em); return o;
  }).reverse();
}

function painelVitrineAdicionar(nome, cidade, produto, quando) {
  exigirDono();
  nome = limpo(nome, 60); cidade = limpo(cidade, 60); produto = limpo(produto, 120);
  if (!nome || !cidade || !produto) throw new Error('Preencha nome, cidade e produto.');
  var d = quando ? new Date(quando) : new Date();
  if (isNaN(d.getTime()) || d.getTime() > Date.now() + 60000) d = new Date();
  aba('vitrine').appendRow([Utilities.getUuid().slice(0, 8), d, primeiroNome(nome), cidade, produto, 'manual', '']);
  CacheService.getScriptCache().remove('vitrine');
  return painelVitrine();
}

/** Cola várias linhas: "Nome; Cidade/UF; Produto" (opcional: "; dd/mm/aaaa hh:mm"). */
function painelVitrineImportar(texto) {
  exigirDono();
  var linhas = String(texto || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 300), add = 0, erros = [];
  var sh = aba('vitrine');
  linhas.forEach(function (l, i) {
    var p = l.split(/\s*[;\t|]\s*/);
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) { erros.push(i + 1); return; }
    var d = new Date(), m = p[3] && /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(p[3]);
    if (m) d = new Date(Number(m[3].length === 2 ? '20' + m[3] : m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || 12), Number(m[5] || 0));
    if (isNaN(d.getTime()) || d.getTime() > Date.now()) d = new Date();
    sh.appendRow([Utilities.getUuid().slice(0, 8), d, primeiroNome(limpo(p[0], 60)), limpo(p[1], 60), limpo(p[2], 120), 'manual', '']);
    add++;
  });
  CacheService.getScriptCache().remove('vitrine');
  return { adicionadas: add, erros: erros, lista: painelVitrine() };
}

function painelVitrineRemover(id) {
  exigirDono();
  var sh = aba('vitrine'), n = sh.getLastRow();
  if (n > 1) {
    var ids = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(id)) { sh.deleteRow(i + 2); break; }
  }
  CacheService.getScriptCache().remove('vitrine');
  return painelVitrine();
}

function painelUrlPlanilha() {
  exigirDono();
  return SpreadsheetApp.getActiveSpreadsheet().getUrl();
}

/* ======================= utilidades ======================= */

var _abasOk = {};
function aba(nome) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); }
  if (!_abasOk[nome]) {
    var cab = ABAS[nome];
    if (cab && sh.getLastColumn() < cab.length) {
      sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#8618DC').setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
    _abasOk[nome] = true;
  }
  return sh;
}
function col(nome, campo) { return ABAS[nome].indexOf(campo) + 1; }
function obj(cab, v) { var o = {}; cab.forEach(function (k, i) { o[k] = v[i]; }); return o; }
function iso(d) { return d instanceof Date ? d.toISOString() : (d || ''); }
function limpo(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max || 200); }

function acharPedido(id, token, semToken) {
  id = parseInt(id, 10);
  if (!id) return null;
  var sh = aba('pedidos'), n = sh.getLastRow();
  if (n < 2) return null;
  var ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (Number(ids[i][0]) === id) {
      var o = obj(ABAS.pedidos, sh.getRange(i + 2, 1, 1, ABAS.pedidos.length).getValues()[0]);
      if (!semToken && String(o.token) !== String(token || '')) return null;
      return { linha: i + 2, obj: o };
    }
  }
  return null;
}

function publico(o) {
  return { id: o.id, criado_em: iso(o.criado_em), status: o.status, status_rotulo: STATUS[o.status] || o.status,
    nome: o.nome, itens: o.itens, subtotal: o.subtotal, total_pix: o.total_pix, pagamento: o.pagamento,
    cidade: o.cidade, uf: o.uf, tem_comprovante: !!o.comprovante_id, rastreio: o.rastreio };
}

function mensagens(id, comAnexo) {
  var sh = aba('mensagens'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, ABAS.mensagens.length).getValues()
    .filter(function (v) { return Number(v[0]) === Number(id); })
    .map(function (v) { return { em: iso(v[1]), autor: v[2], texto: v[3], anexo: comAnexo ? v[4] : !!v[4] }; });
}

function contarRecentes(id) {
  var limite = Date.now() - 10 * 60 * 1000;
  return mensagens(id, false).filter(function (m) { return m.autor === 'cliente' && new Date(m.em).getTime() > limite; }).length;
}

function marcarNaoLida(r) {
  var c = aba('pedidos').getRange(r.linha, col('pedidos', 'nao_lidas_loja'));
  c.setValue((Number(c.getValue()) || 0) + 1);
  aba('pedidos').getRange(r.linha, col('pedidos', 'atualizado_em')).setValue(new Date());
}

function avisarDono(assunto, texto) {
  try {
    var dono = PropertiesService.getScriptProperties().getProperty('DONO');
    if (dono) MailApp.sendEmail(dono, '[Vapor do Bom] ' + assunto, texto + '\n\nAbra o painel para responder.');
  } catch (err) { console.warn('E-mail não enviado: ' + err); }
}
