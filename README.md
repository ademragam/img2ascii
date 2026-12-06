# img2ascii

Turn images into ASCII art or pixel-art sprites, right in your browser.
Nothing is uploaded, nothing to install.

**Try it:** https://ademragam.github.io/img2ascii/

![img2ascii preview](assets/og.png)

## Features

- **ASCII text** from PNG, JPEG and WebP. The aspect ratio is corrected for
  monospace fonts, and you can adjust width, contrast, invert and dithering.
  Copy the result or download it as `ascii.txt`.
- **Pixel sprites** of up to 64 × 64 pixels with a palette of at most 16
  colors. Transparent pixels stay transparent. Download a crisp, upscaled
  `sprite.png` or `sprite.json` with the palette and the pixel grid.
- **Private by design.** Everything runs locally in the browser. No cookies,
  no analytics, no external requests.

## Run locally

No build step and no dependencies. Serve the folder with any static server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000.

## Tests

The conversion logic in `convert.mjs` is covered by Node's built-in test runner:

```sh
node --test
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and license

The sample image is a reduced copy of the
[Moon mosaic](https://svs.gsfc.nasa.gov/5001/) by NASA's Scientific
Visualization Studio.

img2ascii is a non-commercial hobby project, released under the
[MIT License](LICENSE).
