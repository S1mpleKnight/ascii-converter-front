export const MAX_HEIGHT = 400
const CELL_ASPECT = 0.6 / 1.05

export function proportionalGridHeight(gridWidth: number, imageWidth: number, imageHeight: number): number {
  const proportional = Math.max(1, Math.round(gridWidth * imageHeight / imageWidth * CELL_ASPECT))
  return Math.min(MAX_HEIGHT, proportional)
}

export function isHeightBelowMinimum(heightInput: string, minHeight: number | null): boolean {
  const parsedHeight = heightInput.trim() === '' ? null : Number(heightInput)
  const heightIsInteger = parsedHeight !== null && Number.isInteger(parsedHeight)
  return minHeight !== null && heightIsInteger && parsedHeight < minHeight
}
