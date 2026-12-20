import { inquiryApi } from '@/api/inquiryApi';

/** Build the pre-filled WhatsApp message for an inquiry. */
export const buildWhatsAppMessage = ({ reference, items, buyer, notes, siteName = 'MOJO' }) => {
  const lines = [
    `Hello ${siteName}, I'd like a quote for the following:`,
    `Ref: ${reference}`,
    '',
    ...items.map(
      (i, idx) =>
        `${idx + 1}. ${i.name}${i.packSize ? ` (${i.packSize})` : ''} — ${i.cartons} carton${i.cartons > 1 ? 's' : ''}`
    ),
    '',
    `Name: ${buyer.name}`,
  ];
  if (buyer.company) lines.push(`Company: ${buyer.company}`);
  if (buyer.phone) lines.push(`Phone: ${buyer.phone}`);
  if (buyer.city) lines.push(`City: ${buyer.city}`);
  if (notes) lines.push('', `Notes: ${notes}`);
  return lines.join('\n');
};

export const buildWhatsAppUrl = (number, message) =>
  `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;

/**
 * Save the inquiry, then open WhatsApp with the message pre-filled.
 * Returns { inquiry, url } so the caller can show a fallback link.
 */
export const submitInquiry = async ({ items, buyer, notes, whatsappNumber, siteName }) => {
  if (!whatsappNumber) {
    throw new Error('WhatsApp number is not configured yet. Please contact us by phone.');
  }

  const res = await inquiryApi.create({
    items: items.map((i) => ({ product: i.product._id, ...(i.product.variantId ? { variant: i.product.variantId } : {}), cartons: i.cartons })),
    buyer,
    notes,
  });
  const inquiry = res.data.inquiry;

  const message = buildWhatsAppMessage({
    reference: inquiry.reference,
    items: inquiry.items,
    buyer,
    notes,
    siteName,
  });
  const url = buildWhatsAppUrl(whatsappNumber, message);

  // Popup blockers can reject window.open after an await — then fall back to same-tab navigation.
  // Do NOT pass 'noopener' as a window feature: it makes window.open always return null, which
  // made us think the popup was blocked and open WhatsApp a second time in this tab.
  const win = window.open(url, '_blank');
  if (win) win.opener = null; // same protection as noopener, without hiding the result
  else window.location.href = url;

  return { inquiry, url };
};
