import { expect, test } from 'vitest'
import { BRAILLE_CELL_ASPECT, isHeightBelowMinimum, proportionalGridHeight } from './gridHeight'

test('height below the proportional minimum is rejected and a blank height stays allowed', () => {
  const minHeight = proportionalGridHeight(100, 100, 100)
  expect(minHeight).toBe(57)
  expect(isHeightBelowMinimum('56', minHeight)).toBe(true)
  expect(isHeightBelowMinimum('', minHeight)).toBe(false)
})

test('a square Braille grid uses the Cascadia Mono cell aspect', () => {
  expect(BRAILLE_CELL_ASPECT).toBe((1200 / 2048) / 1.05)
  expect(proportionalGridHeight(100, 100, 100, BRAILLE_CELL_ASPECT)).toBe(56)
})
