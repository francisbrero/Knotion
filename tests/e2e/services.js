// Preloaded only in the temporary Next.js process.
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import nock from "nock";
import pg from "pg";

nock.disableNetConnect();
nock.enableNetConnect(/^127\.0\.0\.1:/);

// NextAuth still discovers the provider, exchanges the authorization code
// and verifies a signed identity token before creating an account and session.
const issuer = "https://accounts.google.com";
const { privateKey, publicKey } = await generateKeyPair("RS256");
nock(issuer)
  .persist()
  .get("/.well-known/openid-configuration")
  .reply(200, {
    issuer,
    authorization_endpoint: "https://auth.example.test/authorize",
    token_endpoint: issuer + "/token",
    jwks_uri: issuer + "/keys",
  })
  .get("/keys")
  .reply(200, { keys: [await exportJWK(publicKey)] })
  .post("/token")
  .reply(200, async (_path, body) => {
    const sub = new URLSearchParams(String(body)).get("code");
    if (!sub) throw Error("Missing authorization code");
    const id_token = await new SignJWT({
      name: "Reader",
      email: sub + "@example.test",
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(issuer)
      .setAudience("test-client")
      .setSubject(sub)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
    return { id_token, access_token: "test", token_type: "Bearer" };
  });

// Relay Pusher's real event payloads through the disposable Postgres instance.
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});
nock("https://api-us3.pusher.com")
  .persist()
  .post("/apps/e2e/events")
  .query(true)
  .reply(200, async (_path, body) => {
    await pool.query("SELECT pg_notify('pusher', $1)", [JSON.stringify(body)]);
    return {};
  });
