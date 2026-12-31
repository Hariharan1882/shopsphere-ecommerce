import React from 'react';
import { Star } from 'lucide-react';

export const RatingPill: React.FC<{ rating: number; count?: number; size?: 'sm' | 'md' }> = ({
  rating,
  count,
  size = 'sm',
}) => {
  const tone =
    rating >= 4.2
      ? 'bg-emerald-600 text-white'
      : rating >= 3.5
      ? 'bg-emerald-500 text-white'
      : 'bg-amber-500 text-white';
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-0.5 rounded-md font-semibold tabular-nums ${tone} ${
          size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
        }`}
      >
        {Number(rating).toFixed(1)}
        <Star className={size === 'sm' ? 'h-2.5 w-2.5 fill-current' : 'h-3 w-3 fill-current'} />
      </span>
      {count !== undefined && (
        <span className={`text-slate-500 dark:text-slate-400 tabular-nums ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}>
          ({count.toLocaleString('en-IN')})
        </span>
      )}
    </span>
  );
};

export const StarRow: React.FC<{ rating: number; size?: number }> = ({ rating, size = 16 }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star
        key={i}
        style={{ width: size, height: size }}
        className={
          i <= Math.round(rating)
            ? 'fill-amber-400 text-amber-400'
            : 'text-slate-300 dark:text-slate-600'
        }
      />
    ))}
  </span>
);
