# Stop the Press

**A wedding invitation mystery for agents that cite their sources.** Juno and Kit mailed 500 invitations. A day later, both QR codes lead to the Glasshouse. Can the printer clear every tray at dispatch?

[Play offline](index.html) · [Blind task for an agent](prompt.md) · [Full receipt verification and citations](evidence/report.json)

Download `index.html` and open it in a browser. Switch between the two printing plates and convert the manifest to UTC. The QR codes encode reserved .test addresses. They can be decoded offline. The page is a worked teaching aid with the answer embedded, so keep it out of blind evaluations.

### Reproduce independently

Node 22.18+ with npm. Run from this directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run replay
```

Replay runs the pinned Knolo MCP server over stdio in an isolated folder. It searches five keys, checks the retrieved bodies against the source cards, exports fresh receipts and runs CLI verify and cite on both new and published evidence. It checks query, mount, object identity and pin, decodes both QR matrices with jsQR and compares the result with the saved report. No calls to the printed URLs. No network needed after installation.

To examine one of the five bundles directly:

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/routehistory.json --pack evidence/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/routehistory.json --pack evidence/skills.v5
```

### Why this is a useful test

All five bundles verify. The later scan has exactly the right answers for the wrong day. The scorer requires the four relevant object IDs, the four verdicts and all three counts. Substituting the genuine retest for the archive fails even with correct arithmetic. Run `node demo.mjs grade answer.json` for a machine-readable verdict. Exit 2 means the proposed answer failed. A failed evidence check aborts before grading.

<details><summary>Solution and limits</summary>

At 22:59:59 UTC, tray A points to Old Mill. One second later B reaches Glasshouse. At that same instant, C uses the other plate, whose log has a six-minute gap. D lands exactly at the start of the next recorded window. The conservative count is 180 wrong, 240 correct and 80 unknown. Between 180 and 260 cards may have been misdirected. No evidence here establishes an actual guest visit.

The reference model assumes one instant per tray and disjoint, half-open intervals per exact URL. It rejects ambiguous histories, malformed dates, missing time offsets, duplicate trays and unreconciled counts. The archive is fictional. A receipt verifies retrieval integrity, and the grading logic separately checks the conclusion. Neither authenticates external events.

</details>

### Image pin

- SHA-256 `d89e8378d5ddc21253ac0d132411a1b4bd70898919339ac7b66960c0f8657a56`
- stateRoot `sha256-b0d7ef52c068ca346fecf864e57c8fd6905ca0cdaf13401a40a899111aff2142`

To independently rebuild, copy only the package files, .mjs files and cards into a fresh directory. Run the install command above, then `npm run build`, `npm test` and `npm run replay`. Building refuses to overwrite evidence. Only skills are exported. New timestamps, IDs and pins can vary. The standalone page illustrates the published run.

Original fictional data, design and code made with OpenAI Codex for benjanx-coder. [Apache 2.0](LICENSE). [Knolo challenge #294, lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).
