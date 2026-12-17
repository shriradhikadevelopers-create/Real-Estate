import { useState, useEffect, useRef, useCallback } from 'react'
import { company, navigation } from '../../data/siteData'
import logoIcon from '../../assets/logo-icon.png'
import { useTranslation } from '../../hooks/useTranslation'

function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [isLangPanelOpen, setIsLangPanelOpen] = useState(false)
  const navRef = useRef(null)
  const menuRef = useRef(null)
  const langBtnRef = useRef(null)
  const pendingNavTargetRef = useRef(null)
  const pendingNavRafRef = useRef(0)
  const savedRootStylesRef = useRef(null)
  const { language, setLanguage, t } = useTranslation()

  // ── Scroll state + active section tracking ──
  useEffect(() => {
    const sectionIds = navigation.map(n => n.target)

    const handleScroll = () => {
      const scrollY = window.scrollY
      setIsScrolled(scrollY > 80)

      // Active section detection
      const viewportCenter = scrollY + window.innerHeight * 0.4
      let current = 'home'
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= viewportCenter) {
          current = id
        }
      }
      setActiveSection(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToDestination = useCallback((target) => {
    if (target === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const element = document.getElementById(target)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  const handleNavClick = useCallback((e, target) => {
    e.preventDefault()

    if (isMenuOpen) {
      pendingNavTargetRef.current = target
      setIsMenuOpen(false)
    } else {
      scrollToDestination(target)
    }
  }, [isMenuOpen, scrollToDestination])

  const toggleMenu = useCallback(() => {
    pendingNavTargetRef.current = null
    setIsMenuOpen((open) => !open)
  }, [])

  // Lock background page scroll without altering window.scrollY while mobile menu is open
  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const html = document.documentElement
    const body = document.body

    const restoreRootStyles = () => {
      const saved = savedRootStylesRef.current
      if (!saved) return
      html.style.overflow = saved.htmlOverflow
      html.style.overscrollBehavior = saved.htmlOverscroll
      body.style.overflow = saved.bodyOverflow
      body.style.overscrollBehavior = saved.bodyOverscroll
      body.style.paddingRight = saved.bodyPaddingRight
      savedRootStylesRef.current = null
    }

    if (isMenuOpen) {
      if (pendingNavRafRef.current) {
        window.cancelAnimationFrame(pendingNavRafRef.current)
        pendingNavRafRef.current = 0
      }

      if (!savedRootStylesRef.current) {
        savedRootStylesRef.current = {
          htmlOverflow: html.style.overflow,
          htmlOverscroll: html.style.overscrollBehavior,
          bodyOverflow: body.style.overflow,
          bodyOverscroll: body.style.overscrollBehavior,
          bodyPaddingRight: body.style.paddingRight,
        }
      }

      const scrollbarGap = window.innerWidth - html.clientWidth
      if (scrollbarGap > 0) {
        const computedPaddingRight = parseFloat(window.getComputedStyle(body).paddingRight) || 0
        body.style.paddingRight = `${computedPaddingRight + scrollbarGap}px`
      }

      html.style.overflow = 'hidden'
      html.style.overscrollBehavior = 'none'
      body.style.overflow = 'hidden'
      body.style.overscrollBehavior = 'none'

      // Block background touch-drag/scroll chaining while keeping menu links interactive
      const handleTouchMove = (event) => {
        const menuEl = menuRef.current
        if (!menuEl || !menuEl.contains(event.target) || menuEl.scrollHeight <= menuEl.clientHeight) {
          event.preventDefault()
        }
      }

      window.addEventListener('touchmove', handleTouchMove, { passive: false })

      return () => {
        window.removeEventListener('touchmove', handleTouchMove)
        restoreRootStyles()
      }
    }

    restoreRootStyles()

    const nextTarget = pendingNavTargetRef.current
    if (nextTarget) {
      pendingNavTargetRef.current = null
      pendingNavRafRef.current = window.requestAnimationFrame(() => {
        pendingNavRafRef.current = 0
        scrollToDestination(nextTarget)
      })
    }

    return () => {
      if (pendingNavRafRef.current) {
        window.cancelAnimationFrame(pendingNavRafRef.current)
        pendingNavRafRef.current = 0
      }
    }
  }, [isMenuOpen, scrollToDestination])

  // Close language panel on outside click or Escape
  useEffect(() => {
    if (!isLangPanelOpen) return

    const handleOutside = (e) => {
      if (langBtnRef.current && !langBtnRef.current.contains(e.target)) {
        setIsLangPanelOpen(false)
      }
    }
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsLangPanelOpen(false)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isLangPanelOpen])

  return (
    <>
      <header
        ref={navRef}
        className={`fixed top-0 left-0 right-0 z-50 section-padding-x transition-all duration-500 ease-out ${
          isScrolled
            ? 'py-3.5 sm:py-4 bg-ivory'
            : 'py-5 sm:py-6 bg-transparent'
        }`}
      >
        <nav className="flex items-center justify-between container-base" aria-label="Main navigation">
          {/* Brand — Architectural Emblem + Company Name */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, 'home')}
            className="reveal-nav flex items-center gap-2.5 sm:gap-3 md:gap-4 z-50 relative group transition-opacity duration-300 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm shrink-0"
          >
            {/* Architectural Emblem Icon */}
            <img
              src={logoIcon}
              alt="Shri Radhika Developers logo emblem"
              className="h-10 sm:h-11 md:h-13 lg:h-15 w-auto object-contain block mix-blend-multiply shrink-0"
            />

            {/* Subtle Vertical Divider */}
            <span className="navbar-brand-divider h-4 sm:h-4.5 md:h-5.5 w-px bg-[#242424]/20 inline-block shrink-0" />

            {/* Company Name */}
            <span className="navbar-company-name font-body text-[10px] sm:text-sm md:text-sm tracking-[0.18em] sm:tracking-[0.22em] md:tracking-[0.25em] uppercase font-medium text-[#242424] whitespace-nowrap">
              {company.name}
            </span>
          </a>

          {/* Narrow Mobile Language Switcher — direct EN | हिंदी centered between logo and explore */}
          <div
            className="navbar-narrow-lang reveal-nav md:hidden items-center justify-center gap-1.5 sm:gap-2 z-50"
            aria-label="Language selection"
          >
            <button
              onClick={() => setLanguage('en')}
              aria-label="Switch language to English"
              aria-pressed={language === 'en'}
              className={`lang-btn font-body text-xs tracking-[0.14em] uppercase transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm px-1.5 py-1 ${
                language === 'en'
                  ? 'text-[#242424] opacity-100 font-medium'
                  : 'text-[#242424]/40 hover:text-[#242424]/70'
              }`}
            >
              EN
            </button>
            <span className="text-[#242424]/25 text-xs select-none" aria-hidden="true">|</span>
            <button
              onClick={() => setLanguage('hi')}
              aria-label="Switch language to Hindi"
              aria-pressed={language === 'hi'}
              className={`lang-btn lang-btn--devanagari font-body text-xs tracking-[0.06em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm px-1.5 py-1 ${
                language === 'hi'
                  ? 'text-[#242424] opacity-100 font-medium'
                  : 'text-[#242424]/40 hover:text-[#242424]/70'
              }`}
              style={{ fontFamily: '"Noto Sans Devanagari", sans-serif' }}
            >
              हिंदी
            </button>
          </div>

          {/* Desktop Navigation */}
          <ul className="reveal-nav hidden md:flex items-center gap-8 group">
            {navigation.filter(item => item.label !== 'Home').map((item) => (
              <li key={item.target}>
                <a
                  href={`#${item.target}`}
                  onClick={(e) => handleNavClick(e, item.target)}
                  className={`font-body text-sm tracking-[0.15em] uppercase transition-all duration-300 rounded-sm relative
                    group-hover:opacity-50 hover:!opacity-100
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 focus-visible:ring-offset-4
                    ${activeSection === item.target
                      ? 'text-[#242424] opacity-100'
                      : 'text-[#242424]/70'
                    }
                  `}
                >
                  {t(`navigation.${item.target}`)}
                  {/* Active indicator line */}
                  <span
                    className={`absolute -bottom-1 left-0 h-px bg-[#242424] transition-all duration-500 ease-out ${
                      activeSection === item.target ? 'w-full' : 'w-0'
                    }`}
                  />
                </a>
              </li>
            ))}
          </ul>

          {/* Desktop Language Switcher */}
          <div className="reveal-nav hidden md:flex items-center gap-2" aria-label="Language selection">
            <button
              onClick={() => setLanguage('en')}
              aria-label="Switch language to English"
              aria-pressed={language === 'en'}
              className={`lang-btn font-body text-sm tracking-[0.15em] uppercase transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm ${
                language === 'en'
                  ? 'text-[#242424] opacity-100'
                  : 'text-[#242424]/40 hover:text-[#242424]/70'
              }`}
            >
              EN
            </button>
            <span className="text-[#242424]/25 text-sm select-none" aria-hidden="true">|</span>
            <button
              onClick={() => setLanguage('hi')}
              aria-label="Switch language to Hindi"
              aria-pressed={language === 'hi'}
              className={`lang-btn lang-btn--devanagari font-body text-sm tracking-[0.08em] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm ${
                language === 'hi'
                  ? 'text-[#242424] opacity-100'
                  : 'text-[#242424]/40 hover:text-[#242424]/70'
              }`}
            >
              हिंदी
            </button>
          </div>

          {/* Mobile Controls: compact language button + Explore */}
          <div className="reveal-nav md:hidden flex items-center gap-2 z-50 relative shrink-0">
            {/* Compact Language Button — shows the other language as a short label */}
            <div ref={langBtnRef} className="navbar-compact-lang relative">
              <button
                className="font-body text-[10px] sm:text-sm tracking-[0.12em] uppercase text-[#242424]/60 hover:text-[#242424] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm px-1.5 py-2 min-w-[32px] text-center"
                onClick={() => setIsLangPanelOpen((prev) => !prev)}
                aria-label="Language selection"
                aria-expanded={isLangPanelOpen}
              >
                {/* Show the abbreviated label of the OTHER language */}
                {language === 'en' ? (
                  <span  style={{ fontFamily: '"Noto Sans Devanagari", sans-serif', fontSize: '12px' }}>हिंदी</span>
                ) : (
                  'EN'
                )}
              </button>

              {/* Language selection panel */}
              {isLangPanelOpen && (
                <div
                  className="absolute top-full right-0 mt-1 bg-ivory border border-[#242424]/12 shadow-sm rounded-sm py-1 min-w-[80px] z-50"
                  role="listbox"
                  aria-label="Select language"
                >
                  <button
                    role="option"
                    aria-selected={language === 'en'}
                    onClick={() => { setLanguage('en'); setIsLangPanelOpen(false) }}
                    className={`w-full text-left px-3 py-2 font-body text-sm tracking-[0.14em] uppercase transition-colors duration-150 focus-visible:outline-none ${
                      language === 'en'
                        ? 'text-[#242424] font-medium'
                        : 'text-[#242424]/50 hover:text-[#242424]/80'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    role="option"
                    aria-selected={language === 'hi'}
                    onClick={() => { setLanguage('hi'); setIsLangPanelOpen(false) }}
                    className={`w-full text-left px-3 py-2 font-body text-sm tracking-[0.06em] transition-colors duration-150 focus-visible:outline-none ${
                      language === 'hi'
                        ? 'text-[#242424] font-medium'
                        : 'text-[#242424]/50 hover:text-[#242424]/80'
                    }`}
                    style={{ fontFamily: '"Noto Sans Devanagari", sans-serif' }}
                  >
                    हिंदी
                  </button>
                </div>
              )}
            </div>

            {/* Explore / Close button — translated */}
            <button
              className="font-body text-sm sm:text-sm md:text-sm tracking-[0.15em] uppercase text-[#242424] p-2 -mr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm transition-all font-medium"
              onClick={toggleMenu}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMenuOpen ? t('navigation.close') : t('navigation.explore')}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        id="mobile-menu"
        ref={menuRef}
        className={`mobile-menu fixed inset-0 bg-ivory z-40 flex flex-col justify-center items-center overflow-y-auto overscroll-contain transition-all duration-500 md:hidden ${
          isMenuOpen ? 'is-open opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isMenuOpen}
      >
        <div className="absolute inset-x-6 top-24 h-px bg-[#242424]/10" />
        <ul className="flex flex-col items-center gap-7">
          {navigation.map((item, index) => (
            <li
              key={item.target}
              style={{
                transform: isMenuOpen ? 'translateY(0)' : `translateY(${30 + index * 10}px)`,
                opacity: isMenuOpen ? 1 : 0,
                transition: `all 0.5s ${0.1 + index * 0.06}s ease-out`,
              }}
            >
              <a
                href={`#${item.target}`}
                onClick={(e) => handleNavClick(e, item.target)}
                className={`display-heading text-4xl sm:text-5xl transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#242424]/20 rounded-sm ${
                  activeSection === item.target ? 'text-[#242424]' : 'text-[#242424]/40 hover:text-[#242424]/70'
                }`}
              >
                {t(`navigation.${item.target}`)}
              </a>
            </li>
          ))}
        </ul>

        <div className="absolute inset-x-6 bottom-10 flex items-center justify-between border-t border-[#242424]/10 pt-5">
          <span className="eyebrow text-[#242424]/70">Shri Radhika</span>
          <span className="eyebrow text-[#242424]/70">Developers</span>
        </div>
      </div>
    </>
  )
}

export default Navigation
