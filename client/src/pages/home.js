import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Truck, Shield, CreditCard, Sparkles } from 'lucide-react';

import Button from '@/components/common/Button';
import SEO from '@/components/common/SEO';

const HomePage = () => {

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
        description="Mojo Soft Drinks CANADA — The real alternative cola. Now shipping across the CANADA mainland. Browse our range of cola and lemon drinks."
      />

{/* Hero Section - Background Banner Variant */}

<section className="relative overflow-hidden min-h-[92vh] flex items-center bg-[#050505]">
  {/* Animated background gradient */}
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 1.6, ease: "easeOut" }}
    className="absolute inset-0"
  >
    
    {/* Mojo gradient */}
 <div className="absolute inset-0 bg-[linear-gradient(170deg,#7DD9EA_0%,#9B7FCC_45%,#E0167A_100%)]" />

  {/* Black Organic Shape*/}
  <div className="absolute top-0 right-0 w-[42vw] h-[70vh] pointer-events-none">
    <svg
      viewBox="0 0 500 700"
      preserveAspectRatio="none"
      className="w-full h-full fill-black"
    >
      <path d="M500,0 L160,0 C60,60 100,200 280,320 C400,400 500,480 500,600 L500,0 Z" />
    </svg>
  </div>
  {/* Ice Cubes */}
   <motion.img
          src='/images/cub.png'
          className="hidden lg:block absolute left-[5%] top-[30%] w-20"
          {...floatIce}
        />

        <motion.img
          src='/images/cub.png'
          className="hidden lg:block absolute right-[25%] top-[25%] w-24"
          animate={{ ...floatIce.animate, y: [0, -50, 0] }}
          transition={{ ...floatIce.transition, duration: 8 }}
        />

        <motion.img
          src='/images/cub.png'
          className="hidden lg:block absolute right-[8%] bottom-[20%] w-24"
          animate={{ ...floatIce.animate, y: [0, -30, 0] }}
          transition={{ ...floatIce.transition, duration: 6 }}
        />
        <motion.img
    src='/images/mojo-soft-drink.png'
    alt="Mojo bottle"
    className="hidden lg:block absolute bottom-10 left-[15%] lg:left-[6%] w-[160px] sm:w-[200px] lg:w-[320px] object-contain z-20
               drop-shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
               {...bottleFloat}
 
  />
  </motion.div>
  

  {/* Centered Hero Content */}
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
          /* Mojo uses a very specific thick white outline/shadow effect */
          textShadow: '4px 4px 0px #fff, -4px -4px 0px #fff, 4px -4px 0px #fff, -4px 4px 0px #fff, 0px 4px 0px #fff, 0px -4px 0px #fff, 4px 0px 0px #fff, -4px 0px 0px #fff'
        }}
      >
        Now In<br />
        CANADA
      </h1>

      <Link to="/shop">
        <motion.button
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          className="px-12 py-5 bg-[#D6303D] hover:bg-[#B31B21] text-white text-2xl font-bold rounded-full transition-all duration-300 shadow-xl"
        >
          Get Mojo Here
        </motion.button>
      </Link>
    </motion.div>
  </div>
</section>

{/* Product Cards */}
<section className="bg-gradient-to-b from-[#050505] to-[#0a0a0a] overflow-visible pb-20 pt-12 relative z-30">
  <div className="flex justify-center items-end gap-2 sm:gap-6 lg:gap-10 max-w-7xl mx-auto px-4 -mt-12 sm:-mt-24 lg:-mt-32">
    {[
      { src: "/images/product-naga.png",    rotate: -8, y: 30, scale: 0.9, z: 1 },
      { src: "/images/product-zero.png",    rotate:  0, y:  0, scale: 1.1, z: 5 },
      { src: "/images/product-classic.png", rotate:  8, y: 30, scale: 0.9, z: 1 },
    ].map((card, i) => (
      <motion.div
        key={i}
        className="w-1/3 max-w-[280px] sm:max-w-[340px] lg:max-w-[420px] cursor-pointer relative group"
        style={{ zIndex: card.z }}
        initial={{ rotate: card.rotate, y: card.y, scale: card.scale }}
        animate={{ rotate: card.rotate, y: card.y, scale: card.scale }}
        whileHover={{ rotate: 0, y: -24, scale: 1.15, zIndex: 10, transition: { duration: 0.4, ease: "easeOut" } }}
      >
        <div className="h-[320px] sm:h-[420px] lg:h-[540px] flex items-end justify-center">
          <img
            src={card.src}
            alt="Mojo product"
            className="h-full w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] transition-all duration-500 group-hover:drop-shadow-[0_30px_50px_rgba(196,33,40,0.3)]"
          />
        </div>
      </motion.div>
    ))}
  </div>
</section>
{/* Ribon */}

      {/* Trust Badges */}
      <section className="bg-white border-b border-mojo-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { icon: Truck, title: '3-5 Days Delivery', desc: 'Mainland CANADA shipping' },
              { icon: Shield, title: 'Quality Assured', desc: 'Premium ingredients' },
              { icon: CreditCard, title: 'Secure Payment', desc: 'Stripe encrypted' },
              { icon: Sparkles, title: 'Fresh Stock', desc: 'Always in supply' },
            ].map((item, i) => (
              <div
                key={i}
                className="flex flex-col items-center text-center gap-2 py-2"
              >
                <div className="w-12 h-12 rounded-xl bg-mojo-red/5 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-mojo-red" />
                </div>
                <h3 className="text-sm font-semibold text-mojo-gray-800">{item.title}</h3>
                <p className="text-xs text-mojo-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* CTA Section */}
      <section className="relative overflow-hidden">
        <div className="gradient-red">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 text-center relative">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mb-4">
              Ready to Try Mojo?
            </h2>
            <p className="text-white/80 mb-8 max-w-md mx-auto text-lg">
              Order now and discover why millions choose Mojo every day.
            </p>
            <Link to="/shop">
              <Button variant="dark" size="xl">
                Order Now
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

// Video
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Shield, CreditCard, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { productApi } from '@/api/productApi';
import ProductGrid from '@/components/product/ProductGrid';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import Button from '@/components/common/Button';
import SEO from '@/components/common/SEO';

const HomePage = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productApi.getFeatured(8)
      .then((res) => setFeatured(res.data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO
        title="Home"
        description="Mojo Soft Drinks Canada — The real alternative cola. Now shipping across Canada. Browse our range of cola and lemon drinks."
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#050505] min-h-[720px] sm:min-h-[820px] lg:min-h-screen flex items-center">
        {/* Animated background image */}
        <motion.div
          initial={{ scale: 1.04, opacity: 0.9 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          className="absolute inset-0"
        >

        {/* Video Background */}
{/* Background */}
<div className="absolute inset-0 overflow-hidden">
  {/* Video */}
  <video
    autoPlay
    loop
    muted
    playsInline
    preload="auto"
    className="
      absolute
      top-1/2 left-1/2
      -translate-x-1/2 -translate-y-1/2
      min-w-full min-h-full
      object-none
      scale-[1.2] sm:scale-[1.05] lg:scale-[1.1]
    "
    onError={(e) => {
      e.target.style.display = "none";
      const fallback = document.getElementById("hero-fallback");
      if (fallback) fallback.style.display = "block";
    }}
  >
    <source src="/videos/mojo-hero.mp4" type="video/mp4" />
  </video>

  {/* Fallback image */}
  <img
    id="hero-fallback"
    src="/images/canada-landmark.png"
    alt="Fallback"
    className="
      hidden
      w-full h-full object-cover
      object-[72%_center]
   
      lg:object-center
    "
  />
</div>
        </motion.div>

        {/* Overlay tuned closer to reference */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,0,0,0.82)_0%,rgba(18,0,0,0.62)_28%,rgba(0,0,0,0.22)_55%,rgba(0,0,0,0.04)_100%)] sm:bg-[linear-gradient(90deg,rgba(15,0,0,0.78)_0%,rgba(18,0,0,0.56)_26%,rgba(0,0,0,0.18)_52%,rgba(0,0,0,0.03)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_25%,rgba(196,33,40,0.30),transparent_34%),radial-gradient(circle_at_72%_28%,rgba(255,120,30,0.08),transparent_28%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

        {/* Ambient glow */}
        <div className="absolute -top-10 -left-24 w-[28rem] h-[28rem] sm:w-[34rem] sm:h-[34rem] bg-mojo-red/20 blur-[110px] sm:blur-[140px]" />

        {/* Floating particles */}
        <motion.div
          animate={{ y: [0, -18, 0], opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[18%] left-[63%] w-2 h-2 rounded-full bg-white/70 blur-[1px]"
        />
        <motion.div
          animate={{ y: [0, -22, 0], x: [0, 6, 0], opacity: [0.2, 0.55, 0.2] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-[30%] left-[75%] w-3 h-3 rounded-full bg-mojo-red/70 blur-[1px]"
        />

        <div className="relative w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-20 lg:py-24">
          <div className="w-full flex items-center justify-center min-h-[92vh]">
            {/* Left content */}
 <div className="relative max-w-7xl mx-auto px-4 w-full min-h-[92vh] flex flex-col items-center justify-center z-10">
<motion.div
  initial={{ scale: 0.9, opacity: 0 }}
  animate={{ scale: 1, opacity: 1 }}
  transition={{ duration: 0.8, ease: "easeOut" }}
  className="text-center z-30 flex flex-col items-center justify-center w-full"
>
  <h1
    className="
      text-[3.5rem]
      sm:text-[5rem]
      md:text-[6.5rem]
      lg:text-[8rem]
      xl:text-[9rem]
      font-black italic
      leading-[0.9]
      tracking-tight
      text-[#1c3241]
      mb-10
    "
    style={{
      textShadow:
        '4px 4px 0px #fff, -4px -4px 0px #fff, 4px -4px 0px #fff, -4px 4px 0px #fff, 0px 4px 0px #fff, 0px -4px 0px #fff, 4px 0px 0px #fff, -4px 0px 0px #fff'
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
      className="
        px-10 sm:px-14
        py-4 sm:py-5
        bg-[#D6303D]
        hover:bg-[#B31B21]
        text-white
        text-lg sm:text-2xl
        font-bold
        rounded-full
        transition-all duration-300
        shadow-xl
      "
    >
      Get Mojo Here
    </motion.button>
  </Link>
</motion.div>
  </div>

            {/* Right spacer */}
            <div className="hidden lg:block" />
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="bg-white border-b border-mojo-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { icon: Truck, title: '3-5 Days Delivery', desc: 'Canada-wide shipping' },
              { icon: Shield, title: 'Quality Assured', desc: 'Premium ingredients' },
              { icon: CreditCard, title: 'Secure Payment', desc: 'Stripe encrypted' },
              { icon: Sparkles, title: 'Fresh Stock', desc: 'Always in supply' },
            ].map((item, i) => (
              <div
                key={i}
                className="flex flex-col items-center text-center gap-2 py-2"
              >
                <div className="w-12 h-12 rounded-xl bg-mojo-red/5 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-mojo-red" />
                </div>
                <h3 className="text-sm font-semibold text-mojo-gray-800">{item.title}</h3>
                <p className="text-xs text-mojo-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-mojo-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-mojo-gray-900 mb-3">
              Our Products
            </h2>
            <p className="text-mojo-gray-500 max-w-md mx-auto">
              Explore our range of refreshing soft drinks, now available across Canada.
            </p>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <>
              <ProductGrid products={featured} />
              <div className="text-center mt-10">
                <Link to="/shop">
                  <Button variant="dark" size="lg">
                    View All Products
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative overflow-hidden">
        <div className="gradient-red">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 text-center relative">
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mb-4">
              Ready to Try Mojo?
            </h2>
            <p className="text-white/80 mb-8 max-w-md mx-auto text-lg">
              Order now and discover why millions choose Mojo every day.
            </p>
            <Link to="/shop">
              <Button variant="dark" size="xl">
                Order Now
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