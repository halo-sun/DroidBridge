Icon generation instructions

Files included:
- icon.svg  (vector source placed in public/)

How to generate PNG and ICO (Windows) locally:

1. Using ImageMagick (recommended):
   - Install ImageMagick (https://imagemagick.org).
   - Generate PNGs:
     magick convert public/icon.svg -background none -resize 512x512 public/icon-512.png
     magick convert public/icon.svg -background none -resize 256x256 public/icon-256.png
     magick convert public/icon.svg -background none -resize 128x128 public/icon-128.png
   - Generate ICO for Windows:
     magick convert public/icon-256.png public/icon-128.png public/icon-64.png public/icon.ico

2. Using rsvg-convert (librsvg):
   - rsvg-convert -w 512 -h 512 -o public/icon-512.png public/icon.svg

3. electron-builder will accept PNG sizes; configure your build to point to the icon files or the generated .ico for Windows.

Notes:
- Keep the SVG as the single source of truth. Regenerate PNG/ICO whenever you update the SVG.
- For code signing / SmartScreen readiness, consider signing the final installer (optional).
