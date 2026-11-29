// Event rules (API_REFERENCE §2.5). The app may set only draft, confirmed or
// cancelled; running and done follow the date. Done events can't be changed;
// cancelled and done events can't be deleted.

export const EVENT_STATES = {
  draft: {label: 'Draft', tone: 'neutral'},
  confirmed: {label: 'Confirmed', tone: 'good'},
  running: {label: 'Happening today', tone: 'warn'},
  done: {label: 'Done', tone: 'neutral'},
  cancelled: {label: 'Cancelled', tone: 'bad'},
};

export const eventStateInfo = state =>
  EVENT_STATES[state] || {label: state || 'Unknown', tone: 'neutral'};

export const isOwner = event => event?.role === 'owner' || event?.role == null;

/** What the organiser may do with an event in its current state. */
export const ownerActions = event => {
  const state = event?.state;
  const open = state === 'draft' || state === 'confirmed';
  return {
    edit: open || state === 'running',
    delete: open,
    confirm: state === 'draft',
    backToDraft: state === 'confirmed',
    cancel: open,
    invite: state !== 'cancelled' && state !== 'done',
    addFiles: state !== 'cancelled' && state !== 'done',
  };
};

/** Events list row: edit/delete only for the organiser and allowed states. */
export const listActions = event => {
  if (!isOwner(event)) {
    return {edit: false, delete: false};
  }
  const a = ownerActions(event);
  return {edit: a.edit, delete: a.delete};
};

/**
 * Invite candidates: people met at this event first, then everyone who
 * shared a card with the user. Deduplicated; already invited/joined and the
 * user themself are left out.
 */
export const inviteCandidates = ({people = [], received = [], attendees = [], selfId}) => {
  const taken = new Set(attendees.map(a => a.partner_id));
  if (selfId) {
    taken.add(selfId);
  }
  const out = [];
  const seen = new Set();
  const add = (id, name, source) => {
    if (!id || seen.has(id) || taken.has(id)) {
      return;
    }
    seen.add(id);
    out.push({partnerId: id, name: name || 'Thumps user', source});
  };
  people.forEach(p => {
    if (p.person_name !== 'Website visitor') {
      add(p.person_id, p.person_name, 'met');
    }
  });
  received.forEach(r => add(r.shared_by_id, r.shared_by_name, 'received'));
  return out;
};

export const MAX_EVENT_FILE_BYTES = 10 * 1024 * 1024;

export const formatFileSize = bytes => {
  const n = Number(bytes) || 0;
  if (n < 1024) {
    return `${n} B`;
  }
  if (n < 1024 * 1024) {
    return `${Math.round(n / 1024)} KB`;
  }
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

/** Update form: send only real changes; the date as YYYY-MM-DD. */
export const toApiDate = date => {
  if (!date) {
    return undefined;
  }
  if (typeof date === 'string') {
    return date.slice(0, 10);
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** "trade_show" -> "Trade show"; older replies sent {label} or a JSON string. */
export const eventTypeLabel = eventType => {
  if (!eventType) {
    return '';
  }
  if (typeof eventType === 'object') {
    return eventType.label || '';
  }
  const text = String(eventType);
  if (text.startsWith('{')) {
    try {
      return JSON.parse(text.replace(/'/g, '"')).label || '';
    } catch (e) {
      return '';
    }
  }
  const words = text.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
