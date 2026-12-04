import { create } from 'zustand';

interface BookReaderState {
  isOpen: boolean;
  title: string;
  author: string;
  open: (title: string, author: string) => void;
  close: () => void;
}

export const useBookReaderStore = create<BookReaderState>((set) => ({
  isOpen: false,
  title: '',
  author: '',
  open: (title, author) => set({ isOpen: true, title, author }),
  close: () => set({ isOpen: false }),
}));
