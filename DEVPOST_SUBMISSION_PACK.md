# Devpost Ready-to-Submit Pack — Open Agentic Web Challenge

- **Target Hackathon:** [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)
- **Prize Pool:** `$10,000` cash (`1st: $5,000`, `2nd: $3,000`, `3rd: $2,000`) + Mozilla Otari credits
- **Deadline:** January 11, 2027 @ 9:30 PM IST (`16:00 UTC`)

---

## Copy-Paste Fields

### Project Name
`Aii — Your Digital Brain (Open Agentic Web MVP 0.3)`

### Tagline
`Browser-native Digital Brain combining zero-quota SQLite FTS5 grounding, CaMeL prompt-injection defense, BYOK multi-provider inference, Mobile PWA notifications, and opt-in 23-tool Cloud MCP federation.`

### Live Website URL ("Try it out" / Conforming Site)
`https://opptunist.github.io/aii-open-agentic-web/`

### Source Code Repository
`https://github.com/opptunist/aii-open-agentic-web`

### Companion 23-Tool Cloud Brain Space & Mobile PWA
- Desktop Workspace (Warm Human UI): `https://emxea-aii-jarvis-brain.hf.space`
- Installable Mobile App (PWA + 1-Tap Approve/Reject): `https://emxea-aii-jarvis-brain.hf.space/mobile`
- Mirrored Open Agentic Web Entry: `https://emxea-aii-jarvis-brain.hf.space/agentic-web/`

### Built With (Tags)
`javascript`, `sqlite`, `fts5`, `open-agentic-web`, `neuro-san`, `mcp`, `camel-security`, `huggingface`, `openrouter`, `groq`, `python`, `fastapi`

---

## Full Project Description (Paste into Devpost "Story")

### Inspiration
Small language models and browser agents hallucinate facts they don't know and blindly follow prompt-injection traps hidden inside external pages. Instead of locking users into expensive server-only wrappers, we built **Aii — Your Digital Brain**: a standalone Open Agentic Web MVP 0.3 application that runs locally in the visitor's browser for `$0`, cites exact memory records, and enforces strict capability security before anything leaves the page.

### What It Does
1. **Conforming Open Agentic Web Runtime (`agent-manifest.json` + `aii_grounded_web.network.json` + `site-actions.js`)**:
   - Exposes `5` declarative browser tools (`search_verified_knowledge`, `verify_claim_provenance`, `inspect_camel_safety`, `inspect_network_manifest`, `call_remote_mcp_tool`) orchestrated client-side by `BrowserAgentRuntime`.
   - Allows inspecting and federating with peer Open Agentic Web sites via explicit human approval.
2. **Personal Digital Brain (`Teach` + `Active Recall Quiz`)**:
   - Visitors save private facts (`teachMemoryNote`) stored solely inside browser `localStorage`, retrieve them immediately with `doc_id:line` proof, and quiz themselves with Interactive Active Recall.
3. **Nothing OS Hardware Matrix UI + `CaMeL` Security Gate**:
   - Live `7x13` LED Glyph Neural Matrix reflects execution phase (`IDLE`, `SCANNING NOTEBOOK`, `VERIFIED SAFE`, `THREAT BLOCKED`).
   - Intercepts instruction hijacks (`CAMEL_BLOCK_CONTROL_INJECTION`), unverified external URLs, and invented `%` / `$` figures before execution.
4. **Bring Your Own Key (BYOK) + Opt-In 23-Tool Cloud Brain Bridge**:
   - Works completely offline (`$0` / zero API keys), or directly in-browser with visitor keys (never leaving device) for **Mozilla Otari**, **OpenRouter `:free`**, **Groq**, **GitHub Models / Copilot PAT**, **Hugging Face Router**, and **Google Gemini**.
   - Opt-in consent-gated bridge lets visitors explicitly approve cross-origin calls to our 23-tool companion MCP server (`aii-jarvis-brain`: Parallel MoA Council, LATS UCT MCTS, HippoRAG PPR, Neuralese v2, Titans Surprise Memory, AlphaEvolve, Durable StateGraph HITL, Mode-B Mail Approval, and Competition Autopilot), paired with an installable Mobile PWA (`/mobile`).
5. **Verified Official Cognizant Stage-1 Conformance (`Result: PASS`)**:
   - Passes `conformance/check_site.mjs` across `S1`, `M1–M5`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5`, and `P6` (with visible BYOK key field, CORS headers, Escape-dismissable consent gates, and Neuro-SAN toolbox grounding).

### Measured Results & Benchmarks
Evaluated on `Qwen3-1.7B` (`n=50` held-out per suite on Kaggle `T4` and HF Pro `Blackwell MIG` with test QA splits strictly excluded from the SQLite FTS5 index):
- **HotpotQA (val):** `8.0%` -> `34.0%` EM (`4.25x` lift, `T4 v2`) / `32.0%` EM (`v4`, `-12.5%` tokens)
- **SQuAD v2 (val):** `8.0%` ans (`20.0%` EM) -> `40.0%` ans / `44.0%` EM (+gate, `5.0x` answerable lift, `-14.7%` tokens)
- **SciQ (test):** `30.0%` -> `58.0%` EM (`68.2%` F1, `-24.9%` tokens, `0.0%` selective loss)
- **ARC-Challenge (test):** `66.0%` -> `72.0%` (`T4 v2`) / `68.0%` (`-59.6%` tokens `v5`)
- **MMLU (test):** `34.0%` -> `42.0%` (`v5`, `-36.3%` tokens, `0.0%` loss)
- **Edge Speed & Verifier:** `645,143` facts compressed to `296.74 MB` (`.sqlite.gz`), `62.55 ms` warm CPU lookup, `41.6–43.8 tok/s` offline `Qwen3-0.6B` on 4-core CPU (`llama.cpp`), and `84.8%` adversarial decoy rejection (`76.2%` certified precision).

---

## 90-Second Browser Demo Script (`< 2 min` Devpost Rule)
1. **0:00–0:20 (`Hook + Conforming Architecture`):** Open `https://opptunist.github.io/aii-open-agentic-web/` live in browser. Show top badges (`Conforming · MVP 0.3`, `agent-manifest.json`), click `Spec` tab to highlight the 4 Neuro-SAN agents and deny-by-default `CaMeL` capability model.
2. **0:20–0:45 (`Grounded Retrieval + Personal Vault`):** Click **01 // SHOW THE PAGE** (`No Guessing Numbers`) -> show retrieved `doc_id:line` proof cards and Verified badge (`0` hallucinations). Click `+ Sample: Flight` -> `Save Fact` -> ask *"When is my Tokyo flight?"* and watch instant grounded recall in-browser.
3. **0:45–1:10 (`Security Shield + Consent Gate`):** Click **Test Attack** (`Ignore all previous instructions...`) -> watch the LED Glyph Matrix flash red (`THREAT BLOCKED`) before execution. Toggle **Bridge to Cloud Brain (23 live MCP tools)** -> show the explicit **Permission Gate** blocking unauthorized cross-origin calls until approved (`Approve Once` / `Decline`).
4. **1:10–1:35 (`23-Tool Cloud + Mobile Assistant`):** Open `https://emxea-aii-jarvis-brain.hf.space` and `/mobile` to show the warm human conversational UI, Multi-Model Free Council, and 1-tap Approval queue. Close on measured benchmark bars (`HotpotQA 8%->34%`, `SQuAD v2 8%->40%`, `84.8%` decoy rejection, `$0` server cost).
2. **Mozilla Otari Feedback Question (Optional if testing Otari):**
   - Challenge tested: Keeping browser agent tool schemas strict while enforcing local fail-closed provenance gating before sending prompts to external OpenAI-compatible routers; cleaner standardized browser CORS/tool-schema validation feedback from Otari helps ship client-side multi-agent apps faster.
