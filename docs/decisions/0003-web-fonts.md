# 0003 – Web font conversion

Date: 2026-11-14 · Status: accepted

## WOFF2 with null transforms

`tools/build-fonts.mjs` writes WOFF2 itself, using **null transforms** for every
table (WOFF2 §5: transform version 3 for glyf/loca, 0 for the rest), compressed
with Node's built-in Brotli in font mode. No dependency is needed.

Why not the usual glyf transform: OpenDyslexic declares the Reserved Font Name
"OpenDyslexic". The OFL FAQ (2.2.1) lets a WOFF/WOFF2 copy keep that name only
if "the original font data remains unchanged except for WOFF compression".
Google's encoder (tried via `wawoff2`) re-encodes the glyf table and drops the
OVERLAP_SIMPLE flag from glyph points, so its output is a Modified Version.
With null transforms, each output is decoded again and every table is compared
byte for byte with the source. Any difference fails the build. The cost is
size: for the TTFs, about 5 % larger than the transformed WOFF2.

No WOFF2 metadata block is written, and `head.flags` bit 11 is not set, because nothing is transformed.

| Font | TTF/OTF | WOFF2 |
|---|---|---|
| Adwaita Sans (variable) Regular / Italic | 859 / 889 KiB | 357 / 394 KiB |
| Adwaita Mono ×4 | 1.4 MiB each | 418–471 KiB |
| OpenDyslexic ×4 | 172–229 KiB | 101–115 KiB |

Verified: all ten faces load in Chromium (`document.fonts.load`, no console
errors). Firefox and Safari decode null-transform WOFF2 per the spec but are
not tested here yet (their Playwright browsers are not installed).

## Font data findings (sources are not modified)

- OpenDyslexic has no name ID 14 (license URL). The licence text and URL are in
  name ID 13 and in NOTICE. The build reports this and continues.
- OpenDyslexic Italic does not set the OS/2 `fsSelection` italic bit, and
  OpenDyslexic Bold / Bold Italic declare `usWeightClass` 800. The
  `@font-face` rules take style and weight from the subfamily name instead
  (italic; 700), per CLAUDE.md §8a ("weight 400 or 700"). The build reports
  both.
- Adwaita Sans's `fvar` `wght` axis is 100–900, which is used as its
  `font-weight` range.
