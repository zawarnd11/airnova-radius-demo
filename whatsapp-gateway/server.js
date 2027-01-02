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

let _baileysMod = null;
async function getBaileys() {
  if (!_baileysMod) {
    _baileysMod = await import("@whiskeysockets/baileys");
  }
  return _baileysMod;
}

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

function formatPkDigits(phone) {
  let digits = String(phone || "").replace(/\D+/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("920") && digits.length === 13) digits = "92" + digits.slice(3);
  if (digits.startsWith("0") && digits.length === 11) digits = "92" + digits.slice(1);
  if (digits.length === 10 && digits.startsWith("3")) digits = "92" + digits;
  return digits;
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
    const baileys = await getBaileys();
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers } = baileys;
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest && latest.version ? latest.version : undefined;
    } catch (_) {
      version = undefined;
    }
    const sockOpts = {
      auth: state,
      logger: pino({ level: "silent" }),
      browser: (Browsers && typeof Browsers.ubuntu === "function") ? Browsers.ubuntu("Chrome") : ["Ubuntu", "Chrome", "120.0.0"],
      syncFullHistory: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 25000
    };
    if (version) sockOpts.version = version;
    const sock = makeWASocket(sockOpts);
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
        entry.phone = sock.user && sock.user.id ? sock.user.id.split(":")[0].split("@")[0] : null;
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
          console.log(`[WA:${id}] Connection closed (code ${code}), reconnecting in 3s...`);
          sessions.delete(id);
          setTimeout(() => startSession(id), 3000);
        }
      }
    });
  } catch (err) {
    console.error(`[WA:${id}] startSession error:`, err && err.message ? err.message : err);
    entry.status = "error";
    entry.lastError = err && err.message ? err.message : String(err);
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
  // Wait briefly (up to 4.5s) for QR or open state so first response already has QR
  const started = Date.now();
  while (entry.status === "connecting" && Date.now() - started < 4500) {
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
  let entry = sessions.get(id);
  // If requested session is momentarily reconnecting, wait up to 5 seconds
  if (entry && entry.status === "connecting") {
    const t0 = Date.now();
    while (entry.status === "connecting" && Date.now() - t0 < 5000) {
      await new Promise(r => setTimeout(r, 250));
    }
  }
  // Fallback: if requested session is not connected, use any connected session
  if (!entry || entry.status !== "connected" || !entry.sock) {
    const fallback = Array.from(sessions.values()).find(s => s.status === "connected" && s.sock);
    if (fallback) {
      entry = fallback;
    }
  }
  if (!entry || entry.status !== "connected" || !entry.sock) {
    return res.status(409).json({ ok: false, error: `WhatsApp session '${id}' connected nahi hai — pehle QR Code scan karein.` });
  }
  const digits = formatPkDigits(phone);
  if (!digits || digits.length < 10) {
    return res.status(400).json({ ok: false, error: `Invalid mobile number: ${phone}` });
  }
  let targetJid = `${digits}@s.whatsapp.net`;
  // Try optional onWhatsApp JID resolution without letting lookup failures abort sendMessage
  if (!(entry.phone && digits === entry.phone) && typeof entry.sock.onWhatsApp === "function") {
    try {
      const check = await entry.sock.onWhatsApp(`+${digits}`);
      if (Array.isArray(check) && check.length > 0) {
        if (check[0].exists === false) {
          return res.status(400).json({ ok: false, error: `Number +${digits} WhatsApp par registered nahi hai.` });
        }
        if (check[0].jid) targetJid = check[0].jid;
      }
    } catch (lookupErr) {
      console.warn(`[WA:${entry.sessionId}] onWhatsApp lookup skipped for ${digits}:`, lookupErr && lookupErr.message ? lookupErr.message : lookupErr);
    }
  }
  try {
    const sentMsg = await entry.sock.sendMessage(targetJid, { text: message });
    const msgId = sentMsg && sentMsg.key ? sentMsg.key.id : null;
    console.log(`[WA:${entry.sessionId}] Sent message to ${targetJid} (id=${msgId || "-"})`);
    return res.json({ ok: true, sessionId: entry.sessionId, to: targetJid, messageId: msgId, sent: true });
  } catch (err) {
    console.error(`[WA:${entry.sessionId}] Send failed to ${targetJid}:`, err && err.message ? err.message : err);
    return res.status(500).json({ ok: false, error: (err && err.message) ? err.message : "WhatsApp send failed" });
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
