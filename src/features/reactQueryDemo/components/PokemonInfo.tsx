'use client';

import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { pokemonQueries } from '../api/pokemonQueries';
import { Button } from '@shared/components/ui/Button';
import { Badge } from '@shared/components/ui/Badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
} from '@shared/components/ui/Card';
import { Progress } from '@shared/components/ui/Progress';
import { useI18n } from '@core/i18n/I18nProvider';
import { localeTags, type TranslationKey } from '@core/i18n/i18n';

const POKEMON_IDS = [25, 1, 4, 7, 6, 150, 133, 39, 143, 94];

const pokemonTypeKeys: Record<string, TranslationKey> = {
  normal: 'reactQuery.type.normal',
  fire: 'reactQuery.type.fire',
  water: 'reactQuery.type.water',
  electric: 'reactQuery.type.electric',
  grass: 'reactQuery.type.grass',
  ice: 'reactQuery.type.ice',
  fighting: 'reactQuery.type.fighting',
  poison: 'reactQuery.type.poison',
  ground: 'reactQuery.type.ground',
  flying: 'reactQuery.type.flying',
  psychic: 'reactQuery.type.psychic',
  bug: 'reactQuery.type.bug',
  rock: 'reactQuery.type.rock',
  ghost: 'reactQuery.type.ghost',
  dragon: 'reactQuery.type.dragon',
  dark: 'reactQuery.type.dark',
  steel: 'reactQuery.type.steel',
  fairy: 'reactQuery.type.fairy'
};

const pokemonStatKeys: Record<string, TranslationKey> = {
  hp: 'reactQuery.stat.hp',
  attack: 'reactQuery.stat.attack',
  defense: 'reactQuery.stat.defense',
  'special-attack': 'reactQuery.stat.specialAttack',
  'special-defense': 'reactQuery.stat.specialDefense',
  speed: 'reactQuery.stat.speed'
};

export function PokemonInfo() {
  const [pokemonId, setPokemonId] = useState(25);
  const { data } = useSuspenseQuery(pokemonQueries.detail(pokemonId));
  const { locale, t } = useI18n();
  const numberFormatter = new Intl.NumberFormat(localeTags[locale], { maximumFractionDigits: 1 });

  return (
    <div className='space-y-6'>
      {/* Pokemon selector */}
      <Card>
        <CardHeader>
          <CardTitle>{t('reactQuery.pickTitle')}</CardTitle>
          <CardDescription>{t('reactQuery.pickDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex flex-wrap gap-2'>
            {POKEMON_IDS.map((id) => (
              <Button
                key={id}
                variant={pokemonId === id ? 'default' : 'outline'}
                size='sm'
                onClick={() => setPokemonId(id)}
              >
                #{id}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pokemon card */}
      <Card>
        <CardHeader>
          <div className='flex items-center gap-3'>
            <CardTitle className='capitalize'>{data.name}</CardTitle>
            <div className='flex gap-1'>
              {data.types.map(({ type }) => (
                <Badge key={type.name} variant='secondary'>
                  {pokemonTypeKeys[type.name] ? t(pokemonTypeKeys[type.name]) : type.name}
                </Badge>
              ))}
            </div>
          </div>
          <CardDescription>
            {t('reactQuery.measurements', {
              height: numberFormatter.format(data.height / 10),
              weight: numberFormatter.format(data.weight / 10)
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex flex-col items-center gap-6 sm:flex-row'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.sprites.front_shiny}
              alt={data.name}
              width={160}
              height={160}
              className='bg-muted/50 rounded-lg'
            />
            <div className='flex-1 space-y-3'>
              {data.stats.map((s) => (
                <div key={s.stat.name} className='space-y-1'>
                  <div className='flex justify-between text-sm'>
                    <span className='text-muted-foreground'>
                      {pokemonStatKeys[s.stat.name] ? t(pokemonStatKeys[s.stat.name]) : s.stat.name}
                    </span>
                    <span className='font-medium'>{s.base_stat}</span>
                  </div>
                  <Progress value={Math.min(s.base_stat, 150) / 1.5} />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <p className='text-muted-foreground text-xs'>{t('reactQuery.footer')}</p>
        </CardFooter>
      </Card>
    </div>
  );
}
