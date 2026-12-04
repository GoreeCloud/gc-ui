# GoreeCloud UI — Workspace preview

Private, source-level experimental package. Not part of the published Stable 1.0 foundation and not published to a registry. No runtime dependencies or network, storage or telemetry access. Existing GoreeCloud UI CSS tokens are required for rendering; this package does not ship a second theme. It uses original GoreeCloud code under the repository MIT license.

Import the local package only in an explicitly opted-in experimental consumer:

```js
import { chartData, compareSeries, beginReceipt, applyReceipt } from "@goreecloud/ui-workspace-preview";
const counts = [12, 18, 16, 24, 20, 28, 26];
const model = chartData(counts);
const comparison = compareSeries(counts, [9, 13, 17, 14, 19, 22, 18], 2);
let receipt = beginReceipt("demo-1");
// An authenticated host, not this package, establishes authorization.
receipt = applyReceipt(receipt, { operationId: "demo-1", revision: 1, state: "approved" });
```

Use local source or a reviewed locally packed archive only; never resolve this private preview name from a public registry. The chart renderers accept an SVG element and seven bounded values. Consumers must provide accessible labels and equivalent exact data, as demonstrated by the source lab. Receipts validate ordering, operation identity, transitions and completion evidence references; they do not authenticate reports or verify external evidence. Treat identifiers as opaque non-sensitive values; never include credentials or private payloads.

No compatibility freeze, backend authorization, native parity, physical-device acceptance, or Stable promotion is implied. The stable root package export map and tarball remain unchanged.
