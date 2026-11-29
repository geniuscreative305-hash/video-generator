export function cleanEnv(value: string | undefined): string {
  return (value || '').replace(/^["']|["']$/g, '').trim();
}

export function getMidtransServerConfig() {
  const serverKey = cleanEnv(process.env.MIDTRANS_SERVER_KEY);
  const isProd = cleanEnv(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase() === 'true';
  const configured = Boolean(serverKey && !serverKey.includes('your_key'));
  const snapApiUrl = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  const authHeader = 'Basic ' + Buffer.from(`${serverKey}:`).toString('base64');

  return {
    serverKey,
    isProd,
    configured,
    snapApiUrl,
    authHeader,
  };
}

export function getMidtransSnapScriptConfig() {
  const clientKey = cleanEnv(process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY);
  const prodFlag = cleanEnv(process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION).toLowerCase();

  let isProd = prodFlag === 'true';
  if (!prodFlag && clientKey) {
    isProd = clientKey.startsWith('Mid-client-') && !clientKey.startsWith('SB-');
  } else if (clientKey.startsWith('SB-')) {
    isProd = false;
  }

  const scriptUrl = isProd
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';

  return {
    clientKey,
    isProd,
    scriptUrl,
  };
}

