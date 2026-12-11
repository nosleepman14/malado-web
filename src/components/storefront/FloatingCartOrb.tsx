'use client';

import { GripVertical, ShoppingCart, Sparkles } from 'lucide-react';
import { usePathname } from 'next/navigation';
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { formatFcfa } from '@/lib/format';
import {
  selectCartCount,
  selectCartSubtotal,
  useCartStore,
} from '@/stores/useCartStore';

export interface FloatingOrbPosition {
  x: number;
  y: number;
}

export interface ViewportBounds {
  width: number;
  height: number;
}

export const FLOATING_CART_STORAGE_KEY = 'malado-floating-cart-pos-v1';
const ORB_WIDTH = 176;
const ORB_HEIGHT = 56;
const MOBILE_ORB_SIZE = 52;
const VIEWPORT_MARGIN = 12;
const DRAG_THRESHOLD_PX = 6;

function getOrbSize(viewportWidth: number): { width: number; height: number } {
  return viewportWidth < 768
    ? { width: MOBILE_ORB_SIZE, height: MOBILE_ORB_SIZE }
    : { width: ORB_WIDTH, height: ORB_HEIGHT };
}

const emptySubscribe = () => () => {};

/**
 * Clamps a floating orb coordinate inside the visible viewport with safe margins (G-01).
 */
export function clampFloatingOrbPosition(
  pos: FloatingOrbPosition,
  viewport: ViewportBounds,
  orbSize: { width: number; height: number } = {
    width: ORB_WIDTH,
    height: ORB_HEIGHT,
  },
): FloatingOrbPosition {
  const maxX = Math.max(
    VIEWPORT_MARGIN,
    viewport.width - orbSize.width - VIEWPORT_MARGIN,
  );
  const maxY = Math.max(
    VIEWPORT_MARGIN,
    viewport.height - orbSize.height - VIEWPORT_MARGIN,
  );
  return {
    x: Math.min(maxX, Math.max(VIEWPORT_MARGIN, Math.round(pos.x))),
    y: Math.min(maxY, Math.max(VIEWPORT_MARGIN, Math.round(pos.y))),
  };
}

/**
 * Snaps a released orb horizontally to the nearest left or right screen edge
 * for a magnetic luxury feel while keeping its clamped vertical coordinate (G-01).
 */
export function snapFloatingOrbToEdge(
  pos: FloatingOrbPosition,
  viewport: ViewportBounds,
  orbSize: { width: number; height: number } = {
    width: ORB_WIDTH,
    height: ORB_HEIGHT,
  },
): FloatingOrbPosition {
  const clamped = clampFloatingOrbPosition(pos, viewport, orbSize);
  const centerX = clamped.x + orbSize.width / 2;
  const snapX =
    centerX < viewport.width / 2
      ? VIEWPORT_MARGIN
      : Math.max(
          VIEWPORT_MARGIN,
          viewport.width - orbSize.width - VIEWPORT_MARGIN,
        );
  return {
    x: Math.round(snapX),
    y: clamped.y,
  };
}

function getDefaultPosition(viewport: ViewportBounds): FloatingOrbPosition {
  const isMobile = viewport.width < 768;
  const orbSize = getOrbSize(viewport.width);
  return clampFloatingOrbPosition(
    {
      x: viewport.width - orbSize.width - VIEWPORT_MARGIN,
      y: isMobile ? viewport.height - 210 : viewport.height - 140,
    },
    viewport,
    orbSize,
  );
}

export function FloatingCartOrb() {
  const pathname = usePathname();
  const { settings } = useStorefront();
  const items = useCartStore((s) => s.items);
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [position, setPosition] = useState<FloatingOrbPosition | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;

    const viewport: ViewportBounds = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    let initial = getDefaultPosition(viewport);
    try {
      const saved = window.sessionStorage.getItem(FLOATING_CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<FloatingOrbPosition>;
        if (
          typeof parsed.x === 'number' &&
          Number.isFinite(parsed.x) &&
          typeof parsed.y === 'number' &&
          Number.isFinite(parsed.y)
        ) {
          initial = clampFloatingOrbPosition(
            { x: parsed.x, y: parsed.y },
            viewport,
            getOrbSize(viewport.width),
          );
        }
      }
    } catch {
      // ignore storage errors
    }

    setPosition(initial);

    const handleResize = () => {
      const nextViewport: ViewportBounds = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      const orbSize = getOrbSize(nextViewport.width);
      setPosition((prev) =>
        prev
          ? snapFloatingOrbToEdge(prev, nextViewport, orbSize)
          : getDefaultPosition(nextViewport),
      );
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [mounted]);

  if (!mounted || drawerOpen || !position || pathname?.startsWith('/checkout')) {
    return null;
  }

  const count = selectCartCount(items);
  const subtotal = selectCartSubtotal(items);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: position.x,
      originY: position.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragStateRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;

    if (Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
      dragStateRef.current.moved = true;
    }

    const viewport: ViewportBounds = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    const nextPos = clampFloatingOrbPosition(
      {
        x: dragStateRef.current.originX + dx,
        y: dragStateRef.current.originY + dy,
      },
      viewport,
      getOrbSize(viewport.width),
    );
    setPosition(nextPos);
  };

  const finishPointerInteraction = (
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (dragStateRef.current.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDragged = dragStateRef.current.moved;
    dragStateRef.current.pointerId = null;
    setIsDragging(false);

    const viewport: ViewportBounds = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    setPosition((prev) => {
      const current = prev ?? getDefaultPosition(viewport);
      const snapped = snapFloatingOrbToEdge(
        current,
        viewport,
        getOrbSize(viewport.width),
      );
      try {
        window.sessionStorage.setItem(
          FLOATING_CART_STORAGE_KEY,
          JSON.stringify(snapped),
        );
      } catch {
        // ignore storage errors
      }
      return snapped;
    });

    if (!wasDragged) {
      setDrawerOpen(true);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerInteraction}
      onPointerCancel={finishPointerInteraction}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setDrawerOpen(true);
        }
      }}
      aria-label={`Panier flottant déplaçable (${count} article${count > 1 ? 's' : ''}, ${formatFcfa(subtotal, settings.currency)}). Appuyez pour ouvrir ou glissez pour déplacer.`}
      title="Glisser pour déplacer · Cliquer pour ouvrir l’écrin panier"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        touchAction: 'none',
      }}
      className={`fixed top-0 left-0 z-40 select-none group flex items-center justify-center md:justify-start gap-0 md:gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]/90 backdrop-blur-xl p-1.5 md:px-3.5 md:py-2 shadow-[0_12px_36px_rgba(0,0,0,0.48)] ring-1 ring-[var(--gold)]/30 hover:ring-[var(--gold)]/70 ${
        isDragging
          ? 'cursor-grabbing scale-105 shadow-[0_18px_46px_rgba(212,168,83,0.32)]'
          : 'cursor-grab transition-transform duration-200 ease-out'
      }`}
    >
      <GripVertical
        aria-hidden="true"
        className="hidden md:block h-3.5 w-3.5 text-[var(--ink-soft)] group-hover:text-[var(--gold)] transition-colors shrink-0"
      />

      <span className="relative flex h-10 w-10 md:h-9 md:w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e7c67e] via-[var(--gold)] to-[#9a7129] text-[#0e0b08] shadow-inner">
        <ShoppingCart className="h-5 w-5 md:h-4 md:w-4" aria-hidden="true" />
        <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-[var(--bg)] bg-[#0e0b08] px-1 text-[10px] font-bold text-[var(--gold)]">
          {count}
        </span>
      </span>

      <span className="hidden md:flex flex-col items-start leading-tight pr-1 min-w-0">
        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-[var(--gold)] font-semibold">
          <Sparkles className="h-2.5 w-2.5" />
          <span>Mon Écrin</span>
        </span>
        <span className="text-xs font-semibold text-[var(--ink)] tabular-nums truncate max-w-[105px]">
          {count > 0
            ? formatFcfa(subtotal, settings.currency)
            : 'Panier vide'}
        </span>
      </span>
    </button>
  );
}
