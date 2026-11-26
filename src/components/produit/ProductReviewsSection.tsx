'use client';

import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { useState } from 'react';
import { useStorefront } from '@/components/storefront/StorefrontContext';
import { ApiError, storefrontApi } from '@/lib/api/client';
import { formatDateFr } from '@/lib/format';
import { useCustomerAuthStore } from '@/stores/useCustomerAuthStore';
import type { ProductReviewsResponse } from '@/types/storefront';

interface ProductReviewsSectionProps {
  productId: string;
  initialReviews: ProductReviewsResponse;
}

export function ProductReviewsSection({
  productId,
  initialReviews,
}: ProductReviewsSectionProps) {
  const { settings } = useStorefront();
  const user = useCustomerAuthStore((s) => s.user);
  const [reviewsData, setReviewsData] = useState(initialReviews);
  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState(
    () =>
      [user?.profile?.firstName, user?.profile?.lastName]
        .filter(Boolean)
        .join(' ') || '',
  );
  const [authorCity, setAuthorCity] = useState(
    () => user?.profile?.city ?? 'Dakar',
  );
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!settings.reviewsEnabled) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (comment.trim().length < 5) {
      setError('Votre avis doit contenir au moins 5 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      await storefrontApi.createReview({
        produitId: productId,
        rating,
        ...(authorName.trim().length >= 2 ? { authorName: authorName.trim() } : {}),
        ...(authorCity.trim() ? { authorCity: authorCity.trim() } : {}),
        ...(title.trim() ? { title: title.trim() } : {}),
        comment: comment.trim(),
      });
      setTitle('');
      setComment('');
      setFeedback(
        'Merci pour votre témoignage. Il sera visible dès validation par la Maison.',
      );
      const refreshed = await storefrontApi.listProductReviews(productId, 1, 10);
      setReviewsData(refreshed);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Impossible d’enregistrer votre avis.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="avis"
      className="pt-14 mt-14 border-t border-[var(--border)] grid grid-cols-1 lg:grid-cols-12 gap-10"
    >
      {/* Left summary + form */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <span className="eyebrow">Avis &amp; Satisfaction</span>
          <h2 className="display text-3xl sm:text-4xl mt-2">
            Notes de la communauté
          </h2>
        </div>

        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="font-serif text-4xl sm:text-5xl text-[var(--gold)]">
              {reviewsData.summary.totalCount > 0
                ? reviewsData.summary.averageRating.toFixed(1)
                : '—'}
            </div>
            <div>
              <div className="flex items-center gap-1 text-[var(--gold)]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < Math.round(reviewsData.summary.averageRating)
                        ? 'fill-current'
                        : 'opacity-25'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                {reviewsData.summary.totalCount} avis publié
                {reviewsData.summary.totalCount > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
            {(['5', '4', '3', '2', '1'] as const).map((starKey) => {
              const count = reviewsData.summary.distribution[starKey] ?? 0;
              const pct =
                reviewsData.summary.totalCount > 0
                  ? Math.round((count / reviewsData.summary.totalCount) * 100)
                  : 0;
              return (
                <div key={starKey} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 text-[var(--ink-muted)]">{starKey} ★</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[var(--surface)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--gold)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-7 text-right text-[var(--ink-soft)] tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card p-5 space-y-4">
          <h3 className="font-serif text-2xl">Laisser un avis</h3>

          <div>
            <span className="label">Note</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      value <= rating
                        ? 'text-[var(--gold)] fill-current'
                        : 'text-[var(--ink-soft)]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="review-author" className="label">
                Nom / Prénom
              </label>
              <input
                id="review-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Ex. Aminata D."
                className="input"
              />
            </div>
            <div>
              <label htmlFor="review-city" className="label">
                Ville
              </label>
              <input
                id="review-city"
                type="text"
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                placeholder="Dakar, Paris..."
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="review-title" className="label">
              Titre (optionnel)
            </label>
            <input
              id="review-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Finitions superbes, très beau cadeau..."
              className="input"
            />
          </div>

          <div>
            <label htmlFor="review-comment" className="label">
              Votre retour
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Partagez votre ressenti sur la pièce..."
              className="input"
            />
          </div>

          {error && (
            <p className="text-xs text-[var(--terracotta)]">{error}</p>
          )}
          {feedback && (
            <p className="text-xs text-[var(--sage)]">{feedback}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full text-xs"
          >
            {submitting ? 'Envoi en cours...' : 'Publier mon avis'}
          </button>
        </form>
      </div>

      {/* Right list */}
      <div className="lg:col-span-7 space-y-4">
        {reviewsData.items.length === 0 ? (
          <div className="card p-8 text-center">
            <MessageSquare className="h-7 w-7 text-[var(--gold)] mx-auto mb-3" />
            <p className="font-serif text-2xl">
              Soyez le premier à partager votre avis
            </p>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Chaque avis aide la communauté Malado dans son choix.
            </p>
          </div>
        ) : (
          reviewsData.items.map((item) => (
            <article key={item.id} className="card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 text-[var(--gold)]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-3.5 w-3.5 ${
                          idx < item.rating ? 'fill-current' : 'opacity-25'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-medium text-[var(--ink)]">
                    {item.authorName}
                  </span>
                  {item.authorCity && (
                    <span className="text-xs text-[var(--ink-soft)]">
                      · {item.authorCity}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 text-xs text-[var(--ink-soft)]">
                  {item.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-[var(--sage)] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Achat vérifié
                    </span>
                  )}
                  <span>{formatDateFr(item.createdAt)}</span>
                </div>
              </div>

              {item.title && (
                <h3 className="font-serif text-xl text-[var(--ink)]">
                  {item.title}
                </h3>
              )}

              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                {item.comment}
              </p>

              {item.reply && (
                <div className="mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 text-xs space-y-1">
                  <div className="text-[var(--gold)] font-semibold uppercase tracking-[0.14em]">
                    Réponse Maison {settings.storeName}
                  </div>
                  <p className="text-[var(--ink-muted)]">{item.reply}</p>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
