// The five main menu items, shared by the top menu and the phone menu (same as the client's HTML prototype).
export const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about-us' },
  { label: 'Our Products', path: '/shop' },
  { label: 'How It Works', path: '/', hash: '#how-it-works' },
  { label: 'Wholesale Inquiries', path: '/inquiry' },
];

/** Link target for react-router's <Link to=...>. */
export const navTarget = (link) => ({ pathname: link.path, hash: link.hash || '' });

/** Is this menu item the page the visitor is on? ("Home" is not active while on the How It Works part.) */
export const isNavActive = (link, location) =>
  location.pathname === link.path && (link.hash || '') === (location.hash || '');
