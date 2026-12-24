# Naosu

Naosu is a small Tauri v2 desktop tool for Windows and macOS. The user selects text in
any app, presses a hotkey, and Naosu shows a corrected version they can accept. It uses
the user's own AI API key.

Read `PLAN.md` before starting work. It holds the scope, architecture, milestones and
decisions. This file only holds the rules for working in the repository.

## Git

The repository owner is the only author of every commit and pull request. This is
important.

- Every commit uses the owner's own git name and email as author and committer. Never
  use a Claude, Anthropic or `noreply@anthropic.com` identity. Check with
  `git log -1 --format='%an <%ae>'` after committing.
- Never add a `Co-Authored-By` trailer, a "Generated with Claude Code" line, or any
  other AI attribution to commit messages, pull request titles or pull request
  descriptions.
- Commit and push only when asked.
- Write every commit message as a single line. No body and no footer.
- Use Conventional Commits: `type: short summary` in the imperative, lower case, no
  full stop at the end. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`,
  `ci`, `build`.

  ```
  feat: add checking engine prompt builder
  fix: restore clipboard after copy timeout
  ```

- If a change seems to need more than one line to describe, split it into smaller
  commits instead of adding a body.

## Code comments

Do not write code comments by default. Names and structure should make the code
readable on their own.

Write a comment only when the code or logic needs an explicit explanation that the
code cannot give by itself, such as a non-obvious reason, an OS quirk, a timing
constraint or a workaround. The comment says why, not what.

Never add comments that restate the code, section banners, commented-out code, or
notes about what was changed.

## Workflow

- One milestone is one branch and one pull request. Name the branch after the
  milestone, for example `m1-checking-engine`.
- Each milestone has a "done when" check in `PLAN.md`. Stop when it is met and do not
  add work outside the milestone.
- Write tests together with the code.
- Run lint, unit tests and the build before saying the work is finished.
- Say what was not verified. "Builds and unit tests pass; paste was not tested on a
  real desktop" is a good report. "Done" is not.
- Propose new dependencies and design changes instead of making them. Once the owner
  agrees, record the decision and its reason in `PLAN.md` in the same pull request.

## Commands

- `npm test` runs the unit tests (Vitest). They need no network and no API key.
- `npm run check:sample -- "some text"` checks text against the real Claude API. It
  needs `ANTHROPIC_API_KEY` and is run by the owner only, never by the agent.
- `npm run lint` checks JavaScript lint and format with Biome. `npm run format` fixes
  what it can.
- `npm run tauri dev` opens the app with live reload of the web page. The popup gets a
  real answer when a key is saved in Settings, or when the owner starts it with
  `ANTHROPIC_API_KEY` set, which development builds prefer. Without a key, the popup says
  that no API key is saved, which is enough to test everything else.
- `npm run tauri build -- --no-bundle` builds the app without installers.
- In `src-tauri/`: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`
  and `cargo test` check the Rust code.

## Folder layout

- `src/engine/` is the checking engine: plain JavaScript with no Tauri or OS imports.
  Tests sit next to the file they test as `*.test.js`.
- `src/engine/providers/` holds one file per AI provider. A provider only exposes
  `check(text)` and returns the raw result; validation and diff always happen in
  `checkText` in `src/engine/index.js`. The rest of the app reaches the provider only
  through `selectedProvider` in `src/engine/providers/index.js`.
- `src/index.html` is the popup page and `src/settings.html` the settings page. Vite
  bundles `src/` into `dist/`, which the app loads. `src/theme.css` holds the colours
  both pages share.
- `src/popup/` is the popup: `view.js` holds the logic and is unit tested,
  `naosu-popup.js` draws it, and `main.js` connects it to Tauri and the engine.
- `src/settings/` is the settings window, with the same split: `view.js` holds the
  logic and is unit tested, and `main.js` connects the page to Tauri.
- `src-tauri/` is the Rust core and the Tauri config.
- `scripts/` holds scripts that are run by hand.
