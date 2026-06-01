"use client";

import React from 'react';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface ShareButtonProps {
  title: string;
  text: string;
  url: string;
  className?: string;
  variant?: "outline" | "ghost" | "default" | "secondary";
  showLabel?: boolean;
}

export default function ShareButton({ 
  title, 
  text, 
  url, 
  className = "", 
  variant = "outline",
  showLabel = false 
}: ShareButtonProps) {
  
  const handleShare = async () => {
    // Si la Web Share API está disponible (principalmente en móviles y navegadores modernos)
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url,
        });
      } catch (error: any) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    } else {
      // Fallback: Copiar al portapapeles
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success("Enlace copiado al portapapeles", {
          description: "Ya puedes pegarlo en WhatsApp o cualquier red social."
        });
      } catch (err) {
        console.error('Fallback: Oops, unable to copy', err);
      }
    }
  };

  return (
    <Button 
      onClick={handleShare}
      variant={variant as any}
      className={`rounded-xl font-black text-[10px] uppercase tracking-widest gap-2 active:scale-95 transition-all ${className}`}
    >
      <Share2 className="w-4 h-4" />
      {showLabel && "Compartir"}
    </Button>
  );
}

