import type { PropsWithChildren } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clearToken, getToken } from '../lib/auth'

export function AppLayout({ children }: PropsWithChildren) {
  const navigate = useNavigate()
  const isAuthed = Boolean(getToken())

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-gradient-to-b from-indigo-500/10 via-fuchsia-500/5 to-transparent" />

      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-sm font-semibold tracking-tight text-slate-100 hover:text-white"
            >
              Product Decision Intelligence System
            </Link>
          </div>

          <nav className="flex items-center gap-3 text-sm text-slate-300">
            {isAuthed ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-white/10 hover:text-white"
              >
                Logout
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <Link className="hover:text-slate-100" to="/login">
                  Log in
                </Link>
                <Link
                  className="rounded-xl bg-indigo-500 px-3 py-1.5 font-semibold text-white shadow-sm hover:bg-indigo-400"
                  to="/signup"
                >
                  Sign up
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <div className="grid gap-8">{children}</div>
      </main>
    </div>
  )
}

