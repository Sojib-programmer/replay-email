# SDK packages publish — prepared 2026-12-28, registry gate open

Packages aligned to **0.2.0** (was 1.01.0 / 1.0.0):

| Package | Registry | Artifact proof |
| --- | --- | --- |
| `@replay-email/sdk` | npm | `npm pack --dry-run` ok — dist/index.js + index.d.ts (compiled, was raw .ts), LICENSE, README; 2.9 kB |
| `@replay-email/cli` | npm | `npm pack --dry-run` ok — bin/replay.mjs, LICENSE, README; 2.6 kB; `--help` prints v0.2.0 |
| `replay-email` | PyPI | wheel built `replay_email-0.2.0-py3-none-any.whl` (4,497 B); unit tests 3/3 |

SDK import smoke: `new Replay({apiKey})`, `emails.send` is a function.

## Not yet published — exact gate

No npm or PyPI credentials exist on the agent machine (`npm whoami` = ENEEDAUTH,
no `~/.npmrc` / `~/.pypirc`). Publishing needs Sojib's registry accounts:

1. **npm:** create/login account, create org `replay-email` (scope `@replay-email`),
   then either `npm login` in a sitting or ferry a granular publish token via the
   secure route (never chat). Then:
   `cd packages/sdk && npm publish` and `cd packages/cli && npm publish`
   (`publishConfig.access=public` already set; SDK builds via `prepublishOnly`).
2. **PyPI:** create/login account, create API token (secure route), then
   `twine upload dist/*` from a fresh `python -m build` in `packages/sdk-python`.
3. After each publish: verify registry page + clean install
   (`npm install @replay-email/sdk`, `pip install replay-email`), then flip
   site/docs/README install copy from "install from repository" to registry.

Name availability was checked by search only (no `@replay-email` npm scope or
`replay-email` PyPI project found) — final proof is the publish itself.
Until then, public copy stays honest: install from the repository.
