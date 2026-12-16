import { BrowserAgentRuntime, inspectAndLoadPeerSite, validateNetworkBundle } from "./runtime/aii-browser-runtime.js";

const chatBox = document.getElementById("chatBox");
const promptInput = document.getElementById("promptInput");
const sendBtn = document.getElementById("sendBtn");
const traceOut = document.getElementById("traceOut");
const manifestSummary = document.getElementById("manifestSummary");
const specPill = document.getElementById("specPill");
const modePill = document.getElementById("modePill");
const providerPreset = document.getElementById("providerPreset");
const baseUrlInput = document.getElementById("baseUrlInput");
const modelInput = document.getElementById("modelInput");
const apiKeyInput = document.getElementById("apiKeyInput");
const useMcpToggle = document.getElementById("useMcpToggle");
const peerUrlInput = document.getElementById("peerUrlInput");
const loadPeerBtn = document.getElementById("loadPeerBtn");
const peerOut = document.getElementById("peerOut");

const PRESETS = {
  zero: { baseUrl: "https://openrouter.ai/api/v1", model: "openrouter/free" },
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", model: "openrouter/free" },
  otari: { baseUrl: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash" },
  groq: { baseUrl: "https://api.groq.com/openai/v1", model: "qwen/qwen3.8-27b" },
};

providerPreset.addEventListener("change", () => {
  const p = PRESETS[providerPreset.value] || PRESETS.zero;
  baseUrlInput.value = p.baseUrl;
  modelInput.value = p.model;
  modePill.textContent = apiKeyInput.value.trim() && providerPreset.value !== "zero" ? `Mode: BYOK (${p.model})` : "Mode: Zero-Key Browser";
});
apiKeyInput.addEventListener("input", () => {
  modePill.textContent = apiKeyInput.value.trim() ? `Mode: BYOK (${modelInput.value})` : "Mode: Zero-Key Browser";
});

function askConsentInModal(title, detailsObj) {
  const modal = document.getElementById("consentModal");
  document.getElementById("consentDesc").textContent = title;
  document.getElementById("consentPayload").textContent = JSON.stringify(detailsObj, null, 2);
  modal.classList.add("open");
  return new Promise((resolve) => {
    const cleanup = (val) => {
      modal.classList.remove("open");
      document.getElementById("consentAllowBtn").onclick = null;
      document.getElementById("consentDenyBtn").onclick = null;
      resolve(val);
    };
    document.getElementById("consentAllowBtn").onclick = () => cleanup(true);
    document.getElementById("consentDenyBtn").onclick = () => cleanup(false);
  });
}

function appendChat(role, text, meta = "") {
  const div = document.createElement("div");
  div.className = `msg ${role === "user" ? "user" : ""}`;
  div.textContent = meta ? `${text}\n\n[${meta}]` : text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

let runtime = null;
const traceLog = [];

async function boot() {
  const manifest = await (await fetch("./agent-manifest.json")).json();
  const network = await (await fetch(manifest.networks[0].hocon)).json();
  const check = validateNetworkBundle(manifest, network);
  specPill.textContent = check.valid ? "MVP 0.3 Spec: CONFORMING" : "MVP 0.3 Spec: INVALID";
  specPill.className = `pill ${check.valid ? "ok" : "bad"}`;

  runtime = new BrowserAgentRuntime({
    manifest,
    network,
    onTrace: (ev) => {
      traceLog.push({ ts: new Date().toISOString(), ...ev });
      traceOut.textContent = JSON.stringify(traceLog.slice(-12), null, 2);
    },
    onConfirmAction: async (req) =>
      askConsentInModal(
        `Allow cross-origin call '${req.name}' (${req.effect}) to ${req.destination}? Visitor BYOK keys remain isolated.`,
        req
      ),
  });

  manifestSummary.textContent = JSON.stringify(
    {
      brand: manifest.brand,
      front_man: manifest.networks[0].front_man,
      agents: network.tools.map((t) => t.name),
      registered_actions: runtime.actions.list().map((a) => ({ name: a.name, effect: a.effect })),
      peer_policy: manifest.peer_policy,
      mcp_facade: manifest.agent_mcp,
      validation: check,
    },
    null,
    2
  );

  const sq = document.getElementById("sampleQueries");
  for (const q of manifest.networks[0].sample_queries || []) {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.textContent = q.length > 68 ? `${q.slice(0, 68)}…` : q;
    btn.onclick = () => {
      promptInput.value = q;
      submitPrompt();
    };
    sq.appendChild(btn);
  }
}

async function submitPrompt() {
  const text = promptInput.value.trim();
  if (!text || !runtime) return;
  promptInput.value = "";
  appendChat("user", text);
  sendBtn.disabled = true;
  try {
    const keyVal = providerPreset.value === "zero" ? "" : apiKeyInput.value.trim();
    const res = await runtime.runTurn({
      prompt: text,
      useMcp: useMcpToggle.checked,
      byokConfig: keyVal ? { baseUrl: baseUrlInput.value, model: modelInput.value, apiKey: keyVal } : null,
    });
    appendChat("agent", res.answer, `mode=${res.mode} | verify_ok=${res.verification?.ok} (${res.verification?.reason})`);
  } catch (err) {
    appendChat("agent", `Error: ${err.message || err}`);
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", submitPrompt);
promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitPrompt();
});

loadPeerBtn.addEventListener("click", async () => {
  peerOut.style.display = "block";
  peerOut.textContent = "Fetching peer agent-manifest.json…";
  try {
    const loaded = await inspectAndLoadPeerSite(peerUrlInput.value, async (info) =>
      askConsentInModal(`Load peer agent network '${info.brand}' from ${info.manifestUrl}?`, info)
    );
    peerOut.textContent = JSON.stringify(loaded, null, 2);
  } catch (err) {
    peerOut.textContent = `Peer Error: ${err.message || err}`;
  }
});

boot();
