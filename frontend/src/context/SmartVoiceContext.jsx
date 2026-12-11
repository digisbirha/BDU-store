import { useEffect, useState } from 'react';
import { SmartVoiceContext } from './SmartVoiceContextDefinition';
import { useLanguage } from '../hooks/useLanguage';

export function SmartVoiceProvider({ children }) {
  const { language, translate } = useLanguage();
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem('smartVoiceEnabled') === 'true');

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const stopVoice = () => {
    window.speechSynthesis?.cancel();
    setVoiceActive(false);
    setVoiceEnabled(false);
    localStorage.setItem('smartVoiceEnabled', 'false');
  };

  const speak = (message) => {
    if (!window.speechSynthesis || !message) return false;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(language === 'am' ? translate(message) : message);
    utterance.lang = language === 'am' ? 'am-ET' : 'en-US';
    utterance.rate = 0.94;
    utterance.pitch = 1.02;
    utterance.onend = () => setVoiceActive(false);
    utterance.onerror = () => setVoiceActive(false);
    window.speechSynthesis.speak(utterance);
    setVoiceActive(true);
    setVoiceEnabled(true);
    localStorage.setItem('smartVoiceEnabled', 'true');
    return true;
  };

  return (
    <SmartVoiceContext.Provider value={{ voiceActive, voiceEnabled, speak, stopVoice }}>
      {children}
    </SmartVoiceContext.Provider>
  );
}
