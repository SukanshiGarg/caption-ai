const STORAGE_KEY = "captionai.mvp.v1";
const TOKEN_KEY = "captionai.authToken";

const sampleState = {
  profile: {
    practiceName: "Brightline Dental Studio",
    specialty: "Dentistry",
    location: "Austin, TX",
    tone: "Friendly",
    topics: "whitening, Invisalign, patient tips, smile makeovers, prevention",
    voiceSample:
      "We like to keep dental care simple and honest. Most patients do not need a lecture; they need a clear plan, a calm team, and a little encouragement. We always explain the why behind treatment so you can make confident decisions about your smile.",
  },
  notes: [
    {
      id: crypto.randomUUID(),
      content:
        "June whitening promo starts next week. Good for patients with weddings, graduations, and summer photos. Mention that we check sensitivity history first.",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      content:
        "Patient asked if Invisalign can work for a front tooth gap before engagement photos. We talked about timing, trays, and keeping expectations realistic.",
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ],
  captions: [],
  settings: {
    postizKey: "",
    defaultAccount: "instagram-brightline",
    accounts: [
      { id: "instagram-brightline", platform: "Instagram", handle: "@brightlinedental" },
      { id: "facebook-brightline", platform: "Facebook", handle: "Brightline Dental Studio" },
    ],
  },
};

let state = loadState();
let captionFilter = "all";
let authToken = localStorage.getItem(TOKEN_KEY) || "";
let currentUser = null;

const views = {
  dashboard: document.querySelector("#dashboard"),
  profile: document.querySelector("#profile"),
  knowledge: document.querySelector("#knowledge"),
  captions: document.querySelector("#captions"),
  settings: document.querySelector("#settings"),
};

const titles = {
  dashboard: "Dashboard",
  profile: "Practice profile",
  knowledge: "Knowledge bank",
  captions: "Caption library",
  settings: "Settings",
};

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return {
      profile: {
        practiceName: "",
        specialty: "",
        location: "",
        tone: "",
        topics: "",
        voiceSample: "",
      },
      notes: [],
      captions: [],
      settings: {
        postizKey: "",
        defaultAccount: "",
        accounts: [],
      },
    };
  }

  try {
    return JSON.parse(stored);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return loadState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
  return data;
}

async function syncFromApi() {
  const [{ user, practice }, notesData, captionsData] = await Promise.all([
    api("/api/me"),
    api("/api/notes"),
    api("/api/captions"),
  ]);
  currentUser = user;
  state.profile = normalizePractice(practice);
  state.notes = notesData.notes;
  state.captions = captionsData.captions;
  saveState();
  render();
}

function normalizePractice(practice) {
  return {
    practiceName: practice.practiceName || "",
    specialty: practice.specialty || "",
    location: practice.location || "",
    tone: practice.tone || "",
    topics: practice.topics || "",
    voiceSample: practice.voiceSample || "",
  };
}

function setAuthUi() {
  const locked = !authToken;
  document.body.classList.toggle("app-locked", locked);
  document.querySelector("#authStatus").textContent = currentUser ? currentUser.email : "Offline";
}

function setView(viewName) {
  Object.entries(views).forEach(([name, element]) => {
    element.classList.toggle("active", name === viewName);
  });
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
  document.querySelector("#viewTitle").textContent = titles[viewName];
}

function render() {
  setAuthUi();
  renderStats();
  renderProfile();
  renderSettings();
  renderNotes();
  renderCaptions();
}

function renderStats() {
  const draftCount = state.captions.filter((caption) => caption.status === "draft").length;
  const scheduledCount = state.captions.filter((caption) => caption.status === "scheduled").length;
  const score = calculateVoiceScore();

  document.querySelector("#draftCount").textContent = draftCount;
  document.querySelector("#scheduledCount").textContent = scheduledCount;
  document.querySelector("#noteCount").textContent = state.notes.length;
  document.querySelector("#toneStat").textContent = state.profile.tone || "Unset";
  document.querySelector("#contextBadge").textContent = `${state.notes.length} notes ready`;
  document.querySelector("#voiceScore").textContent = `${score}%`;
  document.querySelector("#voiceMeter").style.width = `${score}%`;
}

function calculateVoiceScore() {
  const profileFields = [
    state.profile.practiceName,
    state.profile.specialty,
    state.profile.location,
    state.profile.tone,
    state.profile.topics,
  ].filter(Boolean).length;
  const sampleScore = Math.min(45, Math.floor((state.profile.voiceSample.length / 700) * 45));
  const noteScore = Math.min(30, state.notes.length * 10);
  return Math.min(100, profileFields * 5 + sampleScore + noteScore);
}

function renderProfile() {
  document.querySelector("#practiceName").value = state.profile.practiceName;
  document.querySelector("#specialty").value = state.profile.specialty;
  document.querySelector("#location").value = state.profile.location;
  document.querySelector("#tone").value = state.profile.tone;
  document.querySelector("#topics").value = state.profile.topics;
  document.querySelector("#voiceSample").value = state.profile.voiceSample;
}

function renderSettings() {
  document.querySelector("#postizKey").value = state.settings.postizKey;
  const accountSelects = [
    document.querySelector("#defaultAccount"),
    ...document.querySelectorAll(".schedule-account"),
  ];

  accountSelects.forEach((select) => {
    const selected = select.value || state.settings.defaultAccount;
    select.innerHTML = "";
    if (!state.settings.accounts.length) {
      select.append(new Option("No accounts connected", ""));
    } else {
      state.settings.accounts.forEach((account) => {
        select.append(new Option(`${account.platform} · ${account.handle}`, account.id));
      });
    }
    select.value = selected;
  });

  document.querySelector("#postizStatus").textContent =
    state.settings.postizKey || state.settings.accounts.length ? "Connected" : "Disconnected";
}

function renderNotes() {
  const feed = document.querySelector("#noteFeed");
  feed.innerHTML = "";
  [...state.notes]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach((note) => {
      const card = document.createElement("article");
      card.className = "note-card";
      card.innerHTML = `
        <div class="note-meta">
          <span>${formatDate(note.createdAt)}</span>
          <button class="text-button" type="button" data-delete-note="${note.id}">Delete</button>
        </div>
        <p class="note-content"></p>
      `;
      card.querySelector(".note-content").textContent = note.content;
      feed.append(card);
    });
}

function renderCaptions() {
  const library = document.querySelector("#captionLibrary");
  const latest = document.querySelector("#latestCaptions");
  library.innerHTML = "";
  latest.innerHTML = "";

  const filtered = state.captions
    .filter((caption) => captionFilter === "all" || caption.status === captionFilter)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  filtered.forEach((caption) => library.append(createCaptionCard(caption)));
  state.captions
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3)
    .forEach((caption) => latest.append(createCaptionCard(caption, true)));

  renderSettings();
}

function createCaptionCard(caption, compact = false) {
  const template = document.querySelector("#captionTemplate");
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.captionId = caption.id;
  card.querySelector(".status-pill").textContent = caption.status;
  card.querySelector("time").textContent =
    caption.status === "scheduled" && caption.scheduledAt
      ? `Scheduled ${formatDate(caption.scheduledAt)}`
      : formatDate(caption.createdAt);
  card.querySelector(".caption-content").textContent = caption.content;
  if (compact) {
    card.querySelector(".schedule-caption").remove();
  }

  const scheduleDate = card.querySelector(".schedule-date");
  const scheduleTime = card.querySelector(".schedule-time");
  const now = new Date(Date.now() + 3600000);
  scheduleDate.value = now.toISOString().slice(0, 10);
  scheduleTime.value = now.toTimeString().slice(0, 5);
  return card;
}

function generateCaptions(topic, count) {
  const profile = state.profile;
  const notes = state.notes
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);
  const topics = splitList(profile.topics);
  const topicText = topic || topics[0] || "a helpful patient tip";
  const noteFragments = notes.length ? notes.map((note) => summarizeNote(note.content)) : [topicText];

  return Array.from({ length: count }, (_, index) => {
    const note = noteFragments[index % noteFragments.length];
    const hook = buildHook(profile, topicText, index);
    const voiceLine = buildVoiceLine(profile, index);
    const close = buildClose(profile, index);
    const tags = buildHashtags(profile, topicText);

    return {
      id: crypto.randomUUID(),
      status: "draft",
      content: `${hook}\n\n${note}\n\n${voiceLine}\n\n${close}\n\n${tags}`,
      topic: topicText,
      noteIds: notes.map((noteItem) => noteItem.id),
      createdAt: new Date().toISOString(),
    };
  });
}

function buildVoiceLine(profile, index) {
  const tone = profile.tone.toLowerCase();
  const hasPlainspokenSample = /simple|honest|clear|calm|confident|comfortable/i.test(
    profile.voiceSample,
  );
  const friendly = [
    "No pressure, no lecture, just a clear next step when you are ready.",
    "We want you to feel informed before you make any decision about your care.",
  ];
  const professional = [
    "Every recommendation starts with comfort, timing, and what is clinically appropriate for you.",
    "A thoughtful plan begins with the right exam, the right expectations, and a conversation you can trust.",
  ];
  const fun = [
    "The goal is a healthier smile and a visit that feels a little easier than expected.",
    "Small smile upgrades can make a big difference when the plan fits real life.",
  ];

  if (tone === "professional") return professional[index % professional.length];
  if (tone === "fun") return fun[index % fun.length];
  return (hasPlainspokenSample ? friendly : [...friendly, ...professional])[index % friendly.length];
}

function buildHook(profile, topic, index) {
  const practice = profile.practiceName || "our practice";
  const hooks = [
    `${topic} has been coming up a lot at ${practice}.`,
    `A quick note from ${practice} about ${topic}.`,
    `Patients have been asking us about ${topic}, so here is the honest version.`,
    `Before you book anything for ${topic}, here is what we would want you to know.`,
  ];
  return hooks[index % hooks.length];
}

function buildClose(profile, index) {
  const location = profile.location ? ` in ${profile.location}` : "";
  const closes = [
    `Have a question? Send it our way and we will help you sort out the next step${location}.`,
    `Small questions are welcome here. That is usually where the best care starts.`,
    `If this sounds like something you have wondered about, bring it up at your next visit.`,
    `We are always happy to talk through timing, comfort, and what makes sense for your smile.`,
  ];
  return closes[index % closes.length];
}

function buildHashtags(profile, topic) {
  const locationTag = profile.location ? `#${profile.location.replace(/[^a-z0-9]/gi, "")}` : "";
  const specialtyTag = profile.specialty ? `#${profile.specialty.replace(/[^a-z0-9]/gi, "")}` : "";
  const topicTag = `#${topic.split(" ")[0].replace(/[^a-z0-9]/gi, "")}`;
  return [specialtyTag, locationTag, topicTag, "#PatientCare"].filter(Boolean).join(" ");
}

function summarizeNote(content) {
  const clean = content.replace(/\s+/g, " ").trim();
  if (clean.length <= 230) return clean;
  return `${clean.slice(0, 227).trim()}...`;
}

function splitList(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function flash(selector, message) {
  const element = document.querySelector(selector);
  element.textContent = message;
  setTimeout(() => {
    element.textContent = "";
  }, 2200);
}

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

document.querySelectorAll("[data-jump]").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.jump));
});

document.querySelector("#authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  await authenticate("login");
});

document.querySelector("#signupButton").addEventListener("click", async () => {
  await authenticate("signup");
});

document.querySelector("#logoutButton").addEventListener("click", () => {
  authToken = "";
  currentUser = null;
  localStorage.removeItem(TOKEN_KEY);
  render();
});

async function authenticate(mode) {
  const email = document.querySelector("#authEmail").value.trim();
  const password = document.querySelector("#authPassword").value;
  try {
    const data = await api(`/api/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    authToken = data.token;
    currentUser = data.user;
    localStorage.setItem(TOKEN_KEY, authToken);
    document.querySelector("#authMessage").textContent = mode === "signup" ? "Account created" : "Logged in";
    await syncFromApi();
  } catch (error) {
    document.querySelector("#authMessage").textContent = error.message;
  }
}

document.querySelector("#seedDemo").addEventListener("click", async () => {
  state = structuredClone(sampleState);
  if (authToken) {
    await api("/api/practice", {
      method: "PUT",
      body: JSON.stringify(state.profile),
    });
    for (const note of state.notes) {
      await api("/api/notes", {
        method: "POST",
        body: JSON.stringify({ content: note.content }),
      });
    }
    await syncFromApi();
    return;
  }
  saveState();
  render();
});

document.querySelector("#profileForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  state.profile = {
    practiceName: document.querySelector("#practiceName").value.trim(),
    specialty: document.querySelector("#specialty").value,
    location: document.querySelector("#location").value.trim(),
    tone: document.querySelector("#tone").value,
    topics: document.querySelector("#topics").value.trim(),
    voiceSample: document.querySelector("#voiceSample").value.trim(),
  };
  if (authToken) {
    await api("/api/practice", {
      method: "PUT",
      body: JSON.stringify(state.profile),
    });
  }
  saveState();
  render();
  flash("#profileSaved", "Saved");
});

async function addNoteFrom(selector) {
  const field = document.querySelector(selector);
  const content = field.value.trim();
  if (!content) return;
  if (authToken) {
    const { note } = await api("/api/notes", {
      method: "POST",
      body: JSON.stringify({ content }),
    });
    state.notes.unshift(note);
  } else {
    state.notes.unshift({
      id: crypto.randomUUID(),
      content,
      createdAt: new Date().toISOString(),
    });
  }
  field.value = "";
  saveState();
  render();
}

document.querySelector("#quickNoteForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  await addNoteFrom("#quickNote");
});

document.querySelector("#noteForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  await addNoteFrom("#noteContent");
});

document.querySelector("#generateForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const topic = document.querySelector("#generateTopic").value.trim();
  const count = Number(document.querySelector("#generateCount").value);
  if (authToken) {
    const { captions } = await api("/api/captions/generate", {
      method: "POST",
      body: JSON.stringify({ topic, count }),
    });
    state.captions = [...captions, ...state.captions];
  } else {
    state.captions = [...generateCaptions(topic, count), ...state.captions];
  }
  document.querySelector("#generateTopic").value = "";
  saveState();
  render();
  setView("captions");
});

document.querySelector("#noteFeed").addEventListener("click", async (event) => {
  const id = event.target.dataset.deleteNote;
  if (!id) return;
  if (authToken) {
    await api(`/api/notes/${id}`, { method: "DELETE" });
  }
  state.notes = state.notes.filter((note) => note.id !== id);
  saveState();
  render();
});

document.querySelector("#captionLibrary").addEventListener("click", handleCaptionClick);
document.querySelector("#latestCaptions").addEventListener("click", handleCaptionClick);
document.querySelector("#captionLibrary").addEventListener("submit", handleScheduleSubmit);
document.querySelector("#latestCaptions").addEventListener("submit", handleScheduleSubmit);

async function handleCaptionClick(event) {
  const card = event.target.closest(".caption-card");
  if (!card) return;
  const caption = state.captions.find((item) => item.id === card.dataset.captionId);
  if (!caption) return;

  if (event.target.classList.contains("copy-caption")) {
    navigator.clipboard?.writeText(caption.content);
    event.target.textContent = "Copied";
    setTimeout(() => {
      event.target.textContent = "Copy";
    }, 1200);
  }

  if (event.target.classList.contains("delete-caption")) {
    if (authToken) {
      await api(`/api/captions/${caption.id}`, { method: "DELETE" });
    }
    state.captions = state.captions.filter((item) => item.id !== caption.id);
    saveState();
    render();
  }

  if (event.target.classList.contains("schedule-caption")) {
    card.classList.toggle("scheduling");
  }
}

async function handleScheduleSubmit(event) {
  event.preventDefault();
  const card = event.target.closest(".caption-card");
  const caption = state.captions.find((item) => item.id === card.dataset.captionId);
  if (!caption) return;

  const date = card.querySelector(".schedule-date").value;
  const time = card.querySelector(".schedule-time").value;
  const account = card.querySelector(".schedule-account").value || state.settings.defaultAccount;
  const scheduledAt = new Date(`${date}T${time}`);

  if (authToken) {
    const data = await api(`/api/captions/${caption.id}/schedule`, {
      method: "POST",
      body: JSON.stringify({ scheduledAt: scheduledAt.toISOString(), accountId: account }),
    });
    Object.assign(caption, data.caption);
  } else {
    caption.status = "scheduled";
    caption.scheduledAt = scheduledAt.toISOString();
    caption.scheduledAccount = account;
    caption.postizPostId = `postiz_demo_${caption.id.slice(0, 8)}`;
  }

  saveState();
  render();
}

document.querySelector(".segmented").addEventListener("click", (event) => {
  if (!event.target.matches("button")) return;
  captionFilter = event.target.dataset.filter;
  document.querySelectorAll(".segmented button").forEach((button) => {
    button.classList.toggle("active", button === event.target);
  });
  renderCaptions();
});

document.querySelector("#settingsForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  state.settings.postizKey = document.querySelector("#postizKey").value.trim();
  state.settings.defaultAccount = document.querySelector("#defaultAccount").value;
  if (authToken && state.settings.postizKey) {
    await api("/api/postiz/connect", {
      method: "POST",
      body: JSON.stringify({ apiKey: state.settings.postizKey }),
    });
  }
  saveState();
  render();
  flash("#settingsSaved", "Saved");
});

document.querySelector("#fetchAccounts").addEventListener("click", async () => {
  if (authToken) {
    const { accounts } = await api("/api/postiz/accounts");
    state.settings.accounts = accounts;
  } else if (!state.settings.accounts.length) {
    state.settings.accounts = [
      { id: "instagram-main", platform: "Instagram", handle: "@yourpractice" },
      { id: "facebook-main", platform: "Facebook", handle: "Your Practice" },
    ];
  }
  state.settings.defaultAccount = state.settings.defaultAccount || state.settings.accounts[0].id;
  saveState();
  render();
  flash("#settingsSaved", "Accounts loaded");
});

syncFromApi().catch(() => {
  authToken = "";
  currentUser = null;
  localStorage.removeItem(TOKEN_KEY);
  render();
});
