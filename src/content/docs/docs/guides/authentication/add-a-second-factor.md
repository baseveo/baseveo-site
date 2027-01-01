---
title: "Add a second factor"
editUrl: "https://github.com/Baseveo/baseveo-site/edit/main/src/docs/guides/authentication/README.md"
prev: false
next: false
tableOfContents: false
---

The person types their password again, scans a QR code with an authenticator application, then types its first code. The password proves that the change comes from them, not from someone who found the page open.

```ts title="src/second-factor.ts"
import { baseveo } from './baseveo';

/** Starts the enrolment. Show `qrCode` in an <img>, and `secret` for those who cannot scan it. */
export async function startEnrolment(currentPassword: string) {
  const { data, error } = await baseveo.auth.mfa.enroll({ friendlyName: 'Phone', issuer: 'My app', currentPassword });
  if (error) throw error;
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Ends the enrolment with the first code. The recovery codes are shown only once. */
export async function finishEnrolment(factorId: string, code: string) {
  const verified = await baseveo.auth.mfa.challengeAndVerify({ factorId, code });
  if (verified.error) throw verified.error;
  // Within 5 minutes of that code, this needs no password.
  const { data, error } = await baseveo.auth.mfa.generateRecoveryCodes();
  if (error) throw error;
  return data.codes;
}

/** After each sign-in: whether to ask for a code before showing the application. */
export async function needsCode() {
  const { data, error } = await baseveo.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data.currentLevel === 'aal1' && data.nextLevel === 'aal2';
}

export async function enterSecondFactor(code: string) {
  const { data: factors, error } = await baseveo.auth.mfa.listFactors();
  if (error) throw error;
  const factor = factors.totp.find((candidate) => candidate.status === 'verified');
  if (!factor) throw new Error('No second factor');
  const verified = await baseveo.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (verified.error) throw verified.error;
}

/** For someone who lost their phone. */
export async function enterRecoveryCode(code: string) {
  const { error } = await baseveo.auth.mfa.verifyRecoveryCode({ code });
  if (error) throw error;
}
```

Someone without a password, who signs in with Google or email links, sends `nonce` in place of `currentPassword`: the code that `baseveo.auth.reauthenticate()` emails them.

**A page that asks for the code protects nothing by itself.** After the password alone, the session already works, at the level `aal1`. The policies of your tables must ask for `aal2`: see [Require a second factor](/docs/guides/row-level-security/require-a-second-factor/).
