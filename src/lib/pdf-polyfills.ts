// pdf.js references these browser globals at module-evaluation time even
// when only extracting text (no rendering), which crashes on Vercel's Node
// runtime. Minimal no-op stubs satisfy the reference without pulling in a
// full native canvas dependency we don't need for text-only extraction.
if (typeof globalThis.DOMMatrix === "undefined") {
  // @ts-expect-error minimal stub, text-only extraction never exercises this
  globalThis.DOMMatrix = class DOMMatrix {};
}
if (typeof globalThis.ImageData === "undefined") {
  // @ts-expect-error minimal stub, text-only extraction never exercises this
  globalThis.ImageData = class ImageData {};
}
if (typeof globalThis.Path2D === "undefined") {
  // @ts-expect-error minimal stub, text-only extraction never exercises this
  globalThis.Path2D = class Path2D {};
}

export {};
