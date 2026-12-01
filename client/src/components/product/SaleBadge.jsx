import { cn } from '@/utils/cn';

const SaleBadge = ({ percentage, className }) => (
  <span
    className={cn(
      'absolute top-3 left-3 z-10 px-2.5 py-1 bg-mojo-red text-white text-xs font-bold rounded-md shadow-md',
      className
    )}
  >
    {percentage ? `-${percentage}%` : 'SALE'}
  </span>
);

export default SaleBadge;
