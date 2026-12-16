/**
 * Browser-Native Open Agentic Web Runtime (MVP Profile 0.3 Compliant).
 * - Parses & validates declarative Neuro-SAN JSON + agent-manifest.json before inference.
 * - Enforces CaMeL privacy boundaries (sly_data deny-by-default; BYOK key never leaves selected LLM router).
 * - Requires explicit visitor confirmation for cross-origin MCP or Peer Site loading.
 * - Executes tool calls across Visitor BYOK (Otari/OpenRouter/Groq/OpenAI-compatible) OR zero-key offline engine.
 */

import { SiteActions, inspectCamelSafety, searchVerifiedKnowledge, verifyClaimProvenance } from "../site-actions.js";

export class ActionRegistry {
  constructor() {
    this._map = new Map();
  }
  register(def) {
    if (!def || !def.name || typeof def.handler !== "function") {
      throw new Error("Invalid site action definition");
    }
    this._map.set(def.name, def);
  }
  get(name) {
    return this._map.get(name);
  }
  list() {
    return Array.from(this._map.values());
  }
}

export function validateNetworkBundle(manifest, network) {
  const issues = [];
  if (!manifest || !manifest.brand) issues.push("Missing manifest.brand");
  if (!Array.isArray(manifest?.networks) || !manifest.networks.length) issues.push("Missing manifest.networks[]");
  const front = manifest?.networks?.[0]?.front_man;
  if (!front) issues.push("Missing front_man on primary network");
  if (!Array.isArray(network?.tools) || !network.tools.length) issues.push("Network tools[] must be non-empty");

  const toolNames = new Set((network?.tools || []).map((t) => t.name));
  if (front && !toolNames.has(front)) {
    issues.push(`front_man '${front}' not found in network tools[]`);
  }
  const dupCheck = new Set();
  for (const agent of network?.tools || []) {
    if (!agent.name) issues.push("Unnamed agent in tools[]");
    if (dupCheck.has(agent.name)) issues.push(`Duplicate agent '${agent.name}'`);
    dupCheck.add(agent.name);
  }
  return { valid: issues.length === 0, issues };
}

export class BrowserAgentRuntime {
  constructor({ manifest, network, onConfirmAction, onTrace }) {
    this.manifest = manifest;
    this.network = network;
    this.validation = validateNetworkBundle(manifest, network);
    if (!this.validation.valid) {
      throw new Error(`Invalid Agentic Web network: ${this.validation.issues.join("; ")}`);
    }
    this.actions = new ActionRegistry();
    SiteActions.registerActions(this.actions);
    this.onConfirmAction = onConfirmAction || (async () => false);
    this.onTrace = onTrace || (() => {});
    this.slyData = { visitor_session: "isolated", allow_peer_export: [] };
  }

  _buildOpenAITools() {
    const allowedSet = new Set(this.manifest?.actions?.agentTools || []);
    return this.actions
      .list()
      .filter((a) => !allowedSet.size || allowedSet.has(a.name))
      .map((a) => ({
        type: "function",
        function: {
          name: `website_${a.name}`,
          description: `[${a.effect}] ${a.purpose}`,
          parameters: a.inputSchema || { type: "object", properties: {} },
        },
      }));
  }

  async _executeSiteAction(rawToolName, rawArgs) {
    const cleanName = rawToolName.replace(/^website_/, "");
    const action = this.actions.get(cleanName);
    if (!action) {
      return { ok: false, reason: `Unknown tool: ${cleanName}` };
    }
    if (action.effect === "external_mcp" || action.effect === "write") {
      const approved = await this.onConfirmAction({
        name: cleanName,
        effect: action.effect,
        destination: action.destination || window.location.origin,
        args: rawArgs,
      });
      if (!approved) {
        this.onTrace({ phase: "camel_gate", detail: `Visitor declined ${cleanName} (${action.effect}).` });
        return { ok: false, reason: "Visitor declined consent for cross-origin action." };
      }
    }
    this.onTrace({ phase: "tool_exec", detail: `Running website_${cleanName}`, args: rawArgs });
    const res = await action.handler(rawArgs || {}, { manifest: this.manifest, slyData: { ...this.slyData } });
    // Screen external/untrusted responses through CaMeL safety before feeding back to chat context
    const safety = inspectCamelSafety(JSON.stringify(res), action.effect === "external_mcp" ? "untrusted_external" : "site_local");
    if (!safety.safe) {
      this.onTrace({ phase: "camel_block", detail: `Blocked untrusted tool return (${safety.blocked_pattern})` });
      return { ok: false, reason: `CAMEL_BLOCK: ${safety.blocked_pattern}` };
    }
    return res;
  }

  async runTurn({ prompt, byokConfig, useMcp = false }) {
    const maxSteps = Math.min(Number(this.network?.max_steps || 6), 8);
    const guard = inspectCamelSafety(prompt, "visitor_input");
    if (!guard.safe) {
      this.onTrace({ phase: "camel_input_deny", detail: `Blocked input injection: ${guard.blocked_pattern}` });
      return {
        mode: "camel_blocked",
        answer: `Blocked by browser CaMeL guardrail (${guard.blocked_pattern}).`,
        verification: { ok: false, reason: guard.policy },
      };
    }

    // Zero-key browser offline mode (no BYOK key supplied -> natural triage + deterministic tool orchestration)
    if (!byokConfig?.apiKey?.trim()) {
      this.onTrace({ phase: "mode", detail: "Zero-Key Deterministic Browser Runtime (no host/BYOK LLM spend)" });
      const trimmed = String(prompt || "").trim();
      const isGreeting = /^(hi|hello|hey|yo|hola|namaste|good\s+(?:morning|afternoon|evening)|how\s+are\s+you|who\s+are\s+you|what'?s\s+up)[!?. ]*$/i.test(trimmed);
      const isHelp = /\b(list|what\s+can\s+you\s+do|capabilities|help|registered\s+site\s+actions)\b/i.test(trimmed);

      if (isGreeting && !useMcp) {
        const answer =
          "Hi! I'm Aii, running safely inside your browser under the Open Agentic Web MVP 0.3 standard.\n" +
          "Right now I'm in Built-in Offline Verified Mode ($0, zero server calls). You can:\n" +
          "- Click any starter prompt to verify our SQLite FTS5 benchmarks (645,143 facts) or test CaMeL attack blocking\n" +
          "- Paste any URL or percentage/dollar claim for an instant fail-closed safety audit\n" +
          "- Add your own Otari, OpenRouter :free, or Groq key in the Provider tab for open-ended AI chat.";
        return { mode: "browser_zero_key", answer, verification: { ok: true, reason: "Conversational reply (offline mode)" } };
      }

      if (isHelp && !useMcp) {
        const actionSummary = this.actions
          .list()
          .map((a) => `- [action:${a.name}] ${a.name} (${a.effect}): ${a.purpose}`)
          .join("\n");
        return {
          mode: "browser_zero_key",
          answer: `Here are the browser actions I enforce locally (${this.actions.list().length} registered):\n${actionSummary}`,
          verification: { ok: true, reason: "Registered actions summary" },
        };
      }

      const searchRes = await this._executeSiteAction("search_verified_knowledge", { query: prompt, limit: 4 });
      const auditSample = /https?:\/\/|roi|%/i.test(prompt) ? verifyClaimProvenance(prompt) : null;
      let mcpRes = null;
      if (useMcp) {
        mcpRes = await this._executeSiteAction("call_remote_mcp_tool", { tool_name: "aii_fts5_retrieve", query: prompt });
      }
      const lines = (searchRes.citations || []).map((c) => `- [${c.ref}] ${c.title}: ${c.text}`);
      let answer = lines.length
        ? `Grounded Browser Results (${searchRes.hits_count} verified records):\n${lines.join("\n")}`
        : "I couldn't find verified browser-local records matching that query (fail-closed abstention—zero guessing).\nEnable 'Allow cross-origin 22-tool Cloud Brain lookup' below to query our live memory graph, or enter an API key in the Provider tab for open-ended chat.";
      if (auditSample && !auditSample.ok) {
        answer = `CaMeL & Provenance Audit Flag:\n- ${auditSample.reason}\n- Unverified URLs: ${auditSample.unverified_urls.join(", ") || "none"}\n- Unverified Numbers: ${auditSample.unverified_claims.join(", ") || "none"}`;
      }
      if (mcpRes?.ok) {
        const remoteHits = mcpRes.result?.hits || [];
        const topTitles = remoteHits.slice(0, 3).map((h) => h.title).join(" | ");
        answer += `\n\nRemote 22-Tool MCP (${mcpRes.tool}) returned ${remoteHits.length} server hits (CRAG ${mcpRes.result?.crag_score ?? "n/a"}${topTitles ? `: ${topTitles}` : ""}).`;
      }
      const verification = verifyClaimProvenance(answer);
      return { mode: "browser_zero_key", answer, verification };
    }

    // Visitor BYOK LLM Loop (supports Mozilla Otari, OpenRouter :free, Groq, or any OpenAI-compatible router)
    const frontAgent = (this.network.tools || []).find((t) => t.name === this.manifest.networks[0].front_man);
    const messages = [
      {
        role: "system",
        content: `${frontAgent?.instructions || ""}\nGrounding rule: ${this.network?.commondefs?.replacement_strings?.grounding_rules || ""}`,
      },
      { role: "user", content: prompt },
    ];
    const tools = this._buildOpenAITools();
    const baseUrl = String(byokConfig.baseUrl || this.manifest.llm_router.byok_router).replace(/\/+$/, "");

    for (let step = 0; step < maxSteps; step++) {
      this.onTrace({ phase: "byok_llm", detail: `Step ${step + 1}/${maxSteps} -> ${baseUrl} (${byokConfig.model})` });
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${byokConfig.apiKey.trim()}`,
          ...(baseUrl.includes("openrouter") ? { "HTTP-Referer": window.location.origin, "X-Title": this.manifest.brand } : {}),
        },
        body: JSON.stringify({
          model: byokConfig.model || "openrouter/free",
          messages,
          tools,
          temperature: 0.2,
          max_tokens: 768,
        }),
      });
      if (!resp.ok) {
        const errTxt = await resp.text();
        throw new Error(`BYOK router HTTP ${resp.status}: ${errTxt.slice(0, 180)}`);
      }
      const data = await resp.json();
      const msg = data?.choices?.[0]?.message || {};
      const calls = msg.tool_calls || [];
      if (!calls.length) {
        const finalText = (msg.content || msg.reasoning || "No text returned by model.").trim();
        const verification = verifyClaimProvenance(finalText);
        return { mode: `byok:${byokConfig.model}`, answer: finalText, verification };
      }
      messages.push(msg);
      for (const tc of calls) {
        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(tc.function?.arguments || "{}");
        } catch {
          parsedArgs = {};
        }
        const toolResult = await this._executeSiteAction(tc.function?.name || "", parsedArgs);
        messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(toolResult) });
      }
    }
    return { mode: `byok:${byokConfig.model}`, answer: "Stopped at max_steps safety bound.", verification: { ok: true, reason: "bounded_execution" } };
  }
}

export async function inspectAndLoadPeerSite(siteBaseUrl, onConsent) {
  const cleanBase = String(siteBaseUrl || "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(cleanBase)) {
    throw new Error("Peer URL must start with http:// or https://");
  }
  const manifestUrl = cleanBase.endsWith("agent-manifest.json") ? cleanBase : `${cleanBase}/agent-manifest.json`;
  const resp = await fetch(manifestUrl);
  if (!resp.ok) throw new Error(`Failed to fetch peer manifest HTTP ${resp.status}`);
  const peerManifest = await resp.json();
  const approved = await onConsent({ manifestUrl, brand: peerManifest.brand, peerPolicy: peerManifest.peer_policy, networks: peerManifest.networks });
  if (!approved) return { loaded: false, reason: "Visitor declined peer site loading." };
  const hoconRel = peerManifest?.networks?.[0]?.hocon;
  if (!hoconRel) throw new Error("Peer manifest missing networks[0].hocon");
  const netUrl = new URL(hoconRel, manifestUrl).href;
  const netResp = await fetch(netUrl);
  const peerNetwork = await netResp.json();
  const check = validateNetworkBundle(peerManifest, peerNetwork);
  return { loaded: check.valid, manifestUrl, netUrl, peerManifest, peerNetwork, validation: check };
}
