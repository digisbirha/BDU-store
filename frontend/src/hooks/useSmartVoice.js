import { useContext } from 'react';
import { SmartVoiceContext } from '../context/SmartVoiceContextDefinition';

export function useSmartVoice() {
  const context = useContext(SmartVoiceContext);
  if (!context) throw new Error('useSmartVoice must be used within SmartVoiceProvider');
  return context;
}
