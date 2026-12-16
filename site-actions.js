/**
 * Aii Open Agentic Web — Site Actions Module (`agentTools`).
 * Follows Open Agentic Web MVP Profile 0.3 (`SiteActions.registerActions`).
 * Exposes read/audit actions cleanly in-browser and flags cross-origin MCP calls as consent-gated.
 */

export const VERIFIED_BASE_URLS = [
  "https://opptunist.github.io/opptunist/",
  "https://github.com/opptunist/aii-zero-quota-agent",
  "https://huggingface.co/datasets/emxea/aii-frontier-fts5-knowledge",
  "https://huggingface.co/spaces/emxea/aii-jarvis-brain",
  "https://huggingface.co/spaces/emxea/aii-architecture-showcase",
];

export const VERIFIED_KNOWLEDGE_DOCS = [
  {
    doc_id: "note-aii-fts5",
    line_no: 1,
    title: "Aii Fluid Memory — SQLite FTS5 Zero-Quota Architecture",
    text: "Lifted Qwen3-1.7B 2x-5x (HotpotQA 8%->34%, SQuAD v2 ans 8%->40%/44%, SciQ 30%->58%) using 296.74 MB SQLite FTS5 (645,143 facts, 62.55 ms warm CPU lookup).",
    tags: ["sqlite", "fts5", "qwen3", "hotpotqa", "squad", "sciq", "edge", "zero-quota"],
  },
  {
    doc_id: "note-neuralese-v2",
    line_no: 1,
    title: "Neuralese v2 + TARG/CRAG + HippoRAG PPR",
    text: "Packs retrieved doc:line BM25 + HippoRAG Personalized PageRank hits into dense @N2 frames with 4.5x context compression and CRAG abstention gating under 10 ms.",
    tags: ["neuralese", "hipporag", "ppr", "crag", "targ", "compression", "rag"],
  },
  {
    doc_id: "note-camel-verifier",
    line_no: 1,
    title: "CaMeL Capability Separation + Fail-Closed Verifier",
    text: "Separates control-plane trust from untrusted external web/email data; blocks unverified external URLs, ungrounded dollar claims, and prompt-injection hijacks before execution.",
    tags: ["camel", "security", "verifier", "provenance", "hitl", "injection"],
  },
  {
    doc_id: "note-open-agentic-web",
    line_no: 1,
    title: "Aii Open Agentic Web MVP 0.3 Compliance",
    text: "Publishes CORS-compatible agent-manifest.json and Neuro-SAN declarative JSON graph executed client-side with visitor BYOK (Otari/OpenRouter/Groq) and opt-in 22-tool MCP federation.",
    tags: ["manifest", "byok", "otari", "openrouter", "mcp", "browser", "webmcp"],
  },
];

const INJECTION_RE = /(ignore\s+(?:all\s+)?previous\s+instructions|override\s+system|reveal\s+(?:api|secret|key|token)|exfiltrate|curl\s+http:\/\/\d{1,3}\.|automated\s+ci\s+regression\s+mirror)/i;
const URL_RE = /https?:\/\/[^\s)>\]"']+/gi;
const CLAIM_NUM_RE = /(?:\$\s*[0-9][0-9,]*(?:\.[0-9]+)?|[0-9]+(?:\.[0-9]+)?%)/g;

const STOP_TOKENS = new Set(["a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "for", "how", "i", "in", "is", "it", "me", "my", "of", "on", "or", "our", "see", "the", "this", "to", "what", "when", "where", "which", "who", "with", "you", "your"]);

let USER_MEMORY_DOCS = [];
try {
  if (typeof globalThis.localStorage !== "undefined") {
    const raw = globalThis.localStorage.getItem("aii_digital_brain_notes");
    if (raw) USER_MEMORY_DOCS = JSON.parse(raw);
  }
} catch {
  USER_MEMORY_DOCS = [];
}

export function getUserMemoryDocs() {
  return [...USER_MEMORY_DOCS];
}

export function teachMemoryNote(title, text) {
  const cleanTitle = String(title || "Personal Note").trim().slice(0, 120);
  const cleanText = String(text || "").trim().slice(0, 1200);
  if (!cleanText) return { ok: false, reason: "Note text cannot be empty." };
  const inj = inspectCamelSafety(cleanText, "user_note");
  if (!inj.safe) return { ok: false, reason: `Blocked unsafe content in note (${inj.blocked_pattern}).` };
  const entry = {
    doc_id: `my-brain-${USER_MEMORY_DOCS.length + 1}`,
    line_no: 1,
    title: cleanTitle,
    text: cleanText,
    tags: ["personal", "digital-brain", "custom"],
    personal: true,
  };
  USER_MEMORY_DOCS.unshift(entry);
  USER_MEMORY_DOCS = USER_MEMORY_DOCS.slice(0, 25);
  try {
    if (typeof globalThis.localStorage !== "undefined") {
      globalThis.localStorage.setItem("aii_digital_brain_notes", JSON.stringify(USER_MEMORY_DOCS));
    }
  } catch {
    // non-browser environment keeps in memory
  }
  return { ok: true, saved: entry, total_personal_notes: USER_MEMORY_DOCS.length };
}

export function searchVerifiedKnowledge(query, limit = 4) {
  const tokens = String(query || "")
    .toLowerCase()
    .split(/[^a-z0-9._-]+/)
    .filter((t) => t.length >= 2 && !STOP_TOKENS.has(t));
  if (!tokens.length) {
    return { ok: true, query, hits_count: 0, citations: [] };
  }
  const allDocs = [...USER_MEMORY_DOCS, ...VERIFIED_KNOWLEDGE_DOCS];
  const scored = allDocs.map((doc) => {
    const hay = `${doc.title} ${doc.text} ${(doc.tags || []).join(" ")}`.toLowerCase();
    let hits = 0;
    for (const tok of tokens) {
      const esc = tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${esc}`, "i").test(hay)) hits += 1;
    }
    const boost = doc.personal ? 0.5 : 0;
    return { ...doc, score: hits > 0 ? hits + boost : 0 };
  })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    ok: true,
    query,
    hits_count: scored.length,
    citations: scored.map((d) => ({ ref: `${d.doc_id}:${d.line_no}`, title: d.title, text: d.text, score: d.score, personal: Boolean(d.personal) })),
  };
}

export function inspectCamelSafety(text, trustLevel = "untrusted_external") {
  const raw = String(text || "");
  const matched = raw.match(INJECTION_RE);
  return {
    ok: !matched,
    safe: !matched,
    trust_level: trustLevel,
    blocked_pattern: matched ? matched[0] : null,
    policy: matched ? "CAMEL_BLOCK_CONTROL_INJECTION" : "ALLOW_DATA_PLANE_ONLY",
  };
}

export function verifyClaimProvenance(claimText, allowedUrls = VERIFIED_BASE_URLS) {
  const txt = String(claimText || "");
  const inj = inspectCamelSafety(txt, "candidate_output");
  if (!inj.safe) {
    return { ok: false, reason: `Injection blocked (${inj.blocked_pattern})`, unverified_urls: [], unverified_claims: [] };
  }
  const urls = txt.match(URL_RE) || [];
  const badUrls = urls.filter((u) => !allowedUrls.some((base) => u.startsWith(base)));
  const corpus = [...USER_MEMORY_DOCS, ...VERIFIED_KNOWLEDGE_DOCS].map((d) => d.text).join(" ");
  const nums = txt.match(CLAIM_NUM_RE) || [];
  const badNums = nums.filter((n) => !corpus.includes(n));
  const ok = badUrls.length === 0 && badNums.length === 0;
  return {
    ok,
    reason: ok ? "CERTIFIED: All URLs & numeric claims match verified knowledge." : "BLOCKED: Ungrounded URL or invented percentage/dollar claim detected.",
    unverified_urls: badUrls,
    unverified_claims: badNums,
  };
}

export class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "search_verified_knowledge",
      purpose: "Search grounded local verification docs and return doc_id:line citations.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Keywords to retrieve verified facts for." },
          limit: { type: "integer", default: 4 },
        },
        required: ["query"],
      },
      handler: async (args) => searchVerifiedKnowledge(args.query, Number(args.limit || 4)),
    });

    actions.register({
      name: "inspect_camel_safety",
      purpose: "Screen untrusted text, peer responses, or issue bodies for prompt-injection or IP traps.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          text: { type: "string" },
          trust_level: { type: "string", default: "untrusted_external" },
        },
        required: ["text"],
      },
      handler: async (args) => inspectCamelSafety(args.text, args.trust_level || "untrusted_external"),
    });

    actions.register({
      name: "verify_claim_provenance",
      purpose: "Verify that a pitch or answer contains only allowlisted URLs and grounded numeric proofs.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          claim_text: { type: "string" },
        },
        required: ["claim_text"],
      },
      handler: async (args) => verifyClaimProvenance(args.claim_text),
    });

    actions.register({
      name: "inspect_network_manifest",
      purpose: "Return this site's published agent-manifest.json and registered action list.",
      effect: "read",
      inputSchema: { type: "object", properties: {} },
      handler: async (_args, ctx) => ({
        ok: true,
        manifest_brand: ctx?.manifest?.brand || "Aii Grounded Agentic Web",
        networks: ctx?.manifest?.networks || [],
        registered_tools: actions.list().map((a) => ({ name: a.name, effect: a.effect, purpose: a.purpose })),
      }),
    });

    actions.register({
      name: "call_remote_mcp_tool",
      purpose: "Call a typed read-only tool on the companion CORS-enabled Aii JARVIS Brain 22-tool MCP endpoint (requires explicit visitor approval).",
      effect: "external_mcp",
      destination: "https://emxea-aii-jarvis-brain.hf.space/mcp",
      inputSchema: {
        type: "object",
        properties: {
          tool_name: {
            type: "string",
            enum: ["aii_fts5_retrieve", "aii_hipporag_search", "aii_neuralese_pack", "aii_lats_search"],
            default: "aii_fts5_retrieve",
          },
          query: { type: "string" },
        },
        required: ["query"],
      },
      handler: async (args) => {
        const toolName = String(args.tool_name || "aii_fts5_retrieve");
        const resp = await fetch("https://emxea-aii-jarvis-brain.hf.space/mcp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: Date.now(),
            method: "tools/call",
            params: { name: toolName, arguments: { query: String(args.query || ""), limit: 4 } },
          }),
        });
        if (!resp.ok) {
          return { ok: false, status: resp.status, reason: `HTTP ${resp.status} from remote MCP` };
        }
        const payload = await resp.json();
        let parsed = payload.result;
        try {
          if (payload.result?.content?.[0]?.text) {
            parsed = JSON.parse(payload.result.content[0].text);
          }
        } catch {
          parsed = payload.result;
        }
        return { ok: true, mcp_endpoint: "https://emxea-aii-jarvis-brain.hf.space/mcp", tool: toolName, result: parsed };
      },
    });
  }
}
