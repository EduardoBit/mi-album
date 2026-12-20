import { createContext, useContext } from 'react';

type BookLightboxValue = {
  id: string | null;
  openLightbox: (memoryId: string | null) => void;
};

const BookLightboxContext = createContext<BookLightboxValue>({ id: null, openLightbox: () => {} });

export const BookLightboxProvider = BookLightboxContext.Provider;

export function useBookLightbox() {
  return useContext(BookLightboxContext);
}