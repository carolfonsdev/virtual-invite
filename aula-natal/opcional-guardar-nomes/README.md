# Aulão de Natal

Convite do 5º Aulão e Confraternização de Natal (12/12, Casa da Serra) com confirmação de presença na própria página e lista protegida por senha.

- `index.html`: o convite completo (HTML, CSS e JS num arquivo só, sem build).
- `apps-script/Code.gs`: recebe as confirmações e grava na planilha do Google.

## 1. Planilha e Apps Script

1. Crie uma planilha no Google Sheets (pode chamar de "Aulão de Natal"), na conta de uma das responsáveis.
2. Abra **Extensões > Apps Script**, apague o código que estiver lá e cole o conteúdo de `opcional-guardar-nomes/Code.gs`.
3. Em **Configurações do projeto** (engrenagem) > **Propriedades do script**, adicione:
   - Propriedade: `SENHA_LISTA`
   - Valor: a senha que as duas responsáveis vão usar para ver a lista.
4. Clique em **Implantar > Nova implantação > Tipo: App da Web**:
   - Executar como: **Eu**
   - Quem tem acesso: **Qualquer pessoa**
5. Autorize o acesso quando o Google pedir e copie a **URL do app da Web** (termina em `/exec`).

Ao alterar o código depois, use **Implantar > Gerenciar implantações > editar > Nova versão**; a URL continua a mesma. Faça isso para publicar o novo fluxo de pagamento.

## 2. Configurar o convite

Em `script.js`, confira:

```js
var APPS_SCRIPT_URL = "https://script.google.com/macros/s/.../exec";
var PIX_KEY = "chave pix da responsável";
var PIX_OWNER = "nome do titular";
```

A chave Pix aparece para qualquer pessoa que abrir o convite; use uma chave que possa ser pública.

## 3. Publicar na Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel, **Add New > Project**, importe o repositório.
3. Framework Preset: **Other**. Deixe Build Command e Output Directory vazios.
4. **Deploy**. Cada novo push no GitHub publica de novo.

## Como funciona

- Quem confirma preenche nome, entrada (Wellhub ou avulso) e pagamento (Pix ou no dia). A página envia os dados ao Apps Script, que grava uma linha na aba **Confirmados**. Pix fica como **Pendente**; pagamento no dia fica como **Confirmado**.
- Depois de conferir o comprovante recebido pelo WhatsApp, abra **Lista de inscrições**, entre com a senha e use **Dar baixa** na linha correspondente. A baixa é autorizada pelo Apps Script usando a senha da lista.
- Inscrições Pix antigas, sem status na planilha, aparecem como **Revisar pagamento**. Confira o comprovante antes de usar **Dar baixa**.
- A página acompanha inicialmente o tema do aparelho. A escolha manual de tema claro ou escuro fica salva no próprio aparelho.
- A planilha também pode ser compartilhada direto com as responsáveis pelo Google, como alternativa à lista da página.
- Limites do Apps Script gratuito: sobra de folga para um evento deste tamanho.
