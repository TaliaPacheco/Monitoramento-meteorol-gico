import { Controller, Get, Query, Param, BadRequestException, UseGuards } from '@nestjs/common';
import { PokemonService } from './pokemon.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('pokemon')
export class PokemonController {
  constructor(private readonly pokemonService: PokemonService) {}

  private pokemonTypesByWeather: Record<string, string[]> = {
    clear: ['fire', 'electric', 'flying', 'normal', 'psychic'],
    clouds: ['flying', 'normal', 'fairy', 'psychic'],
    rain: ['water', 'electric', 'grass', 'bug'],
    snow: ['ice', 'steel', 'water', 'ground'],
    thunderstorm: ['electric', 'dragon', 'dark'],
    drizzle: ['water', 'grass', 'bug'],
    mist: ['ghost', 'psychic', 'fairy', 'poison'],
  };

  private weatherLabels: Record<string, string> = {
    clear: 'Ensolarado',
    clouds: 'Nublado',
    rain: 'Chuvoso',
    snow: 'Nevado',
    thunderstorm: 'Tempestade',
    drizzle: 'Garoa',
    mist: 'Névoa',
  };

  @UseGuards(AuthGuard('jwt'))
  @Get()
  async list(
    @Query('limit') limit: string = '6',
    @Query('weather') weather: string = 'clouds',
  ) {
    const limitNum = Math.min(parseInt(limit, 10) || 6, 12);
    const weatherKey = weather.toLowerCase();
    const types = this.pokemonTypesByWeather[weatherKey] || this.pokemonTypesByWeather['clouds'];
    const label = this.weatherLabels[weatherKey] || 'Nublado';

    const pokemons = await this.pokemonService.getRandomPokemonsByTypes(types, limitNum);

    return {
      weather: weatherKey,
      weatherLabel: label,
      total: pokemons.length,
      data: pokemons.map((p) => ({
        ...p,
        weatherCondition: label,
      })),
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':name')
  async details(@Param('name') name: string) {
    if (!name || name.trim() === '') {
      throw new BadRequestException('Nome do pokémon é obrigatório');
    }
    return this.pokemonService.getPokemonDetails(name.toLowerCase());
  }
}
