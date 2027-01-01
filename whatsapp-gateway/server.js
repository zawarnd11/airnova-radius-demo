/**
 * AirNova ISP — Multi-Session WhatsApp QR Gateway for Ubuntu
 * Supports separate WhatsApp sessions for Super Admin, each Dealer, and each Sub-Dealer.
 * Persists sessions under ./sessions/<sessionId> so reboots do not require re-scanning.
 */
const fs = require("fs");
const path = require("path");
const express = require("express");
const QRCode = require("qrcode");
const pino = require("pino");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");

const PORT = Number(process.env.WA_PORT || 3099);
const HOST = process.env.WA_HOST || "127.0.0.1";
const SESSIONS_ROOT = process.env.WA_SESSIONS_DIR || path.join(__dirname, "sessions");
if (!fs.existsSync(SESSIONS_ROOT)) fs.mkdirSync(SESSIONS_ROOT, { recursive: true });

const app = express();
app.use(express.json({ limit: "2mb" }));

const sessions = new Map();

function cleanSessionId(raw) {
  return String(raw || "superadmin").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || "superadmin";
}

function formatPkJid(phone) {
  let digits = String(phone || "").replace(/\D+/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = "92" + digits.slice(1);
  if (digits.length === 10 && digits.startsWith("3")) digits = "92" + digits;
  return `${digits}@s.whatsapp.net`;
}

async function startSession(sessionId) {
  const id = cleanSessionId(sessionId);
  const existing = sessions.get(id);
  if (existing && (existing.status === "connected" || existing.status === "connecting" || existing.status === "qr")) {
    return existing;
  }

  const authDir = path.join(SESSIONS_ROOT, id);
  if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });

  const entry = {
    sessionId: id,
    status: "connecting",
    phone: null,
    qrDataUrl: null,
    lastError: null,
    updatedAt: new Date().toISOString(),
    sock: null
  };
  sessions.set(id, entry);

  try {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["AirNova ISP Portal", "Chrome", "1.0.0"]
    });
    entry.sock = sock;

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        entry.status = "qr";
        entry.qrDataUrl = await QRCode.toDataURL(qr, { width: 260, margin: 1 });
        entry.updatedAt = new Date().toISOString();
      }
      if (connection === "open") {
        entry.status = "connected";
        entry.qrDataUrl = null;
        entry.lastError = null;
        entry.phone = sock.user && sock.user.id ? sock.user.id.split(":")[0] : null;
        entry.updatedAt = new Date().toISOString();
        console.log(`[WA:${id}] Connected (${entry.phone || "linked"})`);
      }
      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = code === DisconnectReason.loggedOut;
        entry.status = "disconnected";
        entry.qrDataUrl = null;
        entry.updatedAt = new Date().toISOString();
        if (loggedOut) {
          console.log(`[WA:${id}] Logged out; clearing auth folder.`);
          try { fs.rmSync(authDir, { recursive: true, force: true }); } catch (_) {}
          sessions.delete(id);
        } else {
          console.log(`[WA:${id}] Connection closed (code ${code}), reconnecting in 5s...`);
          sessions.delete(id);
          setTimeout(() => startSession(id), 5000);
        }
      }
    });
  } catch (err) {
    entry.status = "error";
    entry.lastError = err.message;
    entry.updatedAt = new Date().toISOString();
  }
  return entry;
}

function publicStatus(entry, id) {
  if (!entry) return { ok: true, sessionId: id, status: "disconnected", phone: null, qrDataUrl: null };
  return {
    ok: true,
    sessionId: entry.sessionId,
    status: entry.status,
    phone: entry.phone,
    qrDataUrl: entry.qrDataUrl,
    lastError: entry.lastError,
    updatedAt: entry.updatedAt
  };
}

app.get("/health", (_req, res) => {
  const list = Array.from(sessions.values()).map(e => ({ sessionId: e.sessionId, status: e.status, phone: e.phone }));
  res.json({ ok: true, service: "airnova-whatsapp-gateway", sessions: list });
});

app.get("/status/:sessionId", (req, res) => {
  const id = cleanSessionId(req.params.sessionId);
  res.json(publicStatus(sessions.get(id), id));
});

app.post("/connect/:sessionId", async (req, res) => {
  const id = cleanSessionId(req.params.sessionId);
  const entry = await startSession(id);
  // Wait briefly (up to 3.5s) for QR or open state so first response already has QR
  const started = Date.now();
  while (entry.status === "connecting" && Date.now() - started < 3500) {
    await new Promise(r => setTimeout(r, 250));
  }
  res.json(publicStatus(entry, id));
});

app.post("/disconnect/:sessionId", async (req, res) => {
  const id = cleanSessionId(req.params.sessionId);
  const entry = sessions.get(id);
  if (entry && entry.sock) {
    try { await entry.sock.logout(); } catch (_) {}
  }
  sessions.delete(id);
  try { fs.rmSync(path.join(SESSIONS_ROOT, id), { recursive: true, force: true }); } catch (_) {}
  res.json({ ok: true, sessionId: id, status: "disconnected" });
});

app.post("/send", async (req, res) => {
  const id = cleanSessionId(req.body.sessionId || "superadmin");
  const phone = req.body.phone || req.body.to || req.body.number || "";
  const message = String(req.body.message || req.body.text || "").trim();
  if (!phone || !message) {
    return res.status(400).json({ ok: false, error: "phone and message are required" });
  }
  const entry = sessions.get(id);
  if (!entry || entry.status !== "connected" || !entry.sock) {
    return res.status(409).json({ ok: false, error: `WhatsApp session '${id}' is not connected. Scan QR first.` });
  }
  const jid = formatPkJid(phone);
  if (!jid) return res.status(400).json({ ok: false, error: "Invalid phone number" });
  try {
    await entry.sock.sendMessage(jid, { text: message });
    return res.json({ ok: true, sessionId: id, to: jid, sent: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Auto-restore saved sessions on startup (survives Ubuntu reboots!)
try {
  const saved = fs.readdirSync(SESSIONS_ROOT, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  saved.forEach(id => {
    console.log(`[WA] Restoring saved session: ${id}`);
    startSession(id);
  });
} catch (_) {}

app.listen(PORT, HOST, () => {
  console.log(`AirNova WhatsApp Gateway listening on http://${HOST}:${PORT}`);
});
