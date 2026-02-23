export interface PdfConversionResult {
  imageUrl: string
  file: File | null
  error?: string
}

let pdfjsLib: any = null

async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib

  const lib = await import("pdfjs-dist")
  pdfjsLib = lib

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString()

  return pdfjsLib
}

export async function convertPdfToImage(
  file: File
): Promise<PdfConversionResult> {
  try {
    const lib = await loadPdfJs()

    const buffer = await file.arrayBuffer()

    const pdf = await lib.getDocument({
      data: buffer,
      useWorkerFetch: false,
      isEvalSupported: false
    }).promise

    const page = await pdf.getPage(1)

    const viewport = page.getViewport({ scale: 2 })

    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")

    if (!context) {
      return {
        imageUrl: "",
        file: null,
        error: "Canvas not supported"
      }
    }

    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({
      canvasContext: context,
      viewport
    }).promise

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png", 1)
    )

    if (!blob) {
      return {
        imageUrl: "",
        file: null,
        error: "Blob creation failed"
      }
    }

    const imageFile = new File(
      [blob],
      file.name.replace(/\.pdf$/i, ".png"),
      { type: "image/png" }
    )

    return {
      imageUrl: URL.createObjectURL(blob),
      file: imageFile
    }
  } catch (err) {
    console.error("PDF conversion error:", err)

    return {
      imageUrl: "",
      file: null,
      error: "Failed to convert PDF to image"
    }
  }
}