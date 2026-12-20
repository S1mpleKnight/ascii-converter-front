import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { convertImage, ConvertError, type Background } from './api/convert'
import './App.css'

const MIN_WIDTH = 20
const MAX_WIDTH = 200
const DEFAULT_WIDTH = 100

function App() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [width, setWidth] = useState(DEFAULT_WIDTH)
  const [background, setBackground] = useState<Background>('dark')
  const [ascii, setAscii] = useState('')
  const [resultSize, setResultSize] = useState<{ width: number; height: number } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const fileName = file?.name ?? t('noFile')
  const canConvert = Boolean(file) && !busy

  const sheetClass = useMemo(
    () => (background === 'dark' ? 'sheet sheet-dark' : 'sheet sheet-light'),
    [background],
  )

  async function onConvert() {
    if (!file) {
      setError(t('needFile'))
      return
    }

    setBusy(true)
    setError('')
    setCopied(false)

    try {
      const result = await convertImage(file, width, background, i18n.language)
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
    link.download = 'ascii.txt'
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
          <label className="field">
            <span>{t('fileLabel')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/bmp,image/tiff,image/webp"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null)
                setError('')
              }}
            />
            <small>{fileName}</small>
            <small>{t('fileHint')}</small>
          </label>

          <label className="field">
            <span>{t('widthLabel')}</span>
            <input
              type="number"
              min={MIN_WIDTH}
              max={MAX_WIDTH}
              value={width}
              onChange={(event) => {
                setWidth(Number(event.target.value))
              }}
            />
            <small>{t('widthHint')}</small>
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

          <button type="submit" disabled={!canConvert}>
            {busy ? t('converting') : t('convert')}
          </button>

          {error ? <p className="error">{error}</p> : null}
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
