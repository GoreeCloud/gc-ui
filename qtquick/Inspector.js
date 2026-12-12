.pragma library
function inspectSample(sample) {
    if (sample === null) return null
    if (!sample || typeof sample.name !== "string" || !sample.name.trim() ||
        typeof sample.kind !== "string" || !sample.kind.trim() ||
        typeof sample.body !== "string" || typeof sample.favorite !== "boolean")
        throw new TypeError("Invalid sample metadata")
    return Object.freeze({name:sample.name, kind:sample.kind,
        lines:sample.body === "" ? 0 : sample.body.split(/\r\n|\r|\n/).length,
        favorite:sample.favorite})
}
