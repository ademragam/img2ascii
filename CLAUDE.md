# Agent instructions

Instructions for coding agents (Claude Code, Codex and others) working on
img2ascii. `AGENTS.md` and `CLAUDE.md` are identical copies; change both
together (`node --test` fails if they differ).

## Project

img2ascii is a free, open-source web page that turns images into ASCII art,
Braille art or pixel sprites entirely in the browser. Plain HTML, CSS and
JavaScript, no build step, no dependencies. Repository:
https://github.com/ademragam/img2ascii

```
index.html        # page, SEO metadata, converter markup, how-to and FAQ
app.mjs           # DOM, file loading, drop/paste, exports, session restore
convert.mjs       # pure conversion: ASCII ramps, Braille, sprites (tested)
convert.test.mjs  # node:test unit tests for convert.mjs
theme.js          # light/dark choice before first paint, animated toggle
styles.css        # all styles, light and dark tokens, mobile layout
assets/           # sample moon image, social preview, README banners
robots.txt, sitemap.xml, site.webmanifest, favicon.svg
```

## Commands

```sh
node --test                                      # unit tests
python3 -m http.server 8000 --bind 127.0.0.1     # serve locally, open http://127.0.0.1:8000
```

Run `node --test` before every code commit. After changing the page, check it
in a browser in light and dark mode at about 1440 px and 390 px wide.

## Rules

- No runtime dependencies, no build step, no external fonts, analytics,
  cookies or third-party requests. System fonts only (Helvetica, Arial fallback).
- Images never leave the browser. Only the last image (IndexedDB) and settings
  (localStorage) are kept on the user's device.
- Conversion logic goes in `convert.mjs` with a test in `convert.test.mjs`;
  DOM code stays in `app.mjs`.
- Only add images you made yourself or that are licensed for reuse, and credit
  them (the sample is NASA's Moon mosaic).
- Keep the page in English. Keep the canonical, Open Graph and sitemap URLs on
  `https://ademragam.github.io/img2ascii/` unless the owner moves the site.
- Never write the owner's personal email address or postal address into files;
  ask the owner if contact details are needed.

## Git workflow

- Never commit or push directly to `main`. Branch from `origin/main`:
  `git switch --no-track -c <type>/<short-description> origin/main`.
- Branch names, commit messages and pull request titles follow
  [Conventional Commits](https://www.conventionalcommits.org/):
  `<type>(<optional scope>): <imperative description>`, English, lowercase,
  no trailing period. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`,
  `test`, `build`, `ci`, `chore`, `revert`. Mark breaking changes with `!`.
- Small commits, one logical change each; stage files explicitly.
- Changes reach `main` only through a pull request. Committing, pushing,
  opening a PR and merging each need the owner's go-ahead.
- PR descriptions use the sections Goal, Changes, Validation, Notes and list
  only checks that actually ran.
- Open pull requests against `main`. Do not stack a PR on another feature
  branch unless that branch is still open.
- After a merge, delete the branch on GitHub and locally, and remove its
  worktree: `gh pr merge <n> --merge --delete-branch`, then
  `git worktree remove <path>` and `git branch -d <branch>`.
  The repository also deletes merged head branches automatically.
- Keep the repository tidy: before starting, run `git fetch --prune` and delete
  local branches whose work is already in `main`. Never delete a branch that
  has commits missing from `main` without integrating them first or the
  owner's confirmation.
- When several agents work at once, each uses its own branch and worktree.
  Do not edit another agent's worktree; hand off through pull requests and
  PR comments.
- Commits in this repo are unsigned (`commit.gpgsign=false` locally); do not
  use another identity's signing key.

## Project log

- 2026-12-06: PR #1 `feat/image-to-ascii` merged: converter page, ASCII and
  pixel sprites, SEO metadata, Helvetica theme, light/dark toggle, mobile layout.
- 2026-12-06: PR #2 `feat/more-features` merged: character sets incl. Braille,
  color, brightness, TXT/PNG/HTML export, drop and paste, restore after refresh,
  animated README banner.
- 2026-12-06: PR #3 `docs/prepare-public-site` merged: draft privacy page
  removed, README logo centered. Repository is public.
- 2026-12-06: Site live on GitHub Pages at https://ademragam.github.io/img2ascii/.
