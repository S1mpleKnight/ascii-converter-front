import type { Algorithm } from './api/convert'

export function usesRamp(algorithm: Algorithm): boolean {
  return algorithm !== 'braille'
}