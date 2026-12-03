'use client';

import React, { useState } from 'react';
import type { HomeContent } from '@academy/shared';
import { MediaModal } from '../common/media-modal';
import { CreativeTile, TestimonialCard } from './home-page';

type Media = { title: string; videoUrl?: string; imageUrl?: string } | null;

/** "All creatives" gallery: square tiles; pictures open in the viewer, videos in the player. */
export function CreativesGallery({ items }: { items: HomeContent['creatives'] }) {
  const [media, setMedia] = useState<Media>(null);
  const [type, setType] = useState<'all' | 'image' | 'video' | 'link'>('all');
  const types = (['image', 'video', 'link'] as const).filter((t) => items.some((c) => c.type === t));
  const shown = type === 'all' ? items : items.filter((c) => c.type === type);
  const label = { image: 'Images', video: 'Videos', link: 'Links' } as const;
  return (
    <>
      <MediaModal open={!!media} onClose={() => setMedia(null)} title={media?.title || ''} videoUrl={media?.videoUrl} imageUrl={media?.imageUrl} />
      {types.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter creatives">
          {(['all', ...types] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={type === t}
              onClick={() => setType(t)}
              className={`h-9 px-4 rounded-full text-sm font-semibold border transition-colors ${type === t ? 'bg-adblue text-white border-adblue' : 'bg-white text-ink border-grey3 hover:border-adblue'}`}
            >
              {t === 'all' ? `All (${items.length})` : `${label[t]} (${items.filter((c) => c.type === t).length})`}
            </button>
          ))}
        </div>
      )}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {shown.map((c) => <CreativeTile key={c.id} c={c} className="aspect-square" onOpen={setMedia} />)}
      </div>
    </>
  );
}

/** All learner stories, with the video player. */
export function TestimonialsGrid({ items }: { items: HomeContent['testimonials'] }) {
  const [media, setMedia] = useState<Media>(null);
  return (
    <>
      <MediaModal open={!!media} onClose={() => setMedia(null)} title={media?.title || ''} videoUrl={media?.videoUrl} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((t, i) => <TestimonialCard key={t.id} t={t} blue={i % 3 === 1} onPlay={() => setMedia({ title: `${t.name}'s story`, videoUrl: t.videoUrl })} />)}
      </div>
    </>
  );
}
