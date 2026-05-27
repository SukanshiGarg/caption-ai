const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 4173);
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const PUBLIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/styles.css", "styles.css"],
  ["/app.js", "app.js"],
]);

const sessions = new Map();

const defaultDb = {
  users: [],
  practices: [],
  notes: [],
  captions: [],
  postizCredentials: [],
  postizAccounts: [],
};

function id(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

async function readDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return { ...defaultDb, ...JSON.parse(raw) };
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    await writeDb(defaultDb);
    return structuredClone(defaultDb);
  }
}

async function writeDb(db) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(JSON.stringify(body));
}

function sendError(res, status, message) {
  send(res, status, { error: message });
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error("Invalid JSON body");
    error.status = 400;
    throw error;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  return hashPassword(password, salt).split(":")[1] === hash;
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { userId, createdAt: new Date().toISOString() });
  return token;
}

function getToken(req) {
  const auth = req.headers.authorization || "";
  return auth.startsWith("Bearer ") ? auth.slice(7) : "";
}

function requireUser(req, db) {
  const session = sessions.get(getToken(req));
  if (!session) return null;
  return db.users.find((user) => user.id === session.userId) || null;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function getPracticeForUser(db, userId) {
  let practice = db.practices.find((item) => item.userId === userId);
  if (!practice) {
    practice = {
      id: id("practice"),
      userId,
      practiceName: "",
      specialty: "",
      location: "",
      tone: "",
      topics: "",
      voiceSample: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.practices.push(practice);
  }
  return practice;
}

async function routeApi(req, res, pathname) {
  const db = await readDb();
  const body = ["POST", "PUT", "PATCH"].includes(req.method) ? await readBody(req) : {};

  if (req.method === "POST" && pathname === "/api/auth/signup") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || password.length < 8) {
      return sendError(res, 400, "Email and an 8+ character password are required");
    }
    if (db.users.some((user) => user.email === email)) {
      return sendError(res, 409, "Email is already registered");
    }
    const user = {
      id: id("user"),
      email,
      passwordHash: hashPassword(password),
      subscriptionTier: "free",
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    getPracticeForUser(db, user.id);
    await writeDb(db);
    const token = createSession(user.id);
    return send(res, 201, { token, user: publicUser(user) });
  }

  if (req.method === "POST" && pathname === "/api/auth/login") {
    const email = String(body.email || "").trim().toLowerCase();
    const user = db.users.find((item) => item.email === email);
    if (!user || !verifyPassword(String(body.password || ""), user.passwordHash)) {
      return sendError(res, 401, "Invalid email or password");
    }
    const token = createSession(user.id);
    return send(res, 200, { token, user: publicUser(user) });
  }

  const user = requireUser(req, db);
  if (!user) return sendError(res, 401, "Authentication required");
  const practice = getPracticeForUser(db, user.id);

  if (req.method === "GET" && pathname === "/api/me") {
    await writeDb(db);
    return send(res, 200, { user: publicUser(user), practice });
  }

  if (req.method === "GET" && pathname === "/api/practice") {
    await writeDb(db);
    return send(res, 200, { practice });
  }

  if (req.method === "PUT" && pathname === "/api/practice") {
    Object.assign(practice, {
      practiceName: String(body.practiceName || "").trim(),
      specialty: String(body.specialty || "").trim(),
      location: String(body.location || "").trim(),
      tone: String(body.tone || "").trim(),
      topics: String(body.topics || "").trim(),
      voiceSample: String(body.voiceSample || "").trim(),
      updatedAt: new Date().toISOString(),
    });
    await writeDb(db);
    return send(res, 200, { practice });
  }

  if (req.method === "GET" && pathname === "/api/notes") {
    const notes = db.notes
      .filter((note) => note.practiceId === practice.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return send(res, 200, { notes });
  }

  if (req.method === "POST" && pathname === "/api/notes") {
    const content = String(body.content || "").trim();
    if (!content) return sendError(res, 400, "Note content is required");
    const note = {
      id: id("note"),
      practiceId: practice.id,
      content,
      createdAt: new Date().toISOString(),
    };
    db.notes.push(note);
    await writeDb(db);
    return send(res, 201, { note });
  }

  const noteDelete = pathname.match(/^\/api\/notes\/([^/]+)$/);
  if (req.method === "DELETE" && noteDelete) {
    const before = db.notes.length;
    db.notes = db.notes.filter(
      (note) => !(note.id === noteDelete[1] && note.practiceId === practice.id),
    );
    if (before === db.notes.length) return sendError(res, 404, "Note not found");
    await writeDb(db);
    return send(res, 200, { ok: true });
  }

  if (req.method === "GET" && pathname === "/api/captions") {
    const captions = db.captions
      .filter((caption) => caption.practiceId === practice.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return send(res, 200, { captions });
  }

  if (req.method === "POST" && pathname === "/api/captions/generate") {
    const count = Math.min(10, Math.max(1, Number(body.count || 1)));
    const notes = db.notes
      .filter((note) => note.practiceId === practice.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 12);
    const generated = await generateCaptions({
      practice,
      notes,
      topic: String(body.topic || "").trim(),
      count,
    });
    const captions = generated.map((content) => ({
      id: id("caption"),
      practiceId: practice.id,
      content,
      status: "draft",
      topic: String(body.topic || "").trim(),
      noteIds: notes.map((note) => note.id),
      createdAt: new Date().toISOString(),
    }));
    db.captions.push(...captions);
    await writeDb(db);
    return send(res, 201, { captions });
  }

  const captionDelete = pathname.match(/^\/api\/captions\/([^/]+)$/);
  if (req.method === "DELETE" && captionDelete) {
    const before = db.captions.length;
    db.captions = db.captions.filter(
      (caption) => !(caption.id === captionDelete[1] && caption.practiceId === practice.id),
    );
    if (before === db.captions.length) return sendError(res, 404, "Caption not found");
    await writeDb(db);
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/postiz/connect") {
    const apiKey = String(body.apiKey || "").trim();
    if (!apiKey) return sendError(res, 400, "Postiz API key is required");
    db.postizCredentials = db.postizCredentials.filter((item) => item.practiceId !== practice.id);
    db.postizCredentials.push({
      id: id("postiz_cred"),
      practiceId: practice.id,
      apiKey,
      createdAt: new Date().toISOString(),
    });
    await writeDb(db);
    return send(res, 200, { connected: true });
  }

  if (req.method === "GET" && pathname === "/api/postiz/accounts") {
    const accounts = await getPostizAccounts(db, practice.id);
    db.postizAccounts = db.postizAccounts.filter((item) => item.practiceId !== practice.id);
    db.postizAccounts.push(
      ...accounts.map((account) => ({ ...account, practiceId: practice.id })),
    );
    await writeDb(db);
    return send(res, 200, { accounts });
  }

  const scheduleMatch = pathname.match(/^\/api\/captions\/([^/]+)\/schedule$/);
  if (req.method === "POST" && scheduleMatch) {
    const caption = db.captions.find(
      (item) => item.id === scheduleMatch[1] && item.practiceId === practice.id,
    );
    if (!caption) return sendError(res, 404, "Caption not found");

    const scheduledAt = String(body.scheduledAt || "");
    const accountId = String(body.accountId || "");
    if (!scheduledAt || !accountId) {
      return sendError(res, 400, "scheduledAt and accountId are required");
    }

    const postizPostId = await schedulePostizPost(db, practice.id, {
      content: caption.content,
      scheduledAt,
      accountId,
    });

    Object.assign(caption, {
      status: "scheduled",
      scheduledAt,
      scheduledAccount: accountId,
      postizPostId,
      updatedAt: new Date().toISOString(),
    });
    await writeDb(db);
    return send(res, 200, { caption });
  }

  return sendError(res, 404, "API route not found");
}

async function generateCaptions({ practice, notes, topic, count }) {
  if (process.env.OPENAI_API_KEY) {
    try {
      return await generateWithOpenAI({ practice, notes, topic, count });
    } catch (error) {
      console.warn(`OpenAI generation failed, using local fallback: ${error.message}`);
    }
  }
  return generateLocalCaptions({ practice, notes, topic, count });
}

async function generateWithOpenAI({ practice, notes, topic, count }) {
  const prompt = [
    "You write Instagram and Facebook captions for medical and dental practices.",
    "Sound like the doctor, not like a generic AI assistant.",
    "Use the practice profile, voice sample, and knowledge-bank notes as context.",
    "Do not invent medical claims, guarantees, prices, or patient details.",
    "Return only valid JSON: {\"captions\":[\"...\"]}.",
    "",
    `Requested count: ${count}`,
    `Requested topic: ${topic || "Use the best recent note"}`,
    `Practice: ${JSON.stringify(practice)}`,
    `Recent notes: ${JSON.stringify(notes.map((note) => note.content))}`,
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o",
      temperature: 0.8,
      messages: [
        {
          role: "system",
          content:
            "You are CaptionAI, a careful social caption writer for healthcare practices.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI HTTP ${response.status}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed.captions)) throw new Error("OpenAI response missing captions");
  return parsed.captions.slice(0, count).map(String);
}

function generateLocalCaptions({ practice, notes, topic, count }) {
  const topics = splitList(practice.topics);
  const topicText = topic || topics[0] || "a helpful patient tip";
  const noteFragments = notes.length ? notes.map((note) => summarizeNote(note.content)) : [topicText];

  return Array.from({ length: count }, (_, index) => {
    const hook = buildHook(practice, topicText, index);
    const note = noteFragments[index % noteFragments.length];
    const voiceLine = buildVoiceLine(practice, index);
    const close = buildClose(practice, index);
    const tags = buildHashtags(practice, topicText);
    return `${hook}\n\n${note}\n\n${voiceLine}\n\n${close}\n\n${tags}`;
  });
}

async function getPostizAccounts(db, practiceId) {
  const credential = db.postizCredentials.find((item) => item.practiceId === practiceId);
  if (!credential || !process.env.POSTIZ_BASE_URL) {
    return [
      { id: "instagram-main", platform: "Instagram", handle: "@yourpractice" },
      { id: "facebook-main", platform: "Facebook", handle: "Your Practice" },
    ];
  }

  const response = await fetch(`${process.env.POSTIZ_BASE_URL.replace(/\/$/, "")}/accounts`, {
    headers: { Authorization: `Bearer ${credential.apiKey}` },
  });
  if (!response.ok) throw new Error(`Postiz accounts HTTP ${response.status}`);
  const data = await response.json();
  return (data.accounts || data || []).map((account) => ({
    id: String(account.id),
    platform: account.platform || account.provider || "Social",
    handle: account.handle || account.name || account.username || "Connected account",
  }));
}

async function schedulePostizPost(db, practiceId, post) {
  const credential = db.postizCredentials.find((item) => item.practiceId === practiceId);
  if (!credential || !process.env.POSTIZ_BASE_URL) return `postiz_demo_${crypto.randomUUID()}`;

  const response = await fetch(`${process.env.POSTIZ_BASE_URL.replace(/\/$/, "")}/posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credential.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content: post.content,
      scheduledAt: post.scheduledAt,
      accountId: post.accountId,
    }),
  });
  if (!response.ok) throw new Error(`Postiz schedule HTTP ${response.status}`);
  const data = await response.json();
  return String(data.id || data.postId || data.post?.id || `postiz_${crypto.randomUUID()}`);
}

function buildHook(profile, topic, index) {
  const practice = profile.practiceName || "our practice";
  return [
    `${topic} has been coming up a lot at ${practice}.`,
    `A quick note from ${practice} about ${topic}.`,
    `Patients have been asking us about ${topic}, so here is the honest version.`,
    `Before you book anything for ${topic}, here is what we would want you to know.`,
  ][index % 4];
}

function buildVoiceLine(profile, index) {
  const tone = String(profile.tone || "").toLowerCase();
  const plainspoken = /simple|honest|clear|calm|confident|comfortable/i.test(profile.voiceSample || "");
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
  return (plainspoken ? friendly : [...friendly, ...professional])[index % friendly.length];
}

function buildClose(profile, index) {
  const location = profile.location ? ` in ${profile.location}` : "";
  return [
    `Have a question? Send it our way and we will help you sort out the next step${location}.`,
    "Small questions are welcome here. That is usually where the best care starts.",
    "If this sounds like something you have wondered about, bring it up at your next visit.",
    "We are always happy to talk through timing, comfort, and what makes sense for your smile.",
  ][index % 4];
}

function buildHashtags(profile, topic) {
  const locationTag = profile.location ? `#${profile.location.replace(/[^a-z0-9]/gi, "")}` : "";
  const specialtyTag = profile.specialty ? `#${profile.specialty.replace(/[^a-z0-9]/gi, "")}` : "";
  const topicTag = `#${topic.split(" ")[0].replace(/[^a-z0-9]/gi, "")}`;
  return [specialtyTag, locationTag, topicTag, "#PatientCare"].filter(Boolean).join(" ");
}

function splitList(value = "") {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function summarizeNote(content) {
  const clean = content.replace(/\s+/g, " ").trim();
  return clean.length <= 230 ? clean : `${clean.slice(0, 227).trim()}...`;
}

async function serveStatic(req, res, pathname) {
  const filename = PUBLIC_FILES.get(pathname);
  if (!filename) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    return res.end("Not found");
  }
  const filePath = path.join(__dirname, filename);
  const ext = path.extname(filename);
  const contentType =
    ext === ".html" ? "text/html" : ext === ".css" ? "text/css" : "application/javascript";
  const file = await fs.readFile(filePath);
  res.writeHead(200, { "Content-Type": `${contentType}; charset=utf-8` });
  res.end(file);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith("/api/")) {
      return await routeApi(req, res, url.pathname);
    }
    return await serveStatic(req, res, url.pathname);
  } catch (error) {
    console.error(error);
    sendError(res, error.status || 500, error.message || "Server error");
  }
});

server.listen(PORT, () => {
  console.log(`CaptionAI running at http://localhost:${PORT}`);
});
