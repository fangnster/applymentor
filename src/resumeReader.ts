// Only read the text stream needed by the editor. No embedded images, macros or URLs.
const limit = 6 * 1024 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("format");
}
async function member(file: File, path: string) {
  const bytes = new Uint8Array(await file.arrayBuffer()),
    view = new DataView(bytes.buffer);
  const u16 = (i: number) => view.getUint16(i, true),
    u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.length - 22;
  while (end >= 0 && end >= bytes.length - 65557 && u32(end) !== 0x06054b50)
    end--;
  check(end >= 0 && u32(end) === 0x06054b50);
  let at = u32(end + 16);
  for (let i = 0; i < u16(end + 10); i++) {
    check(u32(at) === 0x02014b50);
    const size = u32(at + 20),
      length = u32(at + 24),
      name = u16(at + 28),
      local = u32(at + 42);
    if (decoder.decode(bytes.subarray(at + 46, at + 46 + name)) === path) {
      check(!(u16(at + 8) & 1) && u32(local) === 0x04034b50 && length <= limit);
      const start = local + 30 + u16(local + 26) + u16(local + 28);
      check(start + size <= bytes.length);
      const data = bytes.slice(start, start + size);
      if (u16(at + 10) === 0) {
        check(data.length === length);
        return data;
      }
      check(u16(at + 10) === 8);
      const stream = new Blob([data])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
        .getReader();
      const dst = new Uint8Array(length);
      let n = 0;
      for (;;) {
        const chunk = await stream.read();
        if (chunk.done) break;
        dst.set(chunk.value, n);
        n += chunk.value.length;
      }
      check(n === length);
      return dst;
    }
    at += 46 + name + u16(at + 30) + u16(at + 32);
  }
  throw Error("missing");
}
class Bytes {
  pos = 0;
  data: Uint8Array;
  constructor(data: Uint8Array) {
    this.data = data;
  }
  get left() {
    return this.data.length - this.pos;
  }
  take(n: number) {
    check(n >= 0 && n <= this.left);
    this.pos += n;
    return this.data.subarray(this.pos - n, this.pos);
  }
  little(n: number) {
    let value = 0;
    for (let i = 0; i < n; i++) value += this.take(1)[0] * 256 ** i;
    return value;
  }
  variable() {
    let v = 0;
    for (let i = 0; i < 10; i++) {
      const b = this.little(1);
      v += (b & 127) * 128 ** i;
      if (b < 128) return v;
    }
    throw Error("varint");
  }
  *fields(): Generator<[number, Uint8Array | number]> {
    while (this.left) {
      const k = this.variable(),
        tag = k % 8;
      check(k >= 8);
      if (tag === 0) yield [Math.floor(k / 8), this.variable()];
      else {
        check([1, 2, 5].includes(tag));
        yield [
          Math.floor(k / 8),
          this.take(tag === 2 ? this.variable() : tag === 1 ? 8 : 4),
        ];
      }
    }
  }
}
// Pages iWork archives use Snappy blocks followed by protobuf object records.
function pagesText(bytes: Uint8Array) {
  const stream = new Bytes(bytes),
    out = new Uint8Array(limit);
  let used = 0;
  while (stream.left) {
    check(stream.little(1) === 0);
    const block = new Bytes(stream.take(stream.little(3)));
    const start = used,
      end = start + block.variable();
    check(end <= limit);
    while (block.left) {
      const c = block.little(1),
        kind = c & 3,
        v = c >>> 2;
      if (!kind) {
        const n = 1 + (v >= 60 ? block.little(v - 59) : v);
        check(used + n <= end);
        out.set(block.take(n), used);
        used += n;
      } else {
        const offset =
          block.little(1 << (kind - 1)) + (kind === 1 ? (c & 224) << 3 : 0);
        const n = kind === 1 ? (v & 7) + 4 : v + 1;
        check(offset > 0 && offset <= used - start && used + n <= end);
        for (let j = 0; j < n; j++) {
          out[used] = out[used - offset];
          used++;
        }
      }
    }
    check(used === end);
  }
  const src = new Bytes(out.subarray(0, used));
  let body = "";
  while (src.left) {
    const header = new Bytes(src.take(src.variable()));
    for (const [key, value] of header.fields()) {
      if (key !== 2 || typeof value === "number") continue;
      const meta = new Map(new Bytes(value).fields()),
        n = meta.get(3);
      check(typeof n === "number");
      const record = src.take(n);
      if (meta.get(1) !== 2001) continue;
      const text = Array.from(new Bytes(record).fields())
        .filter(([field, v]) => field === 3 && typeof v !== "number")
        .map(([, v]) => decoder.decode(v as Uint8Array))
        .join("");
      if (text.length > body.length) body = text;
    }
  }
  return body;
}
export async function resumeText(file: File) {
  check(file.size > 0 && file.size <= 24 * 1024 * 1024);
  const ext = file.name.toLowerCase().split(".").pop();
  let text = "";
  if (ext === "pdf") text = await (await import("./pdfText")).pdfText(file);
  else if (ext === "pages")
    text = pagesText(await member(file, "Index/Document.iwa"));
  else if (ext === "docx") {
    const xml = decoder.decode(await member(file, "word/document.xml"));
    check(!/<!DOCTYPE|<!ENTITY/i.test(xml));
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    check(!doc.querySelector("parsererror"));
    text = Array.from(doc.getElementsByTagNameNS("*", "p"), (p) =>
      Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
        "",
      ),
    ).join("\n");
  } else if (ext === "txt" || ext === "md")
    text = decoder.decode(await file.arrayBuffer());
  text = text.replace(/\r\n?/g, "\n").trim();
  check(text.length > 0 && text.length <= 80000);
  return text;
}
