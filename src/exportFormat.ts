export type ExportFormat = 'jpeg' | 'png' | 'gif' | 'bmp' | 'tiff' | 'webp'

export const EXPORT_FORMATS: ExportFormat[] = ['jpeg', 'png', 'gif', 'bmp', 'tiff', 'webp']

const MIME_TO_FORMAT: Record<string, ExportFormat> = {
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
  'image/webp': 'webp',
}

const EXTENSION_TO_FORMAT: Record<string, ExportFormat> = {
  jpg: 'jpeg',
  jpeg: 'jpeg',
  png: 'png',
  gif: 'gif',
  bmp: 'bmp',
  tif: 'tiff',
  tiff: 'tiff',
  webp: 'webp',
}

export function exportFormatFromUpload(file: File): ExportFormat {
  const fromMime = MIME_TO_FORMAT[file.type.toLowerCase()]
  if (fromMime) {
    return fromMime
  }
  const leaf = file.name.split(/[/\\]/).pop() ?? ''
  const dot = leaf.lastIndexOf('.')
  const extension = dot >= 0 ? leaf.slice(dot + 1).toLowerCase() : ''
  return EXTENSION_TO_FORMAT[extension] ?? 'png'
}

export function exportExtension(format: ExportFormat): string {
  return format === 'jpeg' ? 'jpg' : format
}
