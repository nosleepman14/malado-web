'use client';

import {
  Award,
  Check,
  KeyRound,
  LogOut,
  Package,
  Phone,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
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

export interface ParsedOAuthFragmentTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Extracts accessToken and refreshToken returned in the URL fragment
 * (`#accessToken=...&refreshToken=...`) by the Google OAuth2 callback (G-04 / F-14).
 */
export function parseOAuthFragmentTokens(
  hash: string,
): ParsedOAuthFragmentTokens | null {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return null;
  const params = new URLSearchParams(clean);
  const accessToken = params.get('accessToken')?.trim();
  const refreshToken = params.get('refreshToken')?.trim();
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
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

  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard states
  const [dashTab, setDashTab] = useState<DashboardTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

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

  // G-04: Handle Google OAuth2 callback redirect fragment (#accessToken=...&refreshToken=...)
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    const oauthTokens = parseOAuthFragmentTokens(window.location.hash);
    if (!oauthTokens) return;

    // Strip fragment from browser URL immediately so tokens never remain in address bar
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);

    updateTokens({
      accessToken: oauthTokens.accessToken,
      refreshToken: oauthTokens.refreshToken,
      expiresIn: '15m',
    });

    void storefrontApi
      .getMe()
      .then((me) => {
        setSession(me, {
          accessToken: oauthTokens.accessToken,
          refreshToken: oauthTokens.refreshToken,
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

  useEffect(() => {
    if (!mounted || !accessToken) return;
    let cancelled = false;

    const loadAccount = async () => {
      setOrdersLoading(true);
      try {
        const [me, myOrders] = await Promise.all([
          storefrontApi.getMe(),
          storefrontApi.getMyOrders(1, 20),
        ]);
        if (!cancelled) {
          setUser(me);
          setFirstName(me.profile?.firstName ?? '');
          setLastName(me.profile?.lastName ?? '');
          setAddress(me.profile?.address ?? '');
          setCity(me.profile?.city ?? '');
          setCountry(me.profile?.country ?? 'SN');
          setMarketingOptIn(me.profile?.marketingOptIn ?? false);
          setOrders(myOrders.items);
        }
      } catch {
        // Handled by api client refresh/logout
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    };

    void loadAccount();
    return () => {
      cancelled = true;
    };
  }, [mounted, accessToken, setUser]);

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
      setAuthError('Indiquez un numéro de téléphone ou une adresse e-mail.');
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
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.requestOtp(otpPhone.trim());
      setOtpSent(true);
      setAuthMessage(res.message || 'Code envoyé par SMS.');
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
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      const res = await storefrontApi.forgotPassword(resetIdentifier.trim());
      setResetSent(true);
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
      setPasswordError('La confirmation du nouveau mot de passe ne correspond pas.');
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await storefrontApi.changePassword({
        ...(currentPassword.trim()
          ? { currentPassword: currentPassword.trim() }
          : {}),
        ...(passwordOtpCode.trim()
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

  // Unauthenticated View
  if (!user || !accessToken) {
    return (
      <div className="container-x py-12 sm:py-16 max-w-xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <span className="eyebrow">Cercle Malado</span>
          <h1 className="display text-4xl sm:text-5xl">Votre Espace Client</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Suivez vos commandes et cumulez vos points fidélité sur chaque
            acquisition.
          </p>
        </div>

        <div className="card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['login', 'Connexion'],
                ['otp', 'Code SMS'],
                ['register', 'Créer un compte'],
                ['reset', 'Mot de passe oublié'],
              ] as [AuthTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                data-active={authTab === key}
                onClick={() => {
                  setAuthTab(key);
                  setAuthError(null);
                  setAuthMessage(null);
                }}
                className="chip"
              >
                {label}
              </button>
            ))}
          </div>

          {authError && (
            <div className="rounded-xl border border-[var(--terracotta)]/40 bg-[var(--terracotta)]/10 p-3 text-xs">
              {authError}
            </div>
          )}
          {authMessage && (
            <div className="rounded-xl border border-[var(--sage)]/40 bg-[var(--sage)]/10 p-3 text-xs">
              {authMessage}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="label">
                  E-mail ou numéro WhatsApp
                </label>
                <input
                  id="login-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="vous@exemple.com ou +22177..."
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="login-pwd" className="label">
                  Mot de passe
                </label>
                <input
                  id="login-pwd"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="btn-primary w-full"
              >
                {authBusy ? 'Connexion...' : 'Se connecter'}
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setAuthTab('reset')}
                  className="text-[var(--ink-muted)] hover:text-[var(--gold)] cursor-pointer"
                >
                  Mot de passe oublié ?
                </button>
                <a
                  href={storefrontApi.getGoogleAuthUrl()}
                  className="text-[var(--gold)] hover:underline"
                >
                  Continuer avec Google
                </a>
              </div>
            </form>
          )}

          {authTab === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="otp-phone" className="label">
                  Numéro de téléphone Sénégal / Diaspora
                </label>
                <div className="flex gap-2">
                  <input
                    id="otp-phone"
                    type="tel"
                    required
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value)}
                    placeholder="+22177..."
                    className="input flex-1"
                  />
                  <button
                    type="button"
                    disabled={authBusy || !otpPhone.trim()}
                    onClick={handleRequestOtp}
                    className="btn-ghost !px-4 text-xs shrink-0"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{otpSent ? 'Renvoyer' : 'Recevoir code'}</span>
                  </button>
                </div>
              </div>

              {otpSent && (
                <>
                  <div>
                    <label htmlFor="otp-code" className="label">
                      Code à 6 chiffres
                    </label>
                    <input
                      id="otp-code"
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="input font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-primary w-full"
                  >
                    Valider le code SMS
                  </button>
                </>
              )}
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-first" className="label">
                    Prénom
                  </label>
                  <input
                    id="reg-first"
                    type="text"
                    value={regFirstName}
                    onChange={(e) => setRegFirstName(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="reg-last" className="label">
                    Nom
                  </label>
                  <input
                    id="reg-last"
                    type="text"
                    value={regLastName}
                    onChange={(e) => setRegLastName(e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="label">
                  Téléphone WhatsApp
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+221 77 ..."
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="label">
                  Adresse e-mail
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="reg-pass" className="label">
                  Mot de passe (8+ car., lettre &amp; chiffre)
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="input"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="btn-primary w-full"
              >
                Créer mon compte Cercle Malado
              </button>
            </form>
          )}

          {authTab === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label htmlFor="reset-id" className="label">
                  E-mail ou téléphone
                </label>
                <div className="flex gap-2">
                  <input
                    id="reset-id"
                    type="text"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    className="input flex-1"
                  />
                  <button
                    type="button"
                    disabled={authBusy || !resetIdentifier.trim()}
                    onClick={handleForgotPassword}
                    className="btn-ghost text-xs shrink-0"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Envoyer</span>
                  </button>
                </div>
              </div>

              {resetSent && (
                <>
                  <div>
                    <label htmlFor="reset-code" className="label">
                      Code à 6 chiffres
                    </label>
                    <input
                      id="reset-code"
                      type="text"
                      required
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      className="input font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="reset-new" className="label">
                      Nouveau mot de passe
                    </label>
                    <input
                      id="reset-new"
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPass}
                      onChange={(e) => setResetNewPass(e.target.value)}
                      className="input"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-primary w-full"
                  >
                    Réinitialiser
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const loyaltyPts = user.profile?.loyaltyPoints ?? 0;
  const loyaltyTier = user.profile?.loyaltyTier ?? 'BRONZE';
  const loyaltyValueFcfa = loyaltyPts * settings.loyaltyPointValueFcfa;

  return (
    <div className="container-x py-10 sm:py-14 space-y-8">
      {/* Header Card */}
      <div className="card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="eyebrow">Cercle Malado</span>
          <h1 className="display text-3xl sm:text-5xl">
            Bonjour{' '}
            {user.profile?.firstName || user.email || user.phone || 'Membre'}
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">
            {user.email ?? ''} {user.email && user.phone ? '·' : ''}{' '}
            {user.phone ?? ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {settings.loyaltyEnabled && (
            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-3 flex items-center gap-3.5">
              <Award className="h-6 w-6 text-[var(--gold)]" />
              <div>
                <div className="text-xs font-semibold text-[var(--gold)]">
                  {LOYALTY_TIER_LABELS[loyaltyTier]}
                </div>
                <div className="text-sm font-medium">
                  {loyaltyPts} pts ({formatFcfa(loyaltyValueFcfa, settings.currency)})
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost !py-2.5 !px-4 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      <div className="flex gap-2.5">
        <button
          type="button"
          data-active={dashTab === 'orders'}
          onClick={() => setDashTab('orders')}
          className="chip"
        >
          <Package className="h-3.5 w-3.5" />
          <span>Mes Commandes ({orders.length})</span>
        </button>

        <button
          type="button"
          data-active={dashTab === 'profile'}
          onClick={() => setDashTab('profile')}
          className="chip"
        >
          <User className="h-3.5 w-3.5" />
          <span>Profil &amp; Livraison</span>
        </button>
      </div>

      {dashTab === 'orders' ? (
        <div className="space-y-4">
          {ordersLoading ? (
            <div className="card p-8 text-center text-sm text-[var(--ink-muted)]">
              Chargement de vos commandes...
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-10 text-center space-y-4">
              <p className="font-serif text-3xl">Aucune commande pour l’instant</p>
              <Link href="/boutique" className="btn-primary text-xs">
                Découvrir nos garde-temps
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <article key={order.id} className="card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
                  <div>
                    <div className="text-sm font-mono font-semibold text-[var(--gold)]">
                      {order.orderNumber}
                    </div>
                    <div className="text-xs text-[var(--ink-soft)] mt-0.5">
                      Passée le {formatDateFr(order.createdAt)} ·{' '}
                      {PAYMENT_METHOD_META[order.paymentMethod]?.label ??
                        order.paymentMethod}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip text-[11px]">
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <span className="chip text-[11px] !border-[var(--border-strong)] !text-[var(--gold)]">
                      {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>
                  </div>
                </div>

                <ul className="text-xs space-y-1 text-[var(--ink-muted)]">
                  {order.produits?.map((p) => (
                    <li key={p.id}>
                      • {p.quantite}× {p.productName} (
                      {formatFcfa(p.unitPrice, settings.currency)})
                    </li>
                  ))}
                  {order.coffrets?.map((c) => (
                    <li key={c.id}>
                      • {c.quantite}× Coffret {c.coffretName}
                    </li>
                  ))}
                  {order.customCoffrets?.map((cc) => (
                    <li key={cc.id}>
                      • {cc.quantite}× Coffret Sur Mesure {cc.tier}
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)] text-sm">
                  <span className="text-xs text-[var(--ink-soft)]">
                    {order.deliveryMode === 'PICKUP'
                      ? 'Retrait au Salon'
                      : `Livraison ${order.shippingZoneName || order.country}`}
                  </span>
                  <span className="font-semibold text-[var(--gold)]">
                    Total : {formatFcfa(order.totalAmount, settings.currency)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <form onSubmit={handleSaveProfile} className="card p-6 sm:p-8 max-w-2xl space-y-4">
          <h2 className="font-serif text-2xl">Coordonnées de livraison</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prof-first" className="label">
                Prénom
              </label>
              <input
                id="prof-first"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="prof-last" className="label">
                Nom
              </label>
              <input
                id="prof-last"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-addr" className="label">
              Adresse habituelle
            </label>
            <input
              id="prof-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="prof-city" className="label">
                Ville
              </label>
              <input
                id="prof-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="prof-country" className="label">
                Code pays (2 lettres, ex. SN / FR)
              </label>
              <input
                id="prof-country"
                type="text"
                maxLength={2}
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase())}
                className="input uppercase"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-[var(--ink-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="accent-[var(--gold)]"
            />
            <span>Recevoir les éditions limitées et ventes privées Malado</span>
          </label>

          {profileError && (
            <p className="text-xs text-[var(--terracotta)]">{profileError}</p>
          )}
          {profileFeedback && (
            <p className="text-xs text-[var(--sage)] inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {profileFeedback}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={profileBusy}
              className="btn-primary text-xs"
            >
              {profileBusy ? 'Enregistrement...' : 'Enregistrer mon profil'}
            </button>
          </div>
        </form>
      )}

      {dashTab === 'profile' && (
        <form
          onSubmit={handleChangePassword}
          className="card p-6 sm:p-8 max-w-2xl space-y-4"
        >
          <div className="space-y-1">
            <h2 className="font-serif text-2xl">Sécurité &amp; Mot de passe</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Modifiez votre mot de passe actuel ou définissez un premier mot de
              passe avec un code OTP à 6 chiffres si vous vous êtes connecté par
              SMS ou Google.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="pwd-current" className="label">
                Mot de passe actuel (si déjà défini)
              </label>
              <input
                id="pwd-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Laisser vide si compte SMS/Google"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="pwd-otp" className="label">
                Code OTP 6 chiffres (pour 1er mot de passe)
              </label>
              <div className="flex gap-2">
                <input
                  id="pwd-otp"
                  type="text"
                  maxLength={6}
                  value={passwordOtpCode}
                  onChange={(e) => setPasswordOtpCode(e.target.value)}
                  placeholder="123456"
                  className="input font-mono flex-1"
                />
                <button
                  type="button"
                  disabled={passwordBusy}
                  onClick={handleRequestPasswordOtp}
                  className="btn-ghost !px-3 text-xs shrink-0"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Recevoir OTP</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="pwd-new" className="label">
                Nouveau mot de passe (8+ car., lettre &amp; chiffre)
              </label>
              <input
                id="pwd-new"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label htmlFor="pwd-confirm" className="label">
                Confirmer le nouveau mot de passe
              </label>
              <input
                id="pwd-confirm"
                type="password"
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="input"
              />
            </div>
          </div>

          {passwordError && (
            <p role="alert" className="text-xs text-[var(--terracotta)]">
              {passwordError}
            </p>
          )}
          {passwordFeedback && (
            <p className="text-xs text-[var(--sage)] inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {passwordFeedback}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={passwordBusy}
              className="btn-primary text-xs"
            >
              {passwordBusy
                ? 'Mise à jour...'
                : 'Mettre à jour mon mot de passe'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
