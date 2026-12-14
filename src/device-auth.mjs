import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';

const isLocalDeviceTest =
  process.env.VERCEL_ENV === 'development' &&
  process.env.DEVICE_LOCAL_TEST === '1';

export const DEVICE_CONFIG = Object.freeze({
  rpName: 'SUPERNOVA',
  rpID: isLocalDeviceTest
    ? 'localhost'
    : 'choi-bujang-secret-vault-roan.vercel.app',
  origin: isLocalDeviceTest
    ? 'http://localhost:3000'
    : 'https://choi-bujang-secret-vault-roan.vercel.app',
  challengeTimeoutMs: 300000,
  requireUserVerification: true
});

export function isApprovedDevice(device) {
  return Boolean(
    device &&
    device.status === 'approved' &&
    device.approved_at
  );
}
export async function createDeviceRegistrationOptions(userId) {
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new TypeError('Invalid user ID');
  }

  return generateRegistrationOptions({
    rpName: DEVICE_CONFIG.rpName,
    rpID: DEVICE_CONFIG.rpID,
    userID: new TextEncoder().encode(userId),
    userName: userId,
    timeout: DEVICE_CONFIG.challengeTimeoutMs,
    attestationType: 'none',
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'preferred',
      userVerification: 'required'
    }
  });
}
export async function verifyDeviceRegistration(response, expectedChallenge) {
  if (!response || typeof expectedChallenge !== 'string' ||
      !expectedChallenge) {
    return null;
  }

  try {
    const result = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: DEVICE_CONFIG.origin,
      expectedRPID: DEVICE_CONFIG.rpID,
      requireUserVerification: true
    });

    if (!result.verified || !result.registrationInfo) {
      return null;
    }

    return result.registrationInfo;
  } catch {
    return null;
  }
}
export async function createDeviceAuthenticationOptions(devices) {
  if (!Array.isArray(devices)) {
    throw new TypeError('Invalid device list');
  }

  const approved = devices.filter(device =>
    isApprovedDevice(device) &&
    typeof device.credential_id === 'string' &&
    device.credential_id.length > 0
  );

  if (approved.length === 0) {
    return null;
  }

  return generateAuthenticationOptions({
    rpID: DEVICE_CONFIG.rpID,
    timeout: DEVICE_CONFIG.challengeTimeoutMs,
    userVerification: 'required',
    allowCredentials: approved.map(device => ({
      id: device.credential_id
    }))
  });
}
export async function verifyDeviceAuthentication(
  response, expectedChallenge, device
) {
  if (!isApprovedDevice(device) ||
      !response ||
      typeof expectedChallenge !== 'string' ||
      !expectedChallenge ||
      response.id !== device.credential_id ||
      typeof device.public_key !== 'string' ||
      !device.public_key ||
      !Number.isSafeInteger(device.counter) ||
      device.counter < 0) {
    return null;
  }

  try {
    const result = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: DEVICE_CONFIG.origin,
      expectedRPID: DEVICE_CONFIG.rpID,
      requireUserVerification: true,
      credential: {
        id: device.credential_id,
        publicKey: Buffer.from(device.public_key, 'base64url'),
        counter: device.counter
      }
    });

    if (!result.verified ||
        !result.authenticationInfo.userVerified) {
      return null;
    }

    return result.authenticationInfo;
  } catch {
    return null;
  }
}
export async function saveDeviceChallenge(
  supabase, userId, challenge, purpose, authorization
) {
  if (!['registration', 'authentication'].includes(purpose)) {
    throw new TypeError('Invalid challenge purpose');
  }

  const { data, error } = await supabase
    .from('device_challenges')
    .insert({
      owner_id: userId,
      session_hash: await hashDeviceSession(authorization),
      challenge,
      purpose,
      expires_at: new Date(
        Date.now() + DEVICE_CONFIG.challengeTimeoutMs
      ).toISOString()
    })
    .select('id')
    .single();

  if (error || !data) {
    throw new Error('Challenge storage failed');
  }

  return data.id;
}

export async function consumeDeviceChallenge(
  supabase, userId, challengeId, purpose, authorization
) {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('device_challenges')
    .update({ consumed_at: now })
    .eq('id', challengeId)
    .eq('owner_id', userId)
    .eq('session_hash', await hashDeviceSession(authorization))
    .eq('purpose', purpose)
    .is('consumed_at', null)
    .gt('expires_at', now)
    .select('challenge')
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data.challenge;
}
export async function hashDeviceSession(authorization) {
  if (typeof authorization !== 'string' ||
      !authorization.startsWith('Bearer ')) {
    throw new TypeError('Invalid authorization');
  }

  const { createHash } = await import('node:crypto');

  return createHash('sha256')
    .update(authorization, 'utf8')
    .digest('hex');
}
export async function hashDeviceProof(proof) {
  const { createHash } = await import('node:crypto');

  return createHash('sha256')
    .update(proof, 'utf8')
    .digest('hex');
}

export async function issueDeviceSession(
  supabase, userId, device, authorization
) {
  if (!isApprovedDevice(device) ||
      device.owner_id !== userId) {
    return null;
  }

  const { randomBytes } = await import('node:crypto');

  const proof = randomBytes(32).toString('base64url');
  const expiresAt = new Date(
    Date.now() + 15 * 60 * 1000
  ).toISOString();

  const { error } = await supabase
    .from('device_sessions')
    .insert({
      owner_id: userId,
      device_id: device.id,
      session_hash: await hashDeviceSession(authorization),
      proof_hash: await hashDeviceProof(proof),
      expires_at: expiresAt
    });

  if (error) {
    throw new Error('Device session creation failed');
  }

  return {
    proof,
    expiresAt
  };
}

export async function verifyDeviceSession(
  supabase, userId, authorization, proof
) {
  if (typeof proof !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(proof)) {
    return false;
  }

  const { data, error } = await supabase
    .from('device_sessions')
    .select('device_id')
    .eq('owner_id', userId)
    .eq('session_hash', await hashDeviceSession(authorization))
    .eq('proof_hash', await hashDeviceProof(proof))
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (error || !data) {
    return false;
  }

  const result = await supabase
    .from('device_approvals')
    .select('status, approved_at')
    .eq('id', data.device_id)
    .eq('owner_id', userId)
    .maybeSingle();

  return !result.error && isApprovedDevice(result.data);
}
export async function requireDeviceApproval(
  supabase, identity, req, res
) {
  if (!identity?.userId) {
    res.status(401).json({
      error: 'Login required'
    });

    return false;
  }

  const verified = await verifyDeviceSession(
    supabase,
    identity.userId,
    req.headers.authorization,
    req.headers['x-device-proof']
  );

  if (!verified) {
    res.status(403).json({
      error: 'Device authentication required',
      reasonCode: 'device_not_registered'
    });

    return false;
  }

  return true;
}