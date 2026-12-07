<p align="center">
  <img src="favicon.svg" alt="img2ascii logo" width="72" height="72">
</p>

<p align="center">
  <a href="https://ademragam.github.io/img2ascii/"><strong>Try it online</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#tests">Tests</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
    <img src="assets/banner-light.svg" alt="img2ascii turns a photo of the Moon into ASCII art" width="100%">
  </picture>
</p>

# img2ascii

Turn images into ASCII art, Braille or pixel sprites in your browser.
Your images stay on your device.

[Try img2ascii in your browser](https://ademragam.github.io/img2ascii/)

<details>
<summary>See the Moon as plain ASCII</summary>

```text
             :irrssXs;,
         rA22255552533352Xi
      ;A22555hMMMHM3555hMMh5X:
    .rA5AssXA2hhM3AXXXAMGHMh5si,
   ,iX2srrsXA2hhM5XXAXsX222MMArr;
  .;issXXXXA225MH32255srsrirA555X;
  :isXsX22253h3552XAMM2ssssXXXrirs,
 :;rXXXX3MHGHM52MGS#SGSM323HM5XrX2r
 ::;is255MHMh525hhS#SGGSGHMHMMh5AAs.
.;;;irA55533hMMGGGS#SS##SSSH33M352s.
 ss;;iissA552hM3hHGS#SGGGGSSGHGGH3s
 :XsiirrssA253522MSSSGS#SGGGGGHGH5:
  iA2AX235A23h52A5H#SSGGSGSGHHHhA;
   ;A533hAsX53hHHGGSSSSSGSGGHH3A:
    ,X3hMMh3hMMGGGGGGSGSGHHHh5s.
      ,s2533hMHGHGGS#SGGHHh3A:
         ;sA2225hhHHHHMh5Xi
             .:irrsri:.
```

</details>

## Features

- **Six character sets:** Standard, Detailed (70 characters), Simple, Blocks
  `░▒▓█`, Braille `⣿` for very fine detail, Binary, or your own characters.
- **Color mode** keeps the colors of the original image.
- **Fine-tuning:** width, contrast, brightness, invert and dithering.
- **Export** as TXT, PNG image or standalone HTML page, or copy to the clipboard.
- **Pixel sprites** of up to 64 × 64 pixels with at most 16 colors, as a crisp
  upscaled PNG or as JSON with palette and pixel grid.
- **Open images your way:** file picker, drag and drop, or paste with ⌘/Ctrl + V.
  PNG, JPEG, WebP, GIF and AVIF are supported.
- **Nothing gets lost:** your last image and settings survive a refresh.
- **Light and dark mode** that follows your system, with a manual switch.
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
