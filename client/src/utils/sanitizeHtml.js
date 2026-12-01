import DOMPurify from 'dompurify';

// Links that open a new tab must not be able to control the opener page
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/** Strip scripts, event handlers and other active content from admin-authored HTML. */
export const sanitizeHtml = (html) =>
  DOMPurify.sanitize(html || '', { USE_PROFILES: { html: true } });
