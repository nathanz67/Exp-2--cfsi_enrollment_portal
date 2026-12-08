// forgot.js - "Forgot password?" on the student log-in page (steps 1 and 2).
// Step 1: enter email.  Step 2: check your email.  Step 3 happens on reset-password.html.
// Needs java/auth.js and java-login/email-config.js to load before this file.
(function () {
  const $ = (id) => document.getElementById(id);
  const overlay = $("forgotOverlay");
  const openBtn = $("forgotBtn");
  if (!overlay || !openBtn || !window.Auth || !Auth.requestPasswordReset) return;

  const cfg = window.CFSI_EMAIL || {};
  const ejs = cfg.emailjs || {};
  const REAL_EMAIL = cfg.provider === "emailjs" && !!(ejs.serviceId && ejs.templateId && ejs.publicKey);
  const RESEND_SECONDS = 30;

  const form = $("recoverForm");
  const sent = $("forgotSent");
  const resendBtn = $("fpResend");
  const sendBtn = $("fpSend");
  const bars = overlay.querySelectorAll(".step-bar");

  let currentEmail = "";
  let lastFocus = null;
  let cooldownTimer = null;

  function setMsg(id, text, ok) {
    const el = $(id);
    el.textContent = text || "";
    el.classList.toggle("ok", !!ok);
  }

  function resetPageUrl() {
    return new URL("reset-password.html", location.href).href;
  }

  /* ---------- sending ---------- */
  async function sendRealEmail(d) {
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: ejs.serviceId,
          template_id: ejs.templateId,
          user_id: ejs.publicKey,
          template_params: {
            to_email: d.to,
            to_name: d.name,
            reset_link: d.link,
            expires_minutes: String(d.minutes)
          }
        })
      });
      if (res.ok) return { ok: true };
      const reason = (await res.text().catch(() => "")) || "HTTP " + res.status;
      console.warn("EmailJS refused the email:", res.status, reason);
      return { ok: false, reason: explainEmailError(reason) };
    } catch (err) {
      console.warn("EmailJS could not be reached:", err);
      return { ok: false, reason: "Couldn't reach EmailJS. Check your internet connection or turn off ad-blockers for this page." };
    }
  }

  // EmailJS answers with a short plain-text reason. Turn the common ones into a fix you can act on.
  function explainEmailError(reason) {
    const r = reason.toLowerCase();
    if (r.includes("public key")) return "EmailJS: the Public Key is wrong. Copy it again from Account > General.";
    if (r.includes("service id")) return "EmailJS: the Service ID is wrong. Copy it again from Email Services.";
    if (r.includes("template id")) return "EmailJS: the Template ID is wrong. Copy it again from Email Templates.";
    if (r.includes("recipient")) return "EmailJS: the template has no recipient. Set its \"To Email\" field to {{to_email}}.";
    if (r.includes("scope") || r.includes("gmail_api") || r.includes("invalid grant"))
      return "EmailJS: Gmail isn't allowed to send. Reconnect Gmail in Email Services and tick \"Send email on your behalf\".";
    if (r.includes("non-browser")) return "EmailJS: turn on \"Allow EmailJS API for non-browser applications\" in Account > Security.";
    if (r.includes("limit")) return "EmailJS: you've hit the free plan's sending limit.";
    return "EmailJS error: " + reason;
  }

  function showDemoInbox(delivery, throttled) {
    $("demoInbox").hidden = REAL_EMAIL;
    if (REAL_EMAIL) return;

    const note = $("demoNote");
    const mail = $("demoMail");
    if (delivery) {
      $("demoTo").textContent = delivery.to;
      $("demoName").textContent = delivery.name;
      $("demoLink").href = delivery.link;
      mail.hidden = false;
      note.hidden = true;
    } else {
      mail.hidden = true;
      note.hidden = false;
      note.textContent = throttled
        ? "A link was created a few seconds ago, so it's still the one above. Wait a moment before asking for another."
        : "No email was created because no student account uses this address. (This note only appears in demo mode.)";
    }
  }

  // Runs steps 1 -> 2. Returns true when the "email" is on its way.
  async function requestLink(email) {
    const result = await Auth.requestPasswordReset(email, resetPageUrl());
    if (!result.ok) {
      return { ok: false, text: "Couldn't save. Your browser is blocking storage. Allow site data and try again." };
    }
    if (result.delivery && REAL_EMAIL) {
      const delivered = await sendRealEmail(result.delivery);
      if (!delivered.ok) {
        return { ok: false, text: delivered.reason };
      }
    }
    if (!(result.throttled && !REAL_EMAIL && !$("demoMail").hidden)) {
      showDemoInbox(result.delivery, result.throttled);
    }
    return { ok: true, throttled: !!result.throttled };
  }

  /* ---------- steps ---------- */
  function showStep(n) {
    form.hidden = n !== 1;
    sent.hidden = n !== 2;
    bars.forEach((bar, i) => bar.classList.toggle("done", i < n));
    $("forgotStepLabel").textContent = "Step " + n + " of 3";
    $("forgotTitle").textContent = n === 1 ? "Forgot your password?" : "Check your email";
    const first = (n === 1 ? form : sent).querySelector("input, button");
    if (first) first.focus({ preventScroll: true });
  }

  function startCooldown() {
    clearInterval(cooldownTimer);
    let left = RESEND_SECONDS;
    resendBtn.disabled = true;
    const tick = () => {
      resendBtn.textContent = left > 0 ? "Resend email (" + left + ")" : "Resend email";
      if (left <= 0) {
        clearInterval(cooldownTimer);
        resendBtn.disabled = false;
      }
      left -= 1;
    };
    tick();
    cooldownTimer = setInterval(tick, 1000);
  }

  function openModal() {
    lastFocus = document.activeElement;
    form.reset();
    setMsg("fpMsg", "");
    setMsg("fpMsg2", "");
    clearInterval(cooldownTimer);

    const loginEmail = document.querySelector('#loginForm input[name="email"]');
    if (loginEmail && loginEmail.value) $("fpEmail").value = loginEmail.value.trim();

    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");
    showStep(1);
  }

  function closeModal() {
    overlay.classList.remove("show");
    overlay.setAttribute("aria-hidden", "true");
    clearInterval(cooldownTimer);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- open / close ---------- */
  openBtn.addEventListener("click", openModal);
  $("forgotClose").addEventListener("click", closeModal);
  $("fpCancel").addEventListener("click", closeModal);
  $("fpDone").addEventListener("click", () => {
    closeModal();
    const email = document.querySelector('#loginForm input[name="email"]');
    if (email && currentEmail) email.value = currentEmail;
    const pw = document.querySelector('#loginForm input[name="password"]');
    if (pw) pw.focus();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("show")) closeModal();
  });

  /* ---------- step 1: send the link ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("fpEmail").value.trim();
    if (!email) return;

    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    try {
      const r = await requestLink(email);
      if (!r.ok) return setMsg("fpMsg", r.text);
      currentEmail = email.toLowerCase();
      $("sentTo").textContent = email;
      setMsg("fpMsg", "");
      showStep(2);
      startCooldown();
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send reset link";
    }
  });

  /* ---------- step 2: resend ---------- */
  resendBtn.addEventListener("click", async () => {
    resendBtn.disabled = true;
    const r = await requestLink(currentEmail);
    if (!r.ok) {
      setMsg("fpMsg2", r.text);
      resendBtn.disabled = false;
      return;
    }
    setMsg("fpMsg2", r.throttled ? "A link was just sent. Give it a few seconds." : "We sent the email again.", !r.throttled);
    startCooldown();
  });

  /* ---------- opened from the reset page ("Request a new link") ---------- */
  const params = new URLSearchParams(location.search);
  if (params.get("forgot")) openModal();
  const prefill = params.get("email");
  const loginEmail = document.querySelector('#loginForm input[name="email"]');
  if (prefill && loginEmail && !loginEmail.value) loginEmail.value = prefill;
})();