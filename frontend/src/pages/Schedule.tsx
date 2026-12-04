import { Clock, Sun, Moon, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEvents } from '../hooks/useEvents';
import { weeklySchedule, monthlyCelebration } from '../data/parish';

const Schedule = () => {
  const { events } = useEvents({ active: true });
  const upcoming = events.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="font-serif text-4xl font-semibold text-ink mb-4">Horário da Missa</h1>
        <p className="text-xl text-ink-soft">Junte-se a nós em oração e adoração</p>
      </div>

      {/* Regular Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {/* Sunday Schedule */}
        <div className="border border-line p-6">
          <div className="flex items-center mb-4">
            <Sun className="h-5 w-5 text-wine mr-2" strokeWidth={1.5} />
            <h2 className="font-serif text-xl font-semibold text-ink">Domingo</h2>
          </div>
          <div className="space-y-3">
            {weeklySchedule.sunday.map((item, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="font-medium text-ink">{item.time}</span>
                <span className="text-ink-soft">{item.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekday Schedule */}
        <div className="border border-line p-6">
          <div className="flex items-center mb-4">
            <Clock className="h-5 w-5 text-wine mr-2" strokeWidth={1.5} />
            <h2 className="font-serif text-xl font-semibold text-ink">Semana</h2>
          </div>
          <div className="space-y-3">
            {weeklySchedule.weekdays.map((item, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="font-medium text-ink">{item.time}</span>
                <span className="text-ink-soft">{item.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Saturday Schedule */}
        <div className="border border-line p-6">
          <div className="flex items-center mb-4">
            <Moon className="h-5 w-5 text-wine mr-2" strokeWidth={1.5} />
            <h2 className="font-serif text-xl font-semibold text-ink">Sábado</h2>
          </div>
          <div className="space-y-3">
            {weeklySchedule.saturday.map((item, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="font-medium text-ink">{item.time}</span>
                <span className="text-ink-soft">{item.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Special Schedule */}
      <div className="border border-line p-8 mb-12">
        <div className="flex items-center mb-6">
          <Calendar className="h-5 w-5 text-wine mr-2" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl font-semibold text-ink">Celebrações especiais</h2>
        </div>
        <p className="text-ink mb-6">
          {monthlyCelebration.day}: <span className="text-wine font-medium">{monthlyCelebration.time}</span>
        </p>
        {upcoming.length > 0 ? (
          <ul className="space-y-4">
            {upcoming.map((event) => (
              <li key={event.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
                <Link to={`/eventos/${event.id}`} className="font-serif text-xl font-semibold text-ink hover:text-wine">
                  {event.title}
                </Link>
                <p className="text-wine">{event.date} às {event.time}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-soft">Nenhuma celebração especial agendada no momento.</p>
        )}
      </div>

      {/* Additional Information */}
      <div className="bg-parchment-dim border border-line p-6">
        <h3 className="font-serif text-lg font-semibold mb-4 text-ink">Recados importantes</h3>
        <ul className="list-disc list-inside space-y-2 text-ink-soft">
          <li>A programação pode mudar durante dias santos e celebrações especiais</li>
          <li>Chegue 10 minutos antes do início da missa</li>
        </ul>
      </div>
    </div>
  );
};

export default Schedule;