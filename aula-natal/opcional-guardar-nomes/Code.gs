/**
 * Aulão de Natal PRANA — recebe as confirmações do site e grava na planilha.
 *
 * Como usar (resumo; passo a passo completo no README.md):
 * 1. Crie uma planilha no Google Sheets e abra Extensões > Apps Script.
 * 2. Cole este código no lugar do que estiver lá.
 * 3. Em Configurações do projeto > Propriedades do script, crie SENHA_LISTA com a senha da lista.
 * 4. Implantar > Nova implantação > App da Web > Executar como "Eu" > Acesso "Qualquer pessoa".
 * 5. Copie a URL que termina em /exec para APPS_SCRIPT_URL no index.html.
 */

var SHEET_NAME = 'Confirmados';
var ENTRADAS = ['Wellhub', 'Avulso'];
var PAGAMENTOS = ['Pix', 'No dia'];

function doGet() {
  return resposta_({ ok: true, mensagem: 'Aulão de Natal PRANA' });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.action === 'list') return resposta_(listar_(body.senha));
    if (body.action === 'confirmar') return resposta_(confirmar_(body));
    if (body.action === 'darBaixa') return resposta_(darBaixa_(body));
    return resposta_({ ok: false, error: 'Pedido inválido.' });
  } catch (err) {
    return resposta_({ ok: false, error: 'Não foi possível processar o pedido.' });
  }
}

function confirmar_(b) {
  // Campo escondido que só robôs preenchem: finge sucesso e não grava nada.
  if (b.site) return { ok: true };

  var nome = String(b.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length < 2 || nome.length > 80) return { ok: false, error: 'Digite seu nome completo.' };
  if (ENTRADAS.indexOf(b.entrada) === -1 || PAGAMENTOS.indexOf(b.pagamento) === -1) {
    return { ok: false, error: 'Escolha a entrada e a forma de pagamento.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = planilha_();
    var ultima = sheet.getLastRow();
    var chave = nome.toLowerCase();
    if (ultima > 1) {
      var nomes = sheet.getRange(2, 2, ultima - 1, 1).getValues();
      for (var i = 0; i < nomes.length; i++) {
        if (String(nomes[i][0]).trim().toLowerCase() === chave) {
          // Mesma pessoa confirmando de novo: atualiza a linha em vez de duplicar.
          var statusAtual = String(sheet.getRange(i + 2, 5).getValue() || '');
          var novoStatus = b.pagamento === 'Pix'
            ? (statusAtual === 'Pago' ? 'Pago' : 'Pendente')
            : 'Confirmado';
          sheet.getRange(i + 2, 3, 1, 3).setValues([[b.entrada, b.pagamento, novoStatus]]);
          return { ok: true, atualizado: true };
        }
      }
    }
    // O apóstrofo impede que um nome começando com = + - @ vire fórmula.
    var seguro = /^[=+\-@]/.test(nome) ? "'" + nome : nome;
    var status = b.pagamento === 'Pix' ? 'Pendente' : 'Confirmado';
    sheet.appendRow([new Date(), seguro, b.entrada, b.pagamento, status]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function listar_(senha) {
  var certa = PropertiesService.getScriptProperties().getProperty('SENHA_LISTA');
  if (!certa || String(senha) !== certa) {
    Utilities.sleep(1500); // atrasa tentativas de adivinhar a senha
    return { ok: false, error: 'Senha incorreta.' };
  }
  var sheet = planilha_();
  var ultima = sheet.getLastRow();
  var rows = [];
  if (ultima > 1) {
    var dados = sheet.getRange(2, 2, ultima - 1, 4).getValues();
    rows = dados.map(function (r) {
      var pagamento = String(r[2]);
      var status = String(r[3] || '');
      return {
        nome: String(r[0]),
        entrada: String(r[1]),
        pagamento: pagamento,
        status: statusPagamento_(pagamento, status)
      };
    });
    rows.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
  }
  return { ok: true, rows: rows };
}

function darBaixa_(b) {
  var certa = PropertiesService.getScriptProperties().getProperty('SENHA_LISTA');
  if (!certa || String(b.senha) !== certa) {
    Utilities.sleep(1500);
    return { ok: false, error: 'Senha incorreta.' };
  }

  var nome = String(b.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length < 2 || nome.length > 80) return { ok: false, error: 'Participante inválido.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = planilha_();
    var ultima = sheet.getLastRow();
    if (ultima > 1) {
      var nomes = sheet.getRange(2, 2, ultima - 1, 1).getValues();
      for (var i = 0; i < nomes.length; i++) {
        if (String(nomes[i][0]).trim().toLowerCase() !== nome.toLowerCase()) continue;

        var linha = i + 2;
        var pagamento = String(sheet.getRange(linha, 4).getValue());
        var status = String(sheet.getRange(linha, 5).getValue() || '');
        if (pagamento !== 'Pix') return { ok: false, error: 'Esta inscrição não está marcada como Pix.' };
        if (status === 'Pago') return { ok: true, status: 'Pago' };
        if (status && status !== 'Pendente') return { ok: false, error: 'Este pagamento precisa ser revisado.' };

        sheet.getRange(linha, 5).setValue('Pago');
        return { ok: true, status: 'Pago' };
      }
    }
    return { ok: false, error: 'Participante não encontrado.' };
  } finally {
    lock.releaseLock();
  }
}

function statusPagamento_(pagamento, status) {
  if (pagamento !== 'Pix') return 'Confirmado';
  if (status === 'Pago' || status === 'Pendente') return status;
  return 'Revisar pagamento';
}

function planilha_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Data e hora', 'Nome', 'Entrada', 'Pagamento', 'Status']);
    sheet.setFrozenRows(1);
  } else if (sheet.getRange(1, 5).getValue() !== 'Status') {
    sheet.getRange(1, 5).setValue('Status');
  }
  return sheet;
}

function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
