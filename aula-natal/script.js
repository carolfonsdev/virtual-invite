    (function () {
      // ===== Configure aqui =====
      var APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby4-chNDmyIjhMhoPD2mA7a7t23yQPzYLu0fsQMFeyKrepTOMnVNG55sQtmNgNN6-XHsg/exec";   // URL do Apps Script (termina em /exec)
      var PIX_KEY = "(21) 98834-0300"; // chave Pix da responsável
      var PIX_OWNER = "Fernanda Lachman"; // nome do titular
      // ==========================

      var $ = function (id) {return document.getElementById(id);};
      var radio = function (name) {
        var selected = document.querySelector('input[name="' + name + '"]:checked');
        return selected ? selected.value : "";
      };

      function call(payload) {
        if (APPS_SCRIPT_URL.indexOf("https://") !== 0) return Promise.reject(new Error("not-configured"));
        var ctl = new AbortController();
        var t = setTimeout(function () {ctl.abort();}, 20000);
        return fetch(APPS_SCRIPT_URL, {
          method: "POST",
          headers: {"Content-Type": "text/plain;charset=utf-8"},
          body: JSON.stringify(payload),
          signal: ctl.signal
        }).then(function (r) {return r.json();}).then(function (d) {clearTimeout(t); return d;}, function (e) {clearTimeout(t); throw e;});
      }

      // Pix
      function syncPay() {$("payPix").hidden = radio("pagamento") !== "Pix";}
      document.querySelectorAll('input[name="pagamento"]').forEach(function (r) {r.addEventListener("change", syncPay);});
      if (PIX_KEY) {$("pixKey").textContent = PIX_KEY; $("pixOwner").textContent = PIX_OWNER ? "Titular: " + PIX_OWNER : "";}
      else {$("keyRow").hidden = true; $("pixPending").hidden = false;}
      syncPay();
      $("copyPix").addEventListener("click", function () {
        var b = $("copyPix");
        function done(ok) {b.textContent = ok ? "Copiada" : "Selecione e copie"; setTimeout(function () {b.textContent = "Copiar chave";}, 1800);}
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(PIX_KEY).then(function () {done(true);}, function () {
            var r = document.createRange(); r.selectNodeContents($("pixKey")); var s = getSelection(); s.removeAllRanges(); s.addRange(r); done(false);
          });
        } else {done(false);}
      });

      // Confirmar presença
      $("rsvp").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var msg = $("msg"); msg.className = "msg";
        var nome = $("nome").value.trim().replace(/\s+/g, " ");
        if (nome.length < 2) {msg.className = "msg err"; msg.textContent = "Digite seu nome completo."; return;}
        var entrada = radio("entrada"), pagamento = radio("pagamento");
        if (!entrada || !pagamento) {msg.className = "msg err"; msg.textContent = "Selecione como você entra e como prefere pagar."; return;}
        var btn = $("send"); btn.disabled = true; msg.textContent = "Enviando...";
        call({action: "confirmar", nome: nome, entrada: entrada, pagamento: pagamento, site: document.querySelector('input[name="site"]').value})
          .then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || "erro");
            $("rsvp").hidden = true;
            $("done").hidden = false;
            $("doneTitle").textContent = "Presença confirmada, " + nome.split(" ")[0] + "!";
            $("doneText").textContent = pagamento === "Pix"
              ? "Não esqueça de pagar pelo Pix antes do evento. Te esperamos dia 12/12 na Casa da Serra."
              : "Você paga pessoalmente na chegada. Te esperamos dia 12/12 na Casa da Serra.";
          })
          .catch(function (e) {
            msg.className = "msg err";
            msg.textContent = e.message === "not-configured" ? "As confirmações ainda não foram abertas." : (e.message && e.message !== "erro" && e.name !== "TypeError" && e.name !== "AbortError" ? e.message : "Não foi possível confirmar agora. Tente de novo em instantes.");
            btn.disabled = false;
          });
      });

      // Lista com senha
      $("openList").addEventListener("click", function () {
        var p = $("listPanel"); p.hidden = !p.hidden;
        $("openList").setAttribute("aria-expanded", String(!p.hidden));
        if (!p.hidden) $("senha").focus();
      });
      $("loginForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var m = $("loginMsg"); m.className = "msg"; m.textContent = "Entrando...";
        $("enter").disabled = true;
        call({action: "list", senha: $("senha").value})
          .then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || "erro");
            var tb = $("tbl").querySelector("tbody"); tb.textContent = "";
            d.rows.forEach(function (r) {
              var tr = document.createElement("tr");
              [r.nome, r.entrada, r.pagamento].forEach(function (v) {var td = document.createElement("td"); td.textContent = v; tr.appendChild(td);});
              tb.appendChild(tr);
            });
            $("listCount").textContent = d.rows.length + (d.rows.length === 1 ? " nome" : " nomes");
            $("loginForm").hidden = true; $("listArea").hidden = false; $("senha").value = ""; m.textContent = "";
          })
          .catch(function (e) {
            m.className = "msg err";
            m.textContent = e.message === "not-configured" ? "A lista ainda não foi conectada." : (e.message && e.message !== "erro" && e.name !== "TypeError" && e.name !== "AbortError" ? e.message : "Não foi possível entrar agora.");
          })
          .then(function () {$("enter").disabled = false;});
      });
      $("leave").addEventListener("click", function () {
        $("listArea").hidden = true; $("loginForm").hidden = false; $("tbl").querySelector("tbody").textContent = "";
      });
    })();
