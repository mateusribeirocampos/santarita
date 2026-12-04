import { useState, useEffect, useCallback } from 'react';
import { apiService, ApiEvent } from '../services/api';
import { Event, UseEventsReturn } from '../types';

// Função para converter ApiEvent para Event
const transformApiEvent = (apiEvent: ApiEvent): Event => {
  const transformed = {
    id: apiEvent.id,
    title: apiEvent.title,
    description: apiEvent.description,
    isoDate: apiEvent.date,
    fullDescription: apiEvent.fullDescription,
    date: new Date(apiEvent.date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }),
    time: apiEvent.time,
    location: apiEvent.location,
    image: apiEvent.image,
    type: apiEvent.type,
    category: apiEvent.category
  };
  return transformed;
};

export function useEvents(params?: {
  category?: string;
  type?: string;
  active?: boolean;
}): UseEventsReturn {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { category, type, active } = params ?? {};

  const fetchEvents = useCallback(async () => {
        try {
      setLoading(true);
      setError(null);
      
      const apiEvents = await apiService.getEvents({ category, type, active });
      
      const transformedEvents = apiEvents.map(transformApiEvent);
      
      setEvents(transformedEvents);
    } catch (err) {
      console.error('❌ [useEvents] Erro ao carregar eventos:', err);
      console.error('❌ [useEvents] Detalhes do erro:', {
        message: err instanceof Error ? err.message : 'Erro desconhecido',
        stack: err instanceof Error ? err.stack : 'Sem stack trace'
      });
      setError('Erro ao carregar eventos. Tente novamente mais tarde.');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [category, type, active]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return {
    events,
    loading,
    error,
    refetch: fetchEvents
  };
}