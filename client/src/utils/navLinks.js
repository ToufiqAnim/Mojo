// The five main menu items, shared by the top menu and the phone menu (same as the client's HTML prototype).
const ALL_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Our Products', path: '/shop' },
  { label: 'About Us', path: '/about-us' },
  { label: 'How It Works', path: '/', hash: '#how-it-works', hidden: true },
  { label: 'Wholesale Inquiries', path: '/inquiry', hidden: true },
];

// Items marked hidden stay defined here but are not shown. Remove `hidden: true` to bring one back.
export const NAV_LINKS = ALL_LINKS.filter((link) => !link.hidden);

/** Link target for react-router's <Link to=...>. */
export const navTarget = (link) => ({ pathname: link.path, hash: link.hash || '' });

/** Is this menu item the page the visitor is on? ("Home" is not active while on the How It Works part.) */
export const isNavActive = (link, location) =>
  location.pathname === link.path && (link.hash || '') === (location.hash || '');
