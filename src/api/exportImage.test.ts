import { afterEach, expect, test, vi } from 'vitest'
import { ConvertError, JOB_ACCESS_TOKEN_HEADER } from './convert'
import { exportImage } from './exportImage'

const CONVERT_ACCESS_TOKEN = 'convert-token-a'
const EXPORT_ACCESS_TOKEN = 'export-token-b'

function acceptedExport(exportJobId: string) {
  return jsonResponse(202, { exportJobId, accessToken: EXPORT_ACCESS_TOKEN, status: 'QUEUED' })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('export submits a job, polls until success, and downloads the file', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(acceptedExport('export-1'))
    .mockResolvedValueOnce(
      jsonResponse(200, { exportJobId: 'export-1', status: 'RUNNING' }),
    )
    .mockResolvedValueOnce(
      jsonResponse(200, { exportJobId: 'export-1', status: 'SUCCEEDED' }),
    )
    .mockResolvedValueOnce(
      new Response(new Blob(['png-bytes'], { type: 'image/png' }), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  const pending = exportImage('job-1', CONVERT_ACCESS_TOKEN, 'png', 'en')
  await vi.runAllTimersAsync()
  const blob = await pending

  expect(await blob.text()).toBe('png-bytes')
  expect(fetchMock).toHaveBeenCalledTimes(4)
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/export/jobs')
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: 'POST',
    body: JSON.stringify({ convertJobId: 'job-1', format: 'png' }),
    headers: { [JOB_ACCESS_TOKEN_HEADER]: CONVERT_ACCESS_TOKEN },
  })
  expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
    headers: { [JOB_ACCESS_TOKEN_HEADER]: EXPORT_ACCESS_TOKEN },
  })
  expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/export/jobs/export-1')
  expect(String(fetchMock.mock.calls[3]?.[0])).toContain('/api/export/jobs/export-1/file')
})

test('failed export job surfaces problem detail', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(acceptedExport('export-2'))
    .mockResolvedValueOnce(
      jsonResponse(200, {
        exportJobId: 'export-2',
        status: 'FAILED',
        problem: {
          title: 'Export failed',
          detail: 'The finished convert job could not be rendered.',
          status: 422,
        },
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  const pending = exportImage('job-2', CONVERT_ACCESS_TOKEN, 'png', 'en')
  const assertion = expect(pending).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'The finished convert job could not be rendered.' &&
      caught.problem?.title === 'Export failed'
    )
  })
  await vi.runAllTimersAsync()
  await assertion
})

test('export keeps polling after 60s while the job is still queued or running', async () => {
  vi.useFakeTimers()
  const startedAt = Date.now()
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/export/jobs')) {
      return acceptedExport('export-3')
    }
    if (url.endsWith('/file')) {
      return new Response(new Blob(['png-bytes'], { type: 'image/png' }), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      })
    }
    if (Date.now() - startedAt < 61_000) {
      return jsonResponse(200, { exportJobId: 'export-3', status: 'RUNNING' })
    }
    return jsonResponse(200, { exportJobId: 'export-3', status: 'SUCCEEDED' })
  })
  vi.stubGlobal('fetch', fetchMock)

  const pending = exportImage('job-3', CONVERT_ACCESS_TOKEN, 'png', 'en')
  await vi.advanceTimersByTimeAsync(70_000)
  const blob = await pending

  expect(await blob.text()).toBe('png-bytes')
})

test('export-not-ready 409 surfaces problem detail', async () => {
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(acceptedExport('export-3'))
    .mockResolvedValueOnce(jsonResponse(200, { exportJobId: 'export-3', status: 'SUCCEEDED' }))
    .mockResolvedValueOnce(
      jsonResponse(409, {
        title: 'Export not ready',
        detail: 'The export job has not finished yet.',
        status: 409,
        code: 'export-not-ready',
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  await expect(exportImage('job-3', CONVERT_ACCESS_TOKEN, 'png', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'The export job has not finished yet.' &&
      caught.problem?.code === 'export-not-ready'
    )
  })
})

test('nginx 429 on export surfaces retry message', async () => {
  const fetchMock = vi.fn()
  fetchMock.mockResolvedValueOnce(
    jsonResponse(429, {
      title: 'Too many requests',
      detail: 'Too many requests from this address. Wait a moment and try again.',
      status: 429,
      code: 'rate-limited',
    }),
  )
  vi.stubGlobal('fetch', fetchMock)

  await expect(exportImage('job-4', CONVERT_ACCESS_TOKEN, 'png', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'Too many requests from this address. Wait a moment and try again.' &&
      caught.problem?.code === 'rate-limited'
    )
  })
})

test('export submit failure surfaces Problem Details', async () => {
  const fetchMock = vi.fn()
  fetchMock.mockResolvedValueOnce(
    jsonResponse(404, {
      title: 'Convert job not found',
      detail: 'No finished convert job matches that id.',
      status: 404,
    }),
  )
  vi.stubGlobal('fetch', fetchMock)

  await expect(exportImage('missing-job', CONVERT_ACCESS_TOKEN, 'png', 'en')).rejects.toSatisfy(
    (caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'No finished convert job matches that id.' &&
      caught.problem?.title === 'Convert job not found'
    )
  },
  )
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
