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
        'flex items-center justify-center w-[40px] h-[40px] rounded-full font-bold text-xs transition-all border',
        i18n.language === 'vi'
          ? 'border-[#D8C6FF] text-[#5F34C7] bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)]'
          : 'border-[#38BDF8]/50 text-[#1FA6E8] bg-[rgba(56,189,248,0.18)] hover:bg-[rgba(56,189,248,0.28)]'
      )}
      title="Chuyển ngôn ngữ VI / EN"
    >
      {i18n.language.toUpperCase()}
    </button>
  );
};

export default LanguageSwitcher;
