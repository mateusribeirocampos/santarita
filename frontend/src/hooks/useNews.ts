import { useState, useEffect, useCallback } from 'react';
import { apiService, ApiNews } from '../services/api';
import { News, UseNewsReturn } from '../types';

// Função para converter ApiNews para News
const transformApiNews = (apiNews: ApiNews): News => {
  const transformed = {
    id: apiNews.id,
    title: apiNews.title,
    summary: apiNews.summary,
    content: apiNews.content,
    image: apiNews.image,
    publishedAt: apiNews.publishedAt,
    isPublished: apiNews.isPublished,
    date: apiNews.publishedAt ? new Date(apiNews.publishedAt).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }) : undefined,
    category: apiNews.category
  };
  return transformed;
};

export function useNews(params?: {
  category?: string;
  published?: boolean | 'all';
  page?: number;
  limit?: number;
  search?: string;
}): UseNewsReturn {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<UseNewsReturn['pagination']>(null);

  const { category, published, page, limit, search } = params ?? {};

  const fetchNews = useCallback(async () => {
        try {
      setLoading(true);
      setError(null);
      
      const response = await apiService.getNews({ category, published, page, limit, search });
      
      const transformedNews = response.news.map(transformApiNews);
      
      setNews(transformedNews);
      setPagination(response.pagination);
    } catch (err) {
      console.error('❌ [useNews] Erro ao carregar notícias:', err);
      console.error('❌ [useNews] Detalhes do erro:', {
        message: err instanceof Error ? err.message : 'Erro desconhecido',
        stack: err instanceof Error ? err.stack : 'Sem stack trace'
      });
      setError('Erro ao carregar notícias. Tente novamente mais tarde.');
      setNews([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [category, published, page, limit, search]);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  return {
    news,
    loading,
    error,
    pagination,
    refetch: fetchNews
  };
}