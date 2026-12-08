// Teacher dashboard: review enrollments, edit 1st-3rd term grades, manage E-Clearance, and per-faculty Settings
(function () {
  const teacher = window.TeacherAuth && TeacherAuth.currentTeacher();
  if (!teacher) {
    location.replace("../index.html");
    return;
  }

  const REQUIREMENTS = [
    "PSA Birth Certificate",
    "Report Card (Form 138)",
    "Good Moral Certificate",
    "2x2 ID Photo"
  ];
  const STRANDS = { ICT: "ICT", ABM: "ABM", HUMSS: "HUMSS" };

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
    { office: "Library", officer: "Mrs. E. Dizon", remarks: "No unreturned books", status: "Pending" },
    { office: "Accounting / Cashier", officer: "Ms. J. Castro", remarks: "Tuition & miscellaneous", status: "Pending" },
    { office: "Registrar's Office", officer: "Mrs. M. Soriano", remarks: "Form 138 & PSA verification", status: "Pending" },
    { office: "Guidance Office", officer: "Mr. L. Pascual", remarks: "Good Moral & exit interview", status: "Pending" },
    { office: "Strand Adviser / Laboratory", officer: "Mr. R. Santos", remarks: "Equipment & project clearance", status: "Pending" }
  ];

  const DEFAULT_PLUM = "#231934";
  const PREF_KEY = "cfsi_teacher_prefs_" + teacher.facultyId;

  const $ = (id) => document.getElementById(id);
  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- per-teacher theme & color settings ---------- */
  function readPrefs() {
    try {
      return JSON.parse(localStorage.getItem(PREF_KEY) || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  function writePrefs(patch) {
    const next = Object.assign(readPrefs(), patch);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  function getContrastText(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return "#ffffff";
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.62 ? "#1c142b" : "#ffffff";
  }

  function applyTeacherTheme() {
    const prefs = readPrefs();
    const themeMode = prefs.themeMode || "light";
    const customColor = prefs.customColor || "";
    const activeHex = customColor || DEFAULT_PLUM;

    document.body.classList.remove("theme-light", "theme-dark");
    if (themeMode === "dark") {
      document.body.classList.add("theme-dark");
    } else if (themeMode === "system") {
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      document.body.classList.add(prefersDark ? "theme-dark" : "theme-light");
    } else {
      document.body.classList.add("theme-light");
    }

    document.querySelectorAll(".td-theme-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.theme === themeMode);
    });

    document.querySelectorAll(".td-swatch").forEach((sw) => {
      sw.classList.toggle("active", (sw.dataset.color || "").toLowerCase() === activeHex.toLowerCase());
    });

    const picker = $("tdBgPicker");
    const hexCode = $("tdColorHex");
    if (picker) picker.value = activeHex;
    if (hexCode) hexCode.textContent = activeHex.toUpperCase();

    if (customColor && customColor !== DEFAULT_PLUM) {
      document.body.classList.add("has-custom-bg");
      document.body.style.setProperty("--user-tint", customColor);
      document.body.style.backgroundColor = customColor;
      document.documentElement.style.setProperty("--accent", customColor);
      document.documentElement.style.setProperty("--accent-text", getContrastText(customColor));
    } else {
      document.body.classList.remove("has-custom-bg");
      document.body.style.removeProperty("--user-tint");
      document.body.style.backgroundColor = "";
      document.documentElement.style.removeProperty("--accent");
      document.documentElement.style.removeProperty("--accent-text");
    }
  }

  /* ---------- Click-to-Zoom Requirement Lightbox ---------- */
  function openTeacherLightbox(src, titleText) {
    if (!src) return;
    let box = $("tdImgLightbox");
    if (!box) {
      box = el("div", "td-lightbox");
      box.id = "tdImgLightbox";

      const card = el("div", "td-lightbox-card");
      const img = document.createElement("img");
      img.id = "tdImgLightboxImg";

      const bar = el("div", "td-lightbox-bar");
      const caption = document.createElement("span");
      caption.id = "tdImgLightboxCaption";

      const closeBtn = el("button", "td-lightbox-close", "Close");
      closeBtn.type = "button";

      const closeBox = () => box.classList.remove("show");
      closeBtn.addEventListener("click", closeBox);
      box.addEventListener("click", (e) => { if (e.target === box) closeBox(); });

      bar.append(caption, closeBtn);
      card.append(img, bar);
      box.appendChild(card);
      document.body.appendChild(box);
    }

    $("tdImgLightboxImg").src = src;
    $("tdImgLightboxImg").alt = titleText || "Requirement preview";
    $("tdImgLightboxCaption").textContent = titleText || "Requirement Preview";
    box.classList.add("show");
  }

  document.addEventListener("click", (e) => {
    const thumb = e.target.closest(".td-doc-preview");
    if (thumb && thumb.src) {
      openTeacherLightbox(thumb.src, thumb.alt || "Requirement Preview");
    }
  });

  function initTeacherSettingsUI() {
    const logoutBtn = $("logoutLink");
    if (logoutBtn && logoutBtn.parentElement && !$("tdOpenSettingsBtn")) {
      const settingsBtn = el("button", "td-settings-btn", "Settings");
      settingsBtn.id = "tdOpenSettingsBtn";
      settingsBtn.type = "button";
      logoutBtn.insertAdjacentElement("beforebegin", settingsBtn);
    }

    if (!$("tdSettingsModal")) {
      const modal = el("div", "modal");
      modal.id = "tdSettingsModal";
      modal.setAttribute("aria-hidden", "true");

      const box = el("div", "modal-box td-settings-box");

      const head = el("div", "td-settings-head");
      const titleWrap = document.createElement("div");
      titleWrap.append(
        el("h3", "", "Faculty Settings"),
        el("p", "td-settings-sub", "Saved individually for " + teacher.facultyId)
      );
      const closeX = el("button", "td-close-x", "×");
      closeX.type = "button";
      closeX.setAttribute("aria-label", "Close settings");
      head.append(titleWrap, closeX);

      // Theme Section
      const themeSec = el("div", "td-settings-sec");
      themeSec.appendChild(el("span", "td-settings-lbl", "Appearance Theme"));
      const themeOpts = el("div", "td-theme-opts");
      [
        { id: "system", label: "System" },
        { id: "light", label: "Light" },
        { id: "dark", label: "Dark" }
      ].forEach((t) => {
        const b = el("button", "td-theme-btn", t.label);
        b.type = "button";
        b.dataset.theme = t.id;
        themeOpts.appendChild(b);
      });
      themeSec.appendChild(themeOpts);

      // Color Section
      const colorSec = el("div", "td-settings-sec");
      colorSec.appendChild(el("span", "td-settings-lbl", "Accent & Background Tint"));
      const swatches = el("div", "td-swatches");
      [
        { color: "#231934", title: "CFSI Plum" },
        { color: "#0e1d34", title: "Royal Navy" },
        { color: "#1b4332", title: "Forest Green" },
        { color: "#5c1a1b", title: "Burgundy" },
        { color: "#0f766e", title: "Teal" },
        { color: "#1e293b", title: "Slate" }
      ].forEach((item) => {
        const sw = el("button", "td-swatch");
        sw.type = "button";
        sw.dataset.color = item.color;
        sw.title = item.title;
        sw.style.setProperty("--sw", item.color);
        swatches.appendChild(sw);
      });

      const customRow = el("div", "td-custom-row");
      const pickerLbl = el("label", "td-picker-lbl");
      const colorInput = document.createElement("input");
      colorInput.type = "color";
      colorInput.id = "tdBgPicker";
      colorInput.value = DEFAULT_PLUM;
      const hexCode = document.createElement("code");
      hexCode.id = "tdColorHex";
      hexCode.textContent = DEFAULT_PLUM.toUpperCase();
      pickerLbl.append(colorInput, el("span", "", "Custom Color"), hexCode);

      const resetBtn = el("button", "btn ghost small", "Reset");
      resetBtn.type = "button";
      customRow.append(pickerLbl, resetBtn);

      colorSec.append(swatches, customRow);
      box.append(head, themeSec, colorSec);
      modal.appendChild(box);
      document.body.appendChild(modal);

      const openSettings = () => {
        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
      };
      const closeSettings = () => {
        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
      };

      $("tdOpenSettingsBtn")?.addEventListener("click", openSettings);
      closeX.addEventListener("click", closeSettings);
      modal.addEventListener("click", (e) => { if (e.target === modal) closeSettings(); });

      themeOpts.addEventListener("click", (e) => {
        const b = e.target.closest(".td-theme-btn");
        if (!b) return;
        writePrefs({ themeMode: b.dataset.theme });
        applyTeacherTheme();
      });

      swatches.addEventListener("click", (e) => {
        const sw = e.target.closest(".td-swatch");
        if (!sw) return;
        writePrefs({ customColor: sw.dataset.color });
        applyTeacherTheme();
      });

      colorInput.addEventListener("input", (e) => {
        writePrefs({ customColor: e.target.value });
        applyTeacherTheme();
      });

      resetBtn.addEventListener("click", () => {
writePrefs({ customColor: "", themeMode: "light" });
applyTeacherTheme();
});
}
applyTeacherTheme();
}
/* ---------- helpers ---------- */
const docsCount = (s) => Object.keys(s.docs || {}).length;
const fullName = (s) => [s.firstName, s.middleName, s.lastName].filter(Boolean).join(" ");
  function buildStudentAvatar(s, extraClass = "") {
    const wrap = el("div", ("td-student-avatar " + extraClass).trim());
    if (s.avatarUrl) {
      const img = document.createElement("img");
      img.src = s.avatarUrl;
      img.alt = fullName(s);
      wrap.appendChild(img);
    } else {
      const initial = (String(s.firstName || "S").trim().charAt(0) || "S").toUpperCase();
      wrap.textContent = initial;
    }
    return wrap;
  }
const isPhotosApproved = (s) => docsCount(s) >= REQUIREMENTS.length && Boolean(s.photosApproved);
function sanitizeFilenamePart(value) {
return String(value || "")
.replace(/[\/:*?"<>|]+/g, " ")
.replace(/\s+/g, " ")
.trim();
}
function getFileExtension(doc) {
const rawName = String(doc?.name || "").trim();
const match = rawName.match(/(.[a-zA-Z0-9]{2,5})$/);
if (match) return match[1].toLowerCase();
const mime = String(doc?.type || "").toLowerCase();
if (mime.includes("png")) return ".png";
if (mime.includes("webp")) return ".webp";
if (mime.includes("gif")) return ".gif";
if (mime.includes("pdf")) return ".pdf";
if (doc?.dataUrl && doc.dataUrl.startsWith("data:image/png")) return ".png";
if (doc?.dataUrl && doc.dataUrl.startsWith("data:application/pdf")) return ".pdf";
return ".jpg";
}
function buildDownloadFilename(student, requirementName, doc) {
const studentLabel = sanitizeFilenamePart(fullName(student)) || "Student";
const reqLabel = sanitizeFilenamePart(requirementName) || "Requirement";
const ext = getFileExtension(doc);
return studentLabel + " " + reqLabel + ext;
}
function normalizeDoc(entry) {
if (!entry) return null;
if (typeof entry === "string") {
return { name: entry, type: "", dataUrl: "" };
}
return {
name: entry.name || "Uploaded file",
type: entry.type || "",
dataUrl: entry.dataUrl || ""
};
}
function isImageDoc(doc) {
if (!doc) return false;
if (doc.type && doc.type.startsWith("image/")) return true;
if (doc.dataUrl && doc.dataUrl.startsWith("data:image/")) return true;
return /.(png|jpe?g|gif|webp)$/i.test(doc.name || "");
}
function saveRejectionReason(email, reason) {
try {
const studentsList = JSON.parse(localStorage.getItem("cfsi_students") || "[]");
if (Array.isArray(studentsList)) {
const idx = studentsList.findIndex((item) => item.email === email);
if (idx !== -1) {
if (reason) {
studentsList[idx].rejectionReason = reason;
} else {
delete studentsList[idx].rejectionReason;
}
localStorage.setItem("cfsi_students", JSON.stringify(studentsList));
}
}
} catch (_) {}
}
  function statusOf(s) {
    if (s.status === "approved") return { key: "approved", label: "Approved" };
    if (s.status === "rejected") return { key: "rejected", label: "Rejected" };
    if (docsCount(s) < REQUIREMENTS.length) {
      return { key: "waiting", label: "Waiting for documents" };
    }
    if (!s.photosApproved) {
      return { key: "waiting", label: "Waiting for student's approval" };
    }
    return { key: "ready", label: "Ready for review" };
  }

let toastTimer;
function toast(message) {
const t = $("toast");
t.textContent = message;
t.classList.add("show");
clearTimeout(toastTimer);
toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}
function decide(email, status, rejectionReason = "") {
const s = TeacherAuth.students().find((x) => x.email === email);
if (!s) return;
if (!TeacherAuth.setStatus(email, status)) return toast("Couldn't save. Check that browser storage is allowed.");
saveRejectionReason(email, status === "rejected" ? rejectionReason.trim() : "");
const word = { approved: "Approved", rejected: "Rejected", pending: "Moved back to pending:" }[status];
toast(word + " " + fullName(s));
render();
if ($("modal").classList.contains("show")) openDetail(email, false);
}
/* ---------- header ---------- */
$("teacherName").textContent = teacher.name;
$("userChip").textContent = teacher.facultyId;
$("logoutLink").addEventListener("click", () => TeacherAuth.logOut());
/* ---------- table + numbers ---------- */
function filtered() {
const q = $("search").value.trim().toLowerCase();
const st = $("statusFilter").value;
const gr = $("gradeFilter").value;
return TeacherAuth.students()
.filter((s) => {
const text = (fullName(s) + " " + s.lrn + " " + s.email).toLowerCase();
return (!q || text.includes(q)) && (!st || statusOf(s).key === st) && (!gr || s.gradeLevel === gr);
})
.sort((a, b) => (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName));
}
function render() {
const all = TeacherAuth.students();
const count = (key) => all.filter((s) => statusOf(s).key === key).length;
$("statTotal").textContent = all.length;
$("statWaiting").textContent = count("waiting");
$("statReady").textContent = count("ready");
$("statApproved").textContent = count("approved");
const list = filtered();
const body = $("rows");
body.textContent = "";
list.forEach((s) => {
const st = statusOf(s);
const tr = el("tr");
      const nameCell = el("td");
      const studentWrap = el("div", "td-student-cell");
      const textWrap = document.createElement("div");
      textWrap.append(el("div", "name", fullName(s)), el("div", "email", s.email));
      studentWrap.append(buildStudentAvatar(s), textWrap);
      nameCell.appendChild(studentWrap);
const lrn = el("td", "", s.lrn);
const grade = el("td", "", "Grade " + s.gradeLevel + " · " + (STRANDS[s.strand] || s.strand));
const docs = el("td", "", docsCount(s) + "/" + REQUIREMENTS.length);
const status = el("td");
status.append(el("span", "badge " + st.key, st.label));
const actions = el("td");
const box = el("div", "actions");
const view = el("button", "btn ghost small", "View");
view.type = "button";
view.addEventListener("click", () => openDetail(s.email, false));
const approve = el("button", "btn small", "Approve");
approve.type = "button";
approve.disabled = st.key === "approved" || !isPhotosApproved(s);
approve.title =
docsCount(s) < REQUIREMENTS.length
? "All 4 requirements must be uploaded first"
: !s.photosApproved
? "Student must click APPROVE PHOTOS first"
: "";
approve.addEventListener("click", () => decide(s.email, "approved"));
const reject = el("button", "btn danger small", "Reject");
reject.type = "button";
reject.disabled = st.key === "rejected";
reject.addEventListener("click", () => openDetail(s.email, true));
box.append(view, approve, reject);
actions.append(box);
tr.append(nameCell, lrn, grade, docs, status, actions);
body.append(tr);
});
$("empty").textContent = list.length
? ""
: all.length
? "No students match your search."
: "No students have signed up yet. They'll appear here after they create an account in the student portal.";
}
["search", "statusFilter", "gradeFilter"].forEach((id) => $(id).addEventListener("input", render));
/* ---------- modal tabs setup (Enrollment / Grades / E-Clearance) ---------- */
function ensureModalTabs() {
const modalBox = document.querySelector("#modal .modal-box");
if (!modalBox || $("tdModalTabs")) return;
const titleEl = $("mTitle");
const profileEl = $("mProfile");
const docsEl = $("mDocs");
const actionsEl = $("mActions");
const reqHeading = docsEl ? docsEl.previousElementSibling : null;
const tabBar = el("div", "td-modal-tabs");
tabBar.id = "tdModalTabs";
const tabs = [
{ id: "enrollment", label: "Enrollment & Docs" },
{ id: "grades", label: "Grades (1st–3rd Term)" },
{ id: "clearance", label: "E-Clearance" }
];
tabs.forEach((t, idx) => {
const btn = el("button", "td-modal-tab" + (idx === 0 ? " active" : ""), t.label);
btn.type = "button";
btn.dataset.pane = t.id;
tabBar.appendChild(btn);
});
const enrollmentPane = el("div", "td-tab-pane");
enrollmentPane.id = "tdPane-enrollment";
if (profileEl) enrollmentPane.appendChild(profileEl);
if (reqHeading && reqHeading.tagName === "H4") enrollmentPane.appendChild(reqHeading);
if (docsEl) enrollmentPane.appendChild(docsEl);
if (actionsEl) enrollmentPane.appendChild(actionsEl);
const gradesPane = el("div", "td-tab-pane");
gradesPane.id = "tdPane-grades";
gradesPane.hidden = true;
const clearancePane = el("div", "td-tab-pane");
clearancePane.id = "tdPane-clearance";
clearancePane.hidden = true;
titleEl.insertAdjacentElement("afterend", tabBar);
tabBar.insertAdjacentElement("afterend", enrollmentPane);
enrollmentPane.insertAdjacentElement("afterend", gradesPane);
gradesPane.insertAdjacentElement("afterend", clearancePane);
tabBar.addEventListener("click", (e) => {
const btn = e.target.closest(".td-modal-tab");
if (!btn) return;
switchModalTab(btn.dataset.pane);
});
}
function switchModalTab(paneKey) {
document.querySelectorAll(".td-modal-tab").forEach((b) => {
b.classList.toggle("active", b.dataset.pane === paneKey);
});
document.querySelectorAll(".td-tab-pane").forEach((p) => {
p.hidden = p.id !== "tdPane-" + paneKey;
});
}
function buildStudentGradesDraft(s) {
const strandKey = String(s.strand || "ICT").trim().toUpperCase();
const baseSubjects = STRAND_SUBJECTS[strandKey] || STRAND_SUBJECTS.ICT;
const saved = s.grades || {};
const draft = {};
["1", "2", "3"].forEach((term) => {
if (Array.isArray(saved[term]) && saved[term].length) {
draft[term] = saved[term].map((r) => ({
subject: r.subject,
teacher: r.teacher || "",
grade: r.grade === null || r.grade === undefined ? "" : String(r.grade)
}));
} else {
draft[term] = baseSubjects.map((sub) => ({
subject: sub.subject,
teacher: sub.teacher,
grade: ""
}));
}
});
return draft;
}
function renderGradesEditor(s) {
const pane = $("tdPane-grades");
if (!pane) return;
pane.textContent = "";
const draftGrades = buildStudentGradesDraft(s);
let currentTerm = "1";
const topBar = el("div", "td-term-bar");
const pills = el("div", "td-term-pills");
["1", "2", "3"].forEach((t) => {
const btn = el("button", "td-term-btn" + (t === "1" ? " active" : ""), t + (t === "1" ? "st" : t === "2" ? "nd" : "rd") + " Term");
btn.type = "button";
btn.dataset.term = t;
pills.appendChild(btn);
});
const avgBox = el("div", "td-avg-pill");
const avgLabel = document.createTextNode("Term Average: ");
const avgStrong = document.createElement("strong");
avgStrong.id = "tdModalTermAvg";
avgStrong.textContent = "—";
avgBox.append(avgLabel, avgStrong);
topBar.append(pills, avgBox);
const tableWrap = el("div", "table-wrap");
const table = el("table", "td-edit-table");
const thead = document.createElement("thead");
const headRow = document.createElement("tr");
["Subject", "Instructor", "Grade (0–100)"].forEach((h) => headRow.appendChild(el("th", "", h)));
thead.appendChild(headRow);
const tbody = document.createElement("tbody");
table.append(thead, tbody);
tableWrap.appendChild(table);
function updateModalAvg() {
const rows = draftGrades[currentTerm] || [];
let sum = 0;
let count = 0;
rows.forEach((r) => {
if (r.grade !== "" && !Number.isNaN(Number(r.grade))) {
sum += Number(r.grade);
count++;
}
});
const avgEl = $("tdModalTermAvg");
if (avgEl) avgEl.textContent = count > 0 ? (sum / count).toFixed(2) : "Pending";
}
function paintTermRows() {
tbody.textContent = "";
const rows = draftGrades[currentTerm] || [];
rows.forEach((row) => {
const tr = document.createElement("tr");
const tdSubj = el("td");
tdSubj.appendChild(el("strong", "", row.subject));
const tdTeacher = el("td");
const tInput = document.createElement("input");
tInput.type = "text";
tInput.className = "td-input";
tInput.value = row.teacher;
tInput.addEventListener("input", () => { row.teacher = tInput.value; });
tdTeacher.appendChild(tInput);
const tdGrade = el("td");
const gInput = document.createElement("input");
gInput.type = "number";
gInput.min = "0";
gInput.max = "100";
gInput.step = "1";
gInput.placeholder = "—";
gInput.className = "td-input td-grade-input";
gInput.value = row.grade;
gInput.addEventListener("input", () => {
row.grade = gInput.value.trim();
updateModalAvg();
});
tdGrade.appendChild(gInput);
tr.append(tdSubj, tdTeacher, tdGrade);
tbody.appendChild(tr);
});
updateModalAvg();
}
pills.addEventListener("click", (e) => {
const btn = e.target.closest(".td-term-btn");
if (!btn) return;
currentTerm = btn.dataset.term;
pills.querySelectorAll(".td-term-btn").forEach((b) => b.classList.toggle("active", b.dataset.term === currentTerm));
paintTermRows();
});
const footer = el("div", "modal-actions");
const saveBtn = el("button", "btn", "Save Grades");
saveBtn.type = "button";
saveBtn.addEventListener("click", () => {
const formatted = {};
["1", "2", "3"].forEach((t) => {
formatted[t] = (draftGrades[t] || []).map((r) => ({
subject: r.subject,
teacher: r.teacher.trim() || "TBA",
grade: r.grade === "" || Number.isNaN(Number(r.grade)) ? null : Math.min(100, Math.max(0, Number(r.grade)))
}));
});
if (TeacherAuth.saveGrades(s.email, formatted)) {
toast("Saved grades for " + fullName(s));
} else {
toast("Could not save grades.");
}
});
const closeBtn = el("button", "btn ghost", "Close");
closeBtn.type = "button";
closeBtn.addEventListener("click", closeDetail);
footer.append(saveBtn, closeBtn);
pane.append(topBar, tableWrap, footer);
paintTermRows();
}
function renderClearanceEditor(s) {
const pane = $("tdPane-clearance");
if (!pane) return;
pane.textContent = "";
const sourceList = Array.isArray(s.clearance) && s.clearance.length ? s.clearance : DEFAULT_CLEARANCE;
const draftClearance = sourceList.map((item) => ({
office: item.office,
officer: item.officer || teacher.name || "",
remarks: item.remarks || "",
status: item.status || "Pending"
}));
const tableWrap = el("div", "table-wrap");
const table = el("table", "td-edit-table");
const thead = document.createElement("thead");
const headRow = document.createElement("tr");
["Office", "Cleared By", "Remarks", "Status"].forEach((h) => headRow.appendChild(el("th", "", h)));
thead.appendChild(headRow);
const tbody = document.createElement("tbody");
draftClearance.forEach((row) => {
const tr = document.createElement("tr");
const tdOffice = el("td");
tdOffice.appendChild(el("strong", "", row.office));
const tdOfficer = el("td");
const oInput = document.createElement("input");
oInput.type = "text";
oInput.className = "td-input";
oInput.value = row.officer;
oInput.addEventListener("input", () => { row.officer = oInput.value; });
tdOfficer.appendChild(oInput);
const tdRemarks = el("td");
const rInput = document.createElement("input");
rInput.type = "text";
rInput.className = "td-input";
rInput.value = row.remarks;
rInput.addEventListener("input", () => { row.remarks = rInput.value; });
tdRemarks.appendChild(rInput);
const tdStatus = el("td");
const select = document.createElement("select");
select.className = "td-select";
["Pending", "Cleared", "Hold"].forEach((optVal) => {
const opt = document.createElement("option");
opt.value = optVal;
opt.textContent = optVal;
if (row.status.toLowerCase() === optVal.toLowerCase()) opt.selected = true;
select.appendChild(opt);
});
select.addEventListener("change", () => {
row.status = select.value;
if (select.value === "Cleared" && !oInput.value.trim()) {
oInput.value = teacher.name;
row.officer = teacher.name;
}
});
tdStatus.appendChild(select);
tr.append(tdOffice, tdOfficer, tdRemarks, tdStatus);
tbody.appendChild(tr);
});
table.append(thead, tbody);
tableWrap.appendChild(table);
const footer = el("div", "modal-actions");
const saveBtn = el("button", "btn", "Save E-Clearance");
saveBtn.type = "button";
saveBtn.addEventListener("click", () => {
if (TeacherAuth.saveClearance(s.email, draftClearance)) {
toast("Saved E-Clearance for " + fullName(s));
} else {
toast("Could not save E-Clearance.");
}
});
const closeBtn = el("button", "btn ghost", "Close");
closeBtn.type = "button";
closeBtn.addEventListener("click", closeDetail);
footer.append(saveBtn, closeBtn);
pane.append(tableWrap, footer);
}
/* ---------- student details popup ---------- */
function openDetail(email, startRejectMode = false) {
const s = TeacherAuth.students().find((x) => x.email === email);
if (!s) return;
const st = statusOf(s);
ensureModalTabs();
switchModalTab("enrollment");
$("mTitle").textContent = fullName(s);
const profile = $("mProfile");
profile.textContent = "";
const profileRows = [
["LRN", s.lrn],
["Grade level", "Grade " + s.gradeLevel],
["Strand", s.strand],
["Email", s.email],
["Mobile", s.mobile],
["Birth date", s.birthDate],
["Status", st.label]
];
if (s.status === "rejected" && s.rejectionReason) {
profileRows.push(["Rejection note", s.rejectionReason]);
}
profileRows.forEach(([k, v]) => profile.append(el("dt", "", k), el("dd", "", v || "-")));
const docs = $("mDocs");
docs.textContent = "";
REQUIREMENTS.forEach((name, i) => {
const doc = normalizeDoc((s.docs || {})[i]);
const li = el("li", doc ? "ok" : "missing");
const row = el("div", "td-doc-row");
const meta = el("div", "td-doc-meta");
meta.append(el("span", "td-doc-status " + (doc ? "ok" : "missing"), doc ? "✓" : "•"));
if (doc && doc.dataUrl && isImageDoc(doc)) {
const img = document.createElement("img");
img.className = "td-doc-preview";
img.src = doc.dataUrl;
img.alt = name + " preview";
meta.append(img);
}
const textBox = el("div", "td-doc-text");
textBox.append(
el("div", "td-doc-title", name),
el("div", "td-doc-filename", doc ? doc.name : "Not uploaded")
);
meta.append(textBox);
const actionBox = el("div", "td-doc-actions");
if (doc && doc.dataUrl) {
const dl = document.createElement("a");
dl.className = "td-download-btn";
dl.href = doc.dataUrl;
dl.download = buildDownloadFilename(s, name, doc);
dl.textContent = "Download";
actionBox.append(dl);
} else if (doc) {
actionBox.append(el("span", "td-doc-empty", "No file data"));
} else {
actionBox.append(el("span", "td-doc-empty", "Not uploaded"));
}
row.append(meta, actionBox);
li.append(row);
docs.append(li);
});
const actions = $("mActions");
actions.textContent = "";
const approve = el("button", "btn", "Approve");
approve.disabled = st.key === "approved" || !isPhotosApproved(s);
approve.addEventListener("click", () => decide(s.email, "approved"));
const reject = el("button", "btn danger", "Reject");
reject.disabled = st.key === "rejected";
const rejectBox = el("div", "td-reject-box");
rejectBox.hidden = !startRejectMode;
const rejectInput = document.createElement("input");
rejectInput.type = "text";
rejectInput.className = "td-reject-input";
rejectInput.placeholder = "reason of rejection";
rejectInput.value = s.rejectionReason || "";
const confirmRejectBtn = el("button", "btn danger small", "Submit Rejection");
confirmRejectBtn.type = "button";
confirmRejectBtn.addEventListener("click", () => {
const reason = rejectInput.value.trim();
if (!reason) {
rejectInput.focus();
toast("Please enter a reason of rejection.");
return;
}
decide(s.email, "rejected", reason);
});
const cancelRejectBtn = el("button", "btn ghost small", "Cancel");
cancelRejectBtn.type = "button";
cancelRejectBtn.addEventListener("click", () => {
rejectBox.hidden = true;
});
reject.addEventListener("click", () => {
rejectBox.hidden = false;
rejectInput.focus();
rejectBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
});
actions.append(approve, reject);
if (s.status) {
const back = el("button", "btn ghost", "Back to pending");
back.addEventListener("click", () => decide(s.email, "pending"));
actions.append(back);
}
const close = el("button", "btn ghost", "Close");
close.addEventListener("click", closeDetail);
actions.append(close);
rejectBox.append(rejectInput, confirmRejectBtn, cancelRejectBtn);
actions.append(rejectBox);
renderGradesEditor(s);
renderClearanceEditor(s);
$("modal").classList.add("show");
$("modal").setAttribute("aria-hidden", "false");
if (startRejectMode) {
rejectInput.focus();
} else {
close.focus();
}
}
function closeDetail() {
$("modal").classList.remove("show");
$("modal").setAttribute("aria-hidden", "true");
}
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeDetail(); });
document.addEventListener("keydown", (e) => {
if (e.key === "Escape") {
closeDetail();
if ($("tdSettingsModal")) {
$("tdSettingsModal").classList.remove("show");
$("tdSettingsModal").setAttribute("aria-hidden", "true");
}
}
});
/* ---------- export to CSV ---------- */
function csvCell(value) {
let v = String(value == null ? "" : value);
if (/^[=+-@]/.test(v)) v = "'" + v;
return '"' + v.replace(/"/g, '""') + '"';
}
$("exportBtn").addEventListener("click", () => {
const list = filtered();
if (!list.length) return toast("Nothing to export.");
const rows = [["Last name", "First name", "Middle name", "LRN", "Grade", "Strand", "Email", "Mobile", "Documents", "Status"]];
list.forEach((s) => rows.push([
s.lastName, s.firstName, s.middleName, s.lrn, s.gradeLevel, s.strand, s.email, s.mobile,
docsCount(s) + "/" + REQUIREMENTS.length, statusOf(s).label
]));
const csv = "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
const link = document.createElement("a");
link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
link.download = "cfsi-students.csv";
document.body.appendChild(link);
link.click();
link.remove();
toast("Exported " + list.length + " student" + (list.length > 1 ? "s" : ""));
});
/* ---------- demo students ---------- */
const DOC_FILES = ["psa-birth-certificate.pdf", "report-card-form-138.pdf", "good-moral-certificate.pdf", "id-photo-2x2.jpg"];
function demoStudent(i, first, last, grade, strand, docCount, decision, photosApproved = docCount >= 4, rejectionReason = "") {
const docs = {};
for (let d = 0; d < docCount; d++) docs[d] = DOC_FILES[d];
const s = {
demo: true,
firstName: first, middleName: "", lastName: last,
birthDate: "200" + (7 + (i % 3)) + "-0" + (1 + (i % 9)) + "-1" + (i % 9),
lrn: "9000000000" + String(10 + i),
mobile: "091700000" + String(10 + i),
gradeLevel: grade, strand: strand,
email: (first + "." + last).toLowerCase().replace(/ /g, "") + "@demo.cfsi.test",
docs: docs,
photosApproved: photosApproved,
createdAt: new Date().toISOString()
};
if (decision) {
s.status = decision;
s.decidedBy = teacher.facultyId;
s.decidedAt = new Date().toISOString();
if (decision === "rejected" && rejectionReason) s.rejectionReason = rejectionReason;
}
return s;
}
$("demoBtn").addEventListener("click", () => {
const added = TeacherAuth.addDemoStudents([
demoStudent(1, "Maria", "Santos", "11", "ABM", 4, null, true),
demoStudent(2, "Joshua", "Reyes", "12", "ICT", 4, "approved", true),
demoStudent(3, "Angela", "Cruz", "11", "HUMSS", 2, null, false),
demoStudent(4, "Miguel", "Dela Cruz", "12", "ABM", 1, null, false),
demoStudent(5, "Sofia", "Mendoza", "12", "HUMSS", 4, null, false),
demoStudent(6, "Carlo", "Villanueva", "11", "ICT", 4, "rejected", true, "Blurry Form 138 scan, please re-upload a clearer copy.")
]);
if (added < 0) return toast("Couldn't save. Check that browser storage is allowed.");
toast(added ? "Added " + added + " demo students" : "Demo students are already loaded");
render();
});
let clearArmed = false;
$("clearDemoBtn").addEventListener("click", () => {
const btn = $("clearDemoBtn");
if (!TeacherAuth.students().some((s) => s.demo)) return toast("There's no demo data to clear.");
if (!clearArmed) {
clearArmed = true;
btn.textContent = "Click again to confirm";
setTimeout(() => { clearArmed = false; btn.textContent = "Clear demo data"; }, 3000);
return;
}
clearArmed = false;
btn.textContent = "Clear demo data";
const removed = TeacherAuth.clearDemoStudents();
toast(removed < 0 ? "Couldn't clear the demo data." : "Removed " + removed + " demo students");
render();
});
window.addEventListener("focus", render);
initTeacherSettingsUI();
render();
})();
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
    /* ---------- Click-to-Zoom Requirement Lightbox ---------- */
  function openTeacherLightbox(src, titleText) {
    if (!src) return;
    let box = $("tdImgLightbox");
    if (!box) {
      box = el("div", "td-lightbox");
      box.id = "tdImgLightbox";

      const card = el("div", "td-lightbox-card");
      const img = document.createElement("img");
      img.id = "tdImgLightboxImg";

      const bar = el("div", "td-lightbox-bar");
      const caption = document.createElement("span");
      caption.id = "tdImgLightboxCaption";

      const closeBtn = el("button", "td-lightbox-close", "Close");
      closeBtn.type = "button";

      const closeBox = () => box.classList.remove("show");
      closeBtn.addEventListener("click", closeBox);
      box.addEventListener("click", (e) => { if (e.target === box) closeBox(); });

      bar.append(caption, closeBtn);
      card.append(img, bar);
      box.appendChild(card);
      document.body.appendChild(box);
    }

    $("tdImgLightboxImg").src = src;
    $("tdImgLightboxImg").alt = titleText || "Requirement preview";
    $("tdImgLightboxCaption").textContent = titleText || "Requirement Preview";
    box.classList.add("show");
  }

  document.addEventListener("click", (e) => {
    const thumb = e.target.closest(".td-doc-preview");
    if (thumb && thumb.src) {
      openTeacherLightbox(thumb.src, thumb.alt || "Requirement Preview");
    }
  });