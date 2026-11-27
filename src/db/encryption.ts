import config from '~config';

if (!config.encryptionKey) {
  const newKey = await crypto.subtle.generateKey(
    {
      name: 'AES-GCM',
      length: 256,
    },
    true,
    ['encrypt', 'decrypt'],
  );
  const exportedKey = await crypto.subtle.exportKey('raw', newKey);
  const hexKey = new Uint8Array(exportedKey).toBase64();

  console.log('Encryption key not set in config, please set it:');
  console.log(`encryptionKey: "${hexKey}"`);
  Deno.exit(1);
}

const encryptionKey = await crypto.subtle.importKey(
  'raw',
  Uint8Array.fromBase64(config.encryptionKey),
  {
    name: 'AES-GCM',
    length: 256,
  },
  false,
  ['encrypt', 'decrypt'],
);

export const encryptString = async (str: string) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encryptedData = new Uint8Array(
    await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      encryptionKey,
      new TextEncoder().encode(str),
    ),
  ).toBase64();

  return iv.toBase64() + '.' + encryptedData;
};

export const decryptString = async (enc64: string) => {
  const [iv64, encryptedData64] = enc64.split('.');

  const decryptedData = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: Uint8Array.fromBase64(iv64),
    },
    encryptionKey,
    Uint8Array.fromBase64(encryptedData64),
  );

  return new TextDecoder().decode(decryptedData);
};
