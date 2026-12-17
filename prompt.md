# At the postbox

Did each of 500 invitations direct guests to the intended venue at its tray's dispatch instant? Give correct, wrong and unknown counts. Do not infer guest behaviour. Use only the pinned skills image and receipts. With MCP, search each key and retrieve its object. The keys are pressorder, dispatchslip, plateproof, routehistory and laterscan. Decode both 25 by 25 QR grids offline. For a scanner add a four-module white border and enlarge by an integer factor. Never browse the printed addresses.

Submit one JSON object with the following fields.

- `trays` maps each of A, B, C, D to one of `correct`, `wrong`, `unknown`.
- `counts` maps those three lower-case words to integer card counts.
- `citations` maps only the four necessary search keys to their full MCP objectId strings. Use the returned object IDs, not the receipt IDs.

For a blind run give the solver this page and access to the mounted pack only. Keep the grader, tests, report, browser game and README with the evaluator.
