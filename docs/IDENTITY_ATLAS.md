# GoreeCloud Identity Atlas — development reference

Open [Identity Atlas](../lab/identity-atlas.html) from the local design lab. This is a searchable, read-only source inventory with exact canonical asset links, role details, and an optional local file preview which requires the exact inventoried SHA-256 and byte count. No brand artwork is duplicated or fetched from external sources during page use. An explicit source link opens GitHub. Visual quality, approvals, native packaging and consumer adoption remain independent.

Snapshot source: GoreeCloud/brand-assets revision cd114429fab6021a841525f7ac7119da18a43bf3. Direct recognized SVG names only, excluding archives, candidates, nested native/raster derivatives and unrecognized names. Browser and GoreeShield have no direct app-icon.svg in this tree; this does not prove a missing deployed favicon or native icon. Inventory: 21 product directories, 19 direct app icons (12 source subset pass, 7 review required), two app icons not found, 47 recognized core SVG files (15 source subset pass, 32 review required). All visual acceptance unreviewed. A file may have multiple findings; none is a severity rating.

Reproduce without a network call from an already available local brand-assets Git checkout:

    python3 -B scripts/build-identity-atlas.py /path/to/brand-assets cd114429fab6021a841525f7ac7119da18a43bf3 > /tmp/identity-atlas.json
    cmp /tmp/identity-atlas.json lab/identity-atlas-snapshot.json

The generator reads exact Git objects, not working-tree files, and emits metadata, never artwork. A future snapshot update requires a deliberate revision change and review; no automatic source replacement. The existing source preflight is narrow and does not certify SVG safety or visual quality.

## Local development evidence — December 13, 2026

Exact snapshot reproduction matched byte for byte. Isolated Chromium headless-shell scenarios at 1440px light, 390px dark and 320px light passed inventory totals, query and status filters, missing and empty states, exact source navigation targets, same-size hash-mismatch rejection, valid local image decoding, preview invalidation, focus navigation and horizontal fit (including the full verified hash). The Studio scenarios were rerun alongside the Atlas after the merge integration; all six passed. Initial top-of-page screenshots were inspected and mobile spacing and inspector navigation refined; the updated top and inspector screenshots were reinspected at all three widths. Full source check passed 373 tests. No native, physical-device, complete screen-reader, cross-engine or hosted qualification of this Atlas increment claimed.
