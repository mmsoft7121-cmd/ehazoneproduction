import { createRemoteJWKSet, jwtVerify } from 'jose';

export async function verifyIdToken({ idToken, issuer }) {
  const jwksUrl = new URL('/.well-known/openid-configuration', issuer);
  const res = await fetch(jwksUrl);
  if (!res.ok) throw new Error('oidc_discovery_failed');
  const discovery = await res.json();
  const JWKS = createRemoteJWKSet(new URL(discovery.jwks_uri));
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: discovery.issuer,
    audience: undefined
  });
  return payload;
}

