import { afterEach, expect, test, vi } from 'vitest'
import { convertImage, ConvertError } from './convert'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('convert submits a job, polls until success, and returns ascii', async () => {
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(
      jsonResponse(202, { jobId: 'job-1', status: 'QUEUED' }),
    )
    .mockResolvedValueOnce(
      jsonResponse(200, { jobId: 'job-1', status: 'RUNNING' }),
    )
    .mockResolvedValueOnce(
      jsonResponse(200, {
        jobId: 'job-1',
        status: 'SUCCEEDED',
        ascii: '@@',
        width: 20,
        height: 11,
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'white.jpg', { type: 'image/jpeg' })
  const result = await convertImage(file, 20, null, 'dark', 'short', 'en')

  expect(result).toEqual({ ascii: '@@', width: 20, height: 11, jobId: 'job-1' })
  expect(fetchMock).toHaveBeenCalledTimes(3)
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/convert/jobs')
  expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/convert/jobs/job-1')
})

test('failed job surfaces problem detail', async () => {
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(jsonResponse(202, { jobId: 'job-2', status: 'QUEUED' }))
    .mockResolvedValueOnce(
      jsonResponse(200, {
        jobId: 'job-2',
        status: 'FAILED',
        problem: { title: 'Unreadable image', detail: 'The file looks like an image, but the raster could not be read.', status: 422 },
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'broken.jpg', { type: 'image/jpeg' })
  await expect(convertImage(file, 20, null, 'dark', 'short', 'en')).rejects.toBeInstanceOf(ConvertError)
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
