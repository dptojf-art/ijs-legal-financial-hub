/**
 * IJS Legal & Financial Hub · servidor (Google Apps Script)
 *
 * O que faz:
 *  - Serve a aplicação: vai buscar o index.html ao GitHub e devolve-o já com sessão Google.
 *  - Só deixa entrar contas @ijs.com.pt (e as que estiverem em EXTRA_EMAILS).
 *  - Guarda os dados numa Google Sheet da Drive da IJS (folha "dados").
 *  - Regista cada gravação e cada eliminação na folha "historico", com cópia completa do valor anterior.
 *    Nada se perde: um registo apagado pode ser reposto a partir do histórico.
 *
 * Instalação: ver README.md do repositório (passos "Ligar à Drive").
 */

const GITHUB_RAW = 'https://raw.githubusercontent.com/dptojf-art/ijs-legal-financial-hub/main/index.html';
const DOMINIO = 'ijs.com.pt';
const EXTRA_EMAILS = []; // contas fora do domínio com acesso, por exemplo ['nome@gmail.com']
const PEDACO = 45000;    // uma célula do Sheets aguenta 50 000 caracteres

/* ---------------- página ---------------- */
function doGet() {
  const email = emailAtual_();
  if (!autorizado_(email)) {
    return HtmlService.createHtmlOutput(
      '<div style="font:16px system-ui;padding:40px;max-width:520px">' +
      '<h2>Sem acesso</h2><p>Entre com a sua conta Google @' + DOMINIO + '.</p>' +
      '<p style="color:#777">Conta atual: ' + (email || 'desconhecida') + '</p></div>');
  }
  let html;
  try {
    const r = UrlFetchApp.fetch(GITHUB_RAW + '?t=' + Date.now(), {muteHttpExceptions: true});
    if (r.getResponseCode() !== 200) throw new Error('GitHub respondeu ' + r.getResponseCode());
    html = r.getContentText('UTF-8');
    CacheService.getScriptCache().put('versao', String(Date.now()), 21600);
  } catch (e) {
    return HtmlService.createHtmlOutput('<p style="font:16px system-ui;padding:40px">Não foi possível carregar a aplicação: ' + e.message + '</p>');
  }
  return HtmlService.createHtmlOutput(html)
    .setTitle('IJS Legal & Financial Hub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------------- identidade ---------------- */
function emailAtual_() { return (Session.getActiveUser().getEmail() || '').toLowerCase(); }
function autorizado_(e) { return !!e && (e.endsWith('@' + DOMINIO) || EXTRA_EMAILS.indexOf(e) >= 0); }
function exigir_() { const e = emailAtual_(); if (!autorizado_(e)) throw new Error('Sem acesso para ' + (e || 'esta conta')); return e; }

function quem() {
  const email = exigir_();
  const nome = email.split('@')[0].split(/[._]/).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
  return {email: email, nome: nome};
}

/* ---------------- folha de cálculo ---------------- */
function livro_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('SHEET_ID');
  if (!id) throw new Error('Corra primeiro a função instalar() no editor do Apps Script.');
  return SpreadsheetApp.openById(id);
}
function folha_(nome) { return livro_().getSheetByName(nome); }

/** Cria a folha de dados na Drive de quem corre. Correr uma vez, no editor. */
function instalar() {
  const p = PropertiesService.getScriptProperties();
  if (p.getProperty('SHEET_ID')) { Logger.log('Já instalado: ' + p.getProperty('SHEET_ID')); return; }
  const ss = SpreadsheetApp.create('IJS Hub · Dados (não editar à mão)');
  const d = ss.getSheets()[0]; d.setName('dados');
  d.appendRow(['colecao', 'id', 'parte', 'json', 'atualizado', 'por']);
  const h = ss.insertSheet('historico');
  h.appendRow(['quando', 'por', 'acao', 'colecao', 'id', 'parte', 'anterior_json']);
  d.setFrozenRows(1); h.setFrozenRows(1);
  p.setProperty('SHEET_ID', ss.getId());
  Logger.log('Folha criada: ' + ss.getUrl());
}

/* lê todos os registos de uma coleção (junta os pedaços) */
function ler_(colecao) {
  const f = folha_('dados'), n = f.getLastRow();
  if (n < 2) return {};
  const v = f.getRange(2, 1, n - 1, 4).getValues(), o = {};
  for (const r of v) {
    if (r[0] !== colecao) continue;
    (o[r[1]] = o[r[1]] || [])[r[2]] = r[3];
  }
  return o;
}

function listar(colecao) {
  exigir_();
  const o = ler_(String(colecao)), out = [];
  for (const id in o) {
    try { out.push({id: id, dados: JSON.parse(o[id].join(''))}); } catch (e) { /* registo corrompido: ignora, fica no histórico */ }
  }
  return out;
}

function pedacos_(txt) { const a = []; for (let i = 0; i < txt.length; i += PEDACO) a.push(txt.slice(i, i + PEDACO)); return a.length ? a : ['']; }

/* guarda o valor anterior completo no histórico antes de mudar */
function arquivar_(email, acao, colecao, id) {
  const f = folha_('dados'), n = f.getLastRow(), linhas = [], antes = [];
  if (n >= 2) {
    const v = f.getRange(2, 1, n - 1, 4).getValues();
    for (let i = 0; i < v.length; i++) if (v[i][0] === colecao && String(v[i][1]) === id) { linhas.push(i + 2); antes[v[i][2]] = v[i][3]; }
  }
  const h = folha_('historico'), quando = new Date();
  const partes = antes.length ? pedacos_(antes.join('')) : [''];
  h.getRange(h.getLastRow() + 1, 1, partes.length, 7).setValues(partes.map((p, k) => [quando, email, acao, colecao, id, k, p]));
  return linhas;
}

function apagarLinhas_(f, linhas) { linhas.sort((a, b) => b - a).forEach(r => f.deleteRow(r)); }

function gravar(colecao, id, dados) {
  const email = exigir_(); colecao = String(colecao); id = String(id);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const f = folha_('dados'), linhas = arquivar_(email, 'gravar', colecao, id);
    apagarLinhas_(f, linhas);
    const quando = new Date(), partes = pedacos_(JSON.stringify(dados));
    f.getRange(f.getLastRow() + 1, 1, partes.length, 6).setValues(partes.map((p, k) => [colecao, id, k, p, quando, email]));
    return {ok: true, em: quando.toISOString()};
  } finally { lock.releaseLock(); }
}

function apagar(colecao, id) {
  const email = exigir_(); colecao = String(colecao); id = String(id);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { apagarLinhas_(folha_('dados'), arquivar_(email, 'apagar', colecao, id)); return {ok: true}; }
  finally { lock.releaseLock(); }
}

/** Repor a última versão anterior de um registo (correr no editor, ou chamar da aplicação no futuro). */
function repor(colecao, id) {
  const email = exigir_();
  const h = folha_('historico'), v = h.getRange(2, 1, Math.max(1, h.getLastRow() - 1), 7).getValues();
  let fim = -1; for (let i = v.length - 1; i >= 0; i--) if (v[i][3] === colecao && String(v[i][4]) === id && v[i][6]) { fim = i; break; }
  if (fim < 0) throw new Error('Sem versão anterior.');
  let ini = fim; while (ini > 0 && v[ini - 1][3] === colecao && String(v[ini - 1][4]) === id && String(v[ini - 1][0]) === String(v[fim][0])) ini--;
  const txt = v.slice(ini, fim + 1).map(r => r[6]).join('');
  return gravar(colecao, id, JSON.parse(txt));
}
