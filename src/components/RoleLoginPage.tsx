import { ArrowLeft, ShieldCheck, Utensils } from 'lucide-react'
import AuthToast from './common/AuthToast'
import TwoSplitAuth from './auth/TwoSplitAuth'
import type { PortalRole } from './RasoiLinkHero'

interface RoleLoginPageProps {
  role: PortalRole
  onBack: () => void
}

const foodStories = [
  {
    src: '/login-community-meals.jpg',
    alt: 'Children sharing a meal together',
  },
  {
    src: '/login-shared-grains.jpg',
    alt: 'Hands sharing grains for a community meal',
  },
  {
    src: '/login-food-sharing.jpg',
    alt: 'A meal being passed from one person to another',
  },
  {
    src: '/login-serving-meal.jpg',
    alt: 'A warm meal being served',
  },
]

export default function RoleLoginPage({ role, onBack }: RoleLoginPageProps) {
  const isDonor = role === 'donor'

  return (
    <div className="role-login-page">
      <AuthToast />

      <section className="role-login-visual" aria-labelledby="role-login-visual-title">
        <div className="role-login-visual__shapes" aria-hidden="true">
          <span className="role-login-visual__shape role-login-visual__shape--purple" />
          <span className="role-login-visual__shape role-login-visual__shape--orange" />
          <span className="role-login-visual__shape role-login-visual__shape--yellow" />
        </div>

        <div className="role-login-visual__brand">
          <span className="role-login-visual__brand-mark">
            <Utensils aria-hidden="true" size={17} />
          </span>
          <span>RasoiLink</span>
        </div>

        <div className="role-login-visual__body">
          <p className="role-login-visual__eyebrow">
            {isDonor ? 'Food providers' : 'Community partners'}
          </p>
          <h2 id="role-login-visual-title">
            <span className="role-login-visual__title-line">Zero Food Waste.</span>
            <span className="role-login-visual__title-line">Zero Landfills.</span>
            <span className="role-login-visual__title-line role-login-visual__title-accent">
              Direct to Community Kitchens.
            </span>
          </h2>
          <p className="role-login-visual__description">
            {isDonor
              ? 'Share what your kitchen cannot use. Nearby partners can take it from there.'
              : 'Find nearby surplus food and get it to the people who need it.'}
          </p>

          <div
            className="role-login-visual__collage"
            role="group"
            aria-label="Community food sharing"
          >
            {foodStories.map((story, index) => (
              <figure
                className={`role-login-visual__tile role-login-visual__tile--${index + 1}`}
                key={story.src}
              >
                <img src={story.src} alt={story.alt} />
              </figure>
            ))}
          </div>
        </div>

        <p className="role-login-visual__footnote">
          Good food, shared with care.
        </p>
      </section>

      <section className="role-login-panel" aria-label={`${isDonor ? 'Donor' : 'Acceptor'} sign in`}>
        <header className="role-login-panel__header">
          <span className="role-login-panel__role">
            {isDonor ? 'Donor kitchen' : 'Acceptor / NGO'}
          </span>
          <button
            type="button"
            onClick={onBack}
            className="role-login-back"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Choose another role
          </button>
        </header>

        <main className="role-login-panel__main">
          <TwoSplitAuth role={role} />
        </main>

        <footer className="role-login-panel__footer">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck aria-hidden="true" className="text-emerald-700" size={15} />
            Food safety matters
          </span>
          <span>RasoiLink community network</span>
        </footer>
      </section>
    </div>
  )
}
