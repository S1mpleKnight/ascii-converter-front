import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { convertImage, ConvertError, type Background, type Ramp } from './api/convert'
import './App.css'

const MIN_WIDTH = 20
const MAX_WIDTH = 400
const DEFAULT_WIDTH = 100
const MAX_HEIGHT = 400
const CELL_ASPECT = 0.6 / 1.05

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

function proportionalGridHeight(gridWidth: number, imageWidth: number, imageHeight: number): number {
  const proportional = Math.max(1, Math.round(gridWidth * imageHeight / imageWidth * CELL_ASPECT))
  return Math.min(MAX_HEIGHT, proportional)
}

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

function exportFileName(uploadedName: string, suffix: string): string {
  const leaf = uploadedName.split(/[/\\]/).pop() ?? ''
  const dot = leaf.lastIndexOf('.')
  const stem = withoutIllegalFileChars(dot > 0 ? leaf.slice(0, dot) : leaf).replace(/[ .]+$/g, '')
  if (stem === '') {
    return suffix.startsWith('-') ? suffix.slice(1) : suffix
  }
  return `${stem}${suffix}`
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
  const [ramp, setRamp] = useState<Ramp>('short')
  const [ascii, setAscii] = useState('')
  const [resultSize, setResultSize] = useState<{ width: number; height: number } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const fileName = file?.name ?? t('noFile')
  const typedWidth = integerInRange(widthInput, MIN_WIDTH, MAX_WIDTH)
  const widthForGrid = typedWidth ?? savedWidth
  const minHeight = imageSize
    ? proportionalGridHeight(widthForGrid, imageSize.width, imageSize.height)
    : null
  const parsedHeight = heightInput.trim() === '' ? null : Number(heightInput)
  const heightIsBlank = heightInput.trim() === ''
  const heightIsInteger = parsedHeight !== null && Number.isInteger(parsedHeight)
  const heightTooSmall = minHeight !== null && heightIsInteger && parsedHeight < minHeight
  const heightOutOfRange = heightIsInteger && (parsedHeight < 1 || parsedHeight > MAX_HEIGHT)
  const heightInvalid = !heightIsBlank && (!heightIsInteger || heightOutOfRange)
  const canConvert = Boolean(file) && typedWidth !== null && !busy && !heightInvalid && !heightTooSmall

  const sheetClass = useMemo(
    () => (background === 'dark' ? 'sheet sheet-dark' : 'sheet sheet-light'),
    [background],
  )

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

  async function onConvert() {
    if (!file) {
      setError(t('needFile'))
      return
    }
    if (heightInvalid) {
      setError(t('heightInvalid'))
      return
    }
    if (heightTooSmall && minHeight !== null) {
      setError(t('heightTooSmall', { min: minHeight }))
      return
    }
    if (typedWidth === null) {
      return
    }

    setBusy(true)
    setError('')
    setCopied(false)

    try {
      const result = await convertImage(
        file,
        typedWidth,
        heightIsBlank ? null : parsedHeight,
        background,
        ramp,
        i18n.language,
      )
      setAscii(result.ascii)
      setResultSize({ width: result.width, height: result.height })
    } catch (caught) {
      setAscii('')
      setResultSize(null)
      if (caught instanceof ConvertError) {
        setError(caught.message)
      } else {
        setError(t('networkError'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function onCopy() {
    if (!ascii) {
      return
    }
    await navigator.clipboard.writeText(ascii)
    setCopied(true)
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
                className="file-input"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/bmp,image/tiff,image/webp"
                aria-describedby="image-file-hint"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setImageSize(null)
                  setError('')
                }}
              />
              <label className="file-choose" htmlFor="image-file">
                {t('chooseFile')}
              </label>
              <span className="file-name">{fileName}</span>
            </div>
            <small>{fileName}</small>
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
              {minHeight !== null ? t('heightHintKnown', { min: minHeight }) : t('heightHint')}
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

          <button type="submit" disabled={!canConvert}>
            {busy ? t('converting') : t('convert')}
          </button>

          {error ? <p className="error">{error}</p> : null}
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
            </div>
          </div>
          <pre className={sheetClass}>{ascii || t('emptyResult')}</pre>
        </section>
      </main>
    </div>
  )
}

export default App
