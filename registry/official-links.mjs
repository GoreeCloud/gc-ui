// Source-only experimental contract. The registry is reviewed repository data, not remote or user input.
const SOCIAL_IDS = ["instagram", "threads", "tiktok", "x", "reddit", "pinterest"];
const SOCIAL_LABELS = ["Instagram", "Threads", "TikTok", "X", "Reddit", "Pinterest"];
const fail = () => { throw new TypeError("Invalid official-links registry"); };
const keys = (o, names) => {
  if (!o || typeof o !== "object" || Array.isArray(o) ||
      Object.keys(o).sort().join(",") !== [...names].sort().join(",")) fail();
};
const plain = s => typeof s === "string" && s.length > 0 && s.length <= 100 &&
  !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(s);
function socialPath(id, handle) {
  if (id === "reddit") {
    if (!/^u\/[A-Za-z0-9_-]{1,30}$/.test(handle)) fail();
    return ["https://www.reddit.com/user/" + handle.slice(2) + "/"];
  }
  if (!/^@[A-Za-z0-9_.]{1,30}$/.test(handle)) fail();
  const name = handle.slice(1);
  switch (id) {
    case "instagram": return ["https://www.instagram.com/" + name + "/"];
    case "threads": return ["https://www.threads.com/" + handle, "https://www.threads.net/" + handle];
    case "tiktok": return ["https://www.tiktok.com/" + handle];
    case "x": return ["https://x.com/" + name];
    case "pinterest": return ["https://www.pinterest.com/" + name + "/"];
    default: fail();
  }
}
export function validateOfficialLinks(registry) {
  keys(registry, ["schemaVersion", "reviewedOn", "ecosystem", "social", "products"]);
  if (registry.schemaVersion !== 1 || typeof registry.reviewedOn !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(registry.reviewedOn)) fail();
  if (!Array.isArray(registry.ecosystem) || registry.ecosystem.length !== 2 ||
      !Array.isArray(registry.social) || registry.social.length !== SOCIAL_IDS.length ||
      !Array.isArray(registry.products) || !registry.products.length || registry.products.length > 256) fail();
  const expected = [
    ["website", "GoreeCloud website", "https://www.goreecloud.com"],
    ["github", "GoreeCloud GitHub", "https://github.com/GoreeCloud"]
  ];
  registry.ecosystem.forEach((r, i) => {
    keys(r, ["id", "label", "url", "status"]);
    if (r.id !== expected[i][0] || r.label !== expected[i][1] ||
        r.url !== expected[i][2] || r.status !== "confirmed") fail();
  });
  registry.social.forEach((r, i) => {
    keys(r, ["id", "label", "handle", "url", "status"]);
    if (r.id !== SOCIAL_IDS[i] || r.label !== SOCIAL_LABELS[i] || !plain(r.handle)) fail();
    const paths = socialPath(r.id, r.handle);
    if (r.status === "pending") { if (r.url !== null) fail(); }
    else if (r.status !== "documented" || !paths.includes(r.url)) fail();
  });
  const ids = new Set(), repositories = new Set();
  for (const r of registry.products) {
    keys(r, ["id", "label", "repository", "url"]);
    if (typeof r.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(r.id) ||
        !plain(r.label) || typeof r.repository !== "string" ||
        !/^GoreeCloud\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(r.repository) ||
        r.url !== "https://github.com/" + r.repository || ids.has(r.id) ||
        repositories.has(r.repository.toLowerCase())) fail();
    ids.add(r.id); repositories.add(r.repository.toLowerCase());
  }
  return true;
}
// No network, storage, navigation or DOM effects. Consumers must explicitly activate a confirmed destination.
export function projectOfficialLinks(registry, productId) {
  validateOfficialLinks(registry);
  if (typeof productId !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(productId)) fail();
  const product = registry.products.find(r => r.id === productId);
  const rows = [
    ...registry.ecosystem.map(r => ({ ...r, group: "ecosystem" })),
    { id: "product-repository", label: product ? product.label + " GitHub repository" : "Product GitHub repository",
      url: product ? product.url : null, status: product ? "confirmed" : "pending", group: "product" },
    ...registry.social.map(r => ({ ...r, group: "social" }))
  ];
  return Object.freeze(rows.map(r => Object.freeze(r)));
}
