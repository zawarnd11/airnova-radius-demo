const DEFAULTS = {
  radiusUrl: "http://127.0.0.1:8080",
  secret: "airnova-panel-sync-2026",
  autoSync: true
};

document.addEventListener("DOMContentLoaded", async () => {
  const cfg = Object.assign({}, DEFAULTS, await chrome.storage.sync.get(DEFAULTS));
  document.getElementById("radiusUrl").value = cfg.radiusUrl;
  document.getElementById("secret").value = cfg.secret;
  document.getElementById("autoSync").checked = !!cfg.autoSync;

  document.getElementById("saveBtn").addEventListener("click", async () => {
    const next = {
      radiusUrl: document.getElementById("radiusUrl").value.trim() || DEFAULTS.radiusUrl,
      secret: document.getElementById("secret").value.trim() || DEFAULTS.secret,
      autoSync: document.getElementById("autoSync").checked
    };
    await chrome.storage.sync.set(next);
    document.getElementById("msg").textContent = "✓ Settings saved!";
    setTimeout(() => { document.getElementById("msg").textContent = ""; }, 2000);
  });
});
