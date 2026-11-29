import {
  addFiles,
  validateTicket,
  ticketParams,
  ticketWebUrl,
  ticketStatusInfo,
  MAX_FILE_BYTES,
} from '../src/screens/support/supportLogic';

const png = (name, size = 100) => ({filename: name, data: 'QUJD', size, mime: 'image/png'});

describe('addFiles', () => {
  test('keeps images and PDFs', () => {
    const {files, problems} = addFiles([], [png('a.png'), {filename: 'b.pdf', data: 'x', size: 10}]);
    expect(files).toHaveLength(2);
    expect(problems).toEqual([]);
  });

  test('refuses other types and big files', () => {
    const {files, problems} = addFiles([], [
      {filename: 'notes.txt', data: 'x', size: 10, mime: 'text/plain'},
      png('big.png', MAX_FILE_BYTES + 1),
    ]);
    expect(files).toHaveLength(0);
    expect(problems[0]).toMatch(/image or a PDF/);
    expect(problems[1]).toMatch(/5 MB/);
  });

  test('at most 5 files', () => {
    const current = [1, 2, 3, 4].map(i => png(`${i}.png`));
    const {files, problems} = addFiles(current, [png('5.png'), png('6.png')]);
    expect(files).toHaveLength(5);
    expect(problems[0]).toMatch(/At most 5/);
  });
});

test('validate and build the ticket', () => {
  expect(Object.keys(validateTicket({topic: '', subject: ' ', description: ''}))).toEqual([
    'topic',
    'subject',
    'description',
  ]);
  const form = {topic: 'nfc', subject: '  Card  ', description: ' It does not open ', link: {type: 'nfc_card', id: 41}};
  expect(ticketParams(form, [png('s.png')])).toEqual({
    topic: 'nfc',
    subject: 'Card',
    description: 'It does not open',
    files: [{filename: 's.png', data: 'QUJD'}],
    link: {type: 'nfc_card', id: 41},
  });
  expect(ticketParams({...form, link: null}).link).toBe(undefined);
});

test('web url and status labels', () => {
  expect(ticketWebUrl('https://test.thumps.app/', '/my/tickets/129?access_token=x')).toBe(
    'https://test.thumps.app/my/tickets/129?access_token=x',
  );
  expect(ticketWebUrl('https://a', null)).toBeNull();
  expect(ticketStatusInfo('waiting').label).toBe('Waiting for your reply');
});
