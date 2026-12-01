import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

const QuantitySelector = ({ quantity, onChange, min = 1, max = 99, size = 'md' }) => {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
  };

  return (
    <div className="flex items-center gap-0">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, quantity - 1))}
        disabled={quantity <= min}
        className={cn(
          'rounded-l-lg border border-r-0 border-mojo-gray-300',
          'flex items-center justify-center',
          'hover:bg-mojo-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors',
          sizes[size]
        )}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input
        type="number"
        value={quantity}
        onChange={(e) => {
          const val = parseInt(e.target.value, 10);
          if (!isNaN(val)) onChange(Math.min(max, Math.max(min, val)));
        }}
        className={cn(
          'border-y border-mojo-gray-300 text-center font-medium',
          'focus:outline-none focus:ring-1 focus:ring-mojo-red/30',
          'w-12',
          size === 'sm' ? 'h-8 text-xs' : 'h-10 text-sm'
        )}
        min={min}
        max={max}
      />
      <button
        type="button"
        onClick={() => onChange(Math.min(max, quantity + 1))}
        disabled={quantity >= max}
        className={cn(
          'rounded-r-lg border border-l-0 border-mojo-gray-300',
          'flex items-center justify-center',
          'hover:bg-mojo-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors',
          sizes[size]
        )}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default QuantitySelector;
