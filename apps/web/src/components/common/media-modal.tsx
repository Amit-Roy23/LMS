'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { videoKind } from '@academy/shared';

/** YouTube / Vimeo watch links become privacy-friendly embed links that start playing. */
export function embedUrl(url: string): string | null {
  const kind = videoKind(url);
  if (kind === 'youtube') {
    const u = new URL(url);
    const id = u.hostname.includes('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop();
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0` : null;
  }
  if (kind === 'vimeo') {
    const id = new URL(url).pathname.split('/').filter(Boolean).pop();
    return id ? `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1` : null;
  }
  return null;
}

/**
 * Pop-up player / image viewer from the client's design: opens over the page, closes with the
 * button, a click outside or the Esc key, and returns focus to whatever opened it.
 */
export function MediaModal({
  open,
  onClose,
  title,
  videoUrl,
  imageUrl,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  videoUrl?: string;
  imageUrl?: string;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Width ÷ height of the video. Uploaded files report their own shape once loaded (9:16 reels, 1:1 posts,
  // 16:9 films), so every video plays in its own shape; YouTube Shorts are 9:16, other links 16:9.
  const [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => setRatio(null), [videoUrl]);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const embed = videoUrl ? embedUrl(videoUrl) : null;
  const shape = ratio || (videoUrl && /youtube\.com\/shorts\//i.test(videoUrl) ? 9 / 16 : 16 / 9);
  // As wide as fits: never taller than the screen (minus the close button and caption), never wider than 64rem
  const frameWidth = `min(64rem, calc((100vh - 9rem) * ${shape.toFixed(4)}))`;
  // Rendered at the top of the page, so a card with an animation or transform around the button
  // can never trap the pop-up inside it
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-8 animate-fade-in"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`relative w-full ${videoUrl ? '' : 'max-w-5xl'}`} style={videoUrl ? { maxWidth: frameWidth } : undefined}>
        <button
          ref={closeRef}
          onClick={onClose}
          aria-label="Close"
          className="absolute -top-11 right-0 w-9 h-9 rounded-full bg-white/90 text-ink flex items-center justify-center hover:bg-white"
        >
          <X className="w-5 h-5" />
        </button>
        {videoUrl ? (
          <div className="w-full overflow-hidden rounded-lg bg-black shadow-2xl" style={{ aspectRatio: String(shape) }}>
            {embed ? (
              <iframe src={embed} title={title} className="w-full h-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            ) : (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video
                src={videoUrl}
                controls
                autoPlay
                playsInline
                controlsList="nodownload"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight);
                }}
                className="w-full h-full"
              />
            )}
          </div>
        ) : imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={title} className="max-h-[85vh] w-auto max-w-full mx-auto rounded-lg shadow-2xl" />
        ) : null}
        <p className="mt-3 text-center text-sm text-white/85">{title}</p>
      </div>
    </div>,
    document.body
  );
}
