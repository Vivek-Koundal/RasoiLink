import { ArrowLeft, ShieldCheck, Utensils } from 'lucide-react'
import AuthToast from './common/AuthToast'
import TwoSplitAuth from './auth/TwoSplitAuth'
import type { PortalRole } from './RasoiLinkHero'

interface RoleLoginPageProps {
  role: PortalRole
  onBack: () => void
}

export default function RoleLoginPage({ role, onBack }: RoleLoginPageProps) {
  const roleLabel = role === 'donor' ? 'Donor Kitchen' : 'Acceptor / NGO'

  return (
    <div className="role-login-page min-h-screen bg-slate-50 text-slate-800">
      <AuthToast />
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-800 text-white">
            <Utensils aria-hidden="true" size={17} />
          </span>
          <span className="font-extrabold tracking-tight text-slate-900">
            Rasoi<span className="text-emerald-700">Link</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back
        </button>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 pt-2 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">
          {roleLabel} access
        </p>
      </div>

      <main className="pb-6">
        <TwoSplitAuth role={role} />
      </main>

      <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-slate-200 px-4 py-4 text-xs font-medium text-slate-500 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck aria-hidden="true" className="text-emerald-700" size={15} />
          FSSAI Food Safety Standards
        </span>
        <span>MoFPI - Problem Statement 06</span>
      </footer>
    </div>
  )
}
