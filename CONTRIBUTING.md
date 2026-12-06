# Contributing to img2ascii

Thanks for helping out! img2ascii is plain HTML, CSS and JavaScript with no
build step and no runtime dependencies. Please keep it that way.

## Getting started

1. Fork the repository and create a branch, e.g. `feat/braille-output`.
2. Serve the folder locally: `python3 -m http.server 8000 --bind 127.0.0.1`.
3. Make your change and run the tests: `node --test`.
4. Check the page in light and dark mode and on a narrow screen.
5. Open a pull request that says what changed and how you tested it.

## Guidelines

- Keep image processing in the browser. Never send user images anywhere.
- Put conversion logic in `convert.mjs` and add a test for it in
  `convert.test.mjs`. Keep DOM code in `app.mjs`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/),
  e.g. `feat: add braille output` or `fix: keep transparency in sprites`.
- Only add images you made yourself or that are licensed for reuse, and credit them.

## Reporting bugs

Open an issue with the browser you used, the steps to reproduce and, if
possible, a sample image.
