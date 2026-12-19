import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { useInquiryStore } from '@/stores/inquiryStore';

/** Header icon for the inquiry list. */
const InquiryIcon = () => {
  const itemCount = useInquiryStore((s) => s.items.length);

  return (
    <Link
      to="/inquiry"
      className="relative -mr-3 xl:mr-0 flex items-center gap-1.5 p-2 rounded-lg hover:bg-mojo-gray-100 transition-colors group"
      aria-label={`Inquiry list (${itemCount} products)`}
    >
      <ClipboardList className="w-5 h-5 text-mojo-gray-700 group-hover:text-mojo-gray-900 transition-colors" />
      <span className="hidden lg:inline text-sm font-medium text-mojo-gray-700">Inquiry list</span>
      {itemCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-mojo-red text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-scale-in">
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </Link>
  );
};

export default InquiryIcon;
