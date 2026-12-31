import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardCheck,
  BookOpen,
  Layers,
  BarChart3,
  Sun,
  Moon,
  Scale,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react'
import { useProgress } from '../context/ProgressContext'

const NAV_ITEMS = [
  { to: '/', label: 'Главная', short: 'Главная', icon: LayoutDashboard, end: true },
  { to: '/fpa', label: 'Тесты ФПА (355)', short: 'ФПА', icon: ClipboardCheck, end: false },
  { to: '/tickets', label: 'Билеты АПМО (42)', short: 'Билеты', icon: BookOpen, end: false },
  { to: '/oral-quiz', label: 'Тест по билетам', short: 'Тест 504', icon: Layers, end: false },
  { to: '/stats', label: 'Статистика', short: 'Итоги', icon: BarChart3, end: false },
]

export function Layout() {
  const { theme, toggleTheme, syncState } = useProgress()

  const syncLabel = !syncState.connected
    ? 'Синхронизация выкл.'
    : syncState.status === 'syncing'
      ? 'Синхронизация...'
      : syncState.status === 'error'
        ? 'Ошибка синка'
        : 'Синхронизировано'

  const SyncIcon =
    !syncState.connected || syncState.status === 'error'
      ? CloudOff
      : syncState.status === 'syncing'
        ? RefreshCw
        : Cloud

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">Экзамен адвоката</div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              ФПА РФ · АПМО
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-1 border-t border-slate-200 p-3 dark:border-slate-800">
          <Link
            to="/stats"
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="truncate">{syncLabel}</span>
            <SyncIcon
              className={`h-4 w-4 shrink-0 ${
                syncState.status === 'syncing'
                  ? 'animate-spin text-sky-600'
                  : syncState.status === 'synced'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : syncState.status === 'error'
                      ? 'text-rose-500'
                      : 'text-slate-400'
              }`}
            />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span>{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</span>
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
            <Scale className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold">Экзамен адвоката</span>
        </div>
        <div className="flex items-center gap-1">
          <Link
            to="/stats"
            aria-label={syncLabel}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <SyncIcon
              className={`h-5 w-5 ${
                syncState.status === 'syncing'
                  ? 'animate-spin text-sky-600'
                  : syncState.status === 'synced'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : syncState.status === 'error'
                      ? 'text-rose-500'
                      : 'text-slate-400'
              }`}
            />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Переключить тему"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-20 md:pb-8 md:pl-64">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:hidden">
        {NAV_ITEMS.map(({ to, short, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                isActive
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
