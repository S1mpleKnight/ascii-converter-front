import i18n from '../i18n'

export type Background = 'dark' | 'light'

export type Ramp = 'short' | 'long'

export type Algorithm = 'brightness' | 'braille'

export const JOB_ACCESS_TOKEN_HEADER = 'X-Job-Access-Token'

export type ConvertSuccess = {
  ascii: string
  width: number
  height: number
  jobId: string
  accessToken: string
}

export type ProblemDetails = {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  code?: string
}

export type ConvertJobAccepted = {
  jobId: string
  accessToken: string
  status: string
}

export type ConvertJobView = {
  jobId: string
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'
  ascii?: string
  width?: number
  height?: number
  problem?: ProblemDetails
}

export class ConvertError extends Error {
  problem: ProblemDetails | null

  constructor(message: string, problem: ProblemDetails | null) {
    super(message)
    this.name = 'ConvertError'
    this.problem = problem
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const pollIntervalMs = 500
const pollBackoffFactor = 1.5
const pollIntervalMaxMs = 2_000
const pollTimeoutMs = 300_000

export async function convertImage(
  file: File,
  width: number,
  height: number | null,
  background: Background,
  ramp: Ramp,
  language: string,
  signal?: AbortSignal,
  timeoutMessage = 'The conversion took too long. Try a smaller image or try again.',
  algorithm: Algorithm = 'brightness',
): Promise<ConvertSuccess> {
  const accepted = await submitConvertJob(
    file,
    width,
    height,
    background,
    ramp,
    language,
    signal,
    algorithm,
  )
  const result = await waitForConvertJob(
    accepted.jobId,
    accepted.accessToken,
    language,
    signal,
    timeoutMessage,
  )
  return { ...result, jobId: accepted.jobId, accessToken: accepted.accessToken }
}

export async function submitConvertJob(
  file: File,
  width: number,
  height: number | null,
  background: Background,
  ramp: Ramp,
  language: string,
  signal?: AbortSignal,
  algorithm: Algorithm = 'brightness',
): Promise<ConvertJobAccepted> {
  const body = convertForm(file, width, height, background, ramp, algorithm)
  const response = await fetch(`${apiBaseUrl}/api/convert/jobs`, {
    method: 'POST',
    headers: {
      'Accept-Language': language,
    },
    body,
    signal,
  })

  if (!response.ok) {
    throw await convertError(response, language)
  }

  return (await response.json()) as ConvertJobAccepted
}

export async function waitForConvertJob(
  jobId: string,
  accessToken: string,
  language: string,
  signal?: AbortSignal,
  timeoutMessage = 'The conversion took too long. Try a smaller image or try again.',
): Promise<ConvertSuccess> {
  const deadline = Date.now() + pollTimeoutMs
  let interval = pollIntervalMs
  while (Date.now() < deadline) {
    throwIfAborted(signal)
    const response = await fetch(`${apiBaseUrl}/api/convert/jobs/${jobId}`, {
      headers: {
        'Accept-Language': language,
        [JOB_ACCESS_TOKEN_HEADER]: accessToken,
      },
      signal,
    })
    if (!response.ok) {
      throw await convertError(response, language)
    }
    const job = (await response.json()) as ConvertJobView
    if (job.status === 'SUCCEEDED') {
      if (job.ascii === undefined || job.width === undefined || job.height === undefined) {
        throw new ConvertError('The converter finished without an ASCII result.', null)
      }
      return { ascii: job.ascii, width: job.width, height: job.height, jobId, accessToken }
    }
    if (job.status === 'FAILED') {
      const problem = job.problem ?? null
      const message = problem?.detail ?? problem?.title ?? 'Conversion failed'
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

function convertForm(
  file: File,
  width: number,
  height: number | null,
  background: Background,
  ramp: Ramp,
  algorithm: Algorithm,
): FormData {
  const body = new FormData()
  body.append('file', file)
  body.append('width', String(width))
  if (height !== null) {
    body.append('height', String(height))
  }
  body.append('background', background)
  body.append('ramp', ramp)
  body.append('algorithm', algorithm)
  return body
}

export async function convertError(response: Response, language: string): Promise<ConvertError> {
  const problem = await readProblem(response)
  const message =
    problem?.detail ?? problem?.title ?? fallbackHttpMessage(response.status, response.statusText, language)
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

function fallbackHttpMessage(status: number, statusText: string, language: string): string {
  if (status === 429) {
    return i18n.t('tooManyRequests', { lng: language })
  }
  if (status === 409) {
    return i18n.t('conflict', { lng: language })
  }
  return statusText
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('The conversion was cancelled.', 'AbortError')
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
      reject(new DOMException('The conversion was cancelled.', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}