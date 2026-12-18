import { Link, Navigate, NavLink, Route, Routes } from 'react-router'

const navigation = [
  { path: '/decks', label: 'مجموعه‌ها' },
  { path: '/study', label: 'جلسهٔ مطالعه' },
  { path: '/cards', label: 'همهٔ کارت‌ها' },
  { path: '/settings', label: 'تنظیمات' },
]

function DeckCardsPage() {
  return (
    <>
      <h1>فلش‌کارت‌های مجموعه</h1>
      <p>برای مشاهدهٔ کارت‌ها، یک مجموعه انتخاب کنید.</p>
      <Link to="/decks">بازگشت به مجموعه‌ها</Link>
    </>
  )
}

export function App() {
  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link className="brand" to="/decks">جعبهٔ لایتنر</Link>
          <nav aria-label="ناوبری اصلی">
            {navigation.map(({ path, label }) => (
              <NavLink key={path} to={path}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="container">
        <Routes>
          <Route index element={<Navigate to="/decks" replace />} />
          <Route path="/decks" element={<><h1>مجموعه‌ها</h1><p>هنوز مجموعه‌ای وجود ندارد.</p></>} />
          <Route path="/decks/:deckId" element={<DeckCardsPage />} />
          <Route path="/study" element={<><h1>جلسهٔ مطالعه</h1><p>جلسه‌ای برای ادامه وجود ندارد.</p></>} />
          <Route path="/cards" element={<><h1>همهٔ کارت‌ها</h1><p>هنوز کارتی وجود ندارد.</p></>} />
          <Route path="/settings" element={<h1>تنظیمات</h1>} />
          <Route path="*" element={<><h1>صفحه پیدا نشد</h1><Link to="/decks">بازگشت به مجموعه‌ها</Link></>} />
        </Routes>
      </main>
    </>
  )
}
