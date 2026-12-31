/**
 * AlphaTab needs staff tuning to interpret MusicXML string/fret annotations.
 * When it is absent, some imported string numbers become zero and produce
 * non-finite MIDI event times. Keep the written pitches and other notation,
 * but let the workspace suggest positions instead of assuming a tuning.
 * The original file and stored asset are never changed.
 */
export function normalizeMusicXmlForPlayback(bytes: Uint8Array): {
  bytes: Uint8Array;
  partsWithoutTuning: number[];
  capoByPart: number[];
} {
  const text = new TextDecoder().decode(bytes);
  if (!text.includes("score-partwise") || (!text.includes("technical") && !text.includes("capo"))) {
    return { bytes, partsWithoutTuning: [], capoByPart: [] };
  }
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.documentElement.localName !== "score-partwise" || doc.getElementsByTagName("parsererror").length) {
    return { bytes, partsWithoutTuning: [], capoByPart: [] };
  }
  const parts = Array.from(doc.documentElement.children).filter((element) => element.localName === "part");
  const partsWithoutTuning: number[] = [];
  const capoByPart: number[] = [];
  parts.forEach((part, index) => {
    const capoNode = part.getElementsByTagNameNS("*", "capo")[0];
    const parsedCapo = capoNode ? Number.parseInt(capoNode.textContent?.trim() ?? "", 10) : 0;
    capoByPart.push(Number.isFinite(parsedCapo) && parsedCapo > 0 && parsedCapo <= 12 ? parsedCapo : 0);
    if (part.getElementsByTagNameNS("*", "staff-tuning").length) return;
    let removed = false;
    for (const technical of Array.from(part.getElementsByTagNameNS("*", "technical"))) {
      for (const child of Array.from(technical.children)) {
        if (child.localName !== "string" && child.localName !== "fret") continue;
        technical.removeChild(child);
        removed = true;
      }
    }
    if (removed) partsWithoutTuning.push(index);
  });
  return partsWithoutTuning.length
    ? { bytes: new TextEncoder().encode(new XMLSerializer().serializeToString(doc)), partsWithoutTuning, capoByPart }
    : { bytes, partsWithoutTuning, capoByPart };
}
