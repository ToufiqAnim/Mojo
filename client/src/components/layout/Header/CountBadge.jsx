import { cn } from '@/utils/cn';

/** Small red count bubble. Renders nothing when the count is 0. Position it with className. */
const CountBadge = ({ count, className }) => {
  if (!count || count < 1) return null;
  return (
    <span
      className={cn(
        'min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-mojo-red text-white text-[10px] font-bold leading-none flex items-center justify-center',
        className
      )}
      aria-label={`${count} new ${count === 1 ? 'inquiry' : 'inquiries'}`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
};

export default CountBadge;
