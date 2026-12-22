export type Background = 'dark' | 'light'

export type Ramp = 'short' | 'long'

export type ConvertSuccess = {
  ascii: string
  width: number
  height: number
}

export type ProblemDetails = {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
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

export async function convertImage(
  file: File,
  width: number,
  height: number | null,
  background: Background,
  ramp: Ramp,
  language: string,
): Promise<ConvertSuccess> {
  const body = new FormData()
  body.append('file', file)
  body.append('width', String(width))
  if (height !== null) {
    body.append('height', String(height))
  }
  body.append('background', background)
  body.append('ramp', ramp)

  const response = await fetch(`${apiBaseUrl}/api/convert`, {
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

  return (await response.json()) as ConvertSuccess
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
