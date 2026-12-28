/* Sample-to-Scope request builder.
   Validates only non-sensitive counts and opens the visitor's own email app.
   It makes no network request and stores no form data. */
(function () {
  var wrap = document.getElementById("req-wrap");
  var form = document.getElementById("req");
  if (!wrap || !form) return;

  wrap.hidden = false;
  var err = document.getElementById("req-err");

  function field(id) { return document.getElementById(id); }
  function value(id) {
    var el = field(id);
    return el ? el.value.replace(/^\s+|\s+$/g, "") : "";
  }
  function validCount(id, required) {
    var raw = value(id);
    if (!raw) return !required;
    var n = Number(raw);
    return Number.isInteger(n) && n >= 0;
  }
  function mark(id, valid) {
    var el = field(id);
    if (!el) return;
    if (valid) el.removeAttribute("aria-invalid");
    else el.setAttribute("aria-invalid", "true");
  }
  function validate() {
    var problems = [];
    var periodOk = !!value("req-period");
    var formatOk = !!value("req-format");
    var statementsOk = validCount("req-statements", true);
    var exceptionsOk = validCount("req-exceptions", false);

    mark("req-period", periodOk);
    mark("req-format", formatOk);
    mark("req-statements", statementsOk);
    mark("req-exceptions", exceptionsOk);

    if (!periodOk) problems.push("statement period");
    if (!formatOk) problems.push("record format");
    if (!statementsOk) problems.push("a non-negative whole-number statement count");
    if (!exceptionsOk) problems.push("a non-negative whole-number exception count");

    if (problems.length) {
      err.textContent = "Please complete or correct: " + problems.join("; ") + ".";
      err.hidden = false;
      var first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return false;
    }
    err.textContent = "";
    err.hidden = true;
    return true;
  }

  form.addEventListener("input", function (event) {
    var target = event.target;
    if (!target || !target.id) return;
    if (target.id === "req-period") mark(target.id, !!value(target.id));
    if (target.id === "req-format") mark(target.id, !!value(target.id));
    if (target.id === "req-statements") mark(target.id, validCount(target.id, true));
    if (target.id === "req-exceptions") mark(target.id, validCount(target.id, false));
  });
  form.addEventListener("change", function (event) {
    var target = event.target;
    if (!target || !target.id) return;
    if (target.id === "req-period") mark(target.id, !!value(target.id));
    if (target.id === "req-format") mark(target.id, !!value(target.id));
    if (target.id === "req-statements") mark(target.id, validCount(target.id, true));
    if (target.id === "req-exceptions") mark(target.id, validCount(target.id, false));
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!validate()) return;

    var lines = [
      "Statement period: " + value("req-period"),
      "Record format: " + value("req-format"),
      "Bank or M-Pesa statements: " + value("req-statements"),
      "Exceptions already identified: " + (value("req-exceptions") || "not given"),
      "Sector: " + (value("req-sector") || "not given"),
      "Preferred reply route: " + (value("req-reply") || "not given"),
      "",
      form.getAttribute("data-no-files") || "No files or customer data are needed at this stage."
    ];
    var link = document.createElement("a");
    link.href = "mailto:" + form.getAttribute("data-mailto") +
      "?subject=" + encodeURIComponent(form.getAttribute("data-subject") || "Website enquiry") +
      "&body=" + encodeURIComponent(lines.join("\n"));
    link.setAttribute("aria-hidden", "true");
    link.tabIndex = -1;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
})();
