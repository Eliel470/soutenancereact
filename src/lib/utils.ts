import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
  }).format(price) + ' XOF';
}

export function getImageUrl(path?: string | null, defaultUrl?: string): string {
  if (!path) return defaultUrl || '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  // Ensure the path starts with / for local uploads
  return path.startsWith('/') ? path : `/${path}`;
}
