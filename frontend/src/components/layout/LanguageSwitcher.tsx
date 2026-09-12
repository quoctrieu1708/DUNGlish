import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const { setLanguage } = useUiStore();

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'vi' ? 'en' : 'vi';
    setLanguage(nextLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className={cn(
        "flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm transition-colors border-2",
        i18n.language === 'vi' 
          ? "border-primary-500 text-primary-600 bg-primary-50" 
          : "border-sky-500 text-sky-600 bg-sky-50"
      )}
      title="Toggle Language"
    >
      {i18n.language.toUpperCase()}
    </button>
  );
};

export default LanguageSwitcher;
