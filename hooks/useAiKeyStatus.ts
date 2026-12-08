import { useEffect, useState } from 'react';
import { keyVault, type KeyStatus } from '@/lib/ai/keyVault';

/** 'active' when an AI key is usable right now; updates live across the extension. */
export function useAiKeyStatus(): KeyStatus {
  const [status, setStatus] = useState<KeyStatus>('none');
  useEffect(() => {
    const refresh = () => void keyVault.status().then(setStatus);
    refresh();
    return keyVault.onChange(refresh);
  }, []);
  return status;
}
