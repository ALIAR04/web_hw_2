import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { AppData, Settings } from '../domain/models'
import { parseCatalog } from '../domain/storage'
import type { Catalog } from '../domain/storage'

interface SettingsPageProps {
  readonly data: AppData
  readonly onChangeUnit: (unit: Settings['reviewIntervalUnit']) => void
  readonly onImport: (catalog: Catalog) => void
}

export function SettingsPage({ data, onChangeUnit, onImport }: SettingsPageProps) {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function download() {
    const content = JSON.stringify({ decks: data.decks, cards: data.cards }, null, 2)
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'leitner-backup.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function importFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file || reading) return
    setReading(true)
    setStatus('')
    setError('')
    try {
      const catalog = parseCatalog(await file.text())
      if (!catalog) {
        setError('فایل JSON معتبر نیست یا داده‌های مجموعه‌ها و کارت‌ها ناقص‌اند.')
        return
      }
      if (!window.confirm('مجموعه‌ها و کارت‌های فعلی جایگزین شوند؟ جلسهٔ نیمه‌تمام هم پایان می‌یابد.')) {
        setStatus('ورود فایل لغو شد.')
        return
      }
      onImport(catalog)
      setStatus(`ورود انجام شد: ${catalog.decks.length} مجموعه و ${catalog.cards.length} کارت.`)
      setFile(null)
      if (input.current) input.current.value = ''
    } catch {
      setError('خواندن فایل ممکن نبود.')
    } finally {
      setReading(false)
    }
  }

  return (
    <>
      <h1>تنظیمات</h1>
      <section className="entry-form settings-section">
        <h2>زمان‌بندی مرور</h2>
        <label>
          <input type="checkbox" checked={data.settings.reviewIntervalUnit === 'minutes'}
            onChange={event => onChangeUnit(event.target.checked ? 'minutes' : 'days')}
            aria-describedby="interval-mode-description" />
          حالت آزمایشی دقیقه‌ای
        </label>
        <p id="interval-mode-description">
          فاصلهٔ مرور بعد از پاسخ جدید برحسب {data.settings.reviewIntervalUnit === 'minutes' ? 'دقیقه' : 'روز'} محاسبه می‌شود.
        </p>
      </section>
      <form className="entry-form settings-section" onSubmit={importFile} aria-busy={reading}>
        <h2>ورود و خروج JSON</h2>
        <div className="actions"><button type="button" onClick={download}>دریافت فایل JSON</button></div>
        <label htmlFor="catalog-file">فایل مجموعه‌ها و کارت‌ها</label>
        <input id="catalog-file" ref={input} type="file" accept=".json,application/json" disabled={reading}
          onChange={event => {
            setFile(event.target.files?.[0] ?? null)
            setStatus('')
            setError('')
          }} />
        <div className="actions"><button disabled={!file || reading}>ورود فایل</button></div>
        {error && <p role="alert">{error}</p>}
        <p role="status">{reading ? 'در حال خواندن فایل…' : status}</p>
      </form>
    </>
  )
}
