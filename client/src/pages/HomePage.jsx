import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Truck,
  Shield,
  Sparkles,
  MessageCircle,
  Package,
  Search,
  ClipboardList,
} from "lucide-react";

import Button from "@/components/common/Button";
import SEO from "@/components/common/SEO";
import CategoryTiles from "@/components/home/CategoryTiles";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import ProductCarousel from "@/components/home/ProductCarousel";

// The hero video now plays on every device. The check below, which showed the image hero on
// phones, slow connections and low-power devices, is switched off for now.
// To bring it back: uncomment it and use useState(canPlayHeroVideo) below.
//
// const canPlayHeroVideo = () => {
//   const connection =
//     navigator.connection ||
//     navigator.mozConnection ||
//     navigator.webkitConnection;
//
//   const isSmallDevice = window.innerWidth < 768;
//   const lowMemoryDevice = navigator.deviceMemory && navigator.deviceMemory <= 4;
//   const lowCpuDevice = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
//
//   const saveData = connection?.saveData;
//   const slowNetwork =
//     connection && ['slow-2g', '2g', '3g'].includes(connection.effectiveType);
//
//   const canUseVideo =
//     !isSmallDevice &&
//     !lowMemoryDevice &&
//     !lowCpuDevice &&
//     !saveData &&
//     !slowNetwork;
//
//   return canUseVideo;
// };

const SHOW_HOW_IT_WORKS = false;

const HomePage = () => {
  // The image hero is now only a fallback if the video file fails to load (see onError on the <video>)
  const [useVideoHero, setUseVideoHero] = useState(true);
  // Phones get a smaller video (0.6 MB, already cropped to a phone-shaped centre) instead of the 2 MB desktop one.
  // If the visitor switched on "Data Saver" in their browser, only the poster picture is shown until they play it.
  const [heroVideo] = useState(() => ({
    isPhone: window.innerWidth < 640,
    saveData: Boolean(navigator.connection?.saveData),
  }));
  // The three range pictures open the drinks category; the shop turns the slug into the category id
  const drinksLink = "/shop?category=drinks-beverages";

  const floatIce = {
    animate: {
      y: [0, -30, 0],
      x: [0, 10, -10, 0],
      rotate: [0, 8, -8, 0],
    },
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: "easeInOut",
    },
  };
  const bottleFloat = {
    animate: {
      y: [0, -25, 0],
      rotate: [-3, 3, -3],
    },
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: "easeInOut",
    },
  };

  return (
    <>
      <SEO
        title="Home"
        description="B YOU INTERNATIONAL — wholesale cartons of soft drinks, snacks and groceries. Browse the range and request a quote on WhatsApp."
      />

      {/* Hero Section - Background Banner Variant */}
      {useVideoHero ? (
        /* =========================
           VIDEO HERO
        ========================= */
        <section className="relative overflow-hidden bg-[#050505] min-h-[560px] sm:min-h-[820px] lg:min-h-screen flex items-center">
          <div className="absolute inset-0 overflow-hidden">
            <video
              key={heroVideo.isPhone ? "phone" : "desktop"}
              autoPlay={!heroVideo.saveData}
              loop
              muted
              playsInline
              preload={
                heroVideo.saveData
                  ? "none"
                  : heroVideo.isPhone
                  ? "metadata"
                  : "auto"
              }
              poster="/videos/mojo-hero-poster.webp"
              className="
                absolute
                top-1/2 left-1/2
                -translate-x-1/2 -translate-y-1/2
                w-full h-full object-cover
                sm:w-auto sm:h-auto sm:min-w-full sm:min-h-full sm:object-none
                sm:scale-[1.05] lg:scale-[1.1]
              "
              onError={() => setUseVideoHero(false)}
            >
              <source
                src={
                  heroVideo.isPhone
                    ? "/videos/mojo-hero-mobile.mp4"
                    : "/videos/mojo-hero.mp4"
                }
                type="video/mp4"
              />
            </video>

            <img
              src="/images/canada-landmark.webp"
              alt="Mojo hero fallback"
              loading="lazy"
              decoding="async"
              className="
                hidden
                w-full h-full object-cover
                object-[72%_center]
                lg:object-center
              "
            />
          </div>

          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,0,0,0.82)_0%,rgba(18,0,0,0.62)_28%,rgba(0,0,0,0.22)_55%,rgba(0,0,0,0.04)_100%)] sm:bg-[linear-gradient(90deg,rgba(15,0,0,0.78)_0%,rgba(18,0,0,0.56)_26%,rgba(0,0,0,0.18)_52%,rgba(0,0,0,0.03)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_25%,rgba(196,33,40,0.30),transparent_34%),radial-gradient(circle_at_72%_28%,rgba(255,120,30,0.08),transparent_28%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
          {/* Phones: the text is centred over the video, so darken it evenly for readability */}
          <div className="absolute inset-0 bg-black/45 sm:hidden" />

          <div className="absolute -top-10 -left-24 w-[28rem] h-[28rem] sm:w-[34rem] sm:h-[34rem] bg-mojo-red/20 blur-[110px] sm:blur-[140px]" />

          <motion.div
            animate={{ y: [0, -18, 0], opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[18%] left-[63%] w-2 h-2 rounded-full bg-white/70 blur-[1px]"
          />
          <motion.div
            animate={{
              y: [0, -22, 0],
              x: [0, 6, 0],
              opacity: [0.2, 0.55, 0.2],
            }}
            transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[30%] left-[75%] w-3 h-3 rounded-full bg-mojo-red/70 blur-[1px]"
          />

          <div className="relative w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-20 lg:py-24">
            <div className="grid lg:grid-cols-2 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative z-20 text-center lg:text-left max-w-[720px]"
              >
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.55 }}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-[#ff5a5a]/35 bg-[#a5181d]/25 text-white text-sm sm:text-base font-semibold backdrop-blur-md mb-6 sm:mb-8 shadow-[0_0_30px_rgba(196,33,40,0.2)]"
                >
                  <span>🍁</span>
                  Now Available in Canada
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.7 }}
                  className="
                    text-[3.1rem]
                    leading-[0.95]
                    tracking-wide]
                    sm:text-[3.4rem]
                    lg:text-[4.5rem]
                    xl:text-[5.5rem]
                    font-display font-black text-white mb-6 sm:mb-8
                    
                   
                  "
                >
                  The Real
                  <br />
                  <span className="text-[#ff3b30] drop-shadow-[0_0_24px_rgba(255,59,48,0.35)] ">
                    Alternative
                  </span>
                  <br />
                  <span className="text-[#ff3b30] drop-shadow-[0_0_24px_rgba(255,59,48,0.35)]">
                    Cola
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.32, duration: 0.7 }}
                  className="text-base sm:text-xl lg:text-2xl text-white/88 mb-8 sm:mb-10 max-w-[760px] leading-[1.55]"
                >
                  A distinct taste that rivals top global brands.
                  <span className="block mt-1">
                    Quality, value, and ethics — in every sip.
                  </span>
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.42, duration: 0.7 }}
                  className="flex flex-col sm:flex-row gap-4 sm:gap-5 justify-center lg:justify-start"
                >
                  <Link to="/shop" className="w-full sm:w-auto">
                    <motion.button
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="group w-full sm:min-w-[240px] px-8 sm:px-10 py-4 sm:py-5 bg-mojo-red hover:bg-[#A31B21] text-white text-base sm:text-[1.15rem] font-bold rounded-2xl transition-all duration-300 shadow-[0_20px_45px_rgba(196,33,40,0.38)]"
                    >
                      <span className="inline-flex items-center justify-center gap-3">
                        Get Your Products
                        <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </motion.button>
                  </Link>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.54, duration: 0.7 }}
                  className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 sm:gap-x-8 gap-y-3 sm:gap-y-4 text-sm sm:text-base text-white/72"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-mojo-red" />
                    Bold premium taste
                  </div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-mojo-red" />
                    Quality assured
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-mojo-red" />
                    Fast delivery
                  </div>
                </motion.div>
              </motion.div>

              <div className="hidden lg:block" />
            </div>
          </div>
        </section>
      ) : (
        /* =========================
           NON-VIDEO HERO
        ========================= */
        <section className="relative overflow-hidden min-h-[92vh] flex items-center bg-[#050505]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.6, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <div className="absolute inset-0 bg-[linear-gradient(170deg,#7DD9EA_0%,#9B7FCC_45%,#E0167A_100%)]" />

            <div className="absolute top-0 right-0 w-[42vw] h-[70vh] pointer-events-none">
              <svg
                viewBox="0 0 500 700"
                preserveAspectRatio="none"
                className="w-full h-full fill-black"
              >
                <path d="M500,0 L160,0 C60,60 100,200 280,320 C400,400 500,480 500,600 L500,0 Z" />
              </svg>
            </div>

            <motion.img
              src="/images/cub.png"
              className="hidden lg:block absolute left-[5%] top-[30%] w-20"
              {...floatIce}
            />

            <motion.img
              src="/images/cub.png"
              className="hidden lg:block absolute right-[25%] top-[25%] w-24"
              animate={{ ...floatIce.animate, y: [0, -50, 0] }}
              transition={{ ...floatIce.transition, duration: 8 }}
            />

            <motion.img
              src="/images/cub.png"
              className="hidden lg:block absolute right-[8%] bottom-[20%] w-24"
              animate={{ ...floatIce.animate, y: [0, -30, 0] }}
              transition={{ ...floatIce.transition, duration: 6 }}
            />

            <motion.img
              src="/images/mojo-soft-drink.webp"
              alt="Mojo bottle"
              className="hidden lg:block absolute bottom-10 left-[15%] lg:left-[6%] w-[160px] sm:w-[200px] lg:w-[320px] object-contain z-20 drop-shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
              {...bottleFloat}
            />
          </motion.div>

          <div className="relative max-w-7xl mx-auto px-4 w-full min-h-[92vh] flex flex-col items-center justify-center z-10">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-center z-30 flex flex-col items-center"
            >
              <h1
                className="text-7xl sm:text-8xl md:text-9xl lg:text-[9rem] font-black italic leading-[0.95] tracking-tight text-[#1c3241] mb-12"
                style={{
                  textShadow:
                    "4px 4px 0px #fff, -4px -4px 0px #fff, 4px -4px 0px #fff, -4px 4px 0px #fff, 0px 4px 0px #fff, 0px -4px 0px #fff, 4px 0px 0px #fff, -4px 0px 0px #fff",
                }}
              >
                Now In
                <br />
                CANADA
              </h1>

              <Link to="/shop">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-12 py-5 bg-[#D6303D] hover:bg-[#B31B21] text-white text-2xl font-bold rounded-full transition-all duration-300 shadow-xl"
                >
                  Browse Products
                </motion.button>
              </Link>
            </motion.div>
          </div>
        </section>
      )}

      {/* Product strip: the three cans fanned out, with the heading above */}
      <section className="bg-gradient-to-b from-[#050505] to-[#0a0a0a] overflow-x-clip overflow-y-visible py-8 sm:py-10 relative isolate">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              The Mojo range
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/60">
              Bold flavours, sold by the carton.
            </p>
          </div>
          <div className="flex justify-center items-end gap-2 sm:gap-5 lg:gap-8">
            {[
              {
                src: "/images/product-mojito.webp",
                alt: "Clemon Mojito carbonated drink can with lime and mint",
                rotate: -8,
                y: 20,
                scale: 0.9,
                z: 1,
              },
              {
                src: "/images/product-zero.webp",
                alt: "Mojo can: fit is on",
                rotate: 0,
                y: 0,
                scale: 1.1,
                z: 5,
              },
              {
                src: "/images/product-apple.webp",
                alt: "Speed green apple carbonated drink can",
                rotate: 8,
                y: 20,
                scale: 0.9,
                z: 1,
              },
            ].map((card) => (
              <motion.div
                key={card.src}
                className="w-1/3 max-w-45 sm:max-w-60 lg:max-w-77.5 relative group"
                style={{ zIndex: card.z }}
                initial={{ rotate: card.rotate, y: card.y, scale: card.scale }}
                animate={{ rotate: card.rotate, y: card.y, scale: card.scale }}
                whileHover={{
                  rotate: 0,
                  y: -16,
                  scale: 1.12,
                  zIndex: 10,
                  transition: { duration: 0.4, ease: "easeOut" },
                }}
              >
                <Link to={drinksLink} className="block">
                  <div className="h-47.5 sm:h-65 lg:h-85 flex items-end justify-center">
                    <img
                      src={card.src}
                      alt={card.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] transition-all duration-500 group-hover:drop-shadow-[0_30px_50px_rgba(196,33,40,0.3)]"
                    />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="mt-6 sm:mt-10">
            <ProductCarousel />
          </div>
        </div>
      </section>
      {/* Ribon */}

      {/* Categories + real products, so visitors see the range straight away */}
      <CategoryTiles />
      <FeaturedProducts />

      {/* Trust Badges */}
      <section className="bg-white border-b border-mojo-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              {
                icon: Truck,
                title: "3-5 Days Delivery",
                desc: "Mainland CANADA shipping",
              },
              {
                icon: Shield,
                title: "Quality Assured",
                desc: "Premium ingredients",
              },
              {
                icon: MessageCircle,
                title: "Quotes on WhatsApp",
                desc: "Agree your price directly with us",
              },
              {
                icon: Package,
                title: "Bulk Cartons",
                desc: "Wholesale quantities",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex flex-col items-center text-center gap-2 py-2"
              >
                <div className="w-12 h-12 rounded-xl bg-mojo-gray-100 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-mojo-gray-700" />
                </div>
                <h3 className="text-sm font-semibold text-mojo-gray-800">
                  {item.title}
                </h3>
                <p className="text-xs text-mojo-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works. Hidden for now: set SHOW_HOW_IT_WORKS to true (top of this file) to show it again */}
      {SHOW_HOW_IT_WORKS && (
        <section
          id="how-it-works"
          className="scroll-mt-24 bg-white py-14 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-bold uppercase tracking-[0.19em] text-mojo-red">
                Working with us
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-display font-bold text-mojo-gray-900">
                A straightforward wholesale inquiry.
              </h2>
              <p className="mt-3 text-mojo-gray-600">
                Tell us about your business and the products you want. We agree
                the price and delivery with you directly.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[
                {
                  icon: Search,
                  title: "Explore Products",
                  desc: "Browse the range and choose the cartons that suit your business.",
                },
                {
                  icon: ClipboardList,
                  title: "Send an Inquiry",
                  desc: "Add products to your inquiry list and tell us your details.",
                },
                {
                  icon: MessageCircle,
                  title: "Discuss Details",
                  desc: "We follow up on WhatsApp about availability, price and requirements.",
                },
                {
                  icon: Truck,
                  title: "Coordinate Supply",
                  desc: "Once agreed, we confirm the order and arrange delivery with you.",
                },
              ].map((step, i) => (
                <div
                  key={step.title}
                  className="rounded-xl border border-mojo-gray-100 bg-mojo-gray-50 p-6"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-lg bg-white border border-mojo-gray-200 flex items-center justify-center">
                      <step.icon className="w-5 h-5 text-mojo-gray-700" />
                    </div>
                    <span className="text-sm font-bold text-mojo-gray-300">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-mojo-gray-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm text-mojo-gray-600">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="relative overflow-hidden">
        <div className="bg-mojo-dark">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 text-center relative">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mb-4">
              Ready to Stock Up?
            </h2>
            <p className="text-white/80 mb-8 max-w-md mx-auto text-lg">
              Choose your products and send an inquiry. We'll agree the price
              and delivery with you on WhatsApp.
            </p>
            <Link to="/shop">
              <Button variant="primary" size="xl">
                Request a Quote
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default HomePage;
