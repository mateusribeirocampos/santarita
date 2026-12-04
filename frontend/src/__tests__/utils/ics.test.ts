import { describe, it, expect } from 'vitest';
import { buildCalendar } from '../../utils/ics';

describe('buildCalendar', () => {
  it('writes one escaped entry per dated event', () => {
    const ics = buildCalendar(
      [
        { id: '1', title: 'Missa, festa; especial', description: 'Linha 1\nLinha 2', date: '', time: '19:00', type: 'regular', isoDate: '2027-05-22T22:00:00.000Z' },
        { id: '2', title: 'Sem data', description: '', date: '', time: '', type: 'regular' },
      ],
      new Date('2027-01-01T00:00:00.000Z')
    );

    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('DTSTART:20270522T220000Z');
    expect(ics).toContain('DTEND:20270522T230000Z');
    expect(ics).toContain('SUMMARY:Missa\\, festa\\; especial');
    expect(ics).toContain('DESCRIPTION:Linha 1\\nLinha 2');
  });
});
