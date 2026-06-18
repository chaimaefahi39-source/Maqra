import React, { createContext, useContext, useState, useEffect } from 'react';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, Locale, TranslationKey } from './i18n';

interface LanguageContextProps {
  locale: Locale;
  isRTL: boolean;
  setLanguage: (lang: Locale) => Promise<void>;
  t: (key: TranslationKey) => string;
  tBook: (bookId: string, field: 'title' | 'author') => string;
  // Layout helpers for dynamic immediate feedback without restart
  flexDirection: 'row' | 'row-reverse';
  textAlign: 'left' | 'right';
  alignSelf: 'flex-start' | 'flex-end';
  writingDirection: 'ltr' | 'rtl';
}

const LANGUAGE_KEY = '@maqra_language';

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Synchronous initial value based on active layout direction.
  // This avoids layout flicker on app start.
  const [locale, setLocaleState] = useState<Locale>(() => {
    return I18nManager.isRTL ? 'ar' : 'en';
  });

  useEffect(() => {
    // Load persisted language selection on mount
    const loadLanguage = async () => {
      try {
        const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
        if (savedLang && (savedLang === 'en' || savedLang === 'ar' || savedLang === 'fr')) {
          setLocaleState(savedLang as Locale);
        }
      } catch (e) {
        console.error('Failed to load language from AsyncStorage', e);
      }
    };
    loadLanguage();
  }, []);

  const setLanguage = async (newLocale: Locale) => {
    if (newLocale === locale) return;

    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, newLocale);
      setLocaleState(newLocale);

      const shouldBeRTL = newLocale === 'ar';
      
      // Update Native I18nManager settings
      I18nManager.allowRTL(shouldBeRTL);
      I18nManager.forceRTL(shouldBeRTL);

      // Note: Full mirroring of native components requires app reload.
      // However, our dynamic style helpers (flexDirection, textAlign) will apply instantly.
    } catch (e) {
      console.error('Failed to save language', e);
    }
  };

  const t = (key: TranslationKey): string => {
    const dict = translations[locale] || translations.en;
    // Fallback to English translation if key is missing in the current dictionary
    return (dict[key] as string) || (translations.en[key] as string) || String(key);
  };

  const tBook = (bookId: string, field: 'title' | 'author'): string => {
    const dict = translations[locale] || translations.en;
    const book = (dict.books as any)[bookId] || (translations.en.books as any)[bookId];
    return book ? book[field] : '';
  };

  const isRTL = locale === 'ar';

  const contextValue: LanguageContextProps = {
    locale,
    isRTL,
    setLanguage,
    t,
    tBook,
    flexDirection: isRTL ? 'row-reverse' : 'row',
    textAlign: isRTL ? 'right' : 'left',
    alignSelf: isRTL ? 'flex-end' : 'flex-start',
    writingDirection: isRTL ? 'rtl' : 'ltr',
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
