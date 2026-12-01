import { formatCurrency } from '@/utils/formatCurrency';
import { cn } from '@/utils/cn';

const PriceDisplay = ({ price, salePrice, isOnSale, size = 'md' }) => {
  const sizes = {
    sm: { current: 'text-sm', original: 'text-xs' },
    md: { current: 'text-lg', original: 'text-sm' },
    lg: { current: 'text-2xl', original: 'text-base' },
  };

  return (
    <div className="flex items-baseline gap-2">
      <span
        className={cn(
          'font-bold text-mojo-gray-900',
          sizes[size].current
        )}
      >
        {formatCurrency(isOnSale && salePrice != null ? salePrice : price)}
      </span>
      {isOnSale && salePrice != null && salePrice < price && (
        <span
          className={cn(
            'line-through text-mojo-gray-400',
            sizes[size].original
          )}
        >
          {formatCurrency(price)}
        </span>
      )}
    </div>
  );
};

export default PriceDisplay;
