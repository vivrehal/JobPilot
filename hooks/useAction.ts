import { useCallback, useState } from 'react';
import { errorMessage } from '@/lib/utils';

/**
 * Busy/error state for async button actions.
 * `run` calls `fn` synchronously, so APIs that need a user gesture
 * (like permission prompts) still work when called first inside `fn`.
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, []);

  return { run, busy, error, setError };
}
