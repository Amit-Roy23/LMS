'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { contactFrom, useSiteConfig, whatsappLink } from '../../lib/site-config';

/** "For further queries, please connect us" band (client design), linking to WhatsApp when a number is set. */
export function ConnectBand({ message }: { message?: string }) {
  const { settings } = useSiteConfig();
  const { whatsapp } = contactFrom(settings);
  const href = whatsapp ? whatsappLink(whatsapp, message || 'Hello ADSIGN, I have a question.') : '/contact';
  return (
    <section className="relative overflow-hidden bg-[#191d20] text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/site/common/connect.webp"
        alt=""
        aria-hidden
        loading="lazy"
        className="absolute inset-y-0 right-0 h-full w-full sm:w-[62%] object-cover object-left opacity-25 sm:opacity-100"
      />
      <div className="absolute inset-y-0 left-0 w-full sm:w-[55%] bg-gradient-to-r from-[#191d20] via-[#191d20]/95 to-transparent" aria-hidden />
      <div className="relative max-w-[1304px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 2xl:py-[110px]">
        <p className="text-sm sm:text-base 2xl:text-[19px] text-white/85">For further queries</p>
        <p className="mt-1 flex items-center gap-3 font-display font-extrabold text-3xl sm:text-4xl 2xl:text-[40px]">
          Please connect us
          <span className="w-9 h-9 rounded-full bg-[#25D366] inline-flex items-center justify-center" aria-hidden>
            <MessageCircle className="w-5 h-5 text-white fill-white/20" />
          </span>
        </p>
        <Link
          href={href}
          target={whatsapp ? '_blank' : undefined}
          rel={whatsapp ? 'noopener noreferrer' : undefined}
          className="mt-5 inline-flex items-center h-10 2xl:h-12 px-7 2xl:px-10 2xl:text-[16px] rounded-md bg-adblue border border-white/40 font-button font-bold text-sm hover:brightness-110"
        >
          Message us
        </Link>
      </div>
    </section>
  );
}
