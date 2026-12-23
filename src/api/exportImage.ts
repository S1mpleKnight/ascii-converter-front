import { ConvertError, type ProblemDetails } from './convert'
import type { ExportFormat } from '../exportFormat'

export type ExportJobAccepted = {
  exportJobId: string
  status: string
}

export type ExportJobView = {
  exportJobId: string
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'
  problem?: ProblemDetails
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const pollIntervalMs = 500
const pollBackoffFactor = 1.5
const pollIntervalMaxMs = 2_000
const pollTimeoutMs = 300_000

export async function exportImage(
  convertJobId: string,
  format: ExportFormat,
  language: string,
  signal?: AbortSignal,
  timeoutMessage = 'The export took too long. Try again.',
): Promise<Blob> {
  const accepted = await submitExportJob(convertJobId, format, language, signal)
  await waitForExportJob(accepted.exportJobId, language, signal, timeoutMessage)
  return downloadExportFile(accepted.exportJobId, language, signal)
}

export async function submitExportJob(
  convertJobId: string,
  format: ExportFormat,
  language: string,
  signal?: AbortSignal,
): Promise<ExportJobAccepted> {
  const response = await fetch(`${apiBaseUrl}/api/export/jobs`, {
    method: 'POST',
    headers: {
      'Accept-Language': language,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ convertJobId, format }),
    signal,
  })

  if (!response.ok) {
    throw await exportError(response)
  }

  return (await response.json()) as ExportJobAccepted
}

export async function waitForExportJob(
  exportJobId: string,
  language: string,
  signal?: AbortSignal,
  timeoutMessage = 'The export took too long. Try again.',
): Promise<void> {
  const deadline = Date.now() + pollTimeoutMs
  let interval = pollIntervalMs
  while (Date.now() < deadline) {
    throwIfAborted(signal)
    const response = await fetch(`${apiBaseUrl}/api/export/jobs/${exportJobId}`, {
      headers: {
        'Accept-Language': language,
      },
      signal,
    })
    if (!response.ok) {
      throw await exportError(response)
    }
    const job = (await response.json()) as ExportJobView
    if (job.status === 'SUCCEEDED') {
      return
    }
    if (job.status === 'FAILED') {
      const problem = job.problem ?? null
      const message = problem?.detail ?? problem?.title ?? 'Export failed'
      throw new ConvertError(message, problem)
    }
    const remaining = deadline - Date.now()
    if (remaining <= 0) {
      break
    }
    await sleep(Math.min(interval, remaining), signal)
    interval = Math.min(pollIntervalMaxMs, Math.round(interval * pollBackoffFactor))
  }
  throw new ConvertError(timeoutMessage, null)
}

export async function downloadExportFile(
  exportJobId: string,
  language: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await fetch(`${apiBaseUrl}/api/export/jobs/${exportJobId}/file`, {
    headers: {
      'Accept-Language': language,
    },
    signal,
  })

  if (!response.ok) {
    throw await exportError(response)
  }

  return await response.blob()
}

async function exportError(response: Response): Promise<ConvertError> {
  const problem = await readProblem(response)
  const message = problem?.detail ?? problem?.title ?? response.statusText
  return new ConvertError(message, problem)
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

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('The export was cancelled.', 'AbortError')
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(new DOMException('The export was cancelled.', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
