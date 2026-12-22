import {
  ConvertError,
  type Algorithm,
  type Background,
  type ProblemDetails,
  type Ramp,
} from './convert'
import type { ExportFormat } from '../exportFormat'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function exportImage(
  file: File,
  width: number,
  height: number | null,
  background: Background,
  ramp: Ramp,
  format: ExportFormat,
  language: string,
  algorithm: Algorithm,
): Promise<Blob> {
  const body = new FormData()
  body.append('file', file)
  body.append('width', String(width))
  if (height !== null) {
    body.append('height', String(height))
  }
  body.append('background', background)
  body.append('ramp', ramp)
  body.append('format', format)
  body.append('algorithm', algorithm)

  const response = await fetch(`${apiBaseUrl}/api/export`, {
    method: 'POST',
    headers: {
      'Accept-Language': language,
    },
    body,
  })

  if (!response.ok) {
    const problem = await readProblem(response)
    const message = problem?.detail ?? problem?.title ?? response.statusText
    throw new ConvertError(message, problem)
  }

  return await response.blob()
}

async function readProblem(response: Response): Promise<ProblemDetails | null> {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('json')) {
    return null
  }

  try {
    return (await response.json()) as ProblemDetails
  } catch {
    return null
  }
}