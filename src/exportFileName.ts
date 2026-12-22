function withoutIllegalFileChars(value: string): string {
  let cleaned = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code <= 31 || code === 127 || '\\/:*?"<>|'.includes(char)) {
      continue
    }
    cleaned += char
  }
  return cleaned
}

export function exportFileName(uploadedName: string, suffix: string): string {
  const leaf = uploadedName.split(/[/\\]/).pop() ?? ''
  const dot = leaf.lastIndexOf('.')
  const stem = withoutIllegalFileChars(dot > 0 ? leaf.slice(0, dot) : leaf).replace(/[ .]+$/g, '')
  if (stem === '') {
    return suffix.startsWith('-') ? suffix.slice(1) : suffix
  }
  return `${stem}${suffix}`
}
