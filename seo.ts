// Automatyczne meta dane (SEO) dla stron modeli w konfiguratorze.
// Wszystko liczy się z danych domu w constants.tsx – nowy model dostaje meta dane sam.
import type { House } from './types';

export const SITE_URL = 'https://konfigurator.starterhome.pl';
export const BRAND = 'Starter Home';

export interface ModelMeta {
  id: string;
  url: string;
  title: string;
  description: string;
  image: string;
  jsonLd: Record<string, unknown>;
}

// "NEST HOUSE" -> "Nest House", "Balance HOUSE XL" -> "Balance House XL"
export const prettyName = (name: string) =>
  name
    .split(' ')
    .map((w) => (w === 'XL' ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');

const zl = (n: number) => `${Math.round(n).toLocaleString('pl-PL').replace(/ /g, ' ')} zł`;

// 1 sypialnia, 2–4 sypialnie, 5+ sypialni, zakres "3-4" -> "3–4 sypialnie"
const sypialnie = (b: string | number) => {
  const s = String(b).replace('-', '–');
  const last = parseInt(s.split('–').pop() || '0', 10);
  if (s === '1') return '1 sypialnia';
  if (last >= 2 && last <= 4) return `${s} sypialnie`;
  return `${s} sypialni`;
};

export const modelUrl = (id: string) => `${SITE_URL}/?model=${id}`;

export function buildModelMeta(house: House): ModelMeta {
  const name = prettyName(house.name);
  const usable = house.details?.usableArea;
  const built = house.details?.builtArea;
  const price = house.basePrice > 0 ? zl(house.basePrice) : null;
  const url = modelUrl(house.id);

  // Tytuł ~60 znaków: "Nest House – dom modułowy 45 m², od 177 876 zł | Starter Home"
  const title = [
    `${name} – dom modułowy${usable ? ` ${usable}` : ''}`,
    price ? `, od ${price}` : '',
    ` | ${BRAND}`,
  ].join('');

  // Opis ~155 znaków
  const parts: string[] = [];
  parts.push(`${name}: dom modułowy${usable ? ` ${usable} pow. użytkowej` : ''}${built ? ` (${built} zabudowy)` : ''}`);
  if (house.details?.bedrooms) parts[0] += `, ${sypialnie(house.details.bedrooms)}`;
  parts[0] += '.';
  if (price) parts.push(`Cena od ${price} brutto.`);
  parts.push('Skonfiguruj dom online i sprawdź ratę kredytu.');
  const description = parts.join(' ');

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${name} – dom modułowy`,
    description: house.description || description,
    image: house.images?.length ? house.images : [house.image],
    brand: { '@type': 'Brand', name: BRAND },
    url,
    ...(price && {
      offers: {
        '@type': 'Offer',
        priceCurrency: 'PLN',
        price: Math.round(house.basePrice),
        availability: 'https://schema.org/InStock',
        url,
      },
    }),
  };

  return { id: house.id, url, title, description, image: house.image, jsonLd };
}

// Strona z listą modeli (bez ?model=) – liczba modeli i metraże liczone z danych
export function buildListMeta(houses: House[]) {
  const areas = houses
    .map((h) => parseFloat(String(h.details?.usableArea || '').replace(',', '.')))
    .filter((n) => n > 0);
  const range = areas.length ? ` od ${Math.min(...areas)} do ${Math.max(...areas)} m² pow. użytkowej` : '';
  return {
    url: `${SITE_URL}/`,
    title: `Konfigurator domu modułowego – ceny i raty | ${BRAND}`,
    description: `Wybierz dom modułowy Starter Home, skonfiguruj pakiety i od razu zobacz cenę oraz ratę kredytu. ${houses.length} modeli${range}.`,
  };
}
