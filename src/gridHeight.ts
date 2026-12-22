export const MAX_HEIGHT = 400
export const CELL_ASPECT = 0.6 / 1.05
export const BRAILLE_CELL_ASPECT = (1200 / 2048) / 1.05

export function proportionalGridHeight(
  gridWidth: number,
  imageWidth: number,
  imageHeight: number,
  cellAspect = CELL_ASPECT,
): number {
  const proportional = Math.max(1, Math.round(gridWidth * imageHeight / imageWidth * cellAspect))
  return Math.min(MAX_HEIGHT, proportional)
}

export function isHeightBelowMinimum(heightInput: string, minHeight: number | null): boolean {
  const parsedHeight = heightInput.trim() === '' ? null : Number(heightInput)
  const heightIsInteger = parsedHeight !== null && Number.isInteger(parsedHeight)
  return minHeight !== null && heightIsInteger && parsedHeight < minHeight
}
