import { afterEach, expect, test, vi } from 'vitest'
import { convertImage, ConvertError, JOB_ACCESS_TOKEN_HEADER } from './convert'

const CONVERT_ACCESS_TOKEN = 'convert-token-a'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('convert submits a job, polls until success, and returns ascii', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(
      jsonResponse(202, { jobId: 'job-1', accessToken: CONVERT_ACCESS_TOKEN, status: 'QUEUED' }),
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
  const pending = convertImage(file, 20, null, 'dark', 'short', 'en')
  await vi.runAllTimersAsync()
  const result = await pending

  expect(result).toEqual({
    ascii: '@@',
    width: 20,
    height: 11,
    jobId: 'job-1',
    accessToken: CONVERT_ACCESS_TOKEN,
  })
  expect(fetchMock).toHaveBeenCalledTimes(3)
  expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/convert/jobs')
  expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/convert/jobs/job-1')
  expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
    headers: { [JOB_ACCESS_TOKEN_HEADER]: CONVERT_ACCESS_TOKEN },
  })
})

test('queue-full 409 surfaces problem detail', async () => {
  const fetchMock = vi.fn()
  fetchMock.mockResolvedValueOnce(
    jsonResponse(409, {
      title: 'Queue full',
      detail: 'The converter cannot accept another job right now. Try again shortly.',
      status: 409,
      code: 'queue-full',
    }),
  )
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'white.jpg', { type: 'image/jpeg' })
  await expect(convertImage(file, 20, null, 'dark', 'short', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'The converter cannot accept another job right now. Try again shortly.' &&
      caught.problem?.code === 'queue-full'
    )
  })
})

test('nginx 429 problem details surfaces retry message', async () => {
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

  const file = new File(['x'], 'white.jpg', { type: 'image/jpeg' })
  await expect(convertImage(file, 20, null, 'dark', 'short', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'Too many requests from this address. Wait a moment and try again.' &&
      caught.problem?.code === 'rate-limited'
    )
  })
})

test('html 429 falls back to a retry message', async () => {
  const fetchMock = vi.fn()
  fetchMock.mockResolvedValueOnce(
    new Response('<html>Too Many Requests</html>', {
      status: 429,
      statusText: 'Too Many Requests',
      headers: { 'content-type': 'text/html' },
    }),
  )
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'white.jpg', { type: 'image/jpeg' })
  await expect(convertImage(file, 20, null, 'dark', 'short', 'en')).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'Too many requests. Wait a moment and try again.'
    )
  })
})

test('failed job surfaces problem detail', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn()
  fetchMock
    .mockResolvedValueOnce(jsonResponse(202, { jobId: 'job-2', accessToken: CONVERT_ACCESS_TOKEN, status: 'QUEUED' }))
    .mockResolvedValueOnce(
      jsonResponse(200, {
        jobId: 'job-2',
        status: 'FAILED',
        problem: { title: 'Unreadable image', detail: 'The file looks like an image, but the raster could not be read.', status: 422 },
      }),
    )
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'broken.jpg', { type: 'image/jpeg' })
  const pending = convertImage(file, 20, null, 'dark', 'short', 'en')
  const assertion = expect(pending).rejects.toBeInstanceOf(ConvertError)
  await vi.runAllTimersAsync()
  await assertion
})

test('convert keeps polling after 60s while the job is still queued or running', async () => {
  vi.useFakeTimers()
  const startedAt = Date.now()
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/convert/jobs')) {
      return jsonResponse(202, { jobId: 'job-3', accessToken: CONVERT_ACCESS_TOKEN, status: 'QUEUED' })
    }
    if (Date.now() - startedAt < 61_000) {
      return jsonResponse(200, { jobId: 'job-3', status: 'RUNNING' })
    }
    return jsonResponse(200, {
      jobId: 'job-3',
      status: 'SUCCEEDED',
      ascii: '##',
      width: 20,
      height: 11,
    })
  })
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'slow.heic', { type: 'image/heic' })
  const pending = convertImage(file, 20, null, 'dark', 'short', 'en')
  await vi.advanceTimersByTimeAsync(70_000)
  const result = await pending

  expect(result).toEqual({
    ascii: '##',
    width: 20,
    height: 11,
    jobId: 'job-3',
    accessToken: CONVERT_ACCESS_TOKEN,
  })
})

test('convert times out after five minutes of queued or running polls', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/convert/jobs')) {
      return jsonResponse(202, { jobId: 'job-4', accessToken: CONVERT_ACCESS_TOKEN, status: 'QUEUED' })
    }
    return jsonResponse(200, { jobId: 'job-4', status: 'QUEUED' })
  })
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'queued.jpg', { type: 'image/jpeg' })
  const pending = convertImage(file, 20, null, 'dark', 'short', 'en')
  const assertion = expect(pending).rejects.toSatisfy((caught: unknown) => {
    return (
      caught instanceof ConvertError &&
      caught.message === 'The conversion took too long. Try a smaller image or try again.'
    )
  })
  await vi.advanceTimersByTimeAsync(300_000)
  await assertion
})

test('convert poll delay grows and then stays at the backoff cap', async () => {
  vi.useFakeTimers()
  const pollTimes: number[] = []
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/convert/jobs')) {
      return jsonResponse(202, { jobId: 'job-5', accessToken: CONVERT_ACCESS_TOKEN, status: 'QUEUED' })
    }
    pollTimes.push(Date.now())
    if (pollTimes.length < 8) {
      return jsonResponse(200, { jobId: 'job-5', status: 'RUNNING' })
    }
    return jsonResponse(200, {
      jobId: 'job-5',
      status: 'SUCCEEDED',
      ascii: '..',
      width: 20,
      height: 11,
    })
  })
  vi.stubGlobal('fetch', fetchMock)

  const file = new File(['x'], 'white.jpg', { type: 'image/jpeg' })
  const pending = convertImage(file, 20, null, 'dark', 'short', 'en')
  await vi.runAllTimersAsync()
  await pending

  const delays = pollTimes.slice(1).map((time, index) => time - pollTimes[index]!)
  expect(delays[0]).toBe(500)
  expect(delays[1]).toBe(750)
  expect(delays[2]).toBe(1125)
  expect(delays[3]).toBe(1688)
  expect(delays.slice(4).every((delay) => delay === 2000)).toBe(true)
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}
