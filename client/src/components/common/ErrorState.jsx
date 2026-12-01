import { AlertTriangle } from 'lucide-react';
import Button from './Button';

const ErrorState = ({ message = 'Something went wrong', onRetry }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
      <AlertTriangle className="w-8 h-8 text-red-500" />
    </div>
    <h3 className="text-lg font-semibold text-mojo-gray-800 mb-1">Oops!</h3>
    <p className="text-sm text-mojo-gray-500 mb-4 max-w-md">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try Again
      </Button>
    )}
  </div>
);

export default ErrorState;
