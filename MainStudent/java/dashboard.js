(() => {
  const STRAND_LABELS = {
    ICT: "ICT – Information & Communications Technology",
    ABM: "ABM – Accountancy, Business & Management",
    HUMSS: "HUMSS – Humanities & Social Sciences"
  };

  const REQUIREMENTS = [
    "PSA Birth Certificate",
    "Report Card (Form 138)",
    "Good Moral Certificate",
    "2x2 ID Photo"
  ];

  const STRAND_SUBJECTS = {
    ICT: [
      { subject: "Computer Programming (Java / Web)", teacher: "Mr. R. Santos" },
      { subject: "Computer Systems Servicing", teacher: "Mr. J. Mendoza" },
      { subject: "Empowerment Technologies", teacher: "Ms. A. Reyes" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" },
      { subject: "Understanding Culture, Society & Politics", teacher: "Mr. D. Bautista" }
    ],
    ABM: [
      { subject: "Fundamentals of Accountancy, Business & Management", teacher: "Mrs. C. Villanueva" },
      { subject: "Business Mathematics", teacher: "Mr. E. Ramos" },
      { subject: "Organization and Management", teacher: "Ms. K. Torres" },
      { subject: "Principles of Marketing", teacher: "Mr. P. Aquino" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" }
    ],
    HUMSS: [
      { subject: "Creative Writing", teacher: "Ms. S. Navarro" },
      { subject: "Introduction to World Religions", teacher: "Mr. T. Fernandez" },
      { subject: "Disciplines and Ideas in the Social Sciences", teacher: "Mrs. R. Morales" },
      { subject: "Philippine Politics and Governance", teacher: "Mr. D. Bautista" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" }
    ]
  };

  const DEFAULT_CLEARANCE = [
    { office: "Library", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Accounting / Cashier", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Registrar's Office", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Guidance Office", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Strand Adviser / Laboratory", officer: "—", remarks: "Awaiting verification", status: "Pending" }
  ];

  const DEFAULT_BG = "#0e1d34";
  const MAX_MB = 5;
  const MAX_IMAGE_DIM = 900;
  const $ = (id) => document.getElementById(id);

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "";
  }

  const auth = window.Auth || {};
  let sessionUser = typeof auth.currentUser === "function" ? auth.currentUser() : null;

  if (!sessionUser) {
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list) && list.length >= 1) sessionUser = list[list.length - 1];
    } catch (_) {}
  }

  if (!sessionUser) {
    sessionUser = {
      firstName: "Nygiel",
      middleName: "L",
      lastName: "Angeles",
      email: "xxnate1522xx@gmail.com",
      lrn: "092135431232",
      mobile: "09491829154",
      gradeLevel: "12",
      strand: "ICT",
      docs: {}
    };
  }

  let currentRecord = { ...sessionUser };
  const uploaded = { ...(currentRecord.docs || {}) };
  let activeTerm = "1";

  function normalizeDoc(entry) {
    if (!entry) return null;
    if (typeof entry === "string") return { name: entry, type: "", dataUrl: "" };
    return { name: entry.name || "Uploaded file", type: entry.type || "", dataUrl: entry.dataUrl || "" };
  }

  function isImageDoc(doc) {
    if (!doc) return false;
    if (doc.type && doc.type.startsWith("image/")) return true;
    if (doc.dataUrl && doc.dataUrl.startsWith("data:image/")) return true;
    return /\.(png|jpe?g|gif|webp)$/i.test(doc.name || "");
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Read failed"));
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, mimeType = "image/jpeg") {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_IMAGE_DIM) / width);
            width = MAX_IMAGE_DIM;
          } else {
            width = Math.round((width * MAX_IMAGE_DIM) / height);
            height = MAX_IMAGE_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, width, height);
        const outType = mimeType === "image/png" ? "image/png" : "image/jpeg";
        try {
          resolve(canvas.toDataURL(outType, outType === "image/jpeg" ? 0.78 : undefined));
        } catch (_) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function syncLatestRecord() {
    if (typeof auth.currentUser === "function") {
      const latest = auth.currentUser();
      if (latest) currentRecord = { ...currentRecord, ...latest };
    }
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      const match = Array.isArray(list) ? list.find((i) => i.email === currentRecord.email) : null;
      if (match) currentRecord = { ...currentRecord, ...match };
    } catch (_) {}
  }

  function syncStudentFieldsToStorage(fields) {
    currentRecord = { ...currentRecord, ...fields };
    if (typeof auth.updateUser === "function") {
      auth.updateUser((u) => Object.assign(u, fields));
    }
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list)) {
        const idx = list.findIndex((i) => i.email === currentRecord.email);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...fields };
          localStorage.setItem("cfsi_students", JSON.stringify(list));
        }
      }
    } catch (_) {}
  }
  function buildStudentViewModel(user) {
    const first = (user?.firstName || "").trim();
    const middle = (user?.middleName || "").trim();
    const last = (user?.lastName || "").trim();
    const combinedName = [first, middle, last].filter(Boolean).join(" ");
    const rawMobile = String(user?.mobile || user?.phone || "").trim();
    const gradeVal = String(user?.gradeLevel || user?.grade || "").trim();
    const rawStrand = String(user?.strand || "").trim().toUpperCase();

    return {
      firstName: first || "Student",
      middleName: middle,
      lastName: last,
      fullName: combinedName || "Student",
      lrn: (user?.lrn || "").trim() || "Not provided",
      rawLrn: (user?.lrn || "").trim(),
      mobile: rawMobile || "Not provided",
      rawMobile,
      grade: gradeVal,
      gradeText: gradeVal ? "Grade " + gradeVal : "Not set",
      rawStrand,
      strand: STRAND_LABELS[rawStrand] || user?.strand || "Not set",
      email: (user?.email || "").trim()
    };
  }

  function renderAvatar() {
    const vm = buildStudentViewModel(currentRecord);
    const initial = (vm.firstName.charAt(0) || "S").toUpperCase();
    const avatarUrl = currentRecord.avatarUrl || "";

    [$("navAvatar"), $("profileAvatar")].forEach((el) => {
      if (!el) return;
      el.innerHTML = "";
      if (avatarUrl) {
        const img = document.createElement("img");
        img.src = avatarUrl;
        img.alt = vm.firstName;
        el.appendChild(img);
      } else {
        el.textContent = initial;
      }
    });

    const removeBtn = $("removeAvatarBtn");
    if (removeBtn) removeBtn.hidden = !avatarUrl;
  }

  function getContrastText(hex) {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return "#ffffff";
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#0e1d34" : "#ffffff";
  }

    /* ---------- Click-to-Zoom Image Lightbox ---------- */
  function openImageLightbox(src, titleText) {
    if (!src) return;
    let box = $("studentImgLightbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "studentImgLightbox";
      box.className = "img-lightbox";

      const card = document.createElement("div");
      card.className = "img-lightbox-card";

      const img = document.createElement("img");
      img.id = "studentImgLightboxImg";

      const bar = document.createElement("div");
      bar.className = "img-lightbox-bar";

      const caption = document.createElement("span");
      caption.id = "studentImgLightboxCaption";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "img-lightbox-close";
      closeBtn.textContent = "Close";

      const closeBox = () => box.classList.remove("show");
      closeBtn.addEventListener("click", closeBox);
      box.addEventListener("click", (e) => { if (e.target === box) closeBox(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBox(); });

      bar.append(caption, closeBtn);
      card.append(img, bar);
      box.appendChild(card);
      document.body.appendChild(box);
    }

    $("studentImgLightboxImg").src = src;
    $("studentImgLightboxImg").alt = titleText || "Expanded preview";
    $("studentImgLightboxCaption").textContent = titleText || "Document Preview";
    box.classList.add("show");
  }

  // Expand any uploaded requirement thumbnail or profile photo on click
  document.addEventListener("click", (e) => {
    const thumb = e.target.closest(".doc-thumb");
    if (thumb && thumb.src) {
      openImageLightbox(thumb.src, thumb.alt || "Requirement Preview");
      return;
    }
    const avatarBox = e.target.closest("#profileAvatar");
    const avatarImg = avatarBox ? avatarBox.querySelector("img") : null;
    if (avatarImg && avatarImg.src) {
      openImageLightbox(avatarImg.src, "Student Profile Photo");
    }
  });

  function applyUserTheme() {
    const customBg = currentRecord.customBg || "";
    const themeMode = currentRecord.themeMode || "light";
    const picker = $("customBgPicker");
    const hexLabel = $("colorHexCode");
    const activeColor = customBg || DEFAULT_BG;

    document.body.classList.remove("theme-light", "theme-dark");
    if (themeMode === "dark") {
      document.body.classList.add("theme-dark");
    } else if (themeMode === "system") {
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.body.classList.add(prefersDark ? "theme-dark" : "theme-light");
    } else {
      document.body.classList.add("theme-light");
    }

    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === themeMode);
    });

    document.querySelectorAll(".swatch").forEach((sw) => {
      sw.classList.toggle("active", (sw.dataset.color || "").toLowerCase() === activeColor.toLowerCase());
    });

    if (picker) picker.value = activeColor;
    if (hexLabel) hexLabel.textContent = activeColor.toUpperCase();

    if (customBg && customBg !== DEFAULT_BG) {
      document.body.classList.add("has-custom-bg");
      document.body.style.setProperty("--user-tint", customBg);
      document.body.style.backgroundColor = customBg;
      document.documentElement.style.setProperty("--accent", customBg);
      document.documentElement.style.setProperty("--accent-text", getContrastText(customBg));
    } else {
      document.body.classList.remove("has-custom-bg");
      document.body.style.removeProperty("--user-tint");
      document.body.style.backgroundColor = "";
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.removeProperty("--accent-text");
    }
  }

  function updateUserBg(color) {
    syncStudentFieldsToStorage({ customBg: color });
    applyUserTheme();
  }

  function updateUserThemeMode(mode) {
    syncStudentFieldsToStorage({ themeMode: mode });
    applyUserTheme();
  }

  function renderProfile() {
    const vm = buildStudentViewModel(currentRecord);
    setText("firstName", vm.firstName);
    setText("userChip", vm.fullName);
    renderAvatar();

    document.querySelectorAll("[data-field]").forEach((el) => {
      el.textContent = vm[el.dataset.field] ?? "";
    });
  }

  function setEditMode(editing) {
    const view = $("profileView");
    const form = $("profileForm");
    const editBtn = $("editProfileBtn");
    const msg = $("profileMsg");
    if (!view || !form || !editBtn) return;

    if (editing) {
      const vm = buildStudentViewModel(currentRecord);
      if ($("editFirstName")) $("editFirstName").value = vm.firstName === "Student" && !currentRecord.firstName ? "" : vm.firstName;
      if ($("editMiddleName")) $("editMiddleName").value = vm.middleName;
      if ($("editLastName")) $("editLastName").value = vm.lastName;
      if ($("editLrn")) $("editLrn").value = vm.rawLrn;
      if ($("editMobile")) $("editMobile").value = vm.rawMobile;
      if ($("editGrade")) $("editGrade").value = vm.grade;
      if ($("editStrand")) $("editStrand").value = vm.rawStrand;
      if ($("editEmail")) $("editEmail").value = vm.email;
      if (msg) msg.textContent = "";

      view.hidden = true;
      form.hidden = false;
      editBtn.hidden = true;
    } else {
      view.hidden = false;
      form.hidden = true;
      editBtn.hidden = false;
    }
  }

  function saveProfileChanges(updated) {
    const prevEmail = currentRecord.email;
    currentRecord = { ...currentRecord, ...updated };

    if (typeof auth.updateUser === "function") {
      auth.updateUser((u) => Object.assign(u, updated));
      const refreshed = typeof auth.currentUser === "function" ? auth.currentUser() : null;
      if (refreshed) currentRecord = { ...refreshed };
    }

    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list)) {
        const idx = list.findIndex((i) => i.email === prevEmail || i.email === currentRecord.email);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...updated };
          localStorage.setItem("cfsi_students", JSON.stringify(list));
        }
      }
    } catch (_) {}
  }

  function saveDocToStorage(index, docPayload) {
    let savedOk = true;
    if (typeof auth.updateUser === "function") {
      savedOk = auth.updateUser((u) => {
        u.docs = { ...(u.docs || {}), [index]: docPayload };
        u.photosApproved = false;
      });
    }
    if (!savedOk) {
      try {
        const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
        if (Array.isArray(list)) {
          const idx = list.findIndex((s) => s.email === currentRecord.email);
          if (idx !== -1) {
            list[idx].docs = { ...(list[idx].docs || {}), [index]: docPayload };
            list[idx].photosApproved = false;
            localStorage.setItem("cfsi_students", JSON.stringify(list));
            savedOk = true;
          }
        }
      } catch (_) {
        savedOk = false;
      }
    }
    currentRecord.photosApproved = false;
    return savedOk;
  }
  function findEnrollmentStatusCard() {
    const trackerEl = $("tracker");
    if (trackerEl) {
      const card = trackerEl.closest("section, .card, article, .status-card, .enrollment-status");
      if (card) return card;
    }
    return null;
  }

  function renderDecisionBanner(decision, rejectionReason, progressState = {}) {
    const statusCard = findEnrollmentStatusCard();
    if (!statusCard || !statusCard.parentElement) return;

    let banner = $("decisionBannerBox");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "decisionBannerBox";
      banner.className = "decision-banner-box";

      const badge = document.createElement("div");
      badge.id = "decisionBannerBadge";
      badge.className = "decision-banner-badge";

      const headline = document.createElement("div");
      headline.id = "decisionBannerHeadline";
      headline.className = "decision-banner-headline";

      const subtext = document.createElement("div");
      subtext.id = "decisionBannerSubtext";
      subtext.className = "decision-banner-subtext";

      banner.append(badge, headline, subtext);
      statusCard.insertAdjacentElement("afterend", banner);
    }

    const badgeEl = $("decisionBannerBadge");
    const headlineEl = $("decisionBannerHeadline");
    const subtextEl = $("decisionBannerSubtext");
    banner.hidden = false;

    if (decision === "approved") {
      banner.className = "decision-banner-box is-approved";
      badgeEl.textContent = "ENROLLMENT UPDATE";
      headlineEl.textContent = "APPROVED, Welcome to CFSI";
      subtextEl.textContent = "Your enrollment requirements have been verified and approved by the faculty.";
    } else if (decision === "rejected") {
      const reason = String(rejectionReason || "").trim() || "Please review your submitted documents and re-upload.";
      banner.className = "decision-banner-box is-rejected";
      badgeEl.textContent = "ENROLLMENT UPDATE";
      headlineEl.textContent = "REJECTED, " + reason;
      subtextEl.textContent = "Replace any flagged documents below and click APPROVE PHOTOS again to resubmit.";
    } else {
      banner.className = "decision-banner-box is-pending";
      badgeEl.textContent = "ENROLLMENT STATUS";
      headlineEl.textContent = "PENDING, Application under review";
      if (progressState.photosApproved) {
        subtextEl.textContent = "Your requirements are approved and submitted. Waiting for faculty review.";
      } else if (progressState.allUploaded) {
        subtextEl.textContent = "All 4 requirements are uploaded. Click APPROVE PHOTOS below to send for review.";
      } else {
        const left = Math.max(0, (progressState.total || 4) - (progressState.count || 0));
        subtextEl.textContent = "Pending submission: upload " + left + " more requirement" + (left === 1 ? "" : "s") + " to continue.";
      }
    }
  }

  function renderApprovePhotosControl() {
    const listEl = $("docList");
    if (!listEl || !listEl.parentElement) return;

    let footer = $("approvePhotosFooter");
    if (!footer) {
      footer = document.createElement("div");
      footer.id = "approvePhotosFooter";
      footer.className = "approve-photos-footer";

      const btnRow = document.createElement("div");
      btnRow.id = "approvePhotosActions";
      btnRow.className = "approve-photos-actions";

      const btn = document.createElement("button");
      btn.id = "approvePhotosBtn";
      btn.type = "button";
      btn.className = "approve-photos-btn";

      const cancelBtn = document.createElement("button");
      cancelBtn.id = "cancelPhotosBtn";
      cancelBtn.type = "button";
      cancelBtn.className = "cancel-photos-btn";
      cancelBtn.textContent = "CANCEL";
      cancelBtn.hidden = true;

      const hint = document.createElement("div");
      hint.id = "approvePhotosHint";
      hint.className = "approve-photos-hint";

      btnRow.append(btn, cancelBtn);
      footer.append(btnRow, hint);
      listEl.parentElement.appendChild(footer);

      btn.addEventListener("click", () => {
        if (Object.keys(uploaded).length < REQUIREMENTS.length) return;
        const updates = { photosApproved: true };
        if (currentRecord.status === "rejected") {
          updates.status = undefined;
          updates.rejectionReason = "";
        }
        syncStudentFieldsToStorage(updates);
        updateStatus();
      });

      cancelBtn.addEventListener("click", () => {
        syncStudentFieldsToStorage({ photosApproved: false });
        updateStatus();
      });
    }

    const total = REQUIREMENTS.length;
    const count = Object.keys(uploaded).length;
    const allUploaded = count >= total;
    const isApproved = Boolean(currentRecord.photosApproved) && allUploaded;

    $("approvePhotosActions").classList.toggle("has-cancel", isApproved);
    const btn = $("approvePhotosBtn");
    btn.disabled = !allUploaded || isApproved;
    btn.textContent = isApproved ? "PHOTOS APPROVED ✓" : "APPROVE PHOTOS";
    btn.classList.toggle("is-approved", isApproved);
    $("cancelPhotosBtn").hidden = !isApproved;

    const hint = $("approvePhotosHint");
    if (!allUploaded) {
      hint.textContent = "Upload all " + total + " requirements (" + (total - count) + " left) to enable photo approval.";
    } else if (!isApproved) {
      hint.textContent = "Review your uploaded previews above, then click APPROVE PHOTOS to submit for review.";
    } else {
      hint.textContent = "Photos approved for review. Click CANCEL if you need to change or re-upload any file.";
    }
  }

  function updateTrackerLine(states) {
    const tracker = $("tracker");
    if (!tracker) return;
    let fillEl = tracker.querySelector(".tracker-line-fill");
    if (!fillEl) {
      fillEl = document.createElement("span");
      fillEl.className = "tracker-line-fill";
      tracker.prepend(fillEl);
    }
    const active = states.map((st, idx) => (st === "done" || st === "current" ? idx : -1)).filter((i) => i >= 0);
    const highest = active.length ? Math.max(...active) : 0;
    fillEl.style.width = (Math.min(3, Math.max(0, highest)) / 3) * 75 + "%";
  }

  function updateStatus() {
    syncLatestRecord();
    const total = REQUIREMENTS.length;
    const count = Object.keys(uploaded).length;
    const allUploaded = count === total;
    const photosApproved = allUploaded && Boolean(currentRecord.photosApproved);
    const decision = currentRecord.status || "pending";

    if ($("barFill")) $("barFill").style.width = (count / total) * 100 + "%";
    setText("docCount", count + " of " + total + " requirements uploaded");

    let states, message;
    if (decision === "approved") {
      states = ["done", "done", "done", "done"];
      message = "Congratulations! Your enrollment has been approved and you are officially enrolled.";
    } else if (decision === "rejected") {
      states = ["done", photosApproved ? "done" : "current", photosApproved ? "current" : "", ""];
      message = "Your application was marked as rejected during review. See the faculty note below.";
    } else if (photosApproved) {
      states = ["done", "done", "current", ""];
      message = "All requirements approved and submitted. The registrar is now reviewing your documents.";
    } else if (allUploaded) {
      states = ["done", "current", "", ""];
      message = "All 4 files uploaded. Click APPROVE PHOTOS below to send your requirements for review.";
    } else {
      states = ["done", "current", "", ""];
      const left = total - count;
      message = "Upload the remaining " + left + " requirement" + (left > 1 ? "s" : "") + " to move on to review.";
    }

    const tracker = $("tracker");
    if (tracker) {
      [...tracker.children].filter((n) => n.tagName === "LI").forEach((li, i) => (li.className = states[i] || ""));
      updateTrackerLine(states);
    }
    setText("statusText", message);
    renderDecisionBanner(decision, currentRecord.rejectionReason, { total, count, allUploaded, photosApproved });
    renderApprovePhotosControl();
  }
 function renderRequirements() {
    const listEl = $("docList");
    if (!listEl) return;
    listEl.innerHTML = "";

    REQUIREMENTS.forEach((name, i) => {
      const doc = normalizeDoc(uploaded[i]);
      const li = document.createElement("li");
      const leftGroup = document.createElement("div");
      leftGroup.className = "doc-left";

      if (doc && isImageDoc(doc) && doc.dataUrl) {
        const thumb = document.createElement("img");
        thumb.className = "doc-thumb";
        thumb.src = doc.dataUrl;
        thumb.alt = name;
        leftGroup.appendChild(thumb);
      }

      const info = document.createElement("div");
      const titleDiv = document.createElement("div");
      titleDiv.className = "doc-name";
      titleDiv.textContent = name;

      const fileDiv = document.createElement("div");
      fileDiv.className = "doc-file";
      fileDiv.textContent = doc ? doc.name : "Not uploaded";

      info.append(titleDiv, fileDiv);
      leftGroup.appendChild(info);

      const label = document.createElement("label");
      label.className = "upload";
      label.textContent = doc ? "Replace" : "Upload";
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".pdf,.jpg,.jpeg,.png";
      label.appendChild(input);

      input.addEventListener("change", async () => {
        const f = input.files[0];
        if (!f) return;
        if (f.size > MAX_MB * 1024 * 1024) {
          fileDiv.textContent = "File too large (max " + MAX_MB + " MB)";
          input.value = "";
          return;
        }
        fileDiv.textContent = "Processing " + f.name + "...";
        let dataUrl = "";
        try {
          dataUrl = await readFileAsDataUrl(f);
          if (f.type && f.type.startsWith("image/")) dataUrl = await compressImageDataUrl(dataUrl, f.type);
        } catch (_) {}

        const payload = { name: f.name, type: f.type || "", dataUrl };
        const stored = saveDocToStorage(i, payload);
        if (!stored && dataUrl) {
          const nameOnly = { name: f.name, type: f.type || "", dataUrl: "" };
          saveDocToStorage(i, nameOnly);
          uploaded[i] = nameOnly;
        } else {
          uploaded[i] = payload;
        }
        renderRequirements();
        updateStatus();
      });

      li.append(leftGroup, label);
      listEl.appendChild(li);
    });
  }

  function getStudentGradesForTerm(term) {
    const strandKey = String(currentRecord.strand || "ICT").trim().toUpperCase();
    const baseSubjects = STRAND_SUBJECTS[strandKey] || STRAND_SUBJECTS.ICT;
    const savedTerms = currentRecord.grades || {};

    if (Array.isArray(savedTerms[term]) && savedTerms[term].length) {
      return savedTerms[term];
    }

    return baseSubjects.map((item) => ({
      subject: item.subject,
      teacher: item.teacher,
      grade: null
    }));
  }

  function renderGrades(term = activeTerm) {
    syncLatestRecord();
    activeTerm = String(term);
    const tbody = $("gradesTableBody");
    if (!tbody) return;

    const vm = buildStudentViewModel(currentRecord);
    setText("gradesStrandSubtitle", vm.gradeText + " • " + vm.strand);

    document.querySelectorAll(".term-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.term === activeTerm);
    });

    const rows = getStudentGradesForTerm(activeTerm);
    tbody.innerHTML = "";

    let sum = 0;
    let count = 0;

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      const hasGrade = row.grade !== null && row.grade !== "" && !Number.isNaN(Number(row.grade));
      const numGrade = hasGrade ? Number(row.grade) : null;

      if (numGrade !== null) {
        sum += numGrade;
        count++;
      }

      let pillClass = "is-pending";
      let remarkText = "Pending";
      if (numGrade !== null) {
        if (numGrade >= 75) {
          pillClass = "is-passed";
          remarkText = "Passed";
        } else {
          pillClass = "is-failed";
          remarkText = "Failed";
        }
      }

      const tdSubj = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = row.subject;
      tdSubj.appendChild(strong);

      const tdTeacher = document.createElement("td");
      tdTeacher.textContent = row.teacher || "TBA";

      const tdScore = document.createElement("td");
      tdScore.className = "grade-score";
      tdScore.textContent = numGrade !== null ? numGrade.toFixed(0) : "—";

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "status-pill " + pillClass;
      pill.textContent = remarkText;
      tdStatus.appendChild(pill);

      tr.append(tdSubj, tdTeacher, tdScore, tdStatus);
      tbody.appendChild(tr);
    });

    const termNames = { "1": "1st Term", "2": "2nd Term", "3": "3rd Term" };
    setText("termAverageLabel", (termNames[activeTerm] || "Term") + " General Average:");
    setText("termAverageValue", count > 0 ? (sum / count).toFixed(2) : "Pending");
  }
  function renderClearance() {
    syncLatestRecord();
    const tbody = $("clearanceTableBody");
    const overallBadge = $("clearanceOverallBadge");
    if (!tbody) return;

    const items = Array.isArray(currentRecord.clearance) && currentRecord.clearance.length
      ? currentRecord.clearance
      : DEFAULT_CLEARANCE;

    tbody.innerHTML = "";
    let allCleared = true;

    items.forEach((item) => {
      const statusNorm = String(item.status || "Pending").trim().toLowerCase();
      if (statusNorm !== "cleared") allCleared = false;

      let pillClass = "is-pending";
      if (statusNorm === "cleared") pillClass = "is-cleared";
      else if (statusNorm === "hold" || statusNorm === "deficient") pillClass = "is-hold";

      const tr = document.createElement("tr");

      const tdOffice = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = item.office;
      tdOffice.appendChild(strong);

      const tdOfficer = document.createElement("td");
      tdOfficer.textContent = item.officer || "—";

      const tdRemarks = document.createElement("td");
      tdRemarks.textContent = item.remarks || "—";

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "status-pill " + pillClass;
      pill.textContent = item.status || "Pending";
      tdStatus.appendChild(pill);

      tr.append(tdOffice, tdOfficer, tdRemarks, tdStatus);
      tbody.appendChild(tr);
    });

    if (overallBadge) {
      overallBadge.className = "status-pill " + (allCleared ? "is-cleared" : "is-pending");
      overallBadge.textContent = allCleared ? "Fully Cleared" : "Pending Clearance";
    }
  }

  $("dashboardTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".dash-tab");
    if (!btn) return;
    const target = btn.dataset.tab;

    document.querySelectorAll(".dash-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.tab === target);
    });

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.hidden = panel.id !== "tab-" + target;
    });
  });

  $("termPills")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".term-btn");
    if (btn?.dataset.term) renderGrades(btn.dataset.term);
  });

  $("avatarInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return alert("Image must be under " + MAX_MB + " MB.");
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 250;
        canvas.height = 250;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, 250, 250);
        syncStudentFieldsToStorage({ avatarUrl: canvas.toDataURL("image/jpeg", 0.8) });
        renderAvatar();
      };
      img.src = rawUrl;
    } catch (_) {
      alert("Could not load image.");
    }
    e.target.value = "";
  });

  $("removeAvatarBtn")?.addEventListener("click", () => {
    syncStudentFieldsToStorage({ avatarUrl: "" });
    renderAvatar();
  });

  $("openSettingsBtn")?.addEventListener("click", () => { if ($("settingsModal")) $("settingsModal").hidden = false; });
  $("closeSettingsBtn")?.addEventListener("click", () => { if ($("settingsModal")) $("settingsModal").hidden = true; });
  $("settingsModal")?.addEventListener("click", (e) => { if (e.target === $("settingsModal")) $("settingsModal").hidden = true; });

  $("themeOptions")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".theme-btn");
    if (btn?.dataset.theme) updateUserThemeMode(btn.dataset.theme);
  });

  $("colorSwatches")?.addEventListener("click", (e) => {
    const swatch = e.target.closest(".swatch");
    if (swatch?.dataset.color) updateUserBg(swatch.dataset.color);
  });

  $("customBgPicker")?.addEventListener("input", (e) => updateUserBg(e.target.value));

  $("resetBgBtn")?.addEventListener("click", () => {
    syncStudentFieldsToStorage({ customBg: "", themeMode: "light" });
    applyUserTheme();
  });

  $("editProfileBtn")?.addEventListener("click", () => setEditMode(true));
  $("cancelProfileBtn")?.addEventListener("click", () => setEditMode(false));

  $("profileForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const updated = {
      firstName: ($("editFirstName")?.value || "").trim(),
      middleName: ($("editMiddleName")?.value || "").trim(),
      lastName: ($("editLastName")?.value || "").trim(),
      lrn: ($("editLrn")?.value || "").trim(),
      mobile: ($("editMobile")?.value || "").trim(),
      gradeLevel: $("editGrade")?.value || "",
      grade: $("editGrade")?.value || "",
      strand: $("editStrand")?.value || "",
      email: ($("editEmail")?.value || "").trim()
    };
    if (!updated.firstName || !updated.lastName || !updated.email) {
      setText("profileMsg", "Please fill out first name, last name, and email.");
      return;
    }
    saveProfileChanges(updated);
    renderProfile();
    renderGrades(activeTerm);
    setEditMode(false);
  });

  document.querySelector(".logout")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (typeof auth.logOut === "function") auth.logOut();
    window.location.href = "../Login.html";
  });

  function refreshLiveStudentData() {
    syncLatestRecord();
    updateStatus();
    renderGrades(activeTerm);
    renderClearance();
  }

  window.addEventListener("focus", refreshLiveStudentData);
  window.addEventListener("storage", (e) => {
    if (e.key === "cfsi_students") refreshLiveStudentData();
  });

  applyUserTheme();
  renderProfile();
  renderRequirements();
  updateStatus();
  renderGrades("1");
  renderClearance();
})();
(() => {
  const STRAND_LABELS = {
    ICT: "ICT – Information & Communications Technology",
    ABM: "ABM – Accountancy, Business & Management",
    HUMSS: "HUMSS – Humanities & Social Sciences"
  };

  const REQUIREMENTS = [
    "PSA Birth Certificate",
    "Report Card (Form 138)",
    "Good Moral Certificate",
    "2x2 ID Photo"
  ];

  const STRAND_SUBJECTS = {
    ICT: [
      { subject: "Computer Programming (Java / Web)", teacher: "Mr. R. Santos" },
      { subject: "Computer Systems Servicing", teacher: "Mr. J. Mendoza" },
      { subject: "Empowerment Technologies", teacher: "Ms. A. Reyes" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" },
      { subject: "Understanding Culture, Society & Politics", teacher: "Mr. D. Bautista" }
    ],
    ABM: [
      { subject: "Fundamentals of Accountancy, Business & Management", teacher: "Mrs. C. Villanueva" },
      { subject: "Business Mathematics", teacher: "Mr. E. Ramos" },
      { subject: "Organization and Management", teacher: "Ms. K. Torres" },
      { subject: "Principles of Marketing", teacher: "Mr. P. Aquino" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" }
    ],
    HUMSS: [
      { subject: "Creative Writing", teacher: "Ms. S. Navarro" },
      { subject: "Introduction to World Religions", teacher: "Mr. T. Fernandez" },
      { subject: "Disciplines and Ideas in the Social Sciences", teacher: "Mrs. R. Morales" },
      { subject: "Philippine Politics and Governance", teacher: "Mr. D. Bautista" },
      { subject: "General Mathematics", teacher: "Mrs. L. Cruz" },
      { subject: "Oral Communication in Context", teacher: "Ms. M. Garcia" }
    ]
  };

  const DEFAULT_CLEARANCE = [
    { office: "Library", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Accounting / Cashier", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Registrar's Office", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Guidance Office", officer: "—", remarks: "Awaiting verification", status: "Pending" },
    { office: "Strand Adviser / Laboratory", officer: "—", remarks: "Awaiting verification", status: "Pending" }
  ];

  const DEFAULT_BG = "#0e1d34";
  const MAX_MB = 5;
  const MAX_IMAGE_DIM = 900;
  const $ = (id) => document.getElementById(id);

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "";
  }

  const auth = window.Auth || {};
  let sessionUser = typeof auth.currentUser === "function" ? auth.currentUser() : null;

  if (!sessionUser) {
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list) && list.length >= 1) sessionUser = list[list.length - 1];
    } catch (_) {}
  }

  if (!sessionUser) {
    sessionUser = {
      firstName: "Nygiel",
      middleName: "L",
      lastName: "Angeles",
      email: "xxnate1522xx@gmail.com",
      lrn: "092135431232",
      mobile: "09491829154",
      gradeLevel: "12",
      strand: "ICT",
      docs: {}
    };
  }

  let currentRecord = { ...sessionUser };
  const uploaded = { ...(currentRecord.docs || {}) };
  let activeTerm = "1";

  function normalizeDoc(entry) {
    if (!entry) return null;
    if (typeof entry === "string") return { name: entry, type: "", dataUrl: "" };
    return { name: entry.name || "Uploaded file", type: entry.type || "", dataUrl: entry.dataUrl || "" };
  }

  function isImageDoc(doc) {
    if (!doc) return false;
    if (doc.type && doc.type.startsWith("image/")) return true;
    if (doc.dataUrl && doc.dataUrl.startsWith("data:image/")) return true;
    return /\.(png|jpe?g|gif|webp)$/i.test(doc.name || "");
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Read failed"));
      reader.readAsDataURL(file);
    });
  }

  function compressImageDataUrl(dataUrl, mimeType = "image/jpeg") {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_IMAGE_DIM) / width);
            width = MAX_IMAGE_DIM;
          } else {
            width = Math.round((width * MAX_IMAGE_DIM) / height);
            height = MAX_IMAGE_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, width, height);
        const outType = mimeType === "image/png" ? "image/png" : "image/jpeg";
        try {
          resolve(canvas.toDataURL(outType, outType === "image/jpeg" ? 0.78 : undefined));
        } catch (_) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function syncLatestRecord() {
    if (typeof auth.currentUser === "function") {
      const latest = auth.currentUser();
      if (latest) currentRecord = { ...currentRecord, ...latest };
    }
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      const match = Array.isArray(list) ? list.find((i) => i.email === currentRecord.email) : null;
      if (match) currentRecord = { ...currentRecord, ...match };
    } catch (_) {}
  }

  function syncStudentFieldsToStorage(fields) {
    currentRecord = { ...currentRecord, ...fields };
    if (typeof auth.updateUser === "function") {
      auth.updateUser((u) => Object.assign(u, fields));
    }
    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list)) {
        const idx = list.findIndex((i) => i.email === currentRecord.email);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...fields };
          localStorage.setItem("cfsi_students", JSON.stringify(list));
        }
      }
    } catch (_) {}
  }
  function buildStudentViewModel(user) {
    const first = (user?.firstName || "").trim();
    const middle = (user?.middleName || "").trim();
    const last = (user?.lastName || "").trim();
    const combinedName = [first, middle, last].filter(Boolean).join(" ");
    const rawMobile = String(user?.mobile || user?.phone || "").trim();
    const gradeVal = String(user?.gradeLevel || user?.grade || "").trim();
    const rawStrand = String(user?.strand || "").trim().toUpperCase();

    return {
      firstName: first || "Student",
      middleName: middle,
      lastName: last,
      fullName: combinedName || "Student",
      lrn: (user?.lrn || "").trim() || "Not provided",
      rawLrn: (user?.lrn || "").trim(),
      mobile: rawMobile || "Not provided",
      rawMobile,
      grade: gradeVal,
      gradeText: gradeVal ? "Grade " + gradeVal : "Not set",
      rawStrand,
      strand: STRAND_LABELS[rawStrand] || user?.strand || "Not set",
      email: (user?.email || "").trim()
    };
  }

  function renderAvatar() {
    const vm = buildStudentViewModel(currentRecord);
    const initial = (vm.firstName.charAt(0) || "S").toUpperCase();
    const avatarUrl = currentRecord.avatarUrl || "";

    [$("navAvatar"), $("profileAvatar")].forEach((el) => {
      if (!el) return;
      el.innerHTML = "";
      if (avatarUrl) {
        const img = document.createElement("img");
        img.src = avatarUrl;
        img.alt = vm.firstName;
        el.appendChild(img);
      } else {
        el.textContent = initial;
      }
    });

    const removeBtn = $("removeAvatarBtn");
    if (removeBtn) removeBtn.hidden = !avatarUrl;
  }

  function getContrastText(hex) {
    const clean = hex.replace("#", "");
    if (clean.length !== 6) return "#ffffff";
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#0e1d34" : "#ffffff";
  }

    /* ---------- Click-to-Zoom Image Lightbox ---------- */
  function openImageLightbox(src, titleText) {
    if (!src) return;
    let box = $("studentImgLightbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "studentImgLightbox";
      box.className = "img-lightbox";

      const card = document.createElement("div");
      card.className = "img-lightbox-card";

      const img = document.createElement("img");
      img.id = "studentImgLightboxImg";

      const bar = document.createElement("div");
      bar.className = "img-lightbox-bar";

      const caption = document.createElement("span");
      caption.id = "studentImgLightboxCaption";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "img-lightbox-close";
      closeBtn.textContent = "Close";

      const closeBox = () => box.classList.remove("show");
      closeBtn.addEventListener("click", closeBox);
      box.addEventListener("click", (e) => { if (e.target === box) closeBox(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBox(); });

      bar.append(caption, closeBtn);
      card.append(img, bar);
      box.appendChild(card);
      document.body.appendChild(box);
    }

    $("studentImgLightboxImg").src = src;
    $("studentImgLightboxImg").alt = titleText || "Expanded preview";
    $("studentImgLightboxCaption").textContent = titleText || "Document Preview";
    box.classList.add("show");
  }

  // Expand any uploaded requirement thumbnail or profile photo on click
  document.addEventListener("click", (e) => {
    const thumb = e.target.closest(".doc-thumb");
    if (thumb && thumb.src) {
      openImageLightbox(thumb.src, thumb.alt || "Requirement Preview");
      return;
    }
    const avatarBox = e.target.closest("#profileAvatar");
    const avatarImg = avatarBox ? avatarBox.querySelector("img") : null;
    if (avatarImg && avatarImg.src) {
      openImageLightbox(avatarImg.src, "Student Profile Photo");
    }
  });

  function applyUserTheme() {
    const customBg = currentRecord.customBg || "";
    const themeMode = currentRecord.themeMode || "light";
    const picker = $("customBgPicker");
    const hexLabel = $("colorHexCode");
    const activeColor = customBg || DEFAULT_BG;

    document.body.classList.remove("theme-light", "theme-dark");
    if (themeMode === "dark") {
      document.body.classList.add("theme-dark");
    } else if (themeMode === "system") {
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.body.classList.add(prefersDark ? "theme-dark" : "theme-light");
    } else {
      document.body.classList.add("theme-light");
    }

    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === themeMode);
    });

    document.querySelectorAll(".swatch").forEach((sw) => {
      sw.classList.toggle("active", (sw.dataset.color || "").toLowerCase() === activeColor.toLowerCase());
    });

    if (picker) picker.value = activeColor;
    if (hexLabel) hexLabel.textContent = activeColor.toUpperCase();

    if (customBg && customBg !== DEFAULT_BG) {
      document.body.classList.add("has-custom-bg");
      document.body.style.setProperty("--user-tint", customBg);
      document.body.style.backgroundColor = customBg;
      document.documentElement.style.setProperty("--accent", customBg);
      document.documentElement.style.setProperty("--accent-text", getContrastText(customBg));
    } else {
      document.body.classList.remove("has-custom-bg");
      document.body.style.removeProperty("--user-tint");
      document.body.style.backgroundColor = "";
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.removeProperty("--accent-text");
    }
  }

  function updateUserBg(color) {
    syncStudentFieldsToStorage({ customBg: color });
    applyUserTheme();
  }

  function updateUserThemeMode(mode) {
    syncStudentFieldsToStorage({ themeMode: mode });
    applyUserTheme();
  }

  function renderProfile() {
    const vm = buildStudentViewModel(currentRecord);
    setText("firstName", vm.firstName);
    setText("userChip", vm.fullName);
    renderAvatar();

    document.querySelectorAll("[data-field]").forEach((el) => {
      el.textContent = vm[el.dataset.field] ?? "";
    });
  }

  function setEditMode(editing) {
    const view = $("profileView");
    const form = $("profileForm");
    const editBtn = $("editProfileBtn");
    const msg = $("profileMsg");
    if (!view || !form || !editBtn) return;

    if (editing) {
      const vm = buildStudentViewModel(currentRecord);
      if ($("editFirstName")) $("editFirstName").value = vm.firstName === "Student" && !currentRecord.firstName ? "" : vm.firstName;
      if ($("editMiddleName")) $("editMiddleName").value = vm.middleName;
      if ($("editLastName")) $("editLastName").value = vm.lastName;
      if ($("editLrn")) $("editLrn").value = vm.rawLrn;
      if ($("editMobile")) $("editMobile").value = vm.rawMobile;
      if ($("editGrade")) $("editGrade").value = vm.grade;
      if ($("editStrand")) $("editStrand").value = vm.rawStrand;
      if ($("editEmail")) $("editEmail").value = vm.email;
      if (msg) msg.textContent = "";

      view.hidden = true;
      form.hidden = false;
      editBtn.hidden = true;
    } else {
      view.hidden = false;
      form.hidden = true;
      editBtn.hidden = false;
    }
  }

  function saveProfileChanges(updated) {
    const prevEmail = currentRecord.email;
    currentRecord = { ...currentRecord, ...updated };

    if (typeof auth.updateUser === "function") {
      auth.updateUser((u) => Object.assign(u, updated));
      const refreshed = typeof auth.currentUser === "function" ? auth.currentUser() : null;
      if (refreshed) currentRecord = { ...refreshed };
    }

    try {
      const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
      if (Array.isArray(list)) {
        const idx = list.findIndex((i) => i.email === prevEmail || i.email === currentRecord.email);
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...updated };
          localStorage.setItem("cfsi_students", JSON.stringify(list));
        }
      }
    } catch (_) {}
  }

  function saveDocToStorage(index, docPayload) {
    let savedOk = true;
    if (typeof auth.updateUser === "function") {
      savedOk = auth.updateUser((u) => {
        u.docs = { ...(u.docs || {}), [index]: docPayload };
        u.photosApproved = false;
      });
    }
    if (!savedOk) {
      try {
        const list = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
        if (Array.isArray(list)) {
          const idx = list.findIndex((s) => s.email === currentRecord.email);
          if (idx !== -1) {
            list[idx].docs = { ...(list[idx].docs || {}), [index]: docPayload };
            list[idx].photosApproved = false;
            localStorage.setItem("cfsi_students", JSON.stringify(list));
            savedOk = true;
          }
        }
      } catch (_) {
        savedOk = false;
      }
    }
    currentRecord.photosApproved = false;
    return savedOk;
  }
  function findEnrollmentStatusCard() {
    const trackerEl = $("tracker");
    if (trackerEl) {
      const card = trackerEl.closest("section, .card, article, .status-card, .enrollment-status");
      if (card) return card;
    }
    return null;
  }

  function renderDecisionBanner(decision, rejectionReason, progressState = {}) {
    const statusCard = findEnrollmentStatusCard();
    if (!statusCard || !statusCard.parentElement) return;

    let banner = $("decisionBannerBox");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "decisionBannerBox";
      banner.className = "decision-banner-box";

      const badge = document.createElement("div");
      badge.id = "decisionBannerBadge";
      badge.className = "decision-banner-badge";

      const headline = document.createElement("div");
      headline.id = "decisionBannerHeadline";
      headline.className = "decision-banner-headline";

      const subtext = document.createElement("div");
      subtext.id = "decisionBannerSubtext";
      subtext.className = "decision-banner-subtext";

      banner.append(badge, headline, subtext);
      statusCard.insertAdjacentElement("afterend", banner);
    }

    const badgeEl = $("decisionBannerBadge");
    const headlineEl = $("decisionBannerHeadline");
    const subtextEl = $("decisionBannerSubtext");
    banner.hidden = false;

    if (decision === "approved") {
      banner.className = "decision-banner-box is-approved";
      badgeEl.textContent = "ENROLLMENT UPDATE";
      headlineEl.textContent = "APPROVED, Welcome to CFSI";
      subtextEl.textContent = "Your enrollment requirements have been verified and approved by the faculty.";
    } else if (decision === "rejected") {
      const reason = String(rejectionReason || "").trim() || "Please review your submitted documents and re-upload.";
      banner.className = "decision-banner-box is-rejected";
      badgeEl.textContent = "ENROLLMENT UPDATE";
      headlineEl.textContent = "REJECTED, " + reason;
      subtextEl.textContent = "Replace any flagged documents below and click APPROVE PHOTOS again to resubmit.";
    } else {
      banner.className = "decision-banner-box is-pending";
      badgeEl.textContent = "ENROLLMENT STATUS";
      headlineEl.textContent = "PENDING, Application under review";
      if (progressState.photosApproved) {
        subtextEl.textContent = "Your requirements are approved and submitted. Waiting for faculty review.";
      } else if (progressState.allUploaded) {
        subtextEl.textContent = "All 4 requirements are uploaded. Click APPROVE PHOTOS below to send for review.";
      } else {
        const left = Math.max(0, (progressState.total || 4) - (progressState.count || 0));
        subtextEl.textContent = "Pending submission: upload " + left + " more requirement" + (left === 1 ? "" : "s") + " to continue.";
      }
    }
  }

  function renderApprovePhotosControl() {
    const listEl = $("docList");
    if (!listEl || !listEl.parentElement) return;

    let footer = $("approvePhotosFooter");
    if (!footer) {
      footer = document.createElement("div");
      footer.id = "approvePhotosFooter";
      footer.className = "approve-photos-footer";

      const btnRow = document.createElement("div");
      btnRow.id = "approvePhotosActions";
      btnRow.className = "approve-photos-actions";

      const btn = document.createElement("button");
      btn.id = "approvePhotosBtn";
      btn.type = "button";
      btn.className = "approve-photos-btn";

      const cancelBtn = document.createElement("button");
      cancelBtn.id = "cancelPhotosBtn";
      cancelBtn.type = "button";
      cancelBtn.className = "cancel-photos-btn";
      cancelBtn.textContent = "CANCEL";
      cancelBtn.hidden = true;

      const hint = document.createElement("div");
      hint.id = "approvePhotosHint";
      hint.className = "approve-photos-hint";

      btnRow.append(btn, cancelBtn);
      footer.append(btnRow, hint);
      listEl.parentElement.appendChild(footer);

      btn.addEventListener("click", () => {
        if (Object.keys(uploaded).length < REQUIREMENTS.length) return;
        const updates = { photosApproved: true };
        if (currentRecord.status === "rejected") {
          updates.status = undefined;
          updates.rejectionReason = "";
        }
        syncStudentFieldsToStorage(updates);
        updateStatus();
      });

      cancelBtn.addEventListener("click", () => {
        syncStudentFieldsToStorage({ photosApproved: false });
        updateStatus();
      });
    }

    const total = REQUIREMENTS.length;
    const count = Object.keys(uploaded).length;
    const allUploaded = count >= total;
    const isApproved = Boolean(currentRecord.photosApproved) && allUploaded;

    $("approvePhotosActions").classList.toggle("has-cancel", isApproved);
    const btn = $("approvePhotosBtn");
    btn.disabled = !allUploaded || isApproved;
    btn.textContent = isApproved ? "PHOTOS APPROVED ✓" : "APPROVE PHOTOS";
    btn.classList.toggle("is-approved", isApproved);
    $("cancelPhotosBtn").hidden = !isApproved;

    const hint = $("approvePhotosHint");
    if (!allUploaded) {
      hint.textContent = "Upload all " + total + " requirements (" + (total - count) + " left) to enable photo approval.";
    } else if (!isApproved) {
      hint.textContent = "Review your uploaded previews above, then click APPROVE PHOTOS to submit for review.";
    } else {
      hint.textContent = "Photos approved for review. Click CANCEL if you need to change or re-upload any file.";
    }
  }

  function updateTrackerLine(states) {
    const tracker = $("tracker");
    if (!tracker) return;
    let fillEl = tracker.querySelector(".tracker-line-fill");
    if (!fillEl) {
      fillEl = document.createElement("span");
      fillEl.className = "tracker-line-fill";
      tracker.prepend(fillEl);
    }
    const active = states.map((st, idx) => (st === "done" || st === "current" ? idx : -1)).filter((i) => i >= 0);
    const highest = active.length ? Math.max(...active) : 0;
    fillEl.style.width = (Math.min(3, Math.max(0, highest)) / 3) * 75 + "%";
  }

  function updateStatus() {
    syncLatestRecord();
    const total = REQUIREMENTS.length;
    const count = Object.keys(uploaded).length;
    const allUploaded = count === total;
    const photosApproved = allUploaded && Boolean(currentRecord.photosApproved);
    const decision = currentRecord.status || "pending";

    if ($("barFill")) $("barFill").style.width = (count / total) * 100 + "%";
    setText("docCount", count + " of " + total + " requirements uploaded");

    let states, message;
    if (decision === "approved") {
      states = ["done", "done", "done", "done"];
      message = "Congratulations! Your enrollment has been approved and you are officially enrolled.";
    } else if (decision === "rejected") {
      states = ["done", photosApproved ? "done" : "current", photosApproved ? "current" : "", ""];
      message = "Your application was marked as rejected during review. See the faculty note below.";
    } else if (photosApproved) {
      states = ["done", "done", "current", ""];
      message = "All requirements approved and submitted. The registrar is now reviewing your documents.";
    } else if (allUploaded) {
      states = ["done", "current", "", ""];
      message = "All 4 files uploaded. Click APPROVE PHOTOS below to send your requirements for review.";
    } else {
      states = ["done", "current", "", ""];
      const left = total - count;
      message = "Upload the remaining " + left + " requirement" + (left > 1 ? "s" : "") + " to move on to review.";
    }

    const tracker = $("tracker");
    if (tracker) {
      [...tracker.children].filter((n) => n.tagName === "LI").forEach((li, i) => (li.className = states[i] || ""));
      updateTrackerLine(states);
    }
    setText("statusText", message);
    renderDecisionBanner(decision, currentRecord.rejectionReason, { total, count, allUploaded, photosApproved });
    renderApprovePhotosControl();
  }
 function renderRequirements() {
    const listEl = $("docList");
    if (!listEl) return;
    listEl.innerHTML = "";

    REQUIREMENTS.forEach((name, i) => {
      const doc = normalizeDoc(uploaded[i]);
      const li = document.createElement("li");
      const leftGroup = document.createElement("div");
      leftGroup.className = "doc-left";

      if (doc && isImageDoc(doc) && doc.dataUrl) {
        const thumb = document.createElement("img");
        thumb.className = "doc-thumb";
        thumb.src = doc.dataUrl;
        thumb.alt = name;
        leftGroup.appendChild(thumb);
      }

      const info = document.createElement("div");
      const titleDiv = document.createElement("div");
      titleDiv.className = "doc-name";
      titleDiv.textContent = name;

      const fileDiv = document.createElement("div");
      fileDiv.className = "doc-file";
      fileDiv.textContent = doc ? doc.name : "Not uploaded";

      info.append(titleDiv, fileDiv);
      leftGroup.appendChild(info);

      const label = document.createElement("label");
      label.className = "upload";
      label.textContent = doc ? "Replace" : "Upload";
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".pdf,.jpg,.jpeg,.png";
      label.appendChild(input);

      input.addEventListener("change", async () => {
        const f = input.files[0];
        if (!f) return;
        if (f.size > MAX_MB * 1024 * 1024) {
          fileDiv.textContent = "File too large (max " + MAX_MB + " MB)";
          input.value = "";
          return;
        }
        fileDiv.textContent = "Processing " + f.name + "...";
        let dataUrl = "";
        try {
          dataUrl = await readFileAsDataUrl(f);
          if (f.type && f.type.startsWith("image/")) dataUrl = await compressImageDataUrl(dataUrl, f.type);
        } catch (_) {}

        const payload = { name: f.name, type: f.type || "", dataUrl };
        const stored = saveDocToStorage(i, payload);
        if (!stored && dataUrl) {
          const nameOnly = { name: f.name, type: f.type || "", dataUrl: "" };
          saveDocToStorage(i, nameOnly);
          uploaded[i] = nameOnly;
        } else {
          uploaded[i] = payload;
        }
        renderRequirements();
        updateStatus();
      });

      li.append(leftGroup, label);
      listEl.appendChild(li);
    });
  }

  function getStudentGradesForTerm(term) {
    const strandKey = String(currentRecord.strand || "ICT").trim().toUpperCase();
    const baseSubjects = STRAND_SUBJECTS[strandKey] || STRAND_SUBJECTS.ICT;
    const savedTerms = currentRecord.grades || {};

    if (Array.isArray(savedTerms[term]) && savedTerms[term].length) {
      return savedTerms[term];
    }

    return baseSubjects.map((item) => ({
      subject: item.subject,
      teacher: item.teacher,
      grade: null
    }));
  }

  function renderGrades(term = activeTerm) {
    syncLatestRecord();
    activeTerm = String(term);
    const tbody = $("gradesTableBody");
    if (!tbody) return;

    const vm = buildStudentViewModel(currentRecord);
    setText("gradesStrandSubtitle", vm.gradeText + " • " + vm.strand);

    document.querySelectorAll(".term-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.term === activeTerm);
    });

    const rows = getStudentGradesForTerm(activeTerm);
    tbody.innerHTML = "";

    let sum = 0;
    let count = 0;

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      const hasGrade = row.grade !== null && row.grade !== "" && !Number.isNaN(Number(row.grade));
      const numGrade = hasGrade ? Number(row.grade) : null;

      if (numGrade !== null) {
        sum += numGrade;
        count++;
      }

      let pillClass = "is-pending";
      let remarkText = "Pending";
      if (numGrade !== null) {
        if (numGrade >= 75) {
          pillClass = "is-passed";
          remarkText = "Passed";
        } else {
          pillClass = "is-failed";
          remarkText = "Failed";
        }
      }

      const tdSubj = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = row.subject;
      tdSubj.appendChild(strong);

      const tdTeacher = document.createElement("td");
      tdTeacher.textContent = row.teacher || "TBA";

      const tdScore = document.createElement("td");
      tdScore.className = "grade-score";
      tdScore.textContent = numGrade !== null ? numGrade.toFixed(0) : "—";

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "status-pill " + pillClass;
      pill.textContent = remarkText;
      tdStatus.appendChild(pill);

      tr.append(tdSubj, tdTeacher, tdScore, tdStatus);
      tbody.appendChild(tr);
    });

    const termNames = { "1": "1st Term", "2": "2nd Term", "3": "3rd Term" };
    setText("termAverageLabel", (termNames[activeTerm] || "Term") + " General Average:");
    setText("termAverageValue", count > 0 ? (sum / count).toFixed(2) : "Pending");
  }
  function renderClearance() {
    syncLatestRecord();
    const tbody = $("clearanceTableBody");
    const overallBadge = $("clearanceOverallBadge");
    if (!tbody) return;

    const items = Array.isArray(currentRecord.clearance) && currentRecord.clearance.length
      ? currentRecord.clearance
      : DEFAULT_CLEARANCE;

    tbody.innerHTML = "";
    let allCleared = true;

    items.forEach((item) => {
      const statusNorm = String(item.status || "Pending").trim().toLowerCase();
      if (statusNorm !== "cleared") allCleared = false;

      let pillClass = "is-pending";
      if (statusNorm === "cleared") pillClass = "is-cleared";
      else if (statusNorm === "hold" || statusNorm === "deficient") pillClass = "is-hold";

      const tr = document.createElement("tr");

      const tdOffice = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = item.office;
      tdOffice.appendChild(strong);

      const tdOfficer = document.createElement("td");
      tdOfficer.textContent = item.officer || "—";

      const tdRemarks = document.createElement("td");
      tdRemarks.textContent = item.remarks || "—";

      const tdStatus = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "status-pill " + pillClass;
      pill.textContent = item.status || "Pending";
      tdStatus.appendChild(pill);

      tr.append(tdOffice, tdOfficer, tdRemarks, tdStatus);
      tbody.appendChild(tr);
    });

    if (overallBadge) {
      overallBadge.className = "status-pill " + (allCleared ? "is-cleared" : "is-pending");
      overallBadge.textContent = allCleared ? "Fully Cleared" : "Pending Clearance";
    }
  }

  $("dashboardTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".dash-tab");
    if (!btn) return;
    const target = btn.dataset.tab;

    document.querySelectorAll(".dash-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.tab === target);
    });

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.hidden = panel.id !== "tab-" + target;
    });
  });

  $("termPills")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".term-btn");
    if (btn?.dataset.term) renderGrades(btn.dataset.term);
  });

  $("avatarInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return alert("Image must be under " + MAX_MB + " MB.");
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 250;
        canvas.height = 250;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, 250, 250);
        syncStudentFieldsToStorage({ avatarUrl: canvas.toDataURL("image/jpeg", 0.8) });
        renderAvatar();
      };
      img.src = rawUrl;
    } catch (_) {
      alert("Could not load image.");
    }
    e.target.value = "";
  });

  $("removeAvatarBtn")?.addEventListener("click", () => {
    syncStudentFieldsToStorage({ avatarUrl: "" });
    renderAvatar();
  });

  $("openSettingsBtn")?.addEventListener("click", () => { if ($("settingsModal")) $("settingsModal").hidden = false; });
  $("closeSettingsBtn")?.addEventListener("click", () => { if ($("settingsModal")) $("settingsModal").hidden = true; });
  $("settingsModal")?.addEventListener("click", (e) => { if (e.target === $("settingsModal")) $("settingsModal").hidden = true; });

  $("themeOptions")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".theme-btn");
    if (btn?.dataset.theme) updateUserThemeMode(btn.dataset.theme);
  });

  $("colorSwatches")?.addEventListener("click", (e) => {
    const swatch = e.target.closest(".swatch");
    if (swatch?.dataset.color) updateUserBg(swatch.dataset.color);
  });

  $("customBgPicker")?.addEventListener("input", (e) => updateUserBg(e.target.value));

  $("resetBgBtn")?.addEventListener("click", () => {
    syncStudentFieldsToStorage({ customBg: "", themeMode: "light" });
    applyUserTheme();
  });

  $("editProfileBtn")?.addEventListener("click", () => setEditMode(true));
  $("cancelProfileBtn")?.addEventListener("click", () => setEditMode(false));

  $("profileForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const updated = {
      firstName: ($("editFirstName")?.value || "").trim(),
      middleName: ($("editMiddleName")?.value || "").trim(),
      lastName: ($("editLastName")?.value || "").trim(),
      lrn: ($("editLrn")?.value || "").trim(),
      mobile: ($("editMobile")?.value || "").trim(),
      gradeLevel: $("editGrade")?.value || "",
      grade: $("editGrade")?.value || "",
      strand: $("editStrand")?.value || "",
      email: ($("editEmail")?.value || "").trim()
    };
    if (!updated.firstName || !updated.lastName || !updated.email) {
      setText("profileMsg", "Please fill out first name, last name, and email.");
      return;
    }
    saveProfileChanges(updated);
    renderProfile();
    renderGrades(activeTerm);
    setEditMode(false);
  });

  document.querySelector(".logout")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (typeof auth.logOut === "function") auth.logOut();
    window.location.href = "../Login.html";
  });

  function refreshLiveStudentData() {
    syncLatestRecord();
    updateStatus();
    renderGrades(activeTerm);
    renderClearance();
  }

  window.addEventListener("focus", refreshLiveStudentData);
  window.addEventListener("storage", (e) => {
    if (e.key === "cfsi_students") refreshLiveStudentData();
  });

  applyUserTheme();
  renderProfile();
  renderRequirements();
  updateStatus();
  renderGrades("1");
  renderClearance();
})();
