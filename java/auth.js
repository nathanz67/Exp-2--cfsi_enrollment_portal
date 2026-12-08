// auth.js - client-side sign-up + log-in backed by localStorage
(function () {
  const USERS = "cfsi_students";
  const SESSION = "cfsi_session";
  const DASHBOARD_PAGE = "MainStudent/dashboard.html";
  const LOGIN_PAGE = "Login.html";
  const SCRIPT_SRC = document.currentScript ? document.currentScript.src : ""; // where java/auth.js was loaded from

  function read(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v == null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function randomSalt() {
    const a = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(a);
    } else {
      a.forEach((_, i) => (a[i] = Math.floor(Math.random() * 256)));
    }
    return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hash(password, salt) {
    const text = salt + ":" + password;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  function notify(type, title, message, callback) {
    let overlay = document.getElementById("alertOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "alert-overlay";
      overlay.id = "alertOverlay";
      overlay.innerHTML =
        '<div class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="alertTitle">' +
        '<div class="alert-icon" id="alertIcon">!</div><h3 id="alertTitle"></h3>' +
        '<p id="alertMessage"></p><button type="button" id="alertClose">Continue</button></div>';
      document.body.appendChild(overlay);
    }

    const icon = document.getElementById("alertIcon");
    icon.className = "alert-icon " + type;
    icon.textContent = type === "success" ? "✓" : type === "error" ? "✕" : "!";
    document.getElementById("alertTitle").textContent = title;
    document.getElementById("alertMessage").textContent = message;
    overlay.classList.add("show");

    const closeBtn = document.getElementById("alertClose");
    let closed = false;

    function close() {
      if (closed) return;
      closed = true;
      overlay.classList.remove("show");
      closeBtn.removeEventListener("click", close);
      overlay.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey);
      if (callback) callback();
    }

    function onBackdrop(e) {
      if (e.target === overlay) close();
    }

    function onKey(e) {
      if (e.key === "Escape") close();
    }

    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
    closeBtn.focus();
  }

  function currentUser() {
    const email = read(SESSION, null);
    return email ? read(USERS, []).find((u) => u.email === email) || null : null;
  }

  function updateUser(change) {
    const users = read(USERS, []);
    const user = users.find((u) => u.email === read(SESSION, null));
    if (!user) return false;
    change(user);
    return write(USERS, users);
  }

  function logOut() {
    localStorage.removeItem(SESSION);
    clearSupabaseSession();
  }

  /* ---------- Supabase: the one place passwords live ---------- */
  // Passwords are checked and changed by Supabase Auth. Student details (grade, documents, teacher
  // decisions) still live in this browser's localStorage, so the dashboards keep working.
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Couldn't load " + src));
      document.head.appendChild(s);
    });
  }

  let supabasePromise = null;
  function getSupabase() {
    if (window.cfsiSupabase && window.cfsiSupabase.auth) return Promise.resolve(window.cfsiSupabase);
    if (!supabasePromise) {
      supabasePromise = (async () => {
        try {
          if (!window.supabase) await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
          if (!window.cfsiSupabase) await loadScript(new URL("supabase-config.js", SCRIPT_SRC || location.href).href);
        } catch (_) {}
        const client = window.cfsiSupabase && window.cfsiSupabase.auth ? window.cfsiSupabase : null;
        if (!client) supabasePromise = null; // try again next time
        return client;
      })();
    }
    return supabasePromise;
  }

  function clearSupabaseSession() {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k);
      });
    } catch (_) {}
    if (window.cfsiSupabase && window.cfsiSupabase.auth) {
      try {
        window.cfsiSupabase.auth.signOut({ scope: "local" }).catch(() => {});
      } catch (_) {}
    }
  }

  function authMessage(error) {
    const m = String((error && error.message) || "");
    if (/already registered|already exists/i.test(m)) return "An account with this email already exists. Try logging in.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a few minutes and try again.";
    return m || "Something went wrong. Please try again.";
  }

  const PROFILE_FIELDS = ["firstName", "middleName", "lastName", "birthDate", "lrn", "mobile", "gradeLevel", "strand"];

  function profileMeta(src) {
    const meta = {};
    PROFILE_FIELDS.forEach((k) => { meta[k] = String((src && src[k]) || "").trim(); });
    return meta;
  }

  function newProfile(meta, email) {
    return Object.assign(profileMeta(meta), { email, docs: {}, createdAt: new Date().toISOString() });
  }

  function redirectUrl() {
    return new URL(LOGIN_PAGE, location.href).href;
  }

  // Supabase says "already registered" in two different ways, depending on its settings
  function isAlreadyRegistered(res) {
    if (res.error) return /already registered|already exists/i.test(res.error.message || "");
    const u = res.data && res.data.user;
    return !!(u && Array.isArray(u.identities) && u.identities.length === 0);
  }

  // After Supabase accepts the password: make sure there's a local profile and no local password
  function finishLogin(supabaseUser, email) {
    const users = read(USERS, []);
    let local = users.find((u) => u.email === email);
    if (!local) {
      local = newProfile(supabaseUser && supabaseUser.user_metadata, email);
      users.push(local);
    } else {
      delete local.passHash; // Supabase is the only place a password is kept now
      delete local.salt;
    }
    return write(USERS, users) && write(SESSION, email) ? local : null;
  }

  async function signUp(form) {
    const f = Object.fromEntries(new FormData(form));
    const email = String(f.email || "").trim().toLowerCase();
    const password = String(f.password || "");

    if (password.length < 8) {
      return notify("error", "Password too short", "Use at least 8 characters.");
    }
    if (password !== f.confirmPassword) {
      return notify("error", "Passwords don't match", "Re-enter your password in both fields.");
    }

    const users = read(USERS, []);
    if (users.some((u) => u.email === email)) {
      return notify("error", "Email already used", "An account with this email already exists. Try logging in.");
    }
    if (f.lrn && users.some((u) => u.lrn === f.lrn)) {
      return notify("error", "LRN already registered", "This LRN already has an account.");
    }

    const sb = await getSupabase();
    if (!sb) {
      return notify("error", "Can't reach sign-up", "We couldn't connect to the account service. Check your internet connection and try again.");
    }

    const meta = profileMeta(f);
    const res = await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: redirectUrl() } });
    if (isAlreadyRegistered(res)) {
      return notify("error", "Email already used", "An account with this email already exists. Try logging in.");
    }
    if (res.error) {
      return notify("error", "Couldn't create account", authMessage(res.error));
    }

    users.push(newProfile(meta, email));
    const session = res.data && res.data.session;
    if (!write(USERS, users) || (session && !write(SESSION, email))) {
      return notify("error", "Couldn't save", "Your browser is blocking storage. Allow site data and try again.");
    }

    if (!session) {
      // Supabase is set to "Confirm email": the student has to open the emailed link first
      return notify(
        "success",
        "Check your email",
        "We sent a confirmation link to " + email + ". Confirm it, then log in.",
        () => {
          form.reset();
          location.href = LOGIN_PAGE;
        }
      );
    }

    notify(
      "success",
      "Account created",
      "Welcome, " + (f.firstName || "student") + "! Taking you to your student dashboard.",
      () => {
        form.reset();
        location.href = DASHBOARD_PAGE;
      }
    );
  }

  // Older accounts only exist in this browser. If the typed password matches the old local one,
  // move the account to Supabase with that password.
  async function migrateLegacyAccount(sb, email, password) {
    const local = read(USERS, []).find((u) => u.email === email);
    if (!local || !local.passHash || !local.salt) return { status: "none" };
    if ((await hash(password, local.salt)) !== local.passHash) return { status: "none" };

    const res = await sb.auth.signUp({ email, password, options: { data: profileMeta(local), emailRedirectTo: redirectUrl() } });
    if (isAlreadyRegistered(res)) return { status: "conflict" };
    if (res.error) return { status: "none" };
    if (res.data && res.data.session) return { status: "migrated", result: res };
    return { status: "confirm" };
  }

  async function logIn(form) {
    const emailInput = form.querySelector('input[name="email"], input[type="email"]');
    const pwInput = form.querySelector('input[name="password"], input[type="password"]');
    const email = (emailInput ? emailInput.value : "").trim().toLowerCase();
    const password = pwInput ? pwInput.value : "";

    const sb = await getSupabase();
    if (!sb) {
      return notify("error", "Can't reach log-in", "We couldn't connect to the account service. Check your internet connection and try again.");
    }

    let result = await sb.auth.signInWithPassword({ email, password });
    if (result.error || !(result.data && result.data.session)) {
      const msg = result.error ? String(result.error.message || "") : "";
      if (/email not confirmed/i.test(msg)) {
        return notify("error", "Confirm your email", "Open the confirmation link we emailed you, then log in.");
      }
      if (result.error && !/invalid login credentials/i.test(msg)) {
        return notify("error", "Login failed", authMessage(result.error));
      }

      const legacy = await migrateLegacyAccount(sb, email, password);
      if (legacy.status === "migrated") {
        result = legacy.result;
      } else if (legacy.status === "confirm") {
        return notify("success", "Check your email", "We moved your account to the new log-in. Open the confirmation link we just emailed, then log in again.");
      } else if (legacy.status === "conflict") {
        return notify("error", "Use Forgot password", "This email already has an account with a different password. Tap \u201CForgot password?\u201D to set a new one.");
      } else {
        return notify("error", "Login failed", "Incorrect email or password.");
      }
    }

    const local = finishLogin(result.data.user, email);
    if (!local) {
      return notify("error", "Couldn't save", "Your browser is blocking storage. Allow site data and try again.");
    }
    notify("success", "Welcome back", "You're logged in, " + local.firstName + ".", () => {
      location.href = DASHBOARD_PAGE;
    });
  }

  /* ---------- forgot password: reset by email link ---------- */
  // A random token is made for the student. Only a hash of it is saved here; the real token
  // travels in the emailed link. It works once and expires after RESET_MINUTES.
  const RESET_TOKENS = "cfsi_reset_tokens";
  const RESET_MINUTES = 15;
  const RESEND_SECONDS = 30;

  function randomHex(bytes) {
    const a = new Uint8Array(bytes);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(a);
    } else {
      a.forEach((_, i) => (a[i] = Math.floor(Math.random() * 256)));
    }
    return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function tokenKey(token) {
    return hash(String(token || ""), "cfsi-reset");
  }

  // Always answers the same way whether or not the email has an account (the page shouldn't tell).
  // When an account exists, `delivery` holds what the email needs: who it's for and the link.
  async function requestPasswordReset(email, resetPageUrl) {
    const e = String(email || "").trim().toLowerCase();
    const user = read(USERS, []).find((u) => u.email === e && !u.demo && u.passHash);
    if (!user) return { ok: true, delivery: null };

    const live = read(RESET_TOKENS, []).filter((t) => !t.used && t.expiresAt > Date.now());
    const recent = live.find((t) => t.email === e && Date.now() - t.createdAt < RESEND_SECONDS * 1000);
    if (recent) {
      write(RESET_TOKENS, live);
      return { ok: true, delivery: null, throttled: true };
    }

    const token = randomHex(32);
    const tokens = live.filter((t) => t.email !== e);
    tokens.push({
      email: e,
      key: await tokenKey(token),
      createdAt: Date.now(),
      expiresAt: Date.now() + RESET_MINUTES * 60 * 1000,
      used: false
    });
    if (!write(RESET_TOKENS, tokens)) return { ok: false, reason: "storage" };

    const link = new URL(resetPageUrl);
    link.searchParams.set("token", token);
    return {
      ok: true,
      delivery: { to: user.email, name: user.firstName || "student", link: link.toString(), minutes: RESET_MINUTES }
    };
  }

  async function findToken(token) {
    const key = await tokenKey(token);
    const tokens = read(RESET_TOKENS, []);
    return { tokens, rec: tokens.find((t) => t.key === key) || null };
  }

  function tokenProblem(rec) {
    if (!rec) return "invalid";
    if (rec.used) return "used";
    if (rec.expiresAt < Date.now()) return "expired";
    return "";
  }

  // Is this link still good? (used when the reset page opens)
  async function checkResetToken(token) {
    const { rec } = await findToken(token);
    const problem = tokenProblem(rec);
    return problem ? { ok: false, reason: problem } : { ok: true };
  }

  // Save the new password. Checks the link again so the page can't skip it.
  async function resetWithToken(token, newPassword) {
    const password = String(newPassword || "");
    if (password.length < 8) return { ok: false, reason: "weak" };

    const { tokens, rec } = await findToken(token);
    const problem = tokenProblem(rec);
    if (problem) return { ok: false, reason: problem };

    const users = read(USERS, []);
    const user = users.find((u) => u.email === rec.email && !u.demo && u.passHash);
    if (!user) return { ok: false, reason: "invalid" };

    user.salt = randomSalt();
    user.passHash = await hash(password, user.salt);
    user.passwordChangedAt = new Date().toISOString();
    if (!write(USERS, users)) return { ok: false, reason: "storage" };

    write(RESET_TOKENS, tokens.filter((t) => t.email !== rec.email));
    return { ok: true, email: user.email };
  }

  let busy = false;
  document.addEventListener(
    "submit",
    async (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.hasAttribute("data-recovery")) return; // the forgot-password forms handle themselves
      const isSignup = form.id === "signupForm" || !!form.querySelector('[name="confirmPassword"]');
      const hasPassword = !!form.querySelector('input[type="password"], input[name="password"]');
      if (!isSignup && !hasPassword) return;

      if (isSignup) {
        const step2 = form.querySelector("#step2");
        if (step2 && !step2.classList.contains("active")) return;
      }

      e.preventDefault();
      e.stopPropagation();
      if (busy) return;
      busy = true;
      try {
        await (isSignup ? signUp(form) : logIn(form));
      } finally {
        busy = false;
      }
    },
    true
  );

  window.Auth = { currentUser, updateUser, logOut, requestPasswordReset, checkResetToken, resetWithToken };
})();
