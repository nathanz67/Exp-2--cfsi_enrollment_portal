// reset.js - step 3: the page the emailed link opens (reset-password.html).
// Needs java/auth.js to load before this file.
(function () {
  const $ = (id) => document.getElementById(id);

  // Before: if auth.js didn't load, this file quietly stopped and the page sat on
  // "Checking your link..." forever. Now it says what went wrong.
  function fail(text) {
    const box = $("resetChecking");
    if (box) box.textContent = text;
    console.error("[reset.js] " + text);
  }

  if (!window.Auth || !Auth.checkResetToken || !Auth.resetWithToken) {
    fail("Couldn't load java/auth.js. Check the <script> paths at the bottom of reset-password.html.");
    return;
  }

  const EYE_OPEN = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
  const EYE_OFF = '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.3 17.3 0 0 0 2 12s3.6 7 10 7c1.9 0 3.5-.5 4.9-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';

  const token = new URLSearchParams(location.search).get("token") || "";
  const panels = {
    checking: $("resetChecking"),
    form: $("resetForm"),
    invalid: $("resetInvalid"),
    done: $("resetDone")
  };

  const missing = Object.keys(panels).filter((k) => !panels[k]);
  if (missing.length) {
    fail("reset-password.html is missing these ids: " + missing.join(", ") +
      ". Expected #resetChecking, #resetForm, #resetInvalid, #resetDone.");
    return;
  }

  function show(name) {
    Object.keys(panels).forEach((k) => { panels[k].hidden = k !== name; });
    const progress = $("resetProgress");
    if (progress) progress.hidden = !(name === "form" || name === "done");
  }

  function invalidText(reason) {
    if (reason === "used") return "This link has already been used. Request a new one if you still need to reset your password.";
    if (reason === "expired") return "This link has expired. Reset links only last 15 minutes, so please request a new one.";
    return "This link isn't valid. Request a new one and use the link from the newest email.";
  }

  function setInvalid(reason) {
    const t = $("resetInvalidText");
    if (t) t.textContent = invalidText(reason);
    show("invalid");
  }

  /* ---------- show / hide password ---------- */
  document.querySelectorAll("[data-fp-eye]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.fpEye);
      if (!input) return;
      const showing = input.type === "password";
      input.type = showing ? "text" : "password";
      btn.querySelector("svg").innerHTML = showing ? EYE_OFF : EYE_OPEN;
      btn.setAttribute("aria-label", showing ? "Hide password" : "Show password");
    });
  });

  /* ---------- is the link good? ---------- */
  (async () => {
    try {
      const check = await Auth.checkResetToken(token);
      if (!check.ok) return setInvalid(check.reason);
      show("form");
      const first = $("rpNew");
      if (first) first.focus({ preventScroll: true });
    } catch (err) {
      fail("Something broke while checking the link: " + (err && err.message ? err.message : err));
    }
  })();

  /* ---------- save the new password ---------- */
  panels.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("rpMsg");
    const say = (t) => { if (msg) msg.textContent = t; };
    const password = $("rpNew").value;

    if (password.length < 8) return say("Use at least 8 characters.");
    if (password !== $("rpConfirm").value) return say("The passwords don't match. Re-enter them in both fields.");

    try {
      const result = await Auth.resetWithToken(token, password);
      if (!result.ok) {
        if (result.reason === "storage") return say("Couldn't save. Your browser is blocking storage. Allow site data and try again.");
        if (result.reason === "weak") return say("Use at least 8 characters.");
        return setInvalid(result.reason);
      }

      $("rpNew").value = "";
      $("rpConfirm").value = "";
      const link = $("resetLoginLink");
      if (link) link.href = "Login.html?email=" + encodeURIComponent(result.email);
      show("done");
    } catch (err) {
      say("Something went wrong: " + (err && err.message ? err.message : err));
    }
  });
})();
