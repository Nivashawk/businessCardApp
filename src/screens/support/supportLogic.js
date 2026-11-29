// Support ticket rules (API_REFERENCE §2.14). The server checks everything
// again; these give quicker feedback. Buttons follow can_reply / can_solve /
// can_reopen from the ticket.

export const TICKET_STATUS = {
  new: {label: 'Received', tone: 'neutral'},
  progress: {label: 'Being handled', tone: 'warn'},
  waiting: {label: 'Waiting for your reply', tone: 'bad'},
  resolved: {label: 'Resolved', tone: 'good'},
  closed: {label: 'Closed', tone: 'neutral'},
};

export const ticketStatusInfo = status =>
  TICKET_STATUS[status] || {label: status || 'Unknown', tone: 'neutral'};

export const TICKET_TABS = [
  {key: 'open', label: 'Open'},
  {key: 'resolved', label: 'Resolved'},
  {key: 'all', label: 'All'},
];

export const LINK_TYPES = [
  {key: 'order', label: 'An order'},
  {key: 'nfc_card', label: 'An NFC card'},
  {key: 'withdrawal', label: 'A withdrawal'},
];

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_SUBJECT = 200;
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'application/pdf'];
const ALLOWED_EXT = /\.(png|jpe?g|webp|gif|pdf)$/i;

export const isAllowedFile = file =>
  (file?.mime && ALLOWED_MIME.includes(String(file.mime).toLowerCase())) ||
  ALLOWED_EXT.test(file?.filename || '');

/**
 * Adds picked files to the current ones.
 * @returns {{files: object[], problems: string[]}}
 */
export const addFiles = (current, picked) => {
  const files = [...current];
  const problems = [];
  for (const f of picked) {
    if (!isAllowedFile(f)) {
      problems.push(`${f.filename} must be an image or a PDF.`);
    } else if ((f.size || 0) > MAX_FILE_BYTES) {
      problems.push(`${f.filename} is larger than 5 MB.`);
    } else if (files.length >= MAX_FILES) {
      problems.push(`At most ${MAX_FILES} files per message.`);
      break;
    } else {
      files.push(f);
    }
  }
  return {files, problems};
};

/** @returns {object} field -> message; empty when valid */
export const validateTicket = form => {
  const errors = {};
  if (!form.topic) {
    errors.topic = 'Please choose a topic.';
  }
  if (!String(form.subject || '').trim()) {
    errors.subject = 'Please enter a subject.';
  }
  if (!String(form.description || '').trim()) {
    errors.description = 'Please describe the problem.';
  }
  return errors;
};

export const ticketParams = (form, files = []) => {
  const params = {
    topic: form.topic,
    subject: form.subject.trim().slice(0, MAX_SUBJECT),
    description: form.description.trim(),
  };
  if (files.length) {
    params.files = files.map(f => ({filename: f.filename, data: f.data}));
  }
  if (form.link?.type && form.link?.id) {
    params.link = {type: form.link.type, id: form.link.id};
  }
  return params;
};

/** "Open on the web": the API gives a relative url. Never log it (access key). */
export const ticketWebUrl = (baseUrl, url) => {
  if (!url) {
    return null;
  }
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  return `${String(baseUrl || '').replace(/\/+$/, '')}/${String(url).replace(/^\/+/, '')}`;
};
