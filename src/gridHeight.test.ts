import { expect, test } from 'vitest'
import { isHeightBelowMinimum, proportionalGridHeight } from './gridHeight'

test('height below the proportional minimum is rejected and a blank height stays allowed', () => {
  const minHeight = proportionalGridHeight(100, 100, 100)
  expect(minHeight).toBe(57)
  expect(isHeightBelowMinimum('56', minHeight)).toBe(true)
  expect(isHeightBelowMinimum('', minHeight)).toBe(false)
})
