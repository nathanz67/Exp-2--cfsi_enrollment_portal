// java-login/forgot.js - Step 1 & Step 2 via Supabase Auth
(function () {
  const $ = (id) => document.getElementById(id);
  const overlay = $("forgotOverlay");
  const openBtn = $("forgotBtn");
  const sb = window.cfsiSupabase;

  if (!overlay || !openBtn) return;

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
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("ok", !!ok);
  }

  function resetPageUrl() {
    return new URL("reset-password.html", location.href).href;
  }

  async function sendSupabaseReset(email) {
    if (!sb || !sb.auth) {
      return { ok: false, text: "Supabase is not initialized. Check java/supabase-config.js." };
    }

    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: resetPageUrl()
    });

    if (error) {
      const msg = (error.message || "").toLowerCase();
      if (msg.includes("rate limit") || error.status === 429) {
        return { ok: false, text: "Too many emails sent recently. Please wait a bit and try again." };
      }
      return { ok: false, text: error.message || "Could not send reset email." };
    }

    return { ok: true };
  }

  function showStep(n) {
    form.hidden = n !== 1;
    sent.hidden = n !== 2;
    if ($("demoInbox")) $("demoInbox").hidden = true;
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

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("fpEmail").value.trim().toLowerCase();
    if (!email) return;

    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
    try {
      const r = await sendSupabaseReset(email);
      if (!r.ok) return setMsg("fpMsg", r.text);
      currentEmail = email;
      $("sentTo").textContent = email;
      setMsg("fpMsg", "");
      showStep(2);
      startCooldown();
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send reset link";
    }
  });

  resendBtn.addEventListener("click", async () => {
    resendBtn.disabled = true;
    const r = await sendSupabaseReset(currentEmail);
    if (!r.ok) {
      setMsg("fpMsg2", r.text);
      resendBtn.disabled = false;
      return;
    }
    setMsg("fpMsg2", "We sent the email again.", true);
    startCooldown();
  });

  const params = new URLSearchParams(location.search);
  if (params.get("forgot")) openModal();
  const prefill = params.get("email");
  const loginEmail = document.querySelector('#loginForm input[name="email"]');
  if (prefill && loginEmail && !loginEmail.value) loginEmail.value = prefill;
})();
