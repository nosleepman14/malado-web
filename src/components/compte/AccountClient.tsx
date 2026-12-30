'use client';

import {
  ArrowLeft,
  Award,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ThemeSwitcher } from '@/components/storefront/ThemeSwitcher';
import { ApiError, storefrontApi } from '@/lib/api/client';
import {
  formatDateFr,
  formatFcfa,
  LOYALTY_TIER_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_LABELS,
} from '@/lib/format';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import type { OrderRecord } from '@/types/storefront';

const emptySubscribe = () => () => {};

type AuthTab = 'login' | 'otp' | 'register' | 'reset';
type DashboardTab = 'orders' | 'profile';
type SecurityMethod = 'password' | 'otp';

const COUNTRIES: Array<{ code: string; label: string }> = [
  { code: 'SN', label: 'Sénégal (SN)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'CI', label: 'Côte d’Ivoire (CI)' },
  { code: 'ML', label: 'Mali (ML)' },
  { code: 'US', label: 'États-Unis (US)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'GB', label: 'Royaume-Uni (GB)' },
  { code: 'BE', label: 'Belgique (BE)' },
  { code: 'CH', label: 'Suisse (CH)' },
  { code: 'ES', label: 'Espagne (ES)' },
];

export interface ParsedOAuthFragmentTokens {
  accessToken: string;
  refreshToken: string | null;
}

/**
 * Extracts accessToken (and optional refreshToken) returned in the URL fragment
 * (`#accessToken=...`) by the Google OAuth2 callback (G-04 / F-14).
 */
export function parseOAuthFragmentTokens(
  hash: string,
): ParsedOAuthFragmentTokens | null {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return null;
  const params = new URLSearchParams(clean);
  const accessToken = params.get('accessToken')?.trim();
  const refreshToken = params.get('refreshToken')?.trim() || null;
  if (!accessToken) return null;
  return { accessToken, refreshToken };
}

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.12A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.26A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.26V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.12c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}

function PasswordInput({
  id,
  value,
  onChange,
  placeholder = '••••••••',
  autoComplete,
  required,
  minLength,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        className="input pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={
          visible
            ? 'Masquer le mot de passe'
            : 'Afficher le mot de passe'
        }
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-lg flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

function getOrderBadgeTone(status: string): string {
  if (status === 'LIVREE' || status === 'PAID') {
    return 'border-[var(--sage)]/45 bg-[var(--sage)]/15 text-[var(--sage)]';
  }
  if (status === 'ANNULEE' || status === 'FAILED' || status === 'REFUNDED') {
    return 'border-[var(--terracotta)]/45 bg-[var(--terracotta)]/15 text-[var(--terracotta)]';
  }
  return 'border-[var(--border-strong)] bg-[var(--gold)]/12 text-[var(--gold)]';
}

export function AccountClient() {
  const { settings } = useStorefront();
  const user = useCustomerAuthStore((s) => s.user);
  const accessToken = useCustomerAuthStore((s) => s.accessToken);
  const refreshToken = useCustomerAuthStore((s) => s.refreshToken);
  const setSession = useCustomerAuthStore((s) => s.setSession);
  const updateTokens = useCustomerAuthStore((s) => s.updateTokens);
  const setUser = useCustomerAuthStore((s) => s.setUser);
  const clearSession = useCustomerAuthStore((s) => s.clearSession);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Auth form states
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);

  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);

  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard states
  const [dashTab, setDashTab] = useState<DashboardTab>('orders');
  const [securityMethod, setSecurityMethod] =
    useState<SecurityMethod>('password');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState(
    () => user?.profile?.firstName ?? '',
  );
  const [lastName, setLastName] = useState(
    () => user?.profile?.lastName ?? '',
  );
  const [address, setAddress] = useState(() => user?.profile?.address ?? '');
  const [city, setCity] = useState(() => user?.profile?.city ?? '');
  const [country, setCountry] = useState(() => user?.profile?.country ?? 'SN');
  const [marketingOptIn, setMarketingOptIn] = useState(
    () => user?.profile?.marketingOptIn ?? false,
  );
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordOtpCode, setPasswordOtpCode] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setTimeout(() => setOtpCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [otpCooldown]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const t = window.setTimeout(() => setResetCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resetCooldown]);

  // G-04: Handle Google OAuth2 callback redirect fragment (#accessToken=...&refreshToken=...)
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    const oauthTokens = parseOAuthFragmentTokens(window.location.hash);
    if (!oauthTokens) return;

    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);

    updateTokens({
      accessToken: oauthTokens.accessToken,
      refreshToken: oauthTokens.refreshToken ?? '',
      expiresIn: '15m',
    });

    void storefrontApi
      .getMe()
      .then((me) => {
        setSession(me, {
          accessToken: oauthTokens.accessToken,
          refreshToken: oauthTokens.refreshToken ?? '',
          expiresIn: '15m',
        });
      })
      .catch(() => {
        clearSession();
        setAuthError(
          'Connexion Google interrompue. Veuillez réessayer ou utiliser un code SMS.',
        );
      });
  }, [mounted, updateTokens, setSession, clearSession]);

  const loadAccount = useCallback(async () => {
    if (!accessToken) return;
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const [me, myOrders] = await Promise.all([
        storefrontApi.getMe(),
        storefrontApi.getMyOrders(1, 20),
      ]);
      setUser(me);
      setFirstName(me.profile?.firstName ?? '');
      setLastName(me.profile?.lastName ?? '');
      setAddress(me.profile?.address ?? '');
      setCity(me.profile?.city ?? '');
      setCountry(me.profile?.country ?? 'SN');
      setMarketingOptIn(me.profile?.marketingOptIn ?? false);
      setOrders(myOrders.items);
    } catch (err) {
      setOrdersError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de charger vos commandes pour le moment.',
      );
    } finally {
      setOrdersLoading(false);
    }
  }, [accessToken, setUser]);

  useEffect(() => {
    if (!mounted || !accessToken) return;
    void loadAccount();
  }, [mounted, accessToken, loadAccount]);

  if (!mounted) {
    return (
      <div className="container-x py-16 text-center text-sm text-[var(--ink-muted)]">
        Chargement de votre espace...
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.login({ identifier, password });
      setSession(res.user, res.tokens);
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Identifiants incorrects.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!regEmail.trim() && !regPhone.trim()) {
      setAuthError('Indiquez un numéro WhatsApp ou une adresse e-mail.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await storefrontApi.register({
        ...(regEmail.trim() ? { email: regEmail.trim() } : {}),
        ...(regPhone.trim() ? { phone: regPhone.trim() } : {}),
        password: regPassword,
        ...(regFirstName.trim() ? { firstName: regFirstName.trim() } : {}),
        ...(regLastName.trim() ? { lastName: regLastName.trim() } : {}),
        country: 'SN',
        language: 'FR',
      });
      setSession(res.user, res.tokens);
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Inscription impossible.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRequestOtp = async () => {
    if (!otpPhone.trim()) {
      setAuthError('Veuillez saisir votre numéro de téléphone.');
      return;
    }
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.requestOtp(otpPhone.trim());
      setOtpSent(true);
      setOtpCooldown(60);
      setAuthMessage(res.message || 'Code à 6 chiffres envoyé par SMS.');
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Impossible d’envoyer le code.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.verifyOtp(otpPhone.trim(), otpCode.trim());
      setSession(res.user, res.tokens);
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Code invalide ou expiré.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!resetIdentifier.trim()) {
      setAuthError('Indiquez votre adresse e-mail ou votre numéro WhatsApp.');
      return;
    }
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.forgotPassword(resetIdentifier.trim());
      setResetSent(true);
      setResetCooldown(60);
      setAuthMessage(res.message || 'Code de réinitialisation envoyé.');
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Erreur lors de la demande.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.resetPassword({
        identifier: resetIdentifier.trim(),
        code: resetCode.trim(),
        newPassword: resetNewPass,
      });
      setAuthMessage(res.message || 'Mot de passe mis à jour.');
      setAuthTab('login');
    } catch (err) {
      setAuthError(
        err instanceof ApiError ? err.message : 'Réinitialisation impossible.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileError(null);
    setProfileFeedback(null);
    try {
      const updated = await storefrontApi.updateMe({
        ...(firstName.trim() ? { firstName: firstName.trim() } : {}),
        ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
        ...(address.trim() ? { address: address.trim() } : {}),
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(country.trim() ? { country: country.trim().toUpperCase() } : {}),
        marketingOptIn,
      });
      setUser(updated);
      setProfileFeedback('Vos informations ont été enregistrées.');
    } catch (err) {
      setProfileError(
        err instanceof ApiError ? err.message : 'Enregistrement impossible.',
      );
    } finally {
      setProfileBusy(false);
    }
  };

  const handleRequestPasswordOtp = async () => {
    const target = user?.email || user?.phone;
    if (!target) {
      setPasswordError('Aucun e-mail ni numéro associé à votre compte.');
      return;
    }
    setPasswordError(null);
    setPasswordFeedback(null);
    setPasswordBusy(true);
    try {
      const res = await storefrontApi.forgotPassword(target);
      setPasswordFeedback(
        res.message || 'Un code OTP à 6 chiffres vous a été envoyé.',
      );
    } catch (err) {
      setPasswordError(
        err instanceof ApiError ? err.message : 'Impossible d’envoyer le code OTP.',
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordFeedback(null);

    if (newPassword !== confirmNewPassword) {
      setPasswordError(
        'La confirmation du nouveau mot de passe ne correspond pas.',
      );
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await storefrontApi.changePassword({
        ...(securityMethod === 'password' && currentPassword.trim()
          ? { currentPassword: currentPassword.trim() }
          : {}),
        ...(securityMethod === 'otp' && passwordOtpCode.trim()
          ? { otpCode: passwordOtpCode.trim() }
          : {}),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordOtpCode('');
      setPasswordFeedback(
        res.message || 'Votre mot de passe a été modifié avec succès.',
      );
    } catch (err) {
      setPasswordError(
        err instanceof ApiError
          ? err.message
          : 'Impossible de modifier le mot de passe.',
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await storefrontApi.logout(refreshToken);
    } catch {
      // Clear local tokens anyway
    } finally {
      clearSession();
    }
  };

  const switchAuthTab = (tab: AuthTab) => {
    setAuthTab(tab);
    setAuthError(null);
    setAuthMessage(null);
  };

  // Unauthenticated View
  if (!user || !accessToken) {
    const primaryTabs: Array<{ key: Exclude<AuthTab, 'reset'>; label: string }> = [
      { key: 'login', label: 'Connexion' },
      { key: 'otp', label: 'Code SMS' },
      { key: 'register', label: 'Créer' },
    ];

    return (
      <div className="container-x py-6 sm:py-12 pb-28 md:pb-16">
        {/* Top Bar: Title + Unmistakable Theme Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 sm:mb-10 border-b border-[var(--border)]">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">
              Maison Malado
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[var(--ink)]">
              Compte &amp; Paramètres
            </h1>
          </div>
          <ThemeSwitcher />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start max-w-5xl mx-auto">
          {/* Desktop Editorial Panel */}
          <div className="hidden lg:block lg:col-span-5 relative aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg-elev)]">
            <Image
              src="/brand/hero-fusion.webp"
              alt="Maison Malado Dakar"
              fill
              sizes="(min-width: 1024px) 420px, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-[#faf6ef] space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#e7c67e]">
                Cercle Malado · Dakar
              </p>
              <p className="font-serif text-2xl leading-snug">
                Suivez vos acquisitions et vos avantages fidélité.
              </p>
            </div>
          </div>

          {/* Minimalist Luxury Auth Column */}
          <div className="lg:col-span-7 luxury-auth max-w-md w-full mx-auto space-y-7">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl sm:text-3xl text-[var(--ink)]">
                Accéder à votre espace
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Connexion sécurisée par Google, code SMS ou mot de passe.
              </p>
            </div>

            {(authTab === 'login' || authTab === 'register') && (
              <>
                <a
                  href={storefrontApi.getGoogleAuthUrl()}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-transparent hover:border-[var(--ink)] py-3 px-5 text-sm font-medium text-[var(--ink)] transition-colors"
                >
                  <GoogleMark />
                  <span>Continuer avec Google</span>
                </a>

                <div className="flex items-center gap-4">
                  <div className="hairline flex-1" />
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--ink-soft)]">
                    ou
                  </span>
                  <div className="hairline flex-1" />
                </div>
              </>
            )}

            {authTab !== 'reset' ? (
              <div
                role="tablist"
                aria-label="Méthode d’authentification"
                className="grid grid-cols-3 border-b border-[var(--border)]"
              >
                {primaryTabs.map(({ key, label }) => {
                  const selected = authTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => switchAuthTab(key)}
                      className={`pb-3 text-xs sm:text-sm tracking-wide whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--ink)] text-[var(--ink)] font-semibold'
                          : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
              <button
                type="button"
                onClick={() => switchAuthTab('login')}
                className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retour à la connexion</span>
              </button>
              <span className="text-xs font-medium text-[var(--gold)]">
                Mot de passe oublié
              </span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--terracotta)]/45 bg-[var(--terracotta)]/12 px-3.5 py-2.5 text-xs text-[var(--terracotta)]"
            >
              {authError}
            </div>
          )}
          {authMessage && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[var(--sage)]/45 bg-[var(--sage)]/12 px-3.5 py-2.5 text-xs text-[var(--sage)]"
            >
              {authMessage}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-id"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  E-mail ou numéro WhatsApp
                </label>
                <input
                  id="login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="vous@exemple.com ou +221 77..."
                  className="input"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="login-pwd"
                    className="block text-xs text-[var(--ink-muted)]"
                  >
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    onClick={() => switchAuthTab('reset')}
                    className="text-xs text-[var(--gold)] hover:underline cursor-pointer"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <PasswordInput
                  id="login-pwd"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                aria-busy={authBusy}
                className="btn-primary w-full"
              >
                {authBusy ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>
          )}

          {authTab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Recevez un code à usage unique à 6 chiffres par SMS pour vous
                connecter sans mot de passe.
              </p>

              <div>
                <label
                  htmlFor="otp-phone"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Téléphone Sénégal / Diaspora
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="otp-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    placeholder="+221 77 123 45 67"
                    className="input sm:flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    disabled={authBusy || !otpPhone.trim() || otpCooldown > 0}
                    className={`${otpSent ? 'btn-ghost' : 'btn-primary'} w-full sm:w-auto shrink-0`}
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {otpCooldown > 0
                        ? `Renvoyer (${otpCooldown}s)`
                        : otpSent
                          ? 'Renvoyer'
                          : 'Recevoir le code'}
                    </span>
                  </button>
                </div>
              </div>

              {otpSent && (
                <>
                  <div>
                    <label
                      htmlFor="otp-code"
                      className="block text-xs text-[var(--ink-muted)] mb-1.5"
                    >
                      Code reçu par SMS (6 chiffres)
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="123456"
                      className="input font-mono tracking-[0.35em] text-center"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authBusy || otpCode.trim().length < 6}
                    aria-busy={authBusy}
                    className="btn-primary w-full"
                  >
                    {authBusy ? 'Vérification...' : 'Valider le code'}
                  </button>
                </>
              )}
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-first"
                    className="block text-xs text-[var(--ink-muted)] mb-1.5"
                  >
                    Prénom
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    autoComplete="given-name"
                    value={regFirstName}
                    onChange={(e) => setRegFirstName(e.target.value)}
                    placeholder="Aminata"
                    className="input"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-last"
                    className="block text-xs text-[var(--ink-muted)] mb-1.5"
                  >
                    Nom
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    autoComplete="family-name"
                    value={regLastName}
                    onChange={(e) => setRegLastName(e.target.value)}
                    placeholder="Diop"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Téléphone WhatsApp
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+221 77 123 45 67"
                  className="input"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Adresse e-mail
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="input"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-pass"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Mot de passe *
                </label>
                <PasswordInput
                  id="reg-pass"
                  value={regPassword}
                  onChange={setRegPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                <p className="mt-1 text-[11px] text-[var(--ink-soft)]">
                  Minimum 8 caractères dont au moins une lettre et un chiffre.
                </p>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                aria-busy={authBusy}
                className="btn-primary w-full"
              >
                {authBusy ? 'Création en cours...' : 'Créer mon compte'}
              </button>
            </form>
          )}

          {authTab === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Indiquez votre e-mail ou numéro WhatsApp pour recevoir un code
                de réinitialisation à 6 chiffres.
              </p>

              <div>
                <label
                  htmlFor="reset-id"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  E-mail ou numéro WhatsApp
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="reset-id"
                    type="text"
                    autoComplete="username"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="vous@exemple.com ou +221 77..."
                    className="input sm:flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={
                      authBusy || !resetIdentifier.trim() || resetCooldown > 0
                    }
                    className={`${resetSent ? 'btn-ghost' : 'btn-primary'} w-full sm:w-auto shrink-0`}
                  >
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {resetCooldown > 0
                        ? `Renvoyer (${resetCooldown}s)`
                        : resetSent
                          ? 'Renvoyer'
                          : 'Envoyer le code'}
                    </span>
                  </button>
                </div>
              </div>

              {resetSent && (
                <>
                  <div>
                    <label
                      htmlFor="reset-code"
                      className="block text-xs text-[var(--ink-muted)] mb-1.5"
                    >
                      Code reçu (6 chiffres)
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="one-time-code"
                      required
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) =>
                        setResetCode(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="123456"
                      className="input font-mono tracking-[0.35em] text-center"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reset-new"
                      className="block text-xs text-[var(--ink-muted)] mb-1.5"
                    >
                      Nouveau mot de passe
                    </label>
                    <PasswordInput
                      id="reset-new"
                      value={resetNewPass}
                      onChange={setResetNewPass}
                      autoComplete="new-password"
                      required
                      minLength={8}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    aria-busy={authBusy}
                    className="btn-primary w-full"
                  >
                    {authBusy
                      ? 'Mise à jour...'
                      : 'Mettre à jour le mot de passe'}
                  </button>
                </>
              )}
            </form>
          )}
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  const loyaltyPoints = user.profile?.loyaltyPoints ?? 0;
  const loyaltyTier = user.profile?.loyaltyTier ?? 'BRONZE';
  const pointsValueFcfa = loyaltyPoints * settings.loyaltyPointValueFcfa;

  const nextTier =
    loyaltyTier === 'BRONZE'
      ? { name: 'Argent', min: settings.loyaltySilverMin }
      : loyaltyTier === 'SILVER'
        ? { name: 'Or', min: settings.loyaltyGoldMin }
        : loyaltyTier === 'GOLD'
          ? { name: 'Platine', min: settings.loyaltyPlatinumMin }
          : null;

  const progressPct = nextTier
    ? Math.min(100, Math.round((loyaltyPoints / Math.max(1, nextTier.min)) * 100))
    : 100;

  return (
    <div className="container-x py-8 sm:py-12 pb-28 md:pb-14 space-y-8">
      {/* Header + Loyalty Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 card p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="eyebrow">Cercle Malado</span>
              <h1 className="display text-3xl sm:text-4xl">
                Bonjour{' '}
                {user.profile?.firstName ||
                  user.email ||
                  user.phone ||
                  'Membre'}
              </h1>
              <p className="text-xs text-[var(--ink-muted)]">
                {user.email || user.phone}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ThemeSwitcher />
              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost !py-2 !px-4 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 card p-6 border-[var(--border-strong)] bg-gradient-to-br from-[var(--gold)]/12 via-[var(--bg-elev)] to-[var(--bg-elev)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[var(--gold)]/20 border border-[var(--border-strong)] flex items-center justify-center text-[var(--gold)]">
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Statut {LOYALTY_TIER_LABELS[loyaltyTier]}
                </div>
                <div className="text-base font-semibold text-[var(--gold)]">
                  {loyaltyPoints} points ·{' '}
                  {formatFcfa(pointsValueFcfa, settings.currency)}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--surface)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--gold)] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {nextTier
                ? `Plus que ${Math.max(0, nextTier.min - loyaltyPoints)} pts pour le palier ${nextTier.name}.`
                : 'Palier maximal atteint — privilèges Platine actifs.'}
            </p>
          </div>
        </div>
      </div>

      {/* Dashboard Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Sections de l’espace client"
        className="inline-grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)] w-full sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={dashTab === 'orders'}
          onClick={() => setDashTab('orders')}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            dashTab === 'orders'
              ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold shadow-sm'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Package className="h-4 w-4" aria-hidden="true" />
          <span>Mes commandes ({orders.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={dashTab === 'profile'}
          onClick={() => setDashTab('profile')}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            dashTab === 'profile'
              ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold shadow-sm'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <span>Profil &amp; Sécurité</span>
        </button>
      </div>

      {dashTab === 'orders' && (
        <div className="space-y-4">
          {ordersLoading ? (
            <div className="card p-8 text-center text-sm text-[var(--ink-muted)]">
              Chargement de vos commandes...
            </div>
          ) : ordersError ? (
            <div
              role="alert"
              className="card p-8 text-center space-y-4 border-[var(--terracotta)]/40"
            >
              <p className="text-sm text-[var(--terracotta)]">{ordersError}</p>
              <button
                type="button"
                onClick={() => void loadAccount()}
                className="btn-ghost text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Réessayer</span>
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-10 text-center space-y-4">
              <p className="text-sm text-[var(--ink-muted)]">
                Aucune commande pour l’instant.
              </p>
              <Link href="/boutique" className="btn-primary text-xs">
                Découvrir la boutique
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <article key={order.id} className="card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-sm font-semibold text-[var(--gold)]">
                        {order.orderNumber}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {formatDateFr(order.createdAt)} ·{' '}
                        {PAYMENT_METHOD_META[order.paymentMethod].label}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium ${getOrderBadgeTone(order.status)}`}
                      >
                        {ORDER_STATUS_LABELS[order.status] ?? order.status}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-medium ${getOrderBadgeTone(order.paymentStatus)}`}
                      >
                        {PAYMENT_STATUS_LABELS[order.paymentStatus] ??
                          order.paymentStatus}
                      </span>
                      <span className="font-semibold text-sm text-[var(--ink)] ml-1">
                        {formatFcfa(order.totalAmount, settings.currency)}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)] space-y-1.5">
                    {(order.produits ?? []).map((line) => (
                      <div
                        key={line.id}
                        className="flex justify-between gap-4"
                      >
                        <span>
                          {line.quantite}× {line.productName}
                        </span>
                        <span className="tabular-nums">
                          {formatFcfa(
                            line.unitPrice * line.quantite,
                            settings.currency,
                          )}
                        </span>
                      </div>
                    ))}
                    {(order.coffrets ?? []).map((line) => (
                      <div
                        key={line.id}
                        className="flex justify-between gap-4"
                      >
                        <span>
                          {line.quantite}× Coffret {line.coffretName}
                        </span>
                        <span className="tabular-nums">
                          {formatFcfa(
                            line.unitPrice * line.quantite,
                            settings.currency,
                          )}
                        </span>
                      </div>
                    ))}
                    {(order.customCoffrets ?? []).map((line) => (
                      <div
                        key={line.id}
                        className="flex justify-between gap-4"
                      >
                        <span>
                          {line.quantite}× Coffret sur mesure ({line.tier})
                        </span>
                        <span className="tabular-nums">
                          {formatFcfa(
                            line.unitPrice * line.quantite,
                            settings.currency,
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {dashTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form onSubmit={handleSaveProfile} className="card p-6 sm:p-7 space-y-4">
            <h2 className="font-serif text-2xl">Coordonnées de livraison</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="prof-first"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Prénom
                </label>
                <input
                  id="prof-first"
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-last"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Nom
                </label>
                <input
                  id="prof-last"
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prof-addr"
                className="block text-xs text-[var(--ink-muted)] mb-1.5"
              >
                Adresse complète
              </label>
              <input
                id="prof-addr"
                type="text"
                autoComplete="street-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Quartier, rue, repère..."
                className="input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="prof-city"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Ville
                </label>
                <input
                  id="prof-city"
                  type="text"
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Dakar"
                  className="input"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-country"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Pays
                </label>
                <select
                  id="prof-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                  {!COUNTRIES.some((c) => c.code === country) && country && (
                    <option value={country}>{country}</option>
                  )}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-3 min-h-[44px] text-xs text-[var(--ink-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="h-4 w-4 accent-[var(--gold)]"
              />
              <span>
                Recevoir les alertes nouveautés &amp; invitations privées Malado
              </span>
            </label>

            {profileError && (
              <p role="alert" className="text-xs text-[var(--terracotta)]">
                {profileError}
              </p>
            )}
            {profileFeedback && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs text-[var(--sage)] flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{profileFeedback}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={profileBusy}
              aria-busy={profileBusy}
              className="btn-primary w-full sm:w-auto"
            >
              {profileBusy ? 'Enregistrement...' : 'Enregistrer mon profil'}
            </button>
          </form>

          {/* Security & Password Change */}
          <form onSubmit={handleChangePassword} className="card p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--gold)]" aria-hidden="true" />
              <h2 className="font-serif text-2xl">Sécurité du compte</h2>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Modifiez votre mot de passe avec votre mot de passe actuel, ou via
              un code OTP si vous vous êtes inscrit avec Google ou par SMS.
            </p>

            <div
              role="tablist"
              aria-label="Méthode de vérification sécurité"
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={securityMethod === 'password'}
                onClick={() => setSecurityMethod('password')}
                className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  securityMethod === 'password'
                    ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Mot de passe actuel
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={securityMethod === 'otp'}
                onClick={() => setSecurityMethod('otp')}
                className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  securityMethod === 'otp'
                    ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Code OTP SMS / E-mail
              </button>
            </div>

            {securityMethod === 'password' ? (
              <div>
                <label
                  htmlFor="sec-current-pwd"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Mot de passe actuel
                </label>
                <PasswordInput
                  id="sec-current-pwd"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  autoComplete="current-password"
                  required
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="sec-otp"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Code OTP à 6 chiffres
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="sec-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={passwordOtpCode}
                    onChange={(e) =>
                      setPasswordOtpCode(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="123456"
                    className="input sm:flex-1 font-mono tracking-[0.25em] text-center"
                  />
                  <button
                    type="button"
                    onClick={handleRequestPasswordOtp}
                    disabled={passwordBusy}
                    className="btn-ghost w-full sm:w-auto shrink-0 text-xs"
                  >
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Recevoir OTP</span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="sec-new-pwd"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Nouveau mot de passe
                </label>
                <PasswordInput
                  id="sec-new-pwd"
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
              </div>
              <div>
                <label
                  htmlFor="sec-confirm-pwd"
                  className="block text-xs text-[var(--ink-muted)] mb-1.5"
                >
                  Confirmer
                </label>
                <PasswordInput
                  id="sec-confirm-pwd"
                  value={confirmNewPassword}
                  onChange={setConfirmNewPassword}
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
              </div>
            </div>

            {passwordError && (
              <p role="alert" className="text-xs text-[var(--terracotta)]">
                {passwordError}
              </p>
            )}
            {passwordFeedback && (
              <p
                role="status"
                aria-live="polite"
                className="text-xs text-[var(--sage)] flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{passwordFeedback}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={passwordBusy}
              aria-busy={passwordBusy}
              className="btn-primary w-full sm:w-auto"
            >
              {passwordBusy
                ? 'Mise à jour...'
                : 'Mettre à jour le mot de passe'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
