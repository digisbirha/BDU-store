import { useState, useEffect } from 'react';
import { DarkModeContext } from './DarkModeContextDefinition';

export function DarkModeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.dataset.theme = 'smart-dark';
      document.body.style.backgroundColor = '#07111f';
      document.body.style.color = '#f8fbff';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.dataset.theme = 'smart-light';
      document.body.style.backgroundColor = '#ffffff';
      document.body.style.color = '#0f172a';
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const toggleDarkMode = () => {
    setDarkMode((previous) => !previous);
  };

  return (
    <DarkModeContext.Provider value={{ darkMode, setDarkMode, toggleDarkMode }}>
      {children}
    </DarkModeContext.Provider>
  );
}
