import React from 'react';
import { Star, StarHalf } from 'lucide-react';

interface ReviewStarsProps {
  rating: number; // 0 a 5
  size?: number;
  className?: string;
  showText?: boolean;
}

export default function ReviewStars({ 
  rating, 
  size = 14, 
  className = "", 
  showText = false 
}: ReviewStarsProps) {
  
  const fullStars = Math.floor(rating / 20); // Asumiendo rating de 0-100 para reputación o 1-5
  // Ajuste: si la reputación viene en escala 100, la convertimos a 5 estrellas
  const starsScale5 = rating > 5 ? (rating / 20) : rating;
  const roundedRating = Math.round(starsScale5 * 2) / 2;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s}>
          {roundedRating >= s ? (
            <Star size={size} className="fill-amber-400 text-amber-400" />
          ) : roundedRating >= s - 0.5 ? (
            <StarHalf size={size} className="fill-amber-400 text-amber-400" />
          ) : (
            <Star size={size} className="text-slate-200" />
          )}
        </span>
      ))}
      {showText && (
        <span className="text-[10px] font-black text-slate-400 ml-1">
          {starsScale5.toFixed(1)}
        </span>
      )}
    </div>
  );
}

