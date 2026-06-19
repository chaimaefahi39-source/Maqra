import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Book {
  id: string;
  title: string;
  author: string;
  rating: number; // 1 to 5
  progress: number; // 0 to 100
  coverUri?: string | null; // optional book cover photo
}

export interface ReadingSession {
  id: string;
  bookId: string;
  date: string; // ISO string
  durationMinutes: number;
}

export type FilterType = 'filterAll' | 'filterReading' | 'filterCompleted' | 'filterWantToRead';

interface BookState {
  books: Book[];
  searchQuery: string;
  selectedFilter: FilterType;
  
  // Profile & Stats
  profile: {
    name: string;
    avatarUri: string | null;
  };
  readingSessions: ReadingSession[];

  // Actions
  addBook: (title: string, author: string, rating: number, progress: number, coverUri?: string | null) => void;
  updateBookProgress: (id: string, progress: number) => void;
  deleteBook: (id: string) => void;
  setSearchQuery: (query: string) => void;
  setSelectedFilter: (filter: FilterType) => void;
  setProfile: (name: string, avatarUri: string | null) => void;
  addReadingSession: (bookId: string, durationMinutes: number) => void;
}

const DEFAULT_BOOKS: Book[] = [
  {
    id: '1',
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    rating: 5,
    progress: 78,
  },
  {
    id: '2',
    title: 'Sapiens: A Brief History of Humankind',
    author: 'Yuval Noah Harari',
    rating: 4,
    progress: 45,
  },
  {
    id: '3',
    title: 'Atomic Habits',
    author: 'James Clear',
    rating: 5,
    progress: 92,
  },
  {
    id: '4',
    title: 'The Midnight Library',
    author: 'Matt Haig',
    rating: 4,
    progress: 23,
  },
  {
    id: '5',
    title: 'Dune',
    author: 'Frank Herbert',
    rating: 5,
    progress: 61,
  },
];

export const useBookStore = create<BookState>()(
  persist(
    (set) => ({
      books: DEFAULT_BOOKS,
      searchQuery: '',
      selectedFilter: 'filterAll',
      
      profile: {
        name: 'Hamza Doe',
        avatarUri: null,
      },
      readingSessions: [],

      addBook: (title, author, rating, progress, coverUri) => {
        const newBook: Book = {
          id: Date.now().toString(),
          title,
          author,
          rating,
          progress,
          coverUri: coverUri ?? null,
        };
        set((state) => ({
          books: [newBook, ...state.books],
        }));
      },

      updateBookProgress: (id, progress) => {
        set((state) => ({
          books: state.books.map((book) =>
            book.id === id ? { ...book, progress } : book
          ),
        }));
      },

      deleteBook: (id) => {
        set((state) => ({
          books: state.books.filter((book) => book.id !== id),
        }));
      },

      setSearchQuery: (query) => {
        set({ searchQuery: query });
      },

      setSelectedFilter: (filter) => {
        set({ selectedFilter: filter });
      },
      
      setProfile: (name, avatarUri) => {
        set({ profile: { name, avatarUri } });
      },
      
      addReadingSession: (bookId, durationMinutes) => {
        const newSession: ReadingSession = {
          id: Date.now().toString(),
          bookId,
          date: new Date().toISOString(),
          durationMinutes,
        };
        set((state) => ({
          readingSessions: [...state.readingSessions, newSession],
        }));
      },
    }),
    {
      name: 'maqra-books-storage',
      storage: createJSONStorage(() => AsyncStorage),
      // Persist books, profile, and readingSessions
      partialize: (state) => ({ 
        books: state.books, 
        profile: state.profile,
        readingSessions: state.readingSessions 
      }),
    }
  )
);
