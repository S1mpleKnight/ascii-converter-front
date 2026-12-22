import { expect, test } from 'vitest'
import { exportExtension, exportFormatFromUpload } from './exportFormat'

test('upload type becomes the default export format', () => {
  expect(exportFormatFromUpload(new File([], 'photo.JPEG', { type: 'image/jpeg' }))).toBe('jpeg')
  expect(exportFormatFromUpload(new File([], 'sheet.webp', { type: '' }))).toBe('webp')
  expect(exportFormatFromUpload(new File([], 'scan.tif', { type: 'image/tiff' }))).toBe('tiff')
  expect(exportExtension('jpeg')).toBe('jpg')
  expect(exportExtension('png')).toBe('png')
})
