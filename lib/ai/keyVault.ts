/**
 * Where the user's AI API key lives. Two modes:
 *
 * - Session only: the key is kept in chrome.storage.session (memory) and is gone
 *   when Chrome restarts. Nothing is written to disk.
 * - Remembered: the key is encrypted with a passphrase (PBKDF2 + AES-GCM) and the
 *   ciphertext is stored in chrome.storage.local. After a restart the user unlocks
 *   it with the passphrase; the decrypted key then lives in session storage only.
 *
 * The vault is deliberately kept out of backups and out of IndexedDB.
 */

const SESSION_KEY = 'aiApiKey';
const VAULT_KEY = 'aiKeyVault';
const PBKDF2_ITERATIONS = 310_000;

interface Vault {
  salt: string;
  iv: string;
  data: string;
}

export type KeyStatus = 'none' | 'active' | 'locked';

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function readVault(): Promise<Vault | undefined> {
  return (await browser.storage.local.get(VAULT_KEY))[VAULT_KEY] as Vault | undefined;
}

export const keyVault = {
  async getActiveKey(): Promise<string | undefined> {
    return (await browser.storage.session.get(SESSION_KEY))[SESSION_KEY] as string | undefined;
  },

  async status(): Promise<KeyStatus> {
    if (await this.getActiveKey()) return 'active';
    return (await readVault()) ? 'locked' : 'none';
  },

  /** Keeps the key for this browser session only, and forgets any remembered key. */
  async saveForSession(apiKey: string): Promise<void> {
    await browser.storage.local.remove(VAULT_KEY);
    await browser.storage.session.set({ [SESSION_KEY]: apiKey });
  },

  async saveEncrypted(apiKey: string, passphrase: string): Promise<void> {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(apiKey)));
    const vault: Vault = { salt: toBase64(salt), iv: toBase64(iv), data: toBase64(data) };
    await browser.storage.local.set({ [VAULT_KEY]: vault });
    await browser.storage.session.set({ [SESSION_KEY]: apiKey });
  },

  async unlock(passphrase: string): Promise<void> {
    const vault = await readVault();
    if (!vault) throw new Error('No saved key to unlock.');
    try {
      const key = await deriveKey(passphrase, fromBase64(vault.salt));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(vault.iv) }, key, fromBase64(vault.data));
      await browser.storage.session.set({ [SESSION_KEY]: new TextDecoder().decode(plain) });
    } catch {
      throw new Error('Wrong passphrase.');
    }
  },

  /** Removes the key from this session; a remembered key stays encrypted on disk. */
  async lock(): Promise<void> {
    await browser.storage.session.remove(SESSION_KEY);
  },

  async forget(): Promise<void> {
    await browser.storage.session.remove(SESSION_KEY);
    await browser.storage.local.remove(VAULT_KEY);
  },

  onChange(listener: () => void): () => void {
    browser.storage.onChanged.addListener(listener);
    return () => browser.storage.onChanged.removeListener(listener);
  },
};
