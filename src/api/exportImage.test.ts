import { afterEach, expect, test, vi } from 'vitest'
import { ConvertError } from './convert'
import { exportImage } from './exportImage'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('export submits a job, polls until success, and downloads the file', async () => {
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(
      jsonResponse(202, { exportJobId: 'export-1', status: 'QUEUED' }),
    )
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

  const blob = await exportImage('job-1', 'png', 'en')

  expect(await blob.text()).toBe('png-bytes')
  expect(fetchMock).toHaveBeenCalledTimes(4)
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/export/jobs')
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: 'POST',
    body: JSON.stringify({ convertJobId: 'job-1', format: 'png' }),
  })
  expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/export/jobs/export-1')
  expect(String(fetchMock.mock.calls[3]?.[0])).toContain('/api/export/jobs/export-1/file')
})

test('failed export job surfaces problem detail', async () => {
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(jsonResponse(202, { exportJobId: 'export-2', status: 'QUEUED' }))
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

  await expect(exportImage('job-2', 'png', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'The finished convert job could not be rendered.' &&
      caught.problem?.title === 'Export failed'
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

  await expect(exportImage('missing-job', 'png', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'No finished convert job matches that id.' &&
      caught.problem?.title === 'Convert job not found'
    )
  })
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
