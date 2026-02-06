export function getProviders() {
  const googleClientId = process.env.EHA_OIDC_GOOGLE_CLIENT_ID || '';
  const redirectBase = process.env.EHA_OIDC_REDIRECT_BASE || 'http://127.0.0.1';
  const defaultProvider = process.env.EHA_DEFAULT_PROVIDER || 'google';
  return [
    {
      id: 'email',
      name: 'Email OTP',
      type: 'email',
      default: defaultProvider === 'email'
    },
    {
      id: 'google',
      name: 'Google',
      type: 'oidc',
      discovery: 'https://accounts.google.com',
      client_id: googleClientId,
      redirect_template: `${redirectBase}:{port}/callback`,
      default: defaultProvider === 'google'
    },
    {
      id: 'oidc',
      name: 'OIDC',
      type: 'oidc',
      discovery: process.env.EHA_OIDC_DISCOVERY || '',
      client_id: process.env.EHA_OIDC_CLIENT_ID || '',
      redirect_template: `${redirectBase}:{port}/callback`,
      default: defaultProvider === 'oidc'
    }
  ];
}

