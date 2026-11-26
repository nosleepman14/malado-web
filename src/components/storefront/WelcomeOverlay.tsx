'use client';

import gsap from 'gsap';
import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { isWelcomeEnabled } from '@/lib/env';
import { speakGreeting } from '@/lib/greeting';

const WELCOME_STORAGE_KEY = 'malado-welcome-seen-v1';
const welcomeListeners = new Set<() => void>();

function notifyWelcomeListeners() {
  welcomeListeners.forEach((listener) => listener());
}

function subscribeWelcome(listener: () => void) {
  welcomeListeners.add(listener);
  return () => {
    welcomeListeners.delete(listener);
  };
}

function getWelcomeSnapshot(): boolean {
  if (!isWelcomeEnabled()) return false;
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return false;
  try {
    return window.sessionStorage.getItem(WELCOME_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

function markWelcomeSeen() {
  try {
    window.sessionStorage.setItem(WELCOME_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors in private browsing
  }
  notifyWelcomeListeners();
}

export function WelcomeOverlay() {
  const show = useSyncExternalStore(
    subscribeWelcome,
    getWelcomeSnapshot,
    () => false,
  );
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!show || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.welcome-char', {
        y: 36,
        opacity: 0,
        stagger: 0.055,
        duration: 0.65,
        ease: 'power3.out',
      });
      gsap.from('.welcome-sub', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        delay: 0.35,
        ease: 'power2.out',
      });
    }, rootRef);

    const timer = window.setTimeout(() => {
      markWelcomeSeen();
    }, 3200);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markWelcomeSeen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      ctx.revert();
    };
  }, [show]);

  if (!show) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenue chez Malado"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg)]/96 backdrop-blur-2xl px-6 text-center"
    >
      <span className="eyebrow welcome-sub mb-4">Maison Malado · Dakar</span>

      <h2 className="display text-4xl sm:text-6xl md:text-7xl text-[var(--ink)]">
        {'DALAL AK JÀMM'.split('').map((ch, idx) => (
          <span key={idx} className="welcome-char inline-block">
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        ))}
      </h2>

      <p className="welcome-sub mt-4 max-w-md text-sm sm:text-base text-[var(--ink-muted)]">
        Bienvenue dans votre univers horloger — Le temps, à l’africaine.
      </p>

      <div className="welcome-sub mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => speakGreeting()}
          className="btn-ghost text-xs"
        >
          <Volume2 className="h-4 w-4 text-[var(--gold)]" />
          <span>Écouter l’accueil wolof</span>
        </button>

        <button
          type="button"
          onClick={() => markWelcomeSeen()}
          className="btn-primary text-xs"
        >
          Entrer dans la Maison
        </button>
      </div>
    </div>
  );
}
