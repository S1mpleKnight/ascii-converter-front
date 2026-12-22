import { expect, test } from 'vitest'
import { exportFileName } from './exportFileName'

test('download names drop illegal characters and path pieces', () => {
  expect(exportFileName('holiday:photo.png', '-ascii.txt')).toBe('holidayphoto-ascii.txt')
  expect(exportFileName('..\\secret.png', '-ascii.txt')).toBe('secret-ascii.txt')
  expect(exportFileName('../folder/pic.png', '-ascii.txt')).toBe('pic-ascii.txt')
  expect(exportFileName('..', '-ascii.txt')).toBe('ascii.txt')
})
