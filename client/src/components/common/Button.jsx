import { cn } from '@/utils/cn';
import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'bg-mojo-red hover:bg-mojo-red-dark text-white shadow-lg shadow-mojo-red/25',
  secondary: 'bg-mojo-green hover:bg-mojo-green-dark text-white shadow-lg shadow-mojo-green/25',
  outline: 'border-2 border-mojo-red text-mojo-red hover:bg-mojo-red hover:text-white',
  ghost: 'text-mojo-gray-700 hover:bg-mojo-gray-100',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  dark: 'bg-mojo-dark hover:bg-mojo-darker text-white',
};

const sizes = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-2.5 text-sm',
  lg: 'px-8 py-3 text-base',
  xl: 'px-10 py-4 text-lg',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  disabled,
  fullWidth = false,
  ...props
}) => {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold',
        'transition-all duration-200 ease-out',
        'focus:outline-none focus:ring-2 focus:ring-mojo-red/50 focus:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'active:scale-[0.98]',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

export default Button;
