export function parseWav(buffer) {
  if (buffer.length < 44 || buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") throw new Error("Expected a WAV audio file.");
  let format, data;
  for (let offset = 12; offset + 8 <= buffer.length;) {
    const type = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (offset + 8 + size > buffer.length) throw new Error("Truncated WAV file.");
    if (type === "fmt ") format = buffer.subarray(offset + 8, offset + 8 + size);
    if (type === "data") data = buffer.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + (size % 2);
  }
  if (!format || format.length < 16 || format.readUInt16LE(0) !== 1 || !data?.length || !format.readUInt32LE(8)) throw new Error("Expected non-empty PCM WAV audio.");
  return { format: format.subarray(0, 16), data, seconds: data.length / format.readUInt32LE(8) };
}
export function joinWav(buffers) {
  const parts = buffers.map(parseWav);
  if (!parts.length || parts.some(p => !p.format.equals(parts[0].format))) throw new Error("Audio formats do not match.");
  const data = Buffer.concat(parts.map(p => p.data));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16); parts[0].format.copy(header, 20);
  header.write("data", 36); header.writeUInt32LE(data.length, 40);
  let start = 0;
  const sceneTimings = parts.map(p => { const scene = { start, end: start + p.seconds }; start = scene.end; return scene; });
  return { bytes: Buffer.concat([header, data]), durationSeconds: start, sceneTimings };
}
