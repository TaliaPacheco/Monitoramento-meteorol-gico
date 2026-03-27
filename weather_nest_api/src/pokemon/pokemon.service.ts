import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';

export interface PokemonBasic {
  name: string;
  url: string;
}

export interface PokemonDetail {
  id: number;
  name: string;
  types: string[];
  image: string;
}

@Injectable()
export class PokemonService {
  private baseUrl = 'https://pokeapi.co/api/v2';
  private typeCache = new Map<string, PokemonBasic[]>();

  async getPokemonsByType(typeName: string): Promise<PokemonBasic[]> {
    if (this.typeCache.has(typeName)) {
      return this.typeCache.get(typeName)!;
    }

    try {
      const { data } = await axios.get(`${this.baseUrl}/type/${typeName}`);
      const pokemons: PokemonBasic[] = data.pokemon.map((p: any) => ({
        name: p.pokemon.name,
        url: p.pokemon.url,
      }));
      this.typeCache.set(typeName, pokemons);
      return pokemons;
    } catch {
      return [];
    }
  }

  async getPokemonDetails(name: string): Promise<PokemonDetail> {
    try {
      const { data } = await axios.get(`${this.baseUrl}/pokemon/${name}`);
      return {
        id: data.id,
        name: data.name,
        types: data.types.map((t: any) => t.type.name),
        image: data.sprites.other?.['official-artwork']?.front_default || data.sprites.front_default,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        throw new HttpException('Pokémon não encontrado', HttpStatus.NOT_FOUND);
      }
      throw new HttpException('Erro ao buscar detalhes do pokémon', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async getRandomPokemonsByTypes(types: string[], limit: number): Promise<PokemonDetail[]> {
    const allPokemon: PokemonBasic[] = [];
    const seen = new Set<string>();

    for (const type of types) {
      const pokemons = await this.getPokemonsByType(type);
      for (const p of pokemons) {
        if (!seen.has(p.name)) {
          seen.add(p.name);
          allPokemon.push(p);
        }
      }
    }

    // Shuffle and pick `limit` random pokemon
    const shuffled = allPokemon.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, limit);

    const details = await Promise.all(
      selected.map((p) => this.getPokemonDetails(p.name)),
    );

    return details;
  }
}
