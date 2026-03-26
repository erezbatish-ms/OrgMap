'use client';

import { useQuery } from '@tanstack/react-query';
import { searchCompanies } from '@/lib/api';
import { useState } from 'react';

export function useCompanySearch() {
  const [searchQuery, setSearchQuery] = useState('');

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies', searchQuery],
    queryFn: () => searchCompanies(searchQuery).then((r) => r.data),
    enabled: searchQuery.length >= 2,
    staleTime: 10_000,
  });

  return { searchQuery, setSearchQuery, companies: companies || [], isLoading };
}
