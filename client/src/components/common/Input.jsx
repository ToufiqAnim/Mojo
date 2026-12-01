import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';

const Input = forwardRef(({ label, error, className, id, type = 'text', ...props }, ref) => {
  const isPassword = type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-mojo-gray-700 mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={isPassword && showPassword ? 'text' : type}
          className={cn(
            'w-full px-4 py-2.5 rounded-lg border transition-all duration-200',
            'text-mojo-gray-900 placeholder:text-mojo-gray-400',
            'focus:outline-none focus:ring-2 focus:ring-mojo-red/30 focus:border-mojo-red',
            error
              ? 'border-red-400 focus:ring-red-300 focus:border-red-500'
              : 'border-mojo-gray-300 hover:border-mojo-gray-400',
            isPassword && 'pr-11',
            className
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-mojo-gray-400 hover:text-mojo-gray-700 transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
