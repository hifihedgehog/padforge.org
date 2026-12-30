/* Packs files of this site into one ZIP, in the browser, and hands it over as a
   download: await pack('E04.zip', [['E04/plan.pdf', 'plan.pdf'], …]). Word,
   PowerPoint and PDF files are packed inside already, so they are stored as they are. */
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1;
  return n;
});
const crc = bytes => {
  let c = ~0;
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ c >>> 8;
  return ~c >>> 0;
};

export async function pack(name, files) {
  const got = await Promise.all(files.map(async ([path, url]) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return [new TextEncoder().encode(path), new Uint8Array(await r.arrayBuffer())];
  }));
  const now = new Date();
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
  const day = Math.max(0, now.getFullYear() - 1980) << 9 | now.getMonth() + 1 << 5 | now.getDate();
  // One entry's facts stand in front of its bytes and once more in the list at the end.
  const facts = (size, path, bytes, sum) => {
    const v = new DataView(new ArrayBuffer(size));
    const at = size === 46 ? 6 : 4;
    if (size === 46) v.setUint16(4, 20, true);
    v.setUint32(0, size === 46 ? 0x02014b50 : 0x04034b50, true);
    v.setUint16(at, 20, true);
    v.setUint16(at + 2, 0x800, true);
    v.setUint16(at + 6, time, true);
    v.setUint16(at + 8, day, true);
    v.setUint32(at + 10, sum, true);
    v.setUint32(at + 14, bytes.length, true);
    v.setUint32(at + 18, bytes.length, true);
    v.setUint16(at + 22, path.length, true);
    return v;
  };
  const parts = [], list = [];
  let at = 0, listed = 0;
  for (const [path, bytes] of got) {
    const sum = crc(bytes), entry = facts(46, path, bytes, sum);
    entry.setUint32(42, at, true);
    parts.push(facts(30, path, bytes, sum), path, bytes);
    list.push(entry, path);
    at += 30 + path.length + bytes.length;
    listed += 46 + path.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, got.length, true);
  end.setUint16(10, got.length, true);
  end.setUint32(12, listed, true);
  end.setUint32(16, at, true);
  const url = URL.createObjectURL(new Blob([...parts, ...list, end], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
