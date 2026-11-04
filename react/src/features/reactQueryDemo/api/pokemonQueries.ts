import { queryOptions } from '@tanstack/react-query';
import { getPokemon } from './pokemonService';
import type { Pokemon } from './pokemonTypes';

export type { Pokemon };

export const pokemonQueries = {
  all: () => ['pokemon'] as const,
  detail: (id: number) =>
    queryOptions({
      queryKey: [...pokemonQueries.all(), 'detail', id] as const,
      queryFn: () => getPokemon(id)
    })
};
