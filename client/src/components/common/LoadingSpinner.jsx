import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ size = 'md', text = 'Loading...' }) => {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <Loader2 className={`${sizes[size]} animate-spin text-mojo-red`} />
      {text && <p className="text-sm text-mojo-gray-500">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;
