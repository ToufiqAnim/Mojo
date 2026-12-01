import { cn } from '@/utils/cn';

const Badge = ({ children, variant = 'red', className }) => {
  const colors = {
    red: 'bg-mojo-red text-white',
    green: 'bg-mojo-green text-white',
    yellow: 'bg-yellow-500 text-white',
    gray: 'bg-mojo-gray-200 text-mojo-gray-700',
    outline: 'border border-mojo-gray-300 text-mojo-gray-600',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider',
        colors[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

export default Badge;
