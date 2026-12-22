import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  convertImage,
  ConvertError,
  type Algorithm,
  type Background,
  type Ramp,
} from './api/convert'
import { usesRamp } from './algorithm'
import { exportImage } from './api/exportImage'
import { exportFileName } from './exportFileName'
import {
  EXPORT_FORMATS,
  exportExtension,
  exportFormatFromUpload,
  type ExportFormat,
} from './exportFormat'
import {
  BRAILLE_CELL_ASPECT,
  CELL_ASPECT,
  isHeightBelowMinimum,
  MAX_HEIGHT,
  proportionalGridHeight,
} from './gridHeight'
import './App.css'

const MIN_WIDTH = 20
const MAX_WIDTH = 400
const DEFAULT_WIDTH = 100
const IMAGE_ACCEPT =
  'image/jpeg,image/png,image/gif,image/bmp,image/tiff,image/webp,image/heic,image/heif,image/avif,image/svg+xml,.heic,.heif,.hif,.avif,.svg'

function normalizeIntegerDraft(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits === '') {
    return ''
  }
  return digits.replace(/^0+(?=\d)/, '')
}

function integerInRange(text: string, min: number, max: number): number | null {
  if (!/^(0|[1-9]\d*)$/.test(text)) {
    return null
  }
  const value = Number(text)
  if (value < min || value > max) {
    return null
  }
  return value
}

function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const size = { width: image.naturalWidth, height: image.naturalHeight }
      URL.revokeObjectURL(url)
      resolve(size.width > 0 && size.height > 0 ? size : null)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    image.src = url
  })
}

function App() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)
  const [widthInput, setWidthInput] = useState(String(DEFAULT_WIDTH))
  const [savedWidth, setSavedWidth] = useState(DEFAULT_WIDTH)
  const [heightInput, setHeightInput] = useState('')
  const [background, setBackground] = useState<Background>('dark')
  const [algorithm, setAlgorithm] = useState<Algorithm>('brightness')
  const [ramp, setRamp] = useState<Ramp>('short')
  const [ascii, setAscii] = useState('')
  const [resultSize, setResultSize] = useState<{ width: number; height: number } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png')
  const [converted, setConverted] = useState<{
    file: File
    width: number
    height: number | null
    background: Background
    ramp: Ramp
    algorithm: Algorithm
  } | null>(null)
  const [copied, setCopied] = useState(false)
  const fileRef = useRef<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const convertRequestRef = useRef(0)
  const convertAbortRef = useRef<AbortController | null>(null)

  const fileName = file?.name ?? t('noFile')
  const typedWidth = integerInRange(widthInput, MIN_WIDTH, MAX_WIDTH)
  const widthForGrid = typedWidth ?? savedWidth
  const cellAspect = algorithm === 'braille' ? BRAILLE_CELL_ASPECT : CELL_ASPECT
  const minHeight = imageSize
    ? proportionalGridHeight(widthForGrid, imageSize.width, imageSize.height, cellAspect)
    : null
  const rampVisible = usesRamp(algorithm)
  const sheetAlgorithm = converted?.algorithm ?? algorithm
  const sizeUnknown = Boolean(file) && imageSize === null
  const parsedHeight = heightInput.trim() === '' ? null : Number(heightInput)
  const heightIsBlank = heightInput.trim() === ''
  const heightIsInteger = parsedHeight !== null && Number.isInteger(parsedHeight)
  const heightTooSmall = isHeightBelowMinimum(heightInput, minHeight)
  const heightOutOfRange = heightIsInteger && (parsedHeight < 1 || parsedHeight > MAX_HEIGHT)
  const heightInvalid = !heightIsBlank && (!heightIsInteger || heightOutOfRange)
  const heightNeedsBlank = sizeUnknown && !heightIsBlank
  const canConvert = Boolean(file) && typedWidth !== null && !busy && !heightInvalid && !heightTooSmall && !heightNeedsBlank

  const sheetClass = useMemo(() => {
    const tone = background === 'dark' ? 'sheet sheet-dark' : 'sheet sheet-light'
    return sheetAlgorithm === 'braille' ? `${tone} sheet-braille` : tone
  }, [background, sheetAlgorithm])

  useEffect(() => {
    if (!file) {
      return
    }

    let cancelled = false
    void readImageSize(file).then((size) => {
      if (!cancelled) {
        setImageSize(size)
      }
    })

    return () => {
      cancelled = true
    }
  }, [file])

  function resetResult() {
    setError('')
    setAscii('')
    setResultSize(null)
    setConverted(null)
    setCopied(false)
    setBusy(false)
    setExporting(false)
  }

  async function onConvert() {
    if (!file) {
      setError(t('needFile'))
      return
    }
    if (heightInvalid) {
      setError(t('heightInvalid'))
      return
    }
    if (heightNeedsBlank) {
      setError(t('heightNeedsBlank'))
      return
    }
    if (heightTooSmall && minHeight !== null) {
      setError(t('heightTooSmall', { min: minHeight }))
      return
    }
    if (typedWidth === null) {
      return
    }

    const requestFile = file
    const requestId = convertRequestRef.current + 1
    convertRequestRef.current = requestId
    convertAbortRef.current?.abort()
    const abort = new AbortController()
    convertAbortRef.current = abort

    setBusy(true)
    setError('')
    setCopied(false)

    try {
      const result = await convertImage(
        requestFile,
        typedWidth,
        heightIsBlank ? null : parsedHeight,
        background,
        ramp,
        i18n.language,
        abort.signal,
        t('convertTimeout'),
        algorithm,
      )
      if (fileRef.current !== requestFile || convertRequestRef.current !== requestId) {
        return
      }
      setAscii(result.ascii)
      setResultSize({ width: result.width, height: result.height })
      setConverted({
        file: requestFile,
        width: typedWidth,
        height: heightIsBlank ? null : parsedHeight,
        background,
        ramp,
        algorithm,
      })
    } catch (caught) {
      if (fileRef.current !== requestFile || convertRequestRef.current !== requestId) {
        return
      }
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        return
      }
      setAscii('')
      setResultSize(null)
      setConverted(null)
      if (caught instanceof ConvertError) {
        setError(caught.message)
      } else {
        setError(t('networkError'))
      }
    } finally {
      if (convertRequestRef.current === requestId) {
        setBusy(false)
      }
    }
  }

  async function onCopy() {
    if (!ascii) {
      return
    }
    try {
      await navigator.clipboard.writeText(ascii)
      setCopied(true)
      setError('')
    } catch {
      setCopied(false)
      setError(t('copyError'))
    }
  }

  function onDownload() {
    if (!ascii) {
      return
    }
    const blob = new Blob([ascii], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName(file?.name ?? '', '-ascii.txt')
    link.click()
    URL.revokeObjectURL(url)
  }

  async function onDownloadImage() {
    if (!converted || !ascii) {
      return
    }
    setExporting(true)
    setError('')
    try {
      const blob = await exportImage(
        converted.file,
        converted.width,
        converted.height,
        converted.background,
        converted.ramp,
        exportFormat,
        i18n.language,
        converted.algorithm,
      )
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = exportFileName(converted.file.name, `-ascii.${exportExtension(exportFormat)}`)
      link.click()
      URL.revokeObjectURL(url)
    } catch (caught) {
      if (caught instanceof ConvertError) {
        setError(caught.message)
      } else {
        setError(t('networkError'))
      }
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="page">
      <header className="top">
        <div>
          <h1>{t('appName')}</h1>
          <p className="lede">{t('lede')}</p>
        </div>
        <label className="language">
          <span>{t('language')}</span>
          <select
            value={i18n.language}
            onChange={(event) => {
              void i18n.changeLanguage(event.target.value)
            }}
          >
            <option value="en">English</option>
            <option value="ru">Русский</option>
          </select>
        </label>
      </header>

      <main className="bench">
        <form
          className="controls"
          onSubmit={(event) => {
            event.preventDefault()
            void onConvert()
          }}
        >
          <div className="field">
            <label htmlFor="image-file">{t('fileLabel')}</label>
            <div className="file-picker">
              <input
                id="image-file"
                ref={fileInputRef}
                className="file-input"
                type="file"
                accept={IMAGE_ACCEPT}
                aria-describedby="image-file-hint"
                onChange={(event) => {
                  const nextFile = event.target.files?.[0] ?? null
                  fileRef.current = nextFile
                  convertRequestRef.current += 1
                  convertAbortRef.current?.abort()
                  setFile(nextFile)
                  setImageSize(null)
                  resetResult()
                  setExportFormat(nextFile ? exportFormatFromUpload(nextFile) : 'png')
                }}
              />
              <label className="file-choose" htmlFor="image-file">
                {t('chooseFile')}
              </label>
              <span className="file-name">{fileName}</span>
            </div>
            <small id="image-file-hint">{t('fileHint')}</small>
          </div>

          <label className="field">
            <span>{t('widthLabel')}</span>
            <input
              className="numeric"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={widthInput}
              onChange={(event) => {
                const next = normalizeIntegerDraft(event.target.value)
                const valid = integerInRange(next, MIN_WIDTH, MAX_WIDTH)
                if (valid !== null) {
                  setSavedWidth(valid)
                }
                setWidthInput(next)
              }}
              onBlur={() => {
                if (widthInput === '') {
                  setWidthInput(String(savedWidth))
                }
              }}
            />
            <small>{t('widthHint')}</small>
          </label>

          <label className="field">
            <span>{t('heightLabel')}</span>
            <input
              className="numeric"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              value={heightInput}
              placeholder={minHeight !== null ? String(minHeight) : ''}
              onChange={(event) => {
                setHeightInput(normalizeIntegerDraft(event.target.value))
                setError('')
              }}
            />
            <small>
              {minHeight !== null
                ? t('heightHintKnown', { min: minHeight })
                : sizeUnknown
                  ? t('heightHintUnknown')
                  : t('heightHint')}
            </small>
          </label>

          <fieldset className="field">
            <legend>{t('backgroundLabel')}</legend>
            <div className="choices">
              <label>
                <input
                  type="radio"
                  name="background"
                  checked={background === 'dark'}
                  onChange={() => setBackground('dark')}
                />
                {t('backgroundDark')}
              </label>
              <label>
                <input
                  type="radio"
                  name="background"
                  checked={background === 'light'}
                  onChange={() => setBackground('light')}
                />
                {t('backgroundLight')}
              </label>
            </div>
          </fieldset>

          <fieldset className="field">
            <legend>{t('algorithmLabel')}</legend>
            <div className="choices">
              <label>
                <input
                  type="radio"
                  name="algorithm"
                  checked={algorithm === 'brightness'}
                  onChange={() => setAlgorithm('brightness')}
                />
                {t('algorithmBrightness')}
              </label>
              <label>
                <input
                  type="radio"
                  name="algorithm"
                  checked={algorithm === 'braille'}
                  onChange={() => setAlgorithm('braille')}
                />
                {t('algorithmBraille')}
              </label>
            </div>
          </fieldset>

          {rampVisible ? (
            <fieldset className="field">
              <legend>{t('rampLabel')}</legend>
              <div className="choices">
                <label>
                  <input
                    type="radio"
                    name="ramp"
                    checked={ramp === 'short'}
                    onChange={() => setRamp('short')}
                  />
                  {t('rampShort')}
                </label>
                <label>
                  <input
                    type="radio"
                    name="ramp"
                    checked={ramp === 'long'}
                    onChange={() => setRamp('long')}
                  />
                  {t('rampLong')}
                </label>
              </div>
              <small>{t('rampHint')}</small>
            </fieldset>
          ) : null}

          <button type="submit" disabled={!canConvert}>
            {busy ? t('converting') : t('convert')}
          </button>

          {error ? <p className="error">{error}</p> : null}
          {!error && heightNeedsBlank ? (
            <p className="error">{t('heightNeedsBlank')}</p>
          ) : null}
          {!error && heightTooSmall && minHeight !== null ? (
            <p className="error">{t('heightTooSmall', { min: minHeight })}</p>
          ) : null}
        </form>

        <section className="result">
          <div className="result-bar">
            <h2>{t('resultTitle')}</h2>
            {resultSize ? (
              <p className="size">
                {resultSize.width} × {resultSize.height}
              </p>
            ) : null}
            <div className="actions">
              <button type="button" onClick={() => void onCopy()} disabled={!ascii}>
                {copied ? t('copied') : t('copy')}
              </button>
              <button type="button" onClick={onDownload} disabled={!ascii}>
                {t('download')}
              </button>
              <label className="export-format">
                <span>{t('exportFormat')}</span>
                <select
                  value={exportFormat}
                  disabled={!ascii || exporting}
                  onChange={(event) => setExportFormat(event.target.value as ExportFormat)}
                >
                  {EXPORT_FORMATS.map((format) => (
                    <option key={format} value={format}>
                      {t(`exportFormat_${format}`)}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={() => void onDownloadImage()} disabled={!ascii || exporting}>
                {exporting ? t('exporting') : t('downloadImage')}
              </button>
            </div>
          </div>
          <pre className={sheetClass}>{ascii || t('emptyResult')}</pre>
        </section>
      </main>
    </div>
  )
}

export default App
