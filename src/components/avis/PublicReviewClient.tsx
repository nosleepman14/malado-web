'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Star } from 'lucide-react';
import { storefrontApi } from '@/lib/api/client';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';

interface PublicReviewClientProps {
  commandeId?: string;
  orderNumber?: string;
}

export function PublicReviewClient({
  commandeId,
  orderNumber,
}: PublicReviewClientProps) {
  const user = useCustomerAuthStore((s) => s.user);
  const [authorName, setAuthorName] = useState('');
  const [authorCity, setAuthorCity] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fullName = [user.profile?.firstName, user.profile?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (fullName && !authorName) setAuthorName(fullName);
    if (user.profile?.city && !authorCity) setAuthorCity(user.profile.city);
  }, [user, authorName, authorCity]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (authorName.trim().length < 2) {
      setError('Veuillez indiquer votre prénom et nom.');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Votre avis doit contenir au moins 5 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      await storefrontApi.createReview({
        ...(commandeId ? { commandeId } : {}),
        authorName: authorName.trim(),
        authorCity: authorCity.trim() || undefined,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible d’enregistrer votre avis pour le moment.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="card p-8 sm:p-10 text-center space-y-4">
        <div className="h-14 w-14 rounded-full border border-[var(--border-strong)] bg-[var(--sage)]/15 text-[var(--sage)] flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="display text-3xl">Merci pour votre témoignage</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Votre avis a bien été enregistré par la Maison Malado et sera publié
          après validation.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link href="/boutique" className="btn-primary text-xs">
            Découvrir la boutique
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-5">
      {orderNumber && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--ink-muted)]">
          Avis associé à la commande{' '}
          <span className="font-mono text-[var(--gold)]">{orderNumber}</span>
        </div>
      )}

      <div>
        <span className="block text-xs uppercase tracking-[0.16em] text-[var(--ink-muted)] mb-2">
          Votre note
        </span>
        <div className="flex items-center gap-2" role="radiogroup" aria-label="Note sur 5 étoiles">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
              aria-pressed={rating === star}
              className="p-1.5 rounded-lg hover:bg-[var(--surface)] transition-colors"
            >
              <Star
                className={`h-7 w-7 ${
                  star <= rating
                    ? 'fill-[var(--gold)] text-[var(--gold)]'
                    : 'text-[var(--ink-soft)]'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="review-author-name"
            className="block text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-1.5"
          >
            Prénom & Nom *
          </label>
          <input
            id="review-author-name"
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Ex. Aminata Diop"
            className="input-x w-full"
          />
        </div>
        <div>
          <label
            htmlFor="review-author-city"
            className="block text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-1.5"
          >
            Ville (optionnel)
          </label>
          <input
            id="review-author-city"
            type="text"
            value={authorCity}
            onChange={(e) => setAuthorCity(e.target.value)}
            placeholder="Ex. Dakar"
            className="input-x w-full"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="review-title"
          className="block text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-1.5"
        >
          Titre (optionnel)
        </label>
        <input
          id="review-title"
          type="text"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Qualité exceptionnelle"
          className="input-x w-full"
        />
      </div>

      <div>
        <label
          htmlFor="review-comment"
          className="block text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-1.5"
        >
          Votre témoignage *
        </label>
        <textarea
          id="review-comment"
          required
          rows={4}
          minLength={5}
          maxLength={2000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Partagez votre expérience avec la Maison Malado..."
          className="input-x w-full resize-y"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-[var(--terracotta)]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full justify-center"
      >
        {submitting ? 'Envoi en cours...' : 'Publier mon avis'}
      </button>
    </form>
  );
}
