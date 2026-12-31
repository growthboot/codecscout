export type Format = 'jpeg' | 'webp' | 'avif' | 'png'

export interface Pixels {
  /** Packed sRGB triplets, one byte per channel. */
  data: Uint8Array
  width: number
  height: number
}

export interface Prediction {
  format: Format
  options: { quality?: number, lossless?: boolean, effort?: number }
  estimatedScore: number
}

export function predict(
  image: Pixels,
  options?: { target?: number, formats?: readonly Format[] }
): Prediction
