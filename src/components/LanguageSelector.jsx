import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useGoogleTranslate } from '../hooks/useGoogleTranslate';

export default function LanguageSelector() {
  const { currentLang, changeLanguage, languages, activeLanguage } = useGoogleTranslate();
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard Navigation Handling (WCAG 2.1 AA Compliant)
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(0);
      } else {
        setFocusedIndex((prev) => (prev < languages.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setFocusedIndex(languages.length - 1);
      } else {
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : languages.length - 1));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen && focusedIndex >= 0 && focusedIndex < languages.length) {
        handleSelect(languages[focusedIndex].code);
      } else {
        setIsOpen((prev) => !prev);
      }
    }
  };

  const handleSelect = (code) => {
    changeLanguage(code);
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div 
      ref={dropdownRef} 
      style={{ position: 'relative', display: 'inline-block' }}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label="Select Language"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls="language-dropdown-menu"
        aria-activedescendant={focusedIndex >= 0 ? `lang-opt-${languages[focusedIndex].code}` : undefined}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: '#132e48',
          color: '#ffffff',
          border: '1px solid #2d4e73',
          padding: '7px 12px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          boxShadow: isOpen ? '0 0 10px rgba(234, 88, 12, 0.4)' : 'none'
        }}
        className="btn-subtle"
      >
        <Globe size={16} color="#fb923c" />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>{activeLanguage.flag}</span>
          <span style={{ letterSpacing: '0.01em' }}>{activeLanguage.nativeName}</span>
        </span>
        <ChevronDown 
          size={14} 
          color="#94a3b8" 
          style={{ 
            transition: 'transform 0.2s ease', 
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' 
          }} 
        />
      </button>

      {/* Accessible Dropdown Menu - Casual & Traditional */}
      {isOpen && (
        <div
          id="language-dropdown-menu"
          role="listbox"
          aria-label="Available Languages"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: '210px',
            background: '#ffffff',
            border: '1px solid #e7ded0',
            borderRadius: '12px',
            padding: '6px',
            boxShadow: '0 12px 30px -4px rgba(45, 30, 15, 0.18)',
            zIndex: 1000,
            maxHeight: '340px',
            overflowY: 'auto'
          }}
        >
          <div style={{ padding: '6px 10px', fontSize: '11px', fontWeight: 700, color: '#78716c', borderBottom: '1px solid #f0e9df', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Select Language
          </div>

          {languages.map((lang, index) => {
            const isSelected = lang.code === currentLang;
            const isFocused = index === focusedIndex;

            return (
              <div
                key={lang.code}
                id={`lang-opt-${lang.code}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(lang.code)}
                onMouseEnter={() => setFocusedIndex(index)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: '7px',
                  fontSize: '13px',
                  cursor: 'pointer',
                  background: isFocused 
                    ? '#ffedd5' 
                    : isSelected 
                    ? '#fff7ed' 
                    : 'transparent',
                  color: isSelected ? '#ea580c' : '#1c1917',
                  fontWeight: isSelected ? 700 : 500,
                  transition: 'background 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '15px' }}>{lang.flag}</span>
                  <div>
                    <div>{lang.nativeName}</div>
                    <div style={{ fontSize: '10px', color: '#78716c' }}>{lang.name}</div>
                  </div>
                </div>

                {isSelected && (
                  <Check size={14} color="#ea580c" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
