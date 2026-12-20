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
  | 'video-test'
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
  { key: 'video-test', label: 'Prueba de video' },
  { key: 'closing', label: 'Continuará...' },
];