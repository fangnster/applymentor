import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?raw";

// The worker ships in the local bundle, including when opened via file://.
export async function pdfText(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());
  const url = URL.createObjectURL(
    new Blob([worker], { type: "text/javascript" }),
  );
  try {
    GlobalWorkerOptions.workerSrc = url;
    const task = getDocument({
      data,
      useWorkerFetch: false,
      disableFontFace: true,
      isEvalSupported: false,
      verbosity: 0,
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 50) throw Error("pages");
      let text = "";
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const { items } = await page.getTextContent();
        for (const item of items) {
          if ("str" in item) text += item.str + (item.hasEOL ? "\n" : "");
          if (text.length > 160000) throw Error("length");
        }
        text += "\n";
      }
      return text
        .replace(/(?<=[\u3400-\u9fff])[ \t]+(?=[\u3400-\u9fff])/g, "")
        .replace(/[ \t]+\n/g, "\n");
    } finally {
      await task.destroy();
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
