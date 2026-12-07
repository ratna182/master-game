export interface Palette {
  grass: string;
  dirt: string;
  cobble: string;
  timber: string;
  roof: string;
  water: string;
  wood: string;
  stone: string;
  sky: string;
  horizon: string;
}

export const SPRING_VILLAGE: Palette = {
  grass: '#4CC93A',
  dirt: '#8A5A3C',
  cobble: '#7A4B55',
  timber: '#8C3D5A',
  roof: '#5B7FA6',
  water: '#2FA9F5',
  wood: '#B36A3A',
  stone: '#8C8A99',
  sky: '#8EC5FF',
  horizon: '#E9C4E8',
};

export const AUTUMN_HARVEST: Palette = {
  grass: '#E8B84A',
  dirt: '#8A5A3C',
  cobble: '#7A4B55',
  timber: '#B23A3A',
  roof: '#5B7FA6',
  water: '#2FA9F5',
  wood: '#B36A3A',
  stone: '#8C8A99',
  sky: '#F29E4C',
  horizon: '#F4A460',
};

export const WINTER_VILLAGE: Palette = {
  grass: '#FFFFFF',
  dirt: '#8A5A3C',
  cobble: '#7A4B55',
  timber: '#8C3D5A',
  roof: '#5B7FA6',
  water: '#BFEFFF',
  wood: '#B36A3A',
  stone: '#8C8A99',
  sky: '#243B7A',
  horizon: '#DCEBFF',
};

export function paletteForBiome(biome: 'spring' | 'autumn' | 'winter'): Palette {
  switch (biome) {
    case 'autumn':
      return AUTUMN_HARVEST;
    case 'winter':
      return WINTER_VILLAGE;
    default:
      return SPRING_VILLAGE;
  }
}
