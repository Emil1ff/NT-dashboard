import pokemonPlaceholderUrl from '@shared/assets/images/pokemon-placeholder.svg';
import type { Pokemon } from './pokemonTypes';

const samplePokemon: Record<
  number,
  { name: string; types: string[]; height: number; weight: number }
> = {
  25: { name: 'pikachu', types: ['electric'], height: 4, weight: 60 },
  1: { name: 'bulbasaur', types: ['grass', 'poison'], height: 7, weight: 69 },
  4: { name: 'charmander', types: ['fire'], height: 6, weight: 85 },
  7: { name: 'squirtle', types: ['water'], height: 5, weight: 90 },
  6: { name: 'charizard', types: ['fire', 'flying'], height: 17, weight: 905 },
  150: { name: 'mewtwo', types: ['psychic'], height: 20, weight: 1220 },
  133: { name: 'eevee', types: ['normal'], height: 3, weight: 65 },
  39: { name: 'jigglypuff', types: ['normal', 'fairy'], height: 5, weight: 55 },
  143: { name: 'snorlax', types: ['normal'], height: 21, weight: 4600 },
  94: { name: 'gengar', types: ['ghost', 'poison'], height: 15, weight: 405 }
};

const statNames = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];

export async function getPokemon(id: number): Promise<Pokemon> {
  const sample = samplePokemon[id];
  if (!sample) throw new Error(`Pokemon ${id} not found`);

  return {
    id,
    name: sample.name,
    height: sample.height,
    weight: sample.weight,
    sprites: { front_default: pokemonPlaceholderUrl, front_shiny: pokemonPlaceholderUrl },
    types: sample.types.map((name) => ({ type: { name } })),
    stats: statNames.map((name, index) => ({
      stat: { name },
      base_stat: 45 + ((id + index * 19) % 85)
    }))
  };
}
