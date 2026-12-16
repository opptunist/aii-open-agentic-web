# Aii Grounded Agentic Web (MVP Profile 0.3 + CaMeL Trust Boundary)

> Built for **The Open Agentic Web Challenge** (`Cognizant AI Lab` + `MIT Media Lab NANDA` + `Mozilla Otari` + `AWS`).  
> Live interactive browser deployment: **`https://emxea-aii-jarvis-brain.hf.space/agentic-web/`**

## What This Solves

Most web agent integrations require server-side orchestrators or lock visitors into the host's paid LLM API. **Aii Grounded Agentic Web** follows [Cognizant AI Lab's Open Agentic Web MVP 0.3](https://github.com/cognizant-ai-labs/agentic-web) specification so **any standard browser** loads a declarative network, runs tools locally, enforces capability-based security (**CaMeL**), and preserves visitor privacy (`sly_data` deny-by-default).

### Architecture Highlights
- **Portable Declarative Graph (`agent-manifest.json` + `aii_grounded_web.network.json`):** Neuro-SAN compatible JSON network wiring `aii_concierge` -> `fts5_researcher`, `camel_security_guard`, and `mcp_federation_bridge`.
- **Browser-Native JS Runtime (`runtime/aii-browser-runtime.js`):** Zero server dependency. Parses & validates the network graph before inference, enforces `max_steps`, and executes registered `SiteActions` (`site-actions.js`) in-browser.
- **Zero-Cost Visitor Control (BYOK + Zero-Key Mode):**
  - Visitors can bring their own key (**Mozilla Otari**, **OpenRouter `:free`**, **Groq**) strictly inside browser memory — keys never leave the visitor's selected LLM endpoint or leak to peer sites.
  - Works completely **without any API key** via built-in deterministic grounded search (`645,143`-fact SQLite FTS5 benchmark docs) + CaMeL verification.
- **CaMeL Capability Separation & Fail-Closed Provenance:**
  - Prompt-injection & IP-trap detection (`inspect_camel_safety`).
  - Ungrounded URL & numeric-claim blocking (`verify_claim_provenance`).
  - Explicit **Visitor Consent Modal** before any cross-origin Peer Manifest load or remote `22`-tool CORS MCP tool execution (`https://emxea-aii-jarvis-brain.hf.space/mcp`).

## Quick Verification

```bash
python -m unittest discover -s tests -v
node tests/test_runtime.mjs
python -m http.server 8080
```

Open `http://localhost:8080`.

## License

[MIT](LICENSE)
