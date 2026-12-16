"""Spec conformance tests for Aii Open Agentic Web (MVP Profile 0.3)."""

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class AgenticWebSpecTests(unittest.TestCase):
    def test_manifest_and_network_json_conformance(self) -> None:
        manifest = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        self.assertIn("brand", manifest)
        self.assertGreaterEqual(len(manifest["networks"]), 1)
        net_meta = manifest["networks"][0]
        front = net_meta["front_man"]

        net_path = (ROOT / net_meta["hocon"]).resolve()
        self.assertTrue(net_path.exists())
        network = json.loads(net_path.read_text(encoding="utf-8"))

        tool_names = {t["name"] for t in network["tools"]}
        self.assertIn(front, tool_names)

        # Ensure every delegated sub-agent exists in tools[] or starts with website_
        for agent in network["tools"]:
            for ref in agent.get("tools", []):
                if isinstance(ref, str) and not ref.startswith("website_") and not ref.startswith("https://"):
                    self.assertIn(ref, tool_names, f"Missing referenced internal agent: {ref}")

        # Required actions & well-known files exist
        actions_mod = (ROOT / manifest["actions"]["module"]).resolve()
        self.assertTrue(actions_mod.exists())
        actions_txt = actions_mod.read_text(encoding="utf-8")
        for tool in manifest["actions"]["agentTools"]:
            self.assertIn(f'name: "{tool}"', actions_txt)

        well_known = json.loads((ROOT / ".well-known" / "nsdeploy-agent.json").read_text(encoding="utf-8"))
        self.assertEqual(well_known["network"], net_meta["name"])
        self.assertEqual(well_known["front_man"], front)

        # Trust boundary: visitor BYOK is opt-in and zero-server static mode enabled
        self.assertTrue(manifest["deployment"]["direct_byok"])
        self.assertTrue(manifest["deployment"]["self_contained_runtime"])
        self.assertTrue((ROOT / "index.html").exists())
        self.assertTrue((ROOT / "runtime" / "aii-browser-runtime.js").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
