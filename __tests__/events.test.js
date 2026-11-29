import {
  ownerActions,
  listActions,
  inviteCandidates,
  eventTypeLabel,
  toApiDate,
  formatFileSize,
} from '../src/screens/event/eventLogic';

describe('ownerActions', () => {
  test('draft', () => {
    const a = ownerActions({state: 'draft'});
    expect([a.edit, a.delete, a.confirm, a.backToDraft, a.cancel]).toEqual([true, true, true, false, true]);
  });
  test('confirmed', () => {
    const a = ownerActions({state: 'confirmed'});
    expect([a.confirm, a.backToDraft, a.cancel, a.delete]).toEqual([false, true, true, true]);
  });
  test('running: details editable, state follows the date', () => {
    const a = ownerActions({state: 'running'});
    expect([a.edit, a.delete, a.confirm, a.cancel]).toEqual([true, false, false, false]);
  });
  test('done and cancelled are closed', () => {
    for (const state of ['done', 'cancelled']) {
      const a = ownerActions({state});
      expect([a.edit, a.delete, a.cancel, a.invite, a.addFiles]).toEqual([false, false, false, false, false]);
    }
  });
});

test('attendees cannot edit or delete from the list', () => {
  expect(listActions({state: 'draft', role: 'attendee'})).toEqual({edit: false, delete: false});
  expect(listActions({state: 'draft', role: 'owner'})).toEqual({edit: true, delete: true});
  expect(listActions({state: 'draft'})).toEqual({edit: true, delete: true});
});

test('invite candidates: met first, deduplicated, without attendees or self', () => {
  const out = inviteCandidates({
    people: [
      {person_id: 2, person_name: 'Bala'},
      {person_id: null, person_name: 'Website visitor'},
      {person_id: 9, person_name: 'Me'},
    ],
    received: [
      {shared_by_id: 2, shared_by_name: 'Bala'},
      {shared_by_id: 3, shared_by_name: 'Chitra'},
      {shared_by_id: 4, shared_by_name: 'Dev'},
    ],
    attendees: [{partner_id: 4}],
    selfId: 9,
  });
  expect(out).toEqual([
    {partnerId: 2, name: 'Bala', source: 'met'},
    {partnerId: 3, name: 'Chitra', source: 'received'},
  ]);
});

test('labels and formats', () => {
  expect(eventTypeLabel('trade_show')).toBe('Trade show');
  expect(eventTypeLabel("{'label': 'Meetups'}")).toBe('Meetups');
  expect(eventTypeLabel(null)).toBe('');
  expect(toApiDate('2026-12-07 10:00:00')).toBe('2026-12-07');
  expect(toApiDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  expect(formatFileSize(27)).toBe('27 B');
  expect(formatFileSize(2048)).toBe('2 KB');
  expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
});
