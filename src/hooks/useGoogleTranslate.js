import { useState, useEffect, useCallback, useRef } from 'react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', dir: 'ltr' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', dir: 'ltr' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', dir: 'ltr' }
];

const STORAGE_KEY = 'smarthealth_language';

/**
 * Custom hook to initialize, monitor, and programmatically control
 * client-side translation via Google Translate Website API with zero branding,
 * persistent cookies, and browser locale auto-detection.
 */
export function useGoogleTranslate() {
  const [currentLang, setCurrentLang] = useState('en');
  const [isLoaded, setIsLoaded] = useState(false);
  const isInitializingRef = useRef(false);

  // Helper: Read googtrans cookie
  const getGoogleTransCookie = useCallback(() => {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
    if (match && match[1]) {
      const parts = decodeURIComponent(match[1]).split('/');
      return parts[parts.length - 1] || 'en';
    }
    return null;
  }, []);

  // Helper: Set googtrans cookie across domains and paths
  const setGoogleTransCookie = useCallback((langCode) => {
    const cookieValue = `/en/${langCode}`;
    const host = window.location.hostname;
    
    // Set for current path, root path, and host domain
    document.cookie = `googtrans=${cookieValue}; path=/; max-age=31536000`;
    document.cookie = `googtrans=${cookieValue}; path=/; domain=${host}; max-age=31536000`;
    
    // Also set root domain if applicable
    if (host.includes('.')) {
      const rootDomain = host.split('.').slice(-2).join('.');
      document.cookie = `googtrans=${cookieValue}; path=/; domain=.${rootDomain}; max-age=31536000`;
    }
  }, []);

  // Helper: Detect user browser locale
  const detectBrowserLocale = useCallback(() => {
    const browserLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    const primary = browserLang.split('-')[0];
    const match = SUPPORTED_LANGUAGES.find(l => l.code === primary);
    return match ? match.code : 'en';
  }, []);

  // Programmatic language toggle function
  const changeLanguage = useCallback((langCode) => {
    const target = SUPPORTED_LANGUAGES.find(l => l.code === langCode);
    if (!target) return;

    setCurrentLang(langCode);
    localStorage.setItem(STORAGE_KEY, langCode);
    setGoogleTransCookie(langCode);

    // Set document direction for RTL languages (e.g. Arabic)
    document.documentElement.dir = target.dir || 'ltr';
    document.documentElement.lang = langCode;

    // Trigger internal Google Translate combo element if rendered
    const selectElem = document.querySelector('.goog-te-combo');
    if (selectElem) {
      selectElem.value = langCode;
      selectElem.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      // If combo is not in DOM yet, reload with cookie to apply translation immediately
      window.location.reload();
    }
  }, [setGoogleTransCookie]);

  // Initialize translation widget on mount
  useEffect(() => {
    if (typeof window === 'undefined' || isInitializingRef.current) return;
    isInitializingRef.current = true;

    // Determine initial language: localStorage -> cookie -> browser locale -> 'en'
    const storedLang = localStorage.getItem(STORAGE_KEY);
    const cookieLang = getGoogleTransCookie();
    const detectedLang = detectBrowserLocale();
    const initialLang = storedLang || (cookieLang && cookieLang !== 'auto' ? cookieLang : detectedLang) || 'en';

    setCurrentLang(initialLang);
    setGoogleTransCookie(initialLang);

    const langObj = SUPPORTED_LANGUAGES.find(l => l.code === initialLang);
    if (langObj) {
      document.documentElement.dir = langObj.dir || 'ltr';
      document.documentElement.lang = initialLang;
    }

    // Define global callback for Google Translate initialization
    window.googleTranslateElementInit = () => {
      if (window.google && window.google.translate && window.google.translate.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'en',
            includedLanguages: SUPPORTED_LANGUAGES.map(l => l.code).join(','),
            autoDisplay: false,
            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE
          },
          'google_translate_element'
        );
        setIsLoaded(true);

        // Apply initial language to combo box once initialized
        setTimeout(() => {
          const combo = document.querySelector('.goog-te-combo');
          if (combo && initialLang !== 'en') {
            combo.value = initialLang;
            combo.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }, 300);
      }
    };

    // Load Google Translate script dynamically if not present
    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.type = 'text/javascript';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google && window.google.translate) {
      window.googleTranslateElementInit();
    }
  }, [detectBrowserLocale, getGoogleTransCookie, setGoogleTransCookie]);

  return {
    currentLang,
    changeLanguage,
    isLoaded,
    languages: SUPPORTED_LANGUAGES,
    activeLanguage: SUPPORTED_LANGUAGES.find(l => l.code === currentLang) || SUPPORTED_LANGUAGES[0]
  };
}
