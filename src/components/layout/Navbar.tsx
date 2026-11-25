import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LogOut, User, Settings, Code2, KeyRound, Mail, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Wordmark } from '@/components/Wordmark';
import { logoutAndClearSession } from '@/lib/auth';
import { useSessionUser, useAvatarUrl } from '@/hooks/useAccountInfo';
import { useTranslation, type Locale } from '@/lib/locale';

interface NavbarProps {
  /** Opt-in — swaps the "Sign up" button copy for "Start free trial" on the
      landing page (Sign in stays the same either way). */
  landingCta?: boolean;
}

export const Navbar = ({ landingCta = false }: NavbarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { t, locale, setLocale } = useTranslation();
  const { data: sessionUser, isLoading: authLoading } = useSessionUser();
  const userEmail = sessionUser?.email ?? null;
  const userName = sessionUser?.name ?? null;
  const { data: userAvatar = null } = useAvatarUrl();
  const isAuthed = !!userEmail;
  // Signed out here, but "Remember me" was checked on a previous visit
  // (see Login.tsx) — a returning user, not a fresh prospect.
  const isReturning = (() => {
    try { return localStorage.getItem('rememberMe') === 'true'; } catch { return false; }
  })();
  const handleLogout = () => {
    setAvatarOpen(false);
    // Navigate first, synchronously — see the comment on AppNavbar.tsx's
    // sign-out handler for why the order matters (avoids a race against
    // ProtectedRoute's own /login redirect on whatever app route this
    // fires from).
    navigate('/');
    logoutAndClearSession().catch(e => console.error('Logout failed', e));
  };

  // Initials: from display name if set, otherwise first letter of email
  const initials = userName
    ? userName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : userEmail ? userEmail[0].toUpperCase() : '?';

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-xl ${
      landingCta
        ? 'border-slate-300 bg-[#e8e7e5]/95'
        : 'border-[hsl(var(--glass-border))] bg-background/80'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-16 items-center justify-between gap-4">

          {/* Left: hamburger + logo */}
          <div className="flex items-center gap-4">
            {/* Mobile hamburger */}
            <Popover open={mobileOpen} onOpenChange={setMobileOpen}>
              <PopoverTrigger asChild>
                <Button
                  className="group size-8 min-[1120px]:hidden"
                  variant="ghost"
                  size="icon"
                  aria-label={t('navbar_toggle_menu')}
                >
                  <svg
                    className="pointer-events-none"
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M4 12L20 12"
                      className="origin-center translate-y-[-7px] transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-x-0 group-aria-expanded:translate-y-0 group-aria-expanded:rotate-315"
                    />
                    <path
                      d="M4 12H20"
                      className="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.8)] group-aria-expanded:rotate-45"
                    />
                    <path
                      d="M4 12H20"
                      className="origin-center translate-y-[7px] transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-y-0 group-aria-expanded:rotate-135"
                    />
                  </svg>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-56 p-2 min-[1120px]:hidden">
                <nav className="flex flex-col gap-1">
                  {/* Home with sub-links on mobile */}
                  <Link
                    to="/"
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2 rounded-md text-sm transition-colors ${
                      location.pathname === '/'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('landing_nav_home')}
                  </Link>
                  <a
                    href="/#faq"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 pl-6 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    {t('landing_nav_faq')}
                  </a>
                  <a
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 pl-6 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    {t('landing_nav_contact')}
                  </a>
                  <Link
                    to="/about"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 pl-6 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    {t('landing_nav_about')}
                  </Link>
                  <Link
                    to="/agencies"
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2 rounded-md text-sm transition-colors ${
                      location.pathname === '/agencies'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('landing_nav_agencies')}
                  </Link>
                  <Link
                    to="/features"
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2 rounded-md text-sm transition-colors ${
                      location.pathname === '/features'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('landing_nav_features')}
                  </Link>
                  <Link
                    to="/pricing"
                    onClick={() => setMobileOpen(false)}
                    className={`px-3 py-2 rounded-md text-sm transition-colors ${
                      location.pathname === '/pricing'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('pricing')}
                  </Link>
                  <div className="my-1 h-px bg-border" />
                  {!authLoading && (
                    isAuthed ? (
                      <button
                        onClick={() => { setMobileOpen(false); handleLogout(); }}
                        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-left text-muted-foreground hover:text-foreground hover:bg-accent"
                      >
                        <LogOut className="w-4 h-4" />
                        {t('landing_nav_logout')}
                      </button>
                    ) : (
                      <>
                        {isReturning && (
                          <Link
                            to="/login?mode=forgot"
                            onClick={() => setMobileOpen(false)}
                            className="px-3 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-accent underline-offset-2 hover:underline"
                          >
                            {t('navbar_forgot_password')}
                          </Link>
                        )}
                        <Link
                          to="/login"
                          onClick={() => setMobileOpen(false)}
                          className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent"
                        >
                          {t('landing_nav_login')}
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setMobileOpen(false)}
                          className="px-3 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 text-center"
                        >
                          {landingCta ? t('landing_nav_trial') : t('landing_nav_signup')}
                        </Link>
                      </>
                    )
                  )}
                </nav>
              </PopoverContent>
            </Popover>

            {/* Wordmark */}
            <Link to="/" aria-label={t('site_brand_aria')} className="flex items-center gap-2 shrink-0">
              <Wordmark textOnly className="text-2xl" />
            </Link>
          </div>

          {/* Center: desktop navigation */}
          <div className="hidden min-[1120px]:flex absolute left-1/2 -translate-x-1/2">
            <NavigationMenu>
              <NavigationMenuList>
                {/* Home with dropdown */}
                <NavigationMenuItem className="relative">
                  <NavigationMenuTrigger
                    onClick={() => navigate('/')}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      location.pathname === '/'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    } w-[8.5rem] justify-center whitespace-nowrap`}
                  >
                    {t('landing_nav_home')}
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="md:left-0 md:top-[calc(100%+0.5rem)]">
                    <motion.div
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={reduceMotion ? { duration: 0 } : {
                        type: 'spring',
                        mass: 0.5,
                        damping: 11.5,
                        stiffness: 100,
                        restDelta: 0.001,
                        restSpeed: 0.001,
                      }}
                      className="origin-top rounded-2xl border border-[hsl(var(--glass-border))] bg-background/95 p-1 shadow-xl backdrop-blur-xl"
                    >
                      <ul className="w-44 p-2 space-y-1">
                        <li>
                          <a
                            href="/#faq"
                            className="block px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                          >
                            {t('landing_nav_faq')}
                          </a>
                        </li>
                        <li>
                          <a
                            href="/contact"
                            className="block px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                          >
                            {t('landing_nav_contact')}
                          </a>
                        </li>
                        <li>
                          <Link
                            to="/about"
                            className="block px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                          >
                            {t('landing_nav_about')}
                          </Link>
                        </li>
                      </ul>
                    </motion.div>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                {/* Agencies */}
                <NavigationMenuItem>
                  <Link
                    to="/agencies"
                    className={`inline-flex w-[5.375rem] items-center justify-center whitespace-nowrap px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      location.pathname === '/agencies'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('landing_nav_agencies')}
                  </Link>
                </NavigationMenuItem>

                {/* Features — chat-based setup + comparison table, moved off
                    the landing page so the long-scroll story stays focused
                    on the core scan → score → fix loop. */}
                <NavigationMenuItem>
                  <Link
                    to="/features"
                    className={`inline-flex w-[5.0625rem] items-center justify-center whitespace-nowrap px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      location.pathname === '/features'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('landing_nav_features')}
                  </Link>
                </NavigationMenuItem>

                {/* Pricing */}
                <NavigationMenuItem>
                  <Link
                    to="/pricing"
                    className={`inline-flex w-[4.375rem] items-center justify-center whitespace-nowrap px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      location.pathname === '/pricing'
                        ? 'text-primary bg-primary/10 font-medium'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    {t('pricing')}
                  </Link>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Right: theme toggle + auth */}
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={t('landing_language_label')}
              className="flex h-9 items-center gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5"
            >
              {([['en', 'EN', 'English'], ['pl', 'PL', 'Polski']] as const).map(([code, label, name]) => (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  aria-label={name}
                  aria-pressed={locale === code}
                  onClick={() => setLocale(code as Locale)}
                  className={`h-full rounded-md px-2 font-data text-[11px] font-semibold tracking-wide transition-colors ${
                    locale === code
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {authLoading ? (
              <div className="hidden min-[1120px]:flex items-center gap-2">
                <div className="w-16 h-8 rounded-lg bg-muted animate-pulse" />
                <div className="w-20 h-8 rounded-lg bg-muted animate-pulse" />
              </div>
            ) : isAuthed ? (
                <Button className="w-[9.5rem]" size="sm" asChild>
                  <Link to="/dashboard">{t('navbar_dashboard_link')}</Link>
                </Button>
              ) : (
                <div className="hidden min-[1120px]:flex items-center gap-2">
                  {isReturning && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="w-40 whitespace-nowrap text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
                        >
                          {t('navbar_forgot_password')}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-72 p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-primary" />
                          <p className="text-sm font-medium text-foreground">{t('navbar_reset_password_title')}</p>
                        </div>
                        <ol className="space-y-2 text-xs text-muted-foreground">
                          <li className="flex items-start gap-2">
                            <span className="shrink-0 w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center justify-center mt-0.5">1</span>
                            {t('navbar_reset_password_step1')}
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="shrink-0 w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center justify-center mt-0.5">2</span>
                            {t('navbar_reset_password_step2')}
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="shrink-0 w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center justify-center mt-0.5">3</span>
                            {t('navbar_reset_password_step3')}
                          </li>
                        </ol>
                        <Button size="sm" className="w-full gap-1.5" asChild>
                          <Link to="/login?mode=forgot">
                            <Mail className="w-3.5 h-3.5" /> {t('navbar_reset_password_button')} <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                      </PopoverContent>
                    </Popover>
                  )}
                  <Button className="w-[5.5rem]" variant="outline" size="sm" asChild>
                    <Link to="/login">{t('landing_nav_login')}</Link>
                  </Button>
                  <Button className="w-[9.375rem]" size="sm" asChild>
                    <Link to="/register">{landingCta ? t('landing_nav_trial') : t('landing_nav_signup')}</Link>
                  </Button>
                </div>
              )}
          </div>

        </div>
      </div>
    </header>
  );
};
