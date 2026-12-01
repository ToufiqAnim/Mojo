import { Phone, Truck } from 'lucide-react';

const TopBar = () => (
  <div className="bg-mojo-dark text-white">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between h-9 text-xs sm:text-sm">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3-5 days SHIPPING (Mainland Canada)</span>
            <span className="sm:hidden">3-5 days Shipping</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5" />
          <a href="tel:02036933913" className="hover:text-mojo-gold transition-colors">
            020 3693 3913
          </a>
        </div>
      </div>
    </div>
  </div>
);

export default TopBar;
