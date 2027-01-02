'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';

/**
 * Site-wide motion, mounted once in the root layout:
 *  - a red-to-blue reading-progress bar along the top of public pages
 *  - a back-to-top button whose ring fills as you scroll
 *  - 3D tilt + a soft light that follows the pointer on elements marked `data-tilt`
 *
 * Scroll reveals (`data-reveal`) are started by an inline script in the layout so they work
 * before the page finishes loading. Everything here is skipped on touch screens (tilt) and for
 * people who turn off motion in their device settings.
 */
export function MotionLayer() {
  const pathname = usePathname() || '/';
  const isPortal = pathname.startsWith('/admin') || pathname.startsWith('/student') || pathname.startsWith('/lp/');
  const barRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const [showTop, setShowTop] = useState(false);

  // Reading progress + back-to-top
  useEffect(() => {
    if (isPortal) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - p));
      setShowTop(el.scrollTop > 700);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [isPortal, pathname]);

  // No selecting text or dragging images/links on the site (backs up the CSS in globals.css for
  // browsers that ignore part of it). Form fields and the staff consoles are left alone.
  useEffect(() => {
    const editable = (t: EventTarget | null) => {
      const el = t instanceof Element ? t : t instanceof Node ? t.parentElement : null;
      return !!el?.closest('input, textarea, select, [contenteditable="true"], .allow-select');
    };
    const onSelectStart = (e: Event) => {
      if (!editable(e.target)) e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      if (!editable(e.target)) e.preventDefault();
    };
    document.addEventListener('selectstart', onSelectStart);
    document.addEventListener('dragstart', onDragStart);
    return () => {
      document.removeEventListener('selectstart', onSelectStart);
      document.removeEventListener('dragstart', onDragStart);
    };
  }, []);

  // Magnetic buttons, click ripples, banner spotlight and depth (mouse + scroll). Uses the CSS
  // `translate` property so it never fights the `transform` used by hover lifts, tilt and reveals.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const MAGNET = '.btn-shine, [data-magnetic]';
    let magnet: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const frameWork = () => {
      frame = 0;
      if (!last) return;
      const e = last;
      // magnetic pull (max ~8px), the button follows the pointer a little
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const clamp = (v: number) => Math.max(-8, Math.min(8, v));
        magnet.style.translate = `${clamp(dx * 0.22).toFixed(1)}px ${clamp(dy * 0.3).toFixed(1)}px`;
      }
      // spotlight on banners
      const spot = (e.target as Element | null)?.closest?.('[data-spotlight]') as HTMLElement | null;
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(0)}px`);
        spot.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(0)}px`);
        spot.setAttribute('data-spot-on', '');
      }
      // depth layers move against the pointer inside their [data-depth-root]
      const root = (e.target as Element | null)?.closest?.('[data-depth-root]') as HTMLElement | null;
      if (root) {
        const r = root.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        root.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
          const d = Number(el.dataset.depth) || 10;
          el.style.translate = `${(-nx * d).toFixed(1)}px ${(-ny * d).toFixed(1)}px`;
        });
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!fine) return;
      const m = (e.target as Element | null)?.closest?.(MAGNET) as HTMLElement | null;
      if (m !== magnet) {
        if (magnet) magnet.style.translate = '';
        magnet = m;
      }
      document.querySelectorAll<HTMLElement>('[data-spot-on]').forEach((el) => {
        if (!el.contains(e.target as Node)) el.removeAttribute('data-spot-on');
      });
      last = e;
      if (!frame) frame = requestAnimationFrame(frameWork);
    };
    const onLeave = () => {
      if (magnet) magnet.style.translate = '';
      magnet = null;
      document.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => (el.style.translate = ''));
      document.querySelectorAll<HTMLElement>('[data-spot-on]').forEach((el) => el.removeAttribute('data-spot-on'));
    };
    // ripple from the exact point you press
    const onDown = (e: PointerEvent) => {
      const host = (e.target as Element | null)?.closest?.('.btn-shine, [data-ripple]') as HTMLElement | null;
      if (!host) return;
      const r = host.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const dot = document.createElement('span');
      dot.className = 'ripple-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      host.appendChild(dot);
      window.setTimeout(() => dot.remove(), 650);
    };
    // scroll depth: [data-parallax="0.15"] drifts slower/faster than the page
    let sframe = 0;
    const onScroll = () => {
      if (sframe) return;
      sframe = requestAnimationFrame(() => {
        sframe = 0;
        const vh = window.innerHeight;
        document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          const k = Number(el.dataset.parallax) || 0.12;
          const offset = (r.top + r.height / 2 - vh / 2) * -k;
          el.style.setProperty('--py', `${offset.toFixed(1)}px`);
        });
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(sframe);
      onLeave();
    };
  }, [pathname]);

  // Tilt + pointer light on [data-tilt]
  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!fine || calm) return;
    let current: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;
    const reset = (el: HTMLElement) => {
      el.style.transform = '';
      el.removeAttribute('data-tilting');
    };
    const apply = () => {
      frame = 0;
      if (!current || !last) return;
      const r = current.getBoundingClientRect();
      const x = (last.clientX - r.left) / r.width;
      const y = (last.clientY - r.top) / r.height;
      const max = Number(current.dataset.tilt) || 6;
      current.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      current.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      current.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg) translateY(-4px)`;
    };
    const onMove = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.('[data-tilt]') as HTMLElement | null;
      if (el !== current) {
        if (current) reset(current);
        current = el;
        if (current) current.setAttribute('data-tilting', '');
      }
      if (!current) return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      cancelAnimationFrame(frame);
      if (current) reset(current);
    };
  }, []);

  if (isPortal) return null;

  return (
    <>
      <div aria-hidden className="fixed top-0 inset-x-0 z-[70] h-[3px] pointer-events-none">
        <div ref={barRef} className="h-full origin-left bg-gradient-to-r from-adred via-[#E4471F] to-adblue" style={{ transform: 'scaleX(0)' }} />
      </div>
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
        className={`fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-[60] w-12 h-12 rounded-full bg-white text-adblue shadow-lift flex items-center justify-center transition-all duration-300 hover:-translate-y-1 hover:bg-adblue hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-adblue ${
          showTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        tabIndex={showTop ? 0 : -1}
      >
        <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 w-full h-full -rotate-90">
          <circle cx="24" cy="24" r={R} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
          <circle ref={ringRef} cx="24" cy="24" r={R} fill="none" stroke="#DC290C" strokeWidth="3" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} />
        </svg>
        <ArrowUp className="relative w-5 h-5" />
      </button>
    </>
  );
}

const R = 21;
const RING = 2 * Math.PI * R;

/**
 * Scroll reveals, run as a plain script as soon as the page loads (before React), so nothing marked
 * `data-reveal` is hidden for long. Items in the same parent appear one after another. New items
 * (e.g. a course list that loads later) are picked up automatically, and items further along a
 * swipe row appear with the row rather than one by one as they are swiped in.
 */
export const REVEAL_SCRIPT = `(function(){try{
var d=document.documentElement;
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
if(!('IntersectionObserver' in window))return;
d.classList.add('js-motion');
function show(t,ms){t.style.transitionDelay=ms+'ms';t.setAttribute('data-in','');io.unobserve(t);setTimeout(function(){t.setAttribute('data-done','');t.style.transitionDelay='';},900+ms);}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting||e.boundingClientRect.top<0){var t=e.target;if(t.hasAttribute('data-in'))return;var sib=t.parentElement?Array.prototype.filter.call(t.parentElement.children,function(c){return c.hasAttribute('data-reveal')}):[];var i=Math.max(0,sib.indexOf(t));var delay=t.getAttribute('data-reveal-delay');show(t,delay!=null?+delay:Math.min(i,8)*70);var row=t.parentElement;while(row&&row!==document.body){var ox=getComputedStyle(row).overflowX;if((ox==='auto'||ox==='scroll')&&row.scrollWidth>row.clientWidth)break;row=row.parentElement;}if(row&&row!==document.body){var k=0;Array.prototype.forEach.call(row.querySelectorAll('[data-reveal]'),function(o){if(!o.hasAttribute('data-in'))show(o,Math.min(++k,8)*70);});}}})},{threshold:0.1,rootMargin:'0px 0px -40px 0px'});
var seen=new WeakSet();
function scan(root){var n=(root.querySelectorAll?root.querySelectorAll('[data-reveal]'):[]);for(var k=0;k<n.length;k++){if(!seen.has(n[k])){seen.add(n[k]);io.observe(n[k]);}}if(root.hasAttribute&&root.hasAttribute('data-reveal')&&!seen.has(root)){seen.add(root);io.observe(root);}}
function start(){scan(document);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(x){if(x.nodeType===1)scan(x)})})}).observe(document.body,{childList:true,subtree:true});}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
}catch(e){document.documentElement.classList.remove('js-motion')}})();`;
