import type { PropsWithChildren } from 'react'

export function AppLayout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div className="font-semibold tracking-tight">Decision Intelligence</div>
          <nav className="text-sm text-slate-300">
            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1">
              Vite + React + Tailwind
            </span>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-10">{children}</main>
    </div>
  )
}

