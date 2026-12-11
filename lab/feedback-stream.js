// Source-preview primitives; no persistent data, network destinations or package API.
export function scrollPercent(top, height, viewport) {
  if (![top,height,viewport].every(Number.isFinite) || height < 0 || viewport < 0) throw new TypeError("Invalid scroll geometry");
  const max = height - viewport;
  return max <= 0 ? 0 : Math.round(100 * Math.min(max,Math.max(0,top))/max);
}

export async function readTextStream(response, {signal, onChunk = () => {}, limit = 65536} = {}) {
  if (!response?.ok || !response.body) throw new Error("Resource unavailable");
  if (!Number.isSafeInteger(limit) || limit <= 0) throw new RangeError("Invalid limit");
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let bytes = 0;
  let text = "";
  const abort = () => { void reader.cancel().catch(()=>{}); };
  signal?.addEventListener("abort",abort,{once:true});
  try {
    signal?.throwIfAborted();
    while (true) {
      const result = await reader.read();
      signal?.throwIfAborted();
      if (result.done) break;
      bytes += result.value.byteLength;
      if (bytes > limit) throw new RangeError("Resource exceeds preview limit");
      const chunk = decoder.decode(result.value,{stream:true});
      text += chunk;
      onChunk(chunk,bytes);
    }
    const tail = decoder.decode();
    text += tail;
    if (tail) onChunk(tail,bytes);
    return {bytes,text};
  } catch (error) {
    await reader.cancel().catch(()=>{});
    throw error;
  } finally {
    signal?.removeEventListener("abort",abort);
    reader.releaseLock();
  }
}
