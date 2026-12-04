import { Event } from '../types';

const toIcsDate = (date: Date): string => date.toISOString().replace(/[-:]|\.\d{3}/g, '');

const escapeText = (text: string): string =>
  text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

export const buildCalendar = (events: Event[], now: Date = new Date()): string => {
  const entries = events
    .filter((event) => event.isoDate)
    .flatMap((event) => {
      const start = new Date(event.isoDate as string);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      return [
        'BEGIN:VEVENT',
        `UID:${event.id}@santarita`,
        `DTSTAMP:${toIcsDate(now)}`,
        `DTSTART:${toIcsDate(start)}`,
        `DTEND:${toIcsDate(end)}`,
        `SUMMARY:${escapeText(event.title)}`,
        `DESCRIPTION:${escapeText(event.description)}`,
        ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
        'END:VEVENT',
      ];
    });

  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Santa Rita//Eventos//PT-BR', ...entries, 'END:VCALENDAR', ''].join('\r\n');
};

export const downloadCalendar = (events: Event[]): void => {
  const url = URL.createObjectURL(new Blob([buildCalendar(events)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'eventos-santa-rita.ics';
  link.click();
  URL.revokeObjectURL(url);
};
