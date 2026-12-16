# The Living Book

Fold & Leaf is the Learning is Fun identity. The green page rises from the crease of an open cream book. Keep that crease, the pointed leaf and the asymmetry when adapting the mark.

## Artwork and installation

The [approved ImageGen master](fold-leaf-master.png) is 1254 × 1254. It lives with the design sources. The [production trace](../../../public/icons/fold-leaf-v1.svg) uses three flat colours and two Bézier silhouettes. The [tab mark](../../../public/icons/fold-leaf-tab-v1.svg) opens up the page shapes on a 16-unit grid.

Run `node scripts/build-living-book-icons.mjs` from the project root to regenerate the PNGs. Standard 192 and 512 px exports and the 180 px Apple icon use the full mark. Android maskable exports use 78% of the original mark's scale on a full-bleed forest field. Keep all essential foreground within the central circle of radius 40% of the image width. Apply launcher shapes only to previews. The tab also ships as 16 and 32 px PNG.

A new artwork revision gets new asset filenames. Keep the manifest URL, install scope, start URL, name and short name stable. The existing worker precaches the new icons with the shell. Older icon paths stay available to previously installed clients. Only the small runtime assets go in `public/`.

## Colour and type

| Use | Light | Dark |
| --- | --- | --- |
| Icon field, page, leaf | Forest `#02482A`, parchment `#FCEDD1`, leaf `#57B850` | Same artwork |
| Welcome background / card | `#FAF8F1` / `#FFFEFA` | `#15221C` / `#1E3026` |
| Headings / secondary text | `#173A2A` / `#53665B` | `#F6EFDD` / `#BFCCBE` |
| Primary action | White on forest | `#163824` on `#B8DCAE` |

Set the wordmark in Iowan Old Style with Georgia and a generic serif fallback. Use the existing system sans for forms and controls. Reserve leaf green for the artwork. Use the darker forest for text on paper. Target WCAG AA contrast of 4.5:1 for ordinary text. Keep visible focus rings. The opaque icon field supports both light and dark surroundings.

## Application

Auth screens own their palette. Use a 64 px mark with a centered wordmark at the welcome, and a 28–32 px mark in navigation. Keep readers, games and study surfaces in their own themes. Use 16 px card corners, 8 px control corners and one soft shadow on the welcome card.

Only the initial HTML mark animates. Its leaf unfolds over 240 ms with cubic-bezier(.2,.7,.3,1). The first React render replaces it as soon as it is ready. Reduced motion shows the final pose. Navigation and auth checks use a static mark. The implementation uses local system fonts and the same SVG across these surfaces.
