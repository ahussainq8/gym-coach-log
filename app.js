// Gym Coach Log — 2 pages only (Today + Exercise)
// - Coach session loads plan
// - Progress integrated into checklist (sets logged + completed)
// - Exercise page: editable technique + YouTube + today's sets
// - Auto-resume unfinished day

const KEY = "gym_coach_log_v1";

function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}
function uid() { return Math.random().toString(16).slice(2) + Date.now().toString(16); }
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}
function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

// -------- Seed (so "Load plan" always finds exercises) --------
const SEEDED_EXERCISES = [
  {
    name: "Machine Chest Press", category: "Upper",
    youtube: "", technique:
`Goal: horizontal press without shoulder irritation.
Setup: seat so handles align mid-chest. Scapulae lightly retracted & depressed.
Execution: press forward/up without shrugging; control return (2–3 sec).
Joint focus: shoulder horizontal adduction; elbow extension.
Common mistakes: shoulders shrug, elbows flare 90°, bouncing off stack.`
  },
  {
    name: "Lat Pulldown", category: "Pull",
    youtube: "", technique:
`Cue: "Shoulders down, elbows to pockets."
Setup: chest up, slight lean (10–15°), grip slightly wider than shoulders.
Execution: start with scapular depression, then pull bar to upper chest; slow eccentric.
Joint angles: elbows travel ~30–45° from torso; avoid excessive lumbar extension.
Common mistakes: shrugging first, swinging/leaning back, pulling behind neck.`
  },
  {
    name: "Seated Cable Row", category: "Pull",
    youtube: "", technique:
`Setup: neutral spine, ribs down, slight forward reach (no rounding collapse).
Execution: initiate with scapular retraction, pull handle toward lower ribs; pause 0.5s; slow return.
Common mistakes: yanking with biceps, over-leaning back, shoulders up.`
  },
  {
    name: "Dumbbell Shoulder Press", category: "Upper",
    youtube: "", technique:
`Setup: seat back support if needed. Start DBs at ear/shoulder level.
Execution: press up with slight inward arc; stop before shrugging; controlled eccentric.
Joint: shoulder flexion/abduction + elbow extension.
Common mistakes: excessive arch, flaring, locking out with shrug.`
  },
  {
    name: "Lateral Raise", category: "Upper",
    youtube: "", technique:
`Cue: "Pour slightly, lead with elbows."
Execution: slight forward lean, raise to ~shoulder height; slow down; keep traps quiet.
Common mistakes: swinging, shrugging, going too heavy and turning into a pull.`
  },
  {
    name: "Triceps Pushdown", category: "Upper",
    youtube: "", technique:
`Elbows pinned by sides, shoulders down.
Extend elbows fully without swinging torso; slow return.
Common mistakes: elbows drifting forward, using bodyweight, short ROM.`
  },
  {
    name: "Cable Biceps Curl", category: "Upper",
    youtube: "", technique:
`Elbows slightly in front or at sides; keep shoulders stable.
Curl to full flexion; slow eccentric.
Common mistakes: swinging, shoulders rolling forward, partial ROM.`
  },
  {
    name: "Leg Press", category: "Legs",
    youtube: "", technique:
`Foot: mid-stance; choose width by comfort.
Depth: as tolerated while keeping pelvis from tucking hard.
Execution: drive through mid-foot; control down 2–3 sec.
Common mistakes: bouncing, knees collapsing in, too shallow/too deep with pelvic tuck.`
  },
  {
    name: "Goblet Squat", category: "Legs",
    youtube: "", technique:
`Hold DB close to chest, elbows down.
Sit between hips, knees track over toes.
Common mistakes: heels lifting, collapsing chest, knees caving.`
  },
  {
    name: "Seated Leg Curl", category: "Legs",
    youtube: "", technique:
`Set pad just above ankles; keep hips down.
Curl fully; pause; slow return.
Common mistakes: hips lifting, short ROM.`
  },
  {
    name: "Treadmill Walk (pace 11–12)", category: "Cardio",
    youtube: "", technique:
`Moderate walk. Use incline if desired.
Keep posture tall, ribcage down, light arm swing.`
  },
  {
    name: "Plank", category: "Core",
    youtube: "", technique:
`Ribs down, glutes tight, neutral neck.
Common mistakes: sagging low back, piking hips too high.`
  },
  {
    name: "Cable Crunch", category: "Core",
    youtube: "", technique:
`Flex spine segmentally (ribs toward pelvis) without pulling with arms.
Common mistakes: hip hinge only, yanking with arms.`
  }
];

const SESSION_TEMPLATES = {
  "Upper A": ["Machine Chest Press","Lat Pulldown","Seated Cable Row","Dumbbell Shoulder Press","Lateral Raise","Triceps Pushdown","Cable Biceps Curl"],
  "Upper B": ["Lat Pulldown","Seated Cable Row","Dumbbell Shoulder Press","Lateral Raise","Cable Biceps Curl","Triceps Pushdown"],
  "Legs": ["Leg Press","Goblet Squat","Seated Leg Curl"],
  "Cardio / Core": ["Treadmill Walk (pace 11–12)","Plank","Cable Crunch"]
};// --- Default YouTube links (auto-fill, still editable) ---
const DEFAULT_YOUTUBE = {
  "Machine Chest Press": "https://www.youtube.com/watch?v=rY0B8UFdne0",
  "Lat Pulldown": "https://www.youtube.com/watch?v=CAwf7n6Luuc",
  "Seated Cable Row": "https://www.youtube.com/watch?v=UCXxvVItLoM",
  "Dumbbell Shoulder Press": "https://www.youtube.com/watch?v=qEwKCR5JCog",
  "Lateral Raise": "https://www.youtube.com/watch?v=3VcKaXpzqRo",
  "Triceps Pushdown": "https://www.youtube.com/watch?v=2-LAMcpzODU",
  "Cable Biceps Curl": "https://www.youtube.com/watch?v=2MUEL4nL6hA",
  "Leg Press": "https://www.youtube.com/watch?v=8nm863C0c60",
  "Goblet Squat": "https://www.youtube.com/watch?v=MeIiIdhvXT4",
  "Seated Leg Curl": "https://www.youtube.com/watch?v=ELOCsoDSmrg",
  "Plank": "https://www.youtube.com/watch?v=A2b2EmIg0dA",
  "Cable Crunch": "https://www.youtube.com/watch?v=AV5PmZJIrrw",
  "Treadmill Walk (pace 11–12)": "https://www.youtube.com/watch?v=NAsObfFJXvE"
};

function applyDefaultYoutubeLinks(state) {
  let changed = false;
  for (const ex of state.exercises) {
    const url = DEFAULT_YOUTUBE[ex.name];
    // Only auto-fill if blank, so your edits are NEVER overwritten
    if (url && (!ex.youtube || !ex.youtube.trim())) {
      ex.youtube = url;
      changed = true;
    }
  }
  if (changed) saveState(state);
}


function ensureInitialState() {
  let st = loadState();
  if (st && st.version === 1) return st;

  const exercises = SEEDED_EXERCISES.map(e => ({ id: uid(), ...e }));
  st = {
    version: 1,
    exercises,
    days: [],
    activeDayId: ""
  };
  saveState(st);
  return st;
}

function normalizeName(x) {
  return String(x || "")
    .toLowerCase()
    .trim()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ");
}

function findExerciseIdByName(state, name) {
  const target = normalizeName(name);
  const hit = state.exercises.find(ex => normalizeName(ex.name) === target);
  return hit ? hit.id : "";
}

// -------- Day model --------
// day = {
//   id, date, session,
//   plan: [{exerciseId, done:boolean}],
//   setsByExercise: { [exerciseId]: [{w,r}] },
//   energy,sleep,cardioMin,pain,notes,
//   finished:boolean, updatedAt
// }

function getLatestUnfinishedDay(state) {
  const unfinished = state.days.filter(d => !d.finished);
  if (!unfinished.length) return null;
  unfinished.sort((a,b)=> (b.updatedAt||"").localeCompare(a.updatedAt||""));
  return unfinished[0];
}

function getDay(state, dayId) {
  return state.days.find(d => d.id === dayId) || null;
}

function createNewDay(state, dateStr) {
  const day = {
    id: uid(),
    date: dateStr || todayISO(),
    session: "",
    plan: [],
    setsByExercise: {},
    energy: 5,
    sleep: 7,
    cardioMin: 0,
    pain: "None",
    notes: "",
    finished: false,
    updatedAt: new Date().toISOString()
  };
  state.days.push(day);
  state.activeDayId = day.id;
  saveState(state);
  return day;
}

function getOrResumeActiveDay(state) {
  // 1) if activeDayId points to unfinished day, resume it
  if (state.activeDayId) {
    const d = getDay(state, state.activeDayId);
    if (d && !d.finished) return d;
  }
  // 2) else resume latest unfinished day
  const last = getLatestUnfinishedDay(state);
  if (last) {
    state.activeDayId = last.id;
    saveState(state);
    return last;
  }
  // 3) else create new day
  return createNewDay(state, todayISO());
}

function markUpdated(state, day) {
  day.updatedAt = new Date().toISOString();
  saveState(state);
}

// -------- UI elements --------
const btnGoToday = document.getElementById("btnGoToday");
const btnGoExercise = document.getElementById("btnGoExercise");

const viewToday = document.getElementById("viewToday");
const viewExercise = document.getElementById("viewExercise");

const resumeBanner = document.getElementById("resumeBanner");
const dayDate = document.getElementById("dayDate");
const currentSession = document.getElementById("currentSession");
const planList = document.getElementById("planList");
const addExerciseSelect = document.getElementById("addExerciseSelect");
const btnAddToPlan = document.getElementById("btnAddToPlan");
const btnFinish = document.getElementById("btnFinish");
const btnStartFresh = document.getElementById("btnStartFresh");

const energy = document.getElementById("energy");
const sleep = document.getElementById("sleep");
const cardioMin = document.getElementById("cardioMin");
const pain = document.getElementById("pain");
const notes = document.getElementById("notes");
const btnSaveDay = document.getElementById("btnSaveDay");
const todayMsg = document.getElementById("todayMsg");

const exTitle = document.getElementById("exTitle");
const exSub = document.getElementById("exSub");
const btnBackToToday = document.getElementById("btnBackToToday");
const exYoutube = document.getElementById("exYoutube");
const exYoutubeOpen = document.getElementById("exYoutubeOpen");
const exTechnique = document.getElementById("exTechnique");
const btnSaveExerciseInfo = document.getElementById("btnSaveExerciseInfo");
const exMsg = document.getElementById("exMsg");
const exDone = document.getElementById("exDone");
const setWeight = document.getElementById("setWeight");
const setReps = document.getElementById("setReps");
const btnAddSet = document.getElementById("btnAddSet");
const setsList = document.getElementById("setsList");
const btnClearSets = document.getElementById("btnClearSets");
const setsMsg = document.getElementById("setsMsg");

// active day + active exercise
let STATE = ensureInitialState();
applyDefaultYoutubeLinks(STATE);
let ACTIVE_DAY = getOrResumeActiveDay(STATE);

let ACTIVE_EXERCISE_ID = "";

// -------- Navigation --------
function goToday() {
  viewToday.style.display = "block";
  viewExercise.style.display = "none";
  btnGoExercise.style.display = "none";
  renderToday();
}
function goExercise() {
  viewToday.style.display = "none";
  viewExercise.style.display = "block";
  btnGoExercise.style.display = "inline-block";
  renderExercise();
}
btnGoToday.onclick = goToday;
btnGoExercise.onclick = goExercise;
btnBackToToday.onclick = goToday;

// -------- Rendering --------
function renderExerciseDropdown() {
  const exs = [...STATE.exercises].sort((a,b)=>a.name.localeCompare(b.name));
  addExerciseSelect.innerHTML = "";
  for (const ex of exs) {
    addExerciseSelect.insertAdjacentHTML("beforeend", `<option value="${ex.id}">${esc(ex.name)}</option>`);
  }
}

function renderResumeBanner() {
  // show if we are resuming a previous day not equal to today's date OR if unfinished
  const isUnfinished = !ACTIVE_DAY.finished;
  const isDifferentDate = ACTIVE_DAY.date !== todayISO();
  if (isUnfinished && (isDifferentDate || ACTIVE_DAY.plan.length || Object.keys(ACTIVE_DAY.setsByExercise).length)) {
    resumeBanner.style.display = "block";
    resumeBanner.innerHTML = `
      <div class="row" style="justify-content:space-between;">
        <div>
          <div style="font-weight:950;">Resuming unfinished workout</div>
          <div class="muted">Date: <b>${esc(ACTIVE_DAY.date)}</b> · Session: <b>${esc(ACTIVE_DAY.session || "—")}</b></div>
        </div>
        <div class="muted">Auto-loaded ✅</div>
      </div>`;
  } else {
    resumeBanner.style.display = "none";
  }
}

function setsCount(exId) {
  const arr = ACTIVE_DAY.setsByExercise[exId];
  return Array.isArray(arr) ? arr.length : 0;
}

function renderToday() {
  STATE = ensureInitialState();
  // refresh from storage
  STATE = loadState() || STATE;
  ACTIVE_DAY = getOrResumeActiveDay(STATE);

  renderResumeBanner();
  renderExerciseDropdown();

  dayDate.value = ACTIVE_DAY.date || todayISO();
  currentSession.textContent = ACTIVE_DAY.session || "—";

  energy.value = ACTIVE_DAY.energy ?? 5;
  sleep.value = ACTIVE_DAY.sleep ?? 7;
  cardioMin.value = ACTIVE_DAY.cardioMin ?? 0;
  pain.value = ACTIVE_DAY.pain || "None";
  notes.value = ACTIVE_DAY.notes || "";

  // Plan list
  if (!ACTIVE_DAY.plan.length) {
    planList.innerHTML = `<div class="muted">No plan yet. Choose a session above to load the coach plan.</div>`;
    return;
  }

  planList.innerHTML = "";
  for (const item of ACTIVE_DAY.plan) {
    const ex = STATE.exercises.find(e => e.id === item.exerciseId);
    if (!ex) continue;

    const cnt = setsCount(ex.id);
    const doneTxt = item.done ? `<span class="pill">✅ completed</span>` : `<span class="pill">${cnt} sets logged</span>`;
    const yt = ex.youtube ? `<a class="link" href="${esc(ex.youtube)}" target="_blank" rel="noopener">YouTube</a>` : `<span class="muted">No YouTube</span>`;

    const html = `
      <div class="item">
        <div class="left">
          <h3>${esc(ex.name)} <span class="pill">${esc(ex.category || "Other")}</span></h3>
          <div class="muted">${doneTxt} · ${yt}</div>
          ${ex.technique ? `<div class="muted">${esc(ex.technique).slice(0,110)}${ex.technique.length>110?"…":""}</div>` : ""}
        </div>
        <div class="right">
          <label class="muted" style="display:flex;gap:8px;align-items:center;">
            <input type="checkbox" data-action="toggle-done" data-id="${ex.id}" ${item.done ? "checked" : ""}/>
            Done
          </label>
          <button class="btn primary tiny" data-action="open-ex" data-id="${ex.id}">Technique + Sets</button>
          <button class="btn danger tiny" data-action="remove-ex" data-id="${ex.id}">Remove</button>
        </div>
      </div>
    `;
    planList.insertAdjacentHTML("beforeend", html);
  }
}

function renderExercise() {
  STATE = loadState() || STATE;
  ACTIVE_DAY = getOrResumeActiveDay(STATE);

  const ex = STATE.exercises.find(e => e.id === ACTIVE_EXERCISE_ID);
  if (!ex) {
    exTitle.textContent = "Exercise";
    exSub.textContent = "Not found.";
    return;
  }

  exTitle.textContent = ex.name;
  exSub.textContent = `Session: ${ACTIVE_DAY.session || "—"} · Date: ${ACTIVE_DAY.date}`;

  exYoutube.value = ex.youtube || "";
  if (ex.youtube) {
    exYoutubeOpen.href = ex.youtube;
    exYoutubeOpen.style.display = "inline-block";
  } else {
    exYoutubeOpen.style.display = "none";
  }

  exTechnique.value = ex.technique || "";

  // done checkbox
  const planItem = ACTIVE_DAY.plan.find(p => p.exerciseId === ex.id);
  exDone.checked = planItem ? !!planItem.done : false;

  // sets list
  const arr = ACTIVE_DAY.setsByExercise[ex.id] || [];
  setsList.innerHTML = arr.length ? "" : `<div class="muted">No sets yet. Add as you go.</div>`;

  arr.forEach((s, idx) => {
    setsList.insertAdjacentHTML("beforeend", `
      <div class="item">
        <div class="left">
          <h3>Set ${idx+1}: <span class="pill">${esc(s.w)} kg × ${esc(s.r)}</span></h3>
          <div class="muted">Logged today</div>
        </div>
        <div class="right">
          <button class="btn danger tiny" data-action="del-set" data-idx="${idx}">Remove</button>
        </div>
      </div>
    `);
  });
}

// -------- Actions: load session plan --------
function loadSessionPlan(sessionName) {
  ACTIVE_DAY.session = sessionName;
  currentSession.textContent = sessionName;

  const names = SESSION_TEMPLATES[sessionName] || [];
  const ids = names.map(n => findExerciseIdByName(STATE, n)).filter(Boolean);

  ACTIVE_DAY.plan = ids.map(id => ({ exerciseId: id, done: false }));
  ACTIVE_DAY.setsByExercise = {}; // start fresh sets for this plan (you can change this if you want to keep sets)

  markUpdated(STATE, ACTIVE_DAY);
  renderToday();
  todayMsg.textContent = "Plan loaded ✅";
  setTimeout(()=> todayMsg.textContent="", 1200);
}

// Session buttons
document.querySelectorAll('button[data-session]').forEach(btn => {
  btn.addEventListener("click", () => {
    // If there is an unfinished plan with work logged, we still allow switching session:
    // This intentionally "starts the plan for this day" as you requested freedom.
    loadSessionPlan(btn.getAttribute("data-session"));
  });
});

// -------- Plan list interactions --------
planList.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const action = btn.getAttribute("data-action");
  const id = btn.getAttribute("data-id");
  if (!action || !id) return;

  if (action === "open-ex") {
    ACTIVE_EXERCISE_ID = id;
    btnGoExercise.style.display = "inline-block";
    goExercise();
    return;
  }

  if (action === "remove-ex") {
    ACTIVE_DAY.plan = ACTIVE_DAY.plan.filter(p => p.exerciseId !== id);
    delete ACTIVE_DAY.setsByExercise[id];
    if (ACTIVE_EXERCISE_ID === id) ACTIVE_EXERCISE_ID = "";
    markUpdated(STATE, ACTIVE_DAY);
    renderToday();
    return;
  }
});

planList.addEventListener("change", (e) => {
  const cb = e.target.closest('input[type="checkbox"]');
  if (!cb) return;
  const action = cb.getAttribute("data-action");
  const id = cb.getAttribute("data-id");
  if (action !== "toggle-done" || !id) return;

  const item = ACTIVE_DAY.plan.find(p => p.exerciseId === id);
  if (item) item.done = cb.checked;
  markUpdated(STATE, ACTIVE_DAY);
  renderToday();
});

// Add exercise to plan
btnAddToPlan.onclick = () => {
  const id = addExerciseSelect.value;
  if (!id) return;
  if (!ACTIVE_DAY.plan.some(p => p.exerciseId === id)) {
    ACTIVE_DAY.plan.push({ exerciseId: id, done: false });
    markUpdated(STATE, ACTIVE_DAY);
    renderToday();
    todayMsg.textContent = "Added ✅";
    setTimeout(()=> todayMsg.textContent="", 900);
  } else {
    todayMsg.textContent = "Already in plan.";
    setTimeout(()=> todayMsg.textContent="", 900);
  }
};

// -------- Save / Finish / Fresh day --------
btnSaveDay.onclick = () => {
  ACTIVE_DAY.date = dayDate.value || todayISO();
  ACTIVE_DAY.energy = Number(energy.value || 0);
  ACTIVE_DAY.sleep = Number(sleep.value || 0);
  ACTIVE_DAY.cardioMin = Number(cardioMin.value || 0);
  ACTIVE_DAY.pain = pain.value || "None";
  ACTIVE_DAY.notes = notes.value || "";
  markUpdated(STATE, ACTIVE_DAY);
  todayMsg.textContent = "Saved ✅ (resume updated)";
  setTimeout(()=> todayMsg.textContent="", 1400);
  renderToday();
};

btnFinish.onclick = () => {
  // Finish only after you reviewed checklist and sets
  ACTIVE_DAY.finished = true;
  markUpdated(STATE, ACTIVE_DAY);
  // Clear activeDayId and create a fresh day for today
  STATE.activeDayId = "";
  saveState(STATE);
  ACTIVE_DAY = getOrResumeActiveDay(STATE);
  ACTIVE_EXERCISE_ID = "";
  todayMsg.textContent = "Workout finished ✅";
  setTimeout(()=> todayMsg.textContent="", 1400);
  renderToday();
};

btnStartFresh.onclick = () => {
  // Explicitly start a new day, even if there is unfinished (you asked for auto-load, but also you may want override)
  // Mark current unfinished as finished? No. We keep it unfinished so you can come back later via resume.
  // We just create a new active day.
  const newDay = createNewDay(STATE, todayISO());
  ACTIVE_DAY = newDay;
  ACTIVE_EXERCISE_ID = "";
  todayMsg.textContent = "Fresh day created ✅";
  setTimeout(()=> todayMsg.textContent="", 1400);
  renderToday();
};

// -------- Exercise page actions --------
btnSaveExerciseInfo.onclick = () => {
  const ex = STATE.exercises.find(e => e.id === ACTIVE_EXERCISE_ID);
  if (!ex) return;
  ex.youtube = exYoutube.value.trim();
  ex.technique = exTechnique.value;

  saveState(STATE);

  exMsg.textContent = "Saved ✅";
  setTimeout(()=> exMsg.textContent="", 1000);

  // update open link
  if (ex.youtube) {
    exYoutubeOpen.href = ex.youtube;
    exYoutubeOpen.style.display = "inline-block";
  } else {
    exYoutubeOpen.style.display = "none";
  }

  // reflect YouTube status back on Today
  renderToday();
};

exDone.addEventListener("change", () => {
  const item = ACTIVE_DAY.plan.find(p => p.exerciseId === ACTIVE_EXERCISE_ID);
  if (item) {
    item.done = exDone.checked;
    markUpdated(STATE, ACTIVE_DAY);
    renderToday();
  }
});

btnAddSet.onclick = () => {
  const w = Number(setWeight.value);
  const r = Number(setReps.value);

  if (!Number.isFinite(w) || w < 0) {
    setsMsg.textContent = "Enter valid weight.";
    setTimeout(()=> setsMsg.textContent="", 1200);
    return;
  }
  if (!Number.isFinite(r) || r <= 0) {
    setsMsg.textContent = "Enter valid reps.";
    setTimeout(()=> setsMsg.textContent="", 1200);
    return;
  }

  const exId = ACTIVE_EXERCISE_ID;
  if (!ACTIVE_DAY.setsByExercise[exId]) ACTIVE_DAY.setsByExercise[exId] = [];
  ACTIVE_DAY.setsByExercise[exId].push({ w, r });

  setWeight.value = "";
  setReps.value = "";
  setsMsg.textContent = "Set added ✅";
  setTimeout(()=> setsMsg.textContent="", 900);

  markUpdated(STATE, ACTIVE_DAY);
  renderExercise();
  renderToday();
};

setsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.getAttribute("data-action") !== "del-set") return;
  const idx = Number(btn.getAttribute("data-idx"));
  const exId = ACTIVE_EXERCISE_ID;
  const arr = ACTIVE_DAY.setsByExercise[exId] || [];
  if (idx >= 0 && idx < arr.length) {
    arr.splice(idx, 1);
    ACTIVE_DAY.setsByExercise[exId] = arr;
    markUpdated(STATE, ACTIVE_DAY);
    renderExercise();
    renderToday();
  }
});

btnClearSets.onclick = () => {
  const exId = ACTIVE_EXERCISE_ID;
  ACTIVE_DAY.setsByExercise[exId] = [];
  markUpdated(STATE, ACTIVE_DAY);
  renderExercise();
  renderToday();
  setsMsg.textContent = "Cleared.";
  setTimeout(()=> setsMsg.textContent="", 900);
};

// Header buttons
btnGoToday.onclick = goToday;

// -------- Boot --------
renderToday();
goToday();
