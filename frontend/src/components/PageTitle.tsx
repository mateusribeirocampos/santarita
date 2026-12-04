import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'Igreja Santa Rita de Cássia';
const TITLES: Record<string, string> = {
  '/': '',
  '/events': 'Eventos',
  '/schedule': 'Horários',
  '/news': 'Notícias',
  '/churchsr': 'Nossa Igreja',
  '/santa-rita': 'Santa Rita',
  '/tithe': 'Dízimo',
  '/success': 'Dízimo',
  '/login': 'Login',
  '/admin': 'Painel',
};

export const PageTitle = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const section = pathname.startsWith('/eventos/') ? 'Evento'
      : pathname.startsWith('/news/') ? 'Notícia'
      : TITLES[pathname] ?? 'Página não encontrada';
    document.title = section ? `${section} | ${SITE}` : SITE;
  }, [pathname]);

  return null;
};
