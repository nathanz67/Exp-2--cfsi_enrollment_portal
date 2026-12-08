// java/reset.js - Step 3 via Supabase Auth
(function () {
  const $ = (id) => document.getElementById(id);
  const sb = window.cfsiSupabase;

  const EYE_OPEN = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
  const EYE_OFF = '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.3 17.3 0 0 0 2 12s3.6 7 10 7c1.9 0 3.5-.5 4.9-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';

  const panels = {
    checking: $("resetChecking"),
    form: $("resetForm"),
    invalid: $("resetInvalid"),
    done: $("resetDone")
  };

  let recoveryReady = false;
  let recoveryEmail = "";

  function show(name) {
    Object.keys(panels).forEach((k) => {
      if (panels[k]) panels[k].hidden = k !== name;
    });
    const progress = $("resetProgress");
    if (progress) progress.hidden = !(name === "form" || name === "done");
  }

  function showInvalid(message) {
    const t = $("resetInvalidText");
    if (t) t.textContent = message;
    show("invalid");
  }

  function unlockForm(userEmail) {
    if (recoveryReady) return;
    recoveryReady = true;
    recoveryEmail = userEmail || "";
    show("form");
    const first = $("rpNew");
    if (first) first.focus({ preventScroll: true });
  }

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

  if (!sb || !sb.auth) {
    showInvalid("Supabase is not initialized. Check java/supabase-config.js.");
    return;
  }

  sb.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
      unlockForm(session && session.user ? session.user.email : "");
    }
  });

  (async () => {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const queryParams = new URLSearchParams(location.search);
    const errorDesc = hashParams.get("error_description") || queryParams.get("error_description");
    if (errorDesc) {
      showInvalid(decodeURIComponent(errorDesc.replace(/\+/g, " ")) + " Request a new link.");
      return;
    }

    const { data, error } = await sb.auth.getSession();
    if (!error && data && data.session) {
      unlockForm(data.session.user ? data.session.user.email : "");
      return;
    }

    setTimeout(async () => {
      if (recoveryReady) return;
      const retry = await sb.auth.getSession();
      if (retry.data && retry.data.session) {
        unlockForm(retry.data.session.user ? retry.data.session.user.email : "");
      } else {
        showInvalid("This reset link is invalid or expired. Request a new link from the login page.");
      }
    }, 1200);
  })();

  panels.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("rpMsg");
    const say = (t) => { if (msg) msg.textContent = t; };
    const password = $("rpNew").value;

    if (password.length < 8) return say("Use at least 8 characters.");
    if (password !== $("rpConfirm").value) return say("The passwords don't match.");

    const { error } = await sb.auth.updateUser({ password });
    if (error) {
      return say(error.message || "Could not update password.");
    }

    $("rpNew").value = "";
    $("rpConfirm").value = "";
    const link = $("resetLoginLink");
    if (link && recoveryEmail) {
      link.href = "Login.html?email=" + encodeURIComponent(recoveryEmail);
    }
    show("done");
  });
})();
