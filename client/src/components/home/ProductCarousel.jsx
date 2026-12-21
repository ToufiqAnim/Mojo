import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { productApi } from '@/api/productApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useSlowHint } from '@/hooks/useSlowHint';
import { PRODUCT_PLACEHOLDER } from '@/utils/placeholder';

const COUNT = 8;

const loadProducts = () =>
  productApi.getHomeSelection(COUNT).then((res) => res.data?.products || []).catch(() => []);

/** Shortest signed distance from position p to card i on a loop of n cards. */
const loopDistance = (i, p, n) => {
  let d = (i - p) % n;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
};

/**
 * Center-mode carousel of real products: the middle card is the biggest, the rest shrink and fade
 * toward the edges. Swipe on a phone, drag with the mouse, use the arrows or the keyboard.
 * Tapping a side card brings it to the middle; tapping the middle card opens the product.
 */
const ProductCarousel = () => {
  const { data: products, loading } = useAsyncData(loadProducts, []);
  const navigate = useNavigate();
  const slow = useSlowHint(loading);

  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  // Everything the animation needs lives in one ref so it never causes a re-render
  const s = useRef({ pos: 0, target: 0, dragging: false, moved: false, startX: 0, startPos: 0, lastX: 0, lastT: 0, vel: 0, gap: 120, w: 170 });
  const [active, setActive] = useState(0);
  const [stageHeight, setStageHeight] = useState(300);

  const n = products?.length || 0;

  const render = useCallback(() => {
    const st = s.current;
    const act = ((Math.round(st.pos) % n) + n) % n;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = loopDistance(i, st.pos, n);
      const a = Math.abs(d);
      const scale = Math.max(0.5, 1.12 - a * 0.26);
      el.style.transform = `translate(-50%,-50%) translateX(${d * st.gap}px) scale(${scale}) rotateY(${d * -4}deg)`;
      el.style.opacity = a > 3.2 ? 0 : Math.max(0.25, 1 - a * 0.28);
      el.style.zIndex = 100 - Math.round(a * 10);
      el.style.filter = `brightness(${Math.max(0.45, 1 - a * 0.3)})`;
      el.style.pointerEvents = a > 3.2 ? 'none' : 'auto';
    });
    setActive((prev) => (prev === act ? prev : act));
  }, [n]);

  // Size the cards to the stage width
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !n) return undefined;
    const measure = () => {
      const vw = stage.clientWidth;
      const w = vw > 700 ? Math.min(150, vw * 0.14) : Math.max(105, Math.min(145, vw * 0.33));
      s.current.w = w;
      s.current.gap = w * 0.74;
      stage.style.setProperty('--card-w', `${w}px`);
      setStageHeight(w * 1.25 + 40);
      render();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [n, render]);

  // Animation loop: ease toward the target; stop while the tab is hidden
  useEffect(() => {
    if (!n) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf;
    const tick = () => {
      const st = s.current;
      if (!st.dragging) {
        st.pos += (st.target - st.pos) * (reduce ? 1 : 0.12);
        if (Math.abs(st.target - st.pos) < 0.0005) st.pos = st.target;
      }
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n, render]);

  const step = (delta) => {
    s.current.target = Math.round(s.current.target) + delta;
  };
  const goTo = (i) => {
    const st = s.current;
    st.target = Math.round(st.pos) + loopDistance(i, Math.round(st.pos), n);
  };

  const onPointerDown = (e) => {
    const st = s.current;
    st.dragging = true;
    st.moved = false;
    st.startX = st.lastX = e.clientX;
    st.startPos = st.pos;
    st.vel = 0;
    st.lastT = performance.now();
    // Remember which card was pressed, so a plain tap can act on it
    st.pressed = e.target.closest('[data-i]')?.dataset.i;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const st = s.current;
    if (!st.dragging) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 6) st.moved = true;
    st.pos = st.startPos - dx / st.gap;
    const now = performance.now();
    st.vel = ((st.lastX - e.clientX) / st.gap / Math.max(1, now - st.lastT)) * 16;
    st.lastX = e.clientX;
    st.lastT = now;
  };
  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (!st.moved && st.pressed != null) {
      const i = Number(st.pressed);
      if (i === ((Math.round(st.pos) % n) + n) % n) navigate(`/product/${products[i].slug}`);
      else goTo(i);
      return;
    }
    st.target = Math.round(st.pos + st.vel * 8); // a flick carries a little further, then snaps
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };

  if (!loading && n === 0) return null;
  if (loading) {
    // Shimmering placeholder cards in the shape of the carousel, so it is clear something is coming
    return (
      <div role="status" aria-live="polite" className="relative pb-4">
        <div className="text-center">
          <span className="text-[0.72rem] font-bold uppercase tracking-[0.22em] text-[#ff5a5a]">Our products</span>
          <h3 className="mt-2 text-xl sm:text-2xl font-display font-bold text-white">Swipe through the lineup</h3>
        </div>
        <div className="mt-4 flex h-[250px] items-center justify-center gap-3 overflow-hidden sm:h-[300px]" aria-hidden="true">
          {[0.55, 0.75, 1, 0.75, 0.55].map((scale, i) => (
            <div
              key={i}
              style={{ transform: `scale(${scale})`, opacity: 0.35 + scale * 0.65 }}
              className="skeleton skeleton-dark aspect-[4/5] w-[110px] shrink-0 rounded-2xl border border-white/10 sm:w-[150px]"
            />
          ))}
        </div>
        <p className="flex items-center justify-center gap-2 text-sm font-medium text-white/70">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading products
        </p>
        {slow && (
          <p className="mt-2 text-center text-xs text-white/45">The server is starting up. This can take up to a minute the first time.</p>
        )}
      </div>
    );
  }

  return (
    <div className="relative pb-0">
      <div className="text-center">
        <span className="text-[0.72rem] font-bold uppercase tracking-[0.22em] text-[#ff5a5a]">Our products</span>
        <h3 className="mt-2 text-xl sm:text-2xl font-display font-bold text-white">Swipe through the lineup</h3>
      </div>

      <div
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Products"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDragStart={(e) => e.preventDefault()}
        style={{ height: stageHeight, perspective: 1000 }}
        className="relative mt-4 cursor-grab select-none outline-none active:cursor-grabbing [touch-action:pan-y]
          before:pointer-events-none before:absolute before:left-1/2 before:top-1/2 before:h-[60%] before:w-[min(70vw,560px)] before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-mojo-red/30 before:blur-3xl before:content-['']
          after:pointer-events-none after:absolute after:inset-0 after:z-50 after:bg-[linear-gradient(90deg,#0a0a0a_0,transparent_14%,transparent_86%,#0a0a0a_100%)] after:content-['']"
      >
        {products.map((p, i) => (
          <div
            key={p._id}
            data-i={i}
            ref={(el) => { cardRefs.current[i] = el; }}
            aria-label={p.name}
            className="absolute left-1/2 top-1/2 aspect-[4/5] w-[var(--card-w)] overflow-hidden rounded-2xl border border-white/15 bg-white shadow-[0_24px_50px_rgba(0,0,0,0.65)] will-change-transform"
          >
            <img
              src={p.images?.[0]?.url || p.primaryImage || PRODUCT_PLACEHOLDER}
              alt={p.name}
              draggable={false}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain p-2 pb-[4.5rem] sm:p-3 sm:pb-16 mix-blend-multiply drop-shadow-[0_10px_14px_rgba(0,0,0,0.35)]"
            />

            {/* Text sits over the bottom of the image, on a dark fade so it stays readable */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-2.5 pb-2.5 pt-8 sm:px-3 sm:pb-3 sm:pt-10">
              {p.category?.name && (
                <p className="hidden truncate text-[0.6rem] font-bold uppercase tracking-[0.16em] text-white/80 sm:block">{p.category.name}</p>
              )}
              <p className="mt-0.5 text-xs sm:text-sm font-extrabold leading-tight text-white line-clamp-2">{p.name}</p>
              <p
                className={`mt-1.5 sm:mt-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-mojo-red px-2.5 py-1 sm:px-3 sm:py-1.5 text-[0.62rem] sm:text-[0.68rem] font-bold text-white transition-all duration-300 ${
                  i === active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                }`}
              >
                <span className="sm:hidden">View</span><span className="hidden sm:inline">View product</span> <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous product"
          className="h-11 w-11 rounded-full border border-white/25 bg-white/5 text-white transition hover:scale-105 hover:border-mojo-red hover:bg-mojo-red inline-flex items-center justify-center"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-2">
          {products.map((p, i) => (
            <button
              key={p._id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to ${p.name}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === active ? 'w-6 bg-mojo-red' : 'w-2 bg-white/30'}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next product"
          className="h-11 w-11 rounded-full border border-white/25 bg-white/5 text-white transition hover:scale-105 hover:border-mojo-red hover:bg-mojo-red inline-flex items-center justify-center"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-4 text-center">
        <Link to="/shop" className="text-sm font-semibold text-white/70 hover:text-white hover:underline underline-offset-4">
          View all products
        </Link>
      </p>
    </div>
  );
};

export default ProductCarousel;
