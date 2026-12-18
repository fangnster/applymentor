// Loaded only on demand. Worker, models & image stay on this device.
import chinese from "@tesseract.js-data/chi_sim/4.0.0_best_int/chi_sim.traineddata.gz?url";
import english from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";

async function language(url: string, signal: AbortSignal) {
  // The double-click edition embeds these bytes instead of fetching assets.
  const bytes = url.startsWith("data:")
    ? Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0))
    : await fetch(url, {
        signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
      }).then(async (r) => {
        if (!r.ok) throw Error();
        return new Uint8Array(await r.arrayBuffer());
      });
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes.buffer;
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer();
}

async function raster(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap;
    if (width * height > 24000000 || width < 80 || height < 32) throw Error();
    const scale = Math.min(
      2,
      1800 / width,
      6800 / height,
      Math.sqrt(6400000 / (width * height)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), "image/png"),
    );
    return png.arrayBuffer();
  } finally {
    bitmap.close();
  }
}

// A one-use worker bounds WASM memory and makes cancellation immediate.
const run = `
self.onmessage=async ({data:{eng,chi_sim,png}})=>{
  try {
    // The compact Chinese model contains obsolete legacy-engine flags.
    const t=await TesseractCore({printErr:line=>{
      if(!String(line).startsWith("Warning: Parameter not found:")) console.warn(line);
    }});
    for(const [key,value] of Object.entries({eng,chi_sim}))
      t.FS.writeFile('/'+key+'.traineddata',new Uint8Array(value));
    t.FS.writeFile('/input',new Uint8Array(png));
    const api=new t.TessBaseAPI();
    if(api.Init('/','chi_sim+eng',1)!==0)throw Error();
    api.SetPageSegMode(6);
    api.SetImageFile(1,0);
    api.SetSourceResolution(180);
    const text=api.GetUTF8Text();
    self.postMessage({text, confidence:api.MeanTextConf()});
  } catch { self.postMessage({text:''}) }
};`;

export async function screenshotText(
  file: File,
  signal: AbortSignal,
  progress: (files: number) => void,
) {
  signal.throwIfAborted();
  // The engine used to block both dictionaries on slow connections.
  // Only URLs, not asset contents, are present on the normal search page.
  let loaded = 0;
  async function resource<T>(pending: Promise<T>) {
    try {
      const result = await pending;
      signal.throwIfAborted();
      progress(++loaded);
      return result;
    } catch {
      throw Error("resources");
    }
  }
  const [{ default: core }, eng, chi_sim, png] = await Promise.all([
    resource(import("tesseract.js-core/tesseract-core-lstm.wasm.js?raw")),
    resource(language(english, signal)),
    resource(language(chinese, signal)),
    raster(file),
  ]);
  signal.throwIfAborted();
  const url = URL.createObjectURL(
    new Blob([core, "\n", run], { type: "text/javascript" }),
  );
  try {
    const worker = new Worker(url);
    try {
      return await new Promise<string>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(Error()), { once: true });
        worker.onerror = () => reject(Error());
        worker.onmessage = ({ data }) => {
          const text = String(data.text || "")
            .replace(/(?<=[\p{Script=Han}]) +(?=[\p{Script=Han}])/gu, "")
            .trim();
          if (text.length < 8 || data.confidence < 30) reject(Error());
          else resolve(text);
        };
        worker.postMessage({ eng, chi_sim, png }, [eng, chi_sim, png]);
      });
    } finally {
      worker.terminate();
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
