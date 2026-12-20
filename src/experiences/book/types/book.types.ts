export type BookSection =
  | 'dedication'
  | 'beginning'
  | 'profiles'
  | 'timeline'
  | 'moments'
  | 'trips'
  | 'letters'
  | 'music'
  | 'bucket-list'
  | 'closing';

export const BOOK_SECTIONS: { key: BookSection; label: string }[] = [
  { key: 'dedication', label: 'Para nosotros' },
  { key: 'beginning', label: 'Así empezó todo' },
  { key: 'profiles', label: 'Los protagonistas' },
  { key: 'timeline', label: 'Nuestra línea del tiempo' },
  { key: 'moments', label: 'Pequeños momentos' },
  { key: 'trips', label: 'Lugares que vivimos' },
  { key: 'letters', label: 'Cartas para nosotros' },
  { key: 'music', label: 'Nuestra banda sonora' },
  { key: 'bucket-list', label: 'Lo que nos espera' },
  { key: 'closing', label: 'Continuará...' },
];