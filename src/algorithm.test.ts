import { expect, test } from 'vitest'
import { usesRamp } from './algorithm'

test('ramp stays visible for brightness', () => {
  expect(usesRamp('brightness')).toBe(true)
})

test('ramp is hidden for braille', () => {
  expect(usesRamp('braille')).toBe(false)
})