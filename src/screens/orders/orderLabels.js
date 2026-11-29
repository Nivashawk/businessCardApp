// Labels and pill tones for order and invoice states (§2.9).

export const paymentStatusInfo = status => {
  switch (status) {
    case 'paid':
      return {label: 'Paid', tone: 'good'};
    case 'pending':
      return {label: 'Processing', tone: 'warn'};
    default:
      return {label: 'Not paid', tone: 'bad'};
  }
};

export const invoiceStateInfo = invoice => {
  if (invoice?.type === 'credit_note') {
    return {label: 'Credit note', tone: 'neutral'};
  }
  switch (invoice?.payment_state) {
    case 'paid':
    case 'in_payment':
      return {label: 'Paid', tone: 'good'};
    case 'partial':
      return {label: 'Part paid', tone: 'warn'};
    case 'reversed':
      return {label: 'Reversed', tone: 'neutral'};
    default:
      return {label: 'Due', tone: 'bad'};
  }
};

/** Short summary of an order's lines, e.g. "Thumps Standard plan + 1 more". */
export const orderSummary = order => {
  const lines = (order?.lines || []).filter(l => l.kind); // skip discount/delivery lines
  if (!lines.length) {
    return '';
  }
  const first = lines[0].name.split('.')[0];
  return lines.length > 1 ? `${first} + ${lines.length - 1} more` : first;
};
