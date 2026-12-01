import { PackageOpen } from 'lucide-react';
import Button from './Button';

const EmptyState = ({ icon: Icon = PackageOpen, title, message, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-16 h-16 rounded-full bg-mojo-gray-100 flex items-center justify-center mb-4">
      <Icon className="w-8 h-8 text-mojo-gray-400" />
    </div>
    <h3 className="text-lg font-semibold text-mojo-gray-800 mb-1">{title}</h3>
    {message && <p className="text-sm text-mojo-gray-500 mb-4 max-w-md">{message}</p>}
    {actionLabel && onAction && (
      <Button variant="primary" size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

export default EmptyState;
