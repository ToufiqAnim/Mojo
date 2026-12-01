import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const Breadcrumb = ({ items }) => (
  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-mojo-gray-500 py-4">
    <Link
      to="/"
      className="flex items-center gap-1 hover:text-mojo-red transition-colors"
    >
      <Home className="w-3.5 h-3.5" />
      <span>Home</span>
    </Link>
    {items.map((item, i) => (
      <span key={i} className="flex items-center gap-1.5">
        <ChevronRight className="w-3.5 h-3.5 text-mojo-gray-300" />
        {item.href ? (
          <Link to={item.href} className="hover:text-mojo-red transition-colors">
            {item.label}
          </Link>
        ) : (
          <span className="text-mojo-gray-800 font-medium">{item.label}</span>
        )}
      </span>
    ))}
  </nav>
);

export default Breadcrumb;
