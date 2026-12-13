# GoreeCloud Identity Atlas — development reference

Open [Identity Atlas](../lab/identity-atlas.html) from the local design lab. This is a searchable, read-only source inventory with exact canonical asset links, role details, and an optional local file preview which requires the exact inventoried SHA-256 and byte count. No brand artwork is duplicated or fetched from external sources during page use. An explicit source link opens GitHub. Visual quality, approvals, native packaging and consumer adoption remain independent.

Snapshot source: GoreeCloud/brand-assets revision a6d66c1203e7a84977089c3dfac0ebe15895d99d. Direct recognized SVG names only, excluding archives, candidates, nested native/raster derivatives and unrecognized names. Browser has no direct app-icon.svg in this tree; this does not prove a missing deployed favicon or native icon. Inventory: 21 product directories, 20 direct app icons (12 source subset pass, 8 review required), one app icon not found, 49 recognized core SVG files (15 source subset pass, 34 review required). All visual acceptance unreviewed. A file may have multiple findings; none is a severity rating.

Reproduce without a network call from an already available local brand-assets Git checkout:

    python3 -B scripts/build-identity-atlas.py /path/to/brand-assets a6d66c1203e7a84977089c3dfac0ebe15895d99d > /tmp/identity-atlas.json
    cmp /tmp/identity-atlas.json lab/identity-atlas-snapshot.json

The generator reads exact Git objects, not working-tree files, and emits metadata, never artwork. A future snapshot update requires a deliberate revision change and review; no automatic source replacement. The existing source preflight is narrow and does not certify SVG safety or visual quality.
