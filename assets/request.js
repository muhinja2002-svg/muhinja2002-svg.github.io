/* Sample-to-Scope request builder. Builds a mailto: link from the answers. It makes no network request and stores nothing. */
(function () {
  var wrap = document.getElementById("req-wrap"), form = document.getElementById("req");
  if (!wrap || !form) return;
  wrap.hidden = false;
  var err = document.getElementById("req-err");
  function val(id) { var el = document.getElementById(id); return el ? el.value.replace(/^\s+|\s+$/g, "") : ""; }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var missing = [];
    [["req-period", "statement period"], ["req-format", "record format"], ["req-statements", "number of statements"]].forEach(function (f) { if (!val(f[0])) missing.push(f[1]); });
    if (missing.length) { err.textContent = "Please fill in: " + missing.join(", ") + "."; err.hidden = false; return; }
    err.hidden = true;
    var lines = ["Statement period: " + val("req-period"), "Record format: " + val("req-format"), "Bank or M-Pesa statements: " + val("req-statements"),
                 "Exceptions I already know about: " + (val("req-exceptions") || "not given"), "Sector: " + (val("req-sector") || "not given"), "Preferred reply route: " + (val("req-reply") || "not given"),
                 "", form.getAttribute("data-no-files")];
    var a = document.createElement("a");   /* an anchor click opens the mail app and can be observed in tests */
    a.href = "mailto:" + form.getAttribute("data-mailto") + "?subject=" + encodeURIComponent(form.getAttribute("data-subject")) + "&body=" + encodeURIComponent(lines.join("\n"));
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  });
})();
