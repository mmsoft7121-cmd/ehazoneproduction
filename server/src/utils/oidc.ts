import { createRemoteJWKSet, jwtVerify, JWTPayload } from 'jose';
import { AppError } from '../types.js';

export interface OidcProvider {
  id: string;
  name: string;
  type: 'oidc';
  discovery: string;
  client_id: string;
  redirect_template: string;
  default: boolean;
}

export const getOidcProviders = (): OidcProvider[] => {
  const redirectBase = process.env.EHA_OIDC_REDIRECT_BASE || 'http://127.0.0.1';
  const defaultProvider = process.env.EHA_DEFAULT_PROVIDER || 'oidc';
  const googleClientId = process.env.EHA_OIDC_GOOGLE_CLIENT_ID || '';

  return [
    {
      id: 'google',
      name: 'Google',
      type: 'oidc',
      discovery: 'https://accounts.google.com',
      client_id: googleClientId,
      redirect_template: `${redirectBase}:{port}/callback`,
      default: defaultProvider === 'google',
    },
    {
      id: 'oidc',
      name: 'OIDC',
      type: 'oidc',
      discovery: process.env.EHA_OIDC_DISCOVERY || '',
      client_id: process.env.EHA_OIDC_CLIENT_ID || '',
      redirect_template: `${redirectBase}:{port}/callback`,
      default: defaultProvider === 'oidc',
    },
  ];
};

const normalizeIssuer = (issuer: string): string => issuer.replace(/\/+$/, '');

export const verifyProviderIdToken = async (
  idToken: string,
  provider: OidcProvider,
): Promise<JWTPayload> => {
  if (!provider.discovery) {
    throw new AppError('OIDC provider discovery URL is not configured', 400, 'VALIDATION_ERROR');
  }

  const discoveryUrl = `${normalizeIssuer(provider.discovery)}/.well-known/openid-configuration`;
  const discoveryRes = await fetch(discoveryUrl);

  if (!discoveryRes.ok) {
    throw new AppError('Failed to load OIDC discovery metadata', 502, 'OIDC_DISCOVERY_FAILED');
  }

  const discovery = (await discoveryRes.json()) as {
    issuer: string;
    jwks_uri: string;
  };

  if (!discovery.jwks_uri || !discovery.issuer) {
    throw new AppError('OIDC discovery response is missing required fields', 502, 'OIDC_DISCOVERY_INVALID');
  }

  const jwks = createRemoteJWKSet(new URL(discovery.jwks_uri));
  const verifyOptions: {
    issuer: string;
    audience?: string;
  } = {
    issuer: discovery.issuer,
  };

  if (provider.client_id) {
    verifyOptions.audience = provider.client_id;
  }

  try {
    const { payload } = await jwtVerify(idToken, jwks, verifyOptions);
    return payload;
  } catch {
    throw new AppError('Invalid OIDC ID token', 401, 'UNAUTHORIZED');
  }
};
