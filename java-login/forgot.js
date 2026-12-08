
// ==========================================
// CFSI - FORGOT PASSWORD
// Step 1: Request reset email
// Step 2: Check email and resend
// ==========================================

(function () {
  const $ = (id) => document.getElementById(id);

  const overlay = $("forgotOverlay");
  const openBtn = $("forgotBtn");
  const form = $("recoverForm");
  const sent = $("forgotSent");

  const resendBtn = $("fpResend");
  const sendBtn = $("fpSend");

  if (!overlay || !openBtn || !form || !sent) {
    console.warn("[CFSI] Forgot password elements not found.");
    return;
  }

  const RESEND_SECONDS = 30;
  const bars = overlay.querySelectorAll(".step-bar");

  let currentEmail = "";
  let lastFocus = null;
  let cooldownTimer = null;

  // ------------------------------------------
  // Display messages
  // ------------------------------------------

  function setMsg(id, message, success = false) {
    const el = $(id);
    if (!el) return;

    el.textContent = message || "";
    el.classList.toggle("ok", success);
    el.hidden = !message;
  }

  // ------------------------------------------
  // Reset password redirect URL
  // ------------------------------------------

  function resetPageUrl() {
    return new URL("reset-password.html", location.href).href;
  }

  // ------------------------------------------
  // Send password recovery email
  // ------------------------------------------

  async function sendSupabaseReset(email) {
    const sb = window.cfsiSupabase;

    if (!sb || !sb.auth) {
      return {
        ok: false,
        text: "Unable to connect to the authentication service. Please refresh the page."
      };
    }

    try {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: resetPageUrl()
      });

      if (error) {
        console.error("[CFSI] Password recovery error:", error);

        if (error.status === 429 ||
            (error.message || "").toLowerCase().includes("rate limit")) {
          return {
            ok: false,
            text: "Too many requests. Please wait a little before trying again."
          };
        }

        return {
          ok: false,
          text: error.message || "Unable to send the reset email."
        };
      }

      return { ok: true };

    } catch (error) {
      console.error("[CFSI] Network error:", error);

      return {
        ok: false,
        text: "Connection failed. Check your internet connection and try again."
      };
    }
  }

  // ------------------------------------------
  // Switch modal steps
  // ------------------------------------------

  function showStep(step) {
    form.hidden = step !== 1;
    sent.hidden = step !== 2;

    const demoInbox = $("demoInbox");
    if (demoInbox) demoInbox.hidden = true;

    bars.forEach((bar, index) => {
      bar.classList.toggle("done", index < step);
    });

    const label = $("forgotStepLabel");
    const title = $("forgotTitle");

    if (label) label.textContent = "Step " + step + " of 3";

    if (title) {
      title.textContent =
        step === 1 ? "Forgot your password?" : "Check your email";
    }

    const first = (step === 1 ? form : sent)
      .querySelector("input, button");

    if (first) first.focus({ preventScroll: true });
  }

  // ------------------------------------------
  // Resend cooldown
  // ------------------------------------------

  function startCooldown() {
    if (!resendBtn) return;

    clearInterval(cooldownTimer);

    let remaining = RESEND_SECONDS;
    resendBtn.disabled = true;

    function tick() {
      resendBtn.textContent =
        remaining > 0
          ? "Resend email (" + remaining + ")"
          : "Resend email";

      if (remaining <= 0) {
        clearInterval(cooldownTimer);
        resendBtn.disabled = false;
        return;
      }

      remaining--;
    }

    tick();
    cooldownTimer = setInterval(tick, 1000);
  }

  // ------------------------------------------
  // Open and close modal
  // ------------------------------------------

  function openModal() {
    lastFocus = document.activeElement;

    form.reset();

    setMsg("fpMsg", "");
    setMsg("fpMsg2", "");

    clearInterval(cooldownTimer);

    if (resendBtn) resendBtn.disabled = false;

    const loginEmail = document.querySelector(
      '#loginForm input[name="email"]'
    );

    if (loginEmail && $("fpEmail")) {
      $("fpEmail").value = loginEmail.value.trim();
    }

    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");

    showStep(1);
  }

  function closeModal() {
    overlay.classList.remove("show");
    overlay.setAttribute("aria-hidden", "true");

    clearInterval(cooldownTimer);

    if (lastFocus && lastFocus.focus) {
      lastFocus.focus();
    }
  }

  // ------------------------------------------
  // Event listeners
  // ------------------------------------------

  openBtn.addEventListener("click", openModal);

  if ($("forgotClose")) {
    $("forgotClose").addEventListener("click", closeModal);
  }

  if ($("fpCancel")) {
    $("fpCancel").addEventListener("click", closeModal);
  }

  if ($("fpDone")) {
    $("fpDone").addEventListener("click", () => {
      closeModal();

      const email = document.querySelector(
        '#loginForm input[name="email"]'
      );

      if (email && currentEmail) {
        email.value = currentEmail;
      }

      const password = document.querySelector(
        '#loginForm input[name="password"]'
      );

      if (password) password.focus();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      overlay.classList.contains("show")
    ) {
      closeModal();
    }
  });

  // ------------------------------------------
  // Step 1: Submit email
  // ------------------------------------------

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const emailInput = $("fpEmail");
    const email = emailInput
      ? emailInput.value.trim().toLowerCase()
      : "";

    if (!email) {
      setMsg("fpMsg", "Please enter your email address.");
      return;
    }

    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "Sending...";
    }

    setMsg("fpMsg", "");

    try {
      const result = await sendSupabaseReset(email);

      if (!result.ok) {
        setMsg("fpMsg", result.text);
        return;
      }

      currentEmail = email;

      if ($("sentTo")) {
        $("sentTo").textContent = email;
      }

      setMsg("fpMsg", "");
      setMsg("fpMsg2", "");

      showStep(2);
      startCooldown();

    } finally {
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "Send reset link";
      }
    }
  });

  // ------------------------------------------
  // Step 2: Resend email
  // ------------------------------------------

  if (resendBtn) {
    resendBtn.addEventListener("click", async () => {
      if (!currentEmail) return;

      resendBtn.disabled = true;
      setMsg("fpMsg2", "");

      const result = await sendSupabaseReset(currentEmail);

      if (!result.ok) {
        setMsg("fpMsg2", result.text);
        resendBtn.disabled = false;
        return;
      }

      setMsg("fpMsg2", "A new password reset email has been sent.", true);

      startCooldown();
    });
  }

  // ------------------------------------------
  // Automatically open modal from URL
  // ------------------------------------------

  const params = new URLSearchParams(location.search);

  if (params.get("forgot")) {
    openModal();
  }

  const prefill = params.get("email");

  const loginEmail = document.querySelector(
    '#loginForm input[name="email"]'
  );

  if (prefill && loginEmail && !loginEmail.value) {
    loginEmail.value = prefill;
  }

  console.info("[CFSI] Forgot password module initialized.");
})();
