'use client';

import { useState } from 'react';
import { Review, ReviewSummary } from '@/types';
import { reviewService } from '@/services/review';
import { useCurrentUser } from '@/hooks';
import { StarRating } from './star-rating';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { SectionHeader } from '@/components/ui/section-header';
import { BadgeCheck, MessageSquare } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';

interface ProductReviewsProps {
  productId: string;
  productName: string;
}

function RatingSummary({ summary }: { summary: ReviewSummary }) {
  const { t, n } = useTranslation();
  return (
    <div className="flex items-start gap-6">
      <div className="text-center">
        <p className="text-4xl font-bold text-foreground">{n(summary.averageRating)}</p>
        <StarRating rating={summary.averageRating} size="sm" className="mt-1 justify-center" />
        <p className="text-xs text-muted-foreground mt-1">{n(summary.totalReviews)} {t(summary.totalReviews === 1 ? 'review.review' : 'review.reviews')}</p>
      </div>
      <div className="flex-1 space-y-1.5">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.distribution[star] || 0;
          const pct = summary.totalReviews > 0 ? (count / summary.totalReviews) * 100 : 0;
          return (
            <div key={star} className="flex items-center gap-2 text-xs">
              <span className="w-3 text-muted-foreground">{n(star)}</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-5 text-right text-muted-foreground">{n(count)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const { t, date } = useTranslation();
  return (
    <div className="py-4 border-b border-border last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{review.userName}</span>
            {review.isVerifiedPurchase && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-success">
                <BadgeCheck className="h-3 w-3" /> {t('review.verifiedPurchase')}
              </span>
            )}
          </div>
          <StarRating rating={review.rating} size="sm" className="mt-1" />
        </div>
        <span className="text-[11px] text-muted-foreground shrink-0">{date(review.createdAt)}</span>
      </div>
      <p className="text-sm font-medium text-foreground mt-2">{review.title}</p>
      <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{review.comment}</p>
    </div>
  );
}

function ReviewForm({ productId, onSubmitted }: { productId: string; onSubmitted: () => void }) {
  const { t } = useTranslation();
  const { userId, userName } = useCurrentUser();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError(t('review.selectRating')); return; }
    if (!title.trim()) { setError(t('review.addTitle')); return; }
    if (!comment.trim()) { setError(t('review.addComment')); return; }

    reviewService.addReview({
      productId,
      userId: userId || 'guest',
      userName: userName || 'Customer',
      rating,
      title: title.trim(),
      comment: comment.trim(),
    });

    setRating(0);
    setTitle('');
    setComment('');
    setError('');
    onSubmitted();
  };

  return (
    <Card padding="md">
      <h4 className="text-sm font-semibold mb-3">{t('review.writeReview')}</h4>
      {error && <Alert variant="danger" className="mb-3">{error}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">{t('review.yourRating')}</label>
          <StarRating rating={rating} size="lg" interactive onChange={setRating} />
        </div>
        <Input label={t('review.title')} placeholder={t('review.titlePlaceholder')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea label={t('review.comment')} placeholder={t('review.commentPlaceholder')} value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
        <Button type="submit" size="sm">{t('review.submit')}</Button>
      </form>
    </Card>
  );
}

function readReviews(productId: string): { reviews: Review[]; summary: ReviewSummary } {
  return {
    reviews: reviewService.getProductReviews(productId),
    summary: reviewService.getReviewSummary(productId),
  };
}

export function ProductReviews(props: ProductReviewsProps) {
  // Keyed by product so the snapshot below is re-read when the product changes.
  return <ProductReviewsInner key={props.productId} {...props} />;
}

function ProductReviewsInner({ productId, productName }: ProductReviewsProps) {
  const { t, tf } = useTranslation();
  const { isAuthenticated, userId } = useCurrentUser();
  const [showForm, setShowForm] = useState(false);
  // Reviews live in localStorage (an external store): read a snapshot on mount
  // and again after a review is submitted.
  const [{ reviews, summary }, setSnapshot] = useState(() => readReviews(productId));
  const loadReviews = () => setSnapshot(readReviews(productId));

  const hasReviewed = userId ? reviewService.hasUserReviewed(productId, userId) : false;

  return (
    <div>
      <SectionHeader title={t('section.customerReviews')} />

      {summary.totalReviews > 0 ? (
        <div className="grid md:grid-cols-[280px_1fr] gap-6 mt-4">
          {/* Summary */}
          <div>
            <Card padding="md">
              <RatingSummary summary={summary} />
            </Card>
            {isAuthenticated && !hasReviewed && (
              <Button
                variant="outline"
                fullWidth
                className="mt-3"
                onClick={() => setShowForm(!showForm)}
              >
                <MessageSquare className="h-4 w-4" />
                {t('review.writeReview')}
              </Button>
            )}
            {showForm && (
              <div className="mt-3">
                <ReviewForm
                  productId={productId}
                  onSubmitted={() => { loadReviews(); setShowForm(false); }}
                />
              </div>
            )}
          </div>

          {/* Review list */}
          <div>
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </div>
      ) : (
        <Card className="mt-4 text-center" padding="lg">
          <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground mb-3">{tf('review.noneFor', { name: productName })}</p>
          {isAuthenticated ? (
            <>
              {!showForm ? (
                <Button variant="outline" size="sm" onClick={() => setShowForm(true)}>
                  {t('review.beFirst')}
                </Button>
              ) : (
                <div className="max-w-md mx-auto mt-3">
                  <ReviewForm
                    productId={productId}
                    onSubmitted={() => { loadReviews(); setShowForm(false); }}
                  />
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{t('review.signInToReview')}</p>
          )}
        </Card>
      )}
    </div>
  );
}
