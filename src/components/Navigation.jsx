"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from './Logo';
import FestiveLogoHolly from './seasonal/FestiveLogoHolly';
import NotificationBell from './NotificationBell';
import { usePathname } from 'next/navigation';
import { BookOpen, Compass, ShoppingBag, Feather, Sparkles, User, Flame } from 'lucide-react';
import { useAuth, UserButton } from '@/lib/auth/client';
import { motion } from 'framer-motion';
import PanguinAvatar from '@/components/PanguinAvatar';

export default function Navigation() {
  const pathname = usePathname();
  const isRoundTable = Boolean(pathname?.startsWith('/round-table'));

  // All hooks MUST execute unconditionally on every render (React Rules of Hooks)
  const { isSignedIn, isLoaded } = useAuth();
  const [profile, setProfile] = useState(null);
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isFestive, setIsFestive] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFestive = (ev) => {
      if (ev?.detail && typeof ev.detail.active === 'boolean') {
        setIsFestive(ev.detail.active);
      } else {
        setIsFestive(document.documentElement.dataset.ptFestive === 'on');
      }
    };
    syncFestive();
    window.addEventListener('pt:festive-changed', syncFestive);
    return () => window.removeEventListener('pt:festive-changed', syncFestive);
  }, []);

  useEffect(() => {
    if (isRoundTable || !isSignedIn) return;
    let cancelled = false;
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/me');
        const data = await res.json();
        if (!cancelled && data.success) {
          setProfile(data.profile);
        }
      } catch (e) {
        console.error('Auth check failed in nav', e);
      }
    };
    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [isRoundTable, isSignedIn]);

  // Scroll detection to auto-hide navbar on scroll down and reveal on scroll up
  useEffect(() => {
    if (isRoundTable) return;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY < 40) {
        setIsNavVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 80) {
        setIsNavVisible(false);
      } else if (currentScrollY < lastScrollY) {
        setIsNavVisible(true);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isRoundTable, lastScrollY]);

  if (isRoundTable) {
    return null;
  }

  const isActive = (path) => {
    if (path === '/' && pathname !== '/') return false;
    return pathname?.startsWith(path);
  };

  const navLinks = [
    { name: 'Home', href: '/', icon: Compass, mobileLabel: 'Home' },
    { name: 'Events', href: '/events', icon: Sparkles, mobileLabel: 'Events' },
    { name: 'Anthology', href: '/anthology', icon: BookOpen, mobileLabel: 'Anthology' },
    { name: 'Bookstore', href: '/bookstore', icon: ShoppingBag, mobileLabel: 'Books' },
    { name: 'Village', href: '/village', icon: Feather, mobileLabel: 'Village' },
  ];

  return (
    <>
      {/* 1. Desktop Floating Glassmorphic Top Nav */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{
          y: isNavVisible ? 0 : -100,
          opacity: isNavVisible ? 1 : 0,
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl bg-cream/95 backdrop-blur-lg border border-sage/15 py-3 px-5 sm:px-6 rounded-2xl flex items-center justify-between shadow-lg"
      >
        <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
          <div className="relative bg-burgundy/5 p-2 rounded-xl border border-burgundy/10 group-hover:bg-burgundy/10 transition-colors">
            <Logo className="text-burgundy transition-transform group-hover:scale-105" size={24} />
            {isFestive && (
              <FestiveLogoHolly className="w-6 h-5 absolute -top-2.5 -right-2.5 drop-shadow-sm pointer-events-none" />
            )}
          </div>
          <div className="flex flex-col justify-center">
            <span className="font-display font-bold text-base text-ink tracking-tight uppercase leading-none whitespace-nowrap">
              Paper Thoughts
            </span>
            <span className="text-[9px] text-ink/50 uppercase tracking-widest font-bold mt-1 leading-none whitespace-nowrap">
              We live in the lines
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex gap-4 xl:gap-6 items-center font-sans font-bold text-xs xl:text-sm text-ink/75">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`relative px-2.5 py-1.5 transition-colors hover:text-burgundy flex items-center gap-1.5 whitespace-nowrap ${
                  active ? 'text-burgundy font-extrabold' : 'text-ink/65'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavIndicator"
                    className="absolute inset-0 bg-burgundy/5 rounded-lg -z-10 border border-burgundy/10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <link.icon size={14} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Right side auth */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {isLoaded && !isSignedIn && (
            <div className="flex items-center gap-4">
              <Link
                href="/sign-up?callbackUrl=/dashboard"
                className="bg-burgundy hover:bg-ink text-cream text-xs px-5 py-2.5 rounded-xl font-bold uppercase tracking-wider transition-colors shadow-sm whitespace-nowrap"
              >
                Join the Club
              </Link>
              <Link
                href="/sign-in?callbackUrl=/dashboard"
                className="hidden sm:inline-block text-ink/70 hover:text-burgundy font-bold text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
            </div>
          )}
          {isLoaded && isSignedIn && (
            <div className="flex items-center gap-3">
              {profile?.membershipStatus === 'evicted' && (
                <Link
                  href="/returners-crossing"
                  className="flex items-center gap-1.5 bg-red-500/15 text-red-700 hover:bg-red-500/25 px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all border border-red-500/30 whitespace-nowrap"
                  title="Your sanctuary privileges are dormant. Walk the Returner's Crossing."
                >
                  <Flame size={13} className="text-red-600 animate-pulse" />
                  <span className="hidden sm:inline">Exile Crossing</span>
                </Link>
              )}
              <Link
                href="/dashboard"
                className={`hidden sm:inline-block font-sans font-bold text-xs uppercase tracking-wider transition-colors hover:text-burgundy whitespace-nowrap ${
                  isActive('/dashboard') ? 'text-burgundy' : 'text-ink/65'
                }`}
              >
                Dashboard
              </Link>
              <NotificationBell userId={profile?.id} />

              <div className="flex items-center gap-2">
                {profile && (
                  <div className="p-0.5 rounded-full border border-sage/20 bg-white/60 shadow-sm flex items-center justify-center">
                    <PanguinAvatar
                      lifetimeLeaves={profile.lifetimeLeaves || 0}
                      avatarUrl={profile.avatarUrl}
                      variant="icon"
                      archetype={profile.archetype}
                      foundingBadge={profile.foundingBadge}
                    />
                  </div>
                )}
                <UserButton afterSignOutUrl="/" />
              </div>
            </div>
          )}
        </div>
      </motion.nav>

      {/* 2. Mobile Floating Glassmorphic Bottom Navigation Pill */}
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg bg-cream/95 backdrop-blur-lg border border-sage/15 rounded-2xl shadow-2xl py-1.5 px-2 flex justify-between items-center lg:hidden"
      >
        {navLinks.map((link) => {
          const active = isActive(link.href);
          return (
            <Link
              key={link.name}
              href={link.href}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all ${
                active ? 'text-burgundy scale-105 font-extrabold' : 'text-ink/50'
              }`}
            >
              <link.icon size={18} className={active ? 'stroke-[2.5px]' : 'stroke-[1.8px]'} />
              <span className="text-[9px] font-sans font-bold mt-0.5 tracking-tight truncate max-w-full text-center">
                {link.mobileLabel || link.name}
              </span>
            </Link>
          );
        })}
        {isLoaded && isSignedIn && (
          <Link
            href="/dashboard"
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all ${
              isActive('/dashboard') ? 'text-burgundy scale-105 font-extrabold' : 'text-ink/50'
            }`}
          >
            <User size={18} className={isActive('/dashboard') ? 'stroke-[2.5px]' : 'stroke-[1.8px]'} />
            <span className="text-[9px] font-sans font-bold mt-0.5 tracking-tight truncate max-w-full text-center">
              Account
            </span>
          </Link>
        )}
        {isLoaded && !isSignedIn && (
          <Link
            href="/sign-in?callbackUrl=/dashboard"
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all ${
              isActive('/sign-in') ? 'text-burgundy scale-105 font-extrabold' : 'text-ink/50'
            }`}
          >
            <User size={18} className={isActive('/sign-in') ? 'stroke-[2.5px]' : 'stroke-[1.8px]'} />
            <span className="text-[9px] font-sans font-bold mt-0.5 tracking-tight truncate max-w-full text-center">
              Sign In
            </span>
          </Link>
        )}
      </motion.div>
    </>
  );
}
