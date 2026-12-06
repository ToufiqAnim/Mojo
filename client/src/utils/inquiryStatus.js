// One place for the inquiry statuses: order, names and colours (admin and buyer views).
export const STATUSES = ['new', 'contacted', 'negotiating', 'won', 'ready_for_delivery', 'delivered', 'lost'];

// Names the shop owner sees
export const STATUS_LABEL = {
  new: 'New',
  contacted: 'Contacted',
  negotiating: 'Negotiating',
  won: 'Won',
  ready_for_delivery: 'Ready for delivery',
  delivered: 'Delivered',
  lost: 'Lost',
};

export const STATUS_STYLE = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-yellow-100 text-yellow-700',
  negotiating: 'bg-purple-100 text-purple-700',
  won: 'bg-green-100 text-green-700',
  ready_for_delivery: 'bg-teal-100 text-teal-700',
  delivered: 'bg-emerald-200 text-emerald-800',
  lost: 'bg-gray-100 text-gray-600',
};

// What the buyer sees for each status
export const BUYER_STATUS = {
  new: { label: 'Received', style: STATUS_STYLE.new },
  contacted: { label: 'We have replied', style: STATUS_STYLE.contacted },
  negotiating: { label: 'In discussion', style: STATUS_STYLE.negotiating },
  won: { label: 'Confirmed', style: STATUS_STYLE.won },
  ready_for_delivery: { label: 'Ready for delivery', style: STATUS_STYLE.ready_for_delivery },
  delivered: { label: 'Delivered', style: STATUS_STYLE.delivered },
  lost: { label: 'Closed', style: STATUS_STYLE.lost },
};

// Deals that were agreed (used for the win rate)
export const WON_STATUSES = ['won', 'ready_for_delivery', 'delivered'];
