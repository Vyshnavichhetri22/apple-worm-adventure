/**
 * @file secretValidation.js
 * @description Fail-closed secret validation for isolated environments.
 * Prevents insecure development fallback secrets or empty values from being used
 * in staging or production tiers where financial integrity and fraud prevention are critical.
 */

import { getEnvironmentTier } from './environmentTier.js';

const INSECURE_PLACEHOLDER_SECRETS = new Set([
  'test_mock_ssv_secret_dev',
  'secret',
  'changeme',
  'default_secret',
  'staging_secret',
  'mock_secret',
  '12345678',
  'password',
  'replace_with_staging_mock_secret',
  'replace_with_staging_mock_secret_at_least_32_chars',
  'replace_with_staging_jwt_secret_at_least_32_chars',
  'replace_with_staging_wallet_secret_at_least_32_characters_long',
  'replace_with_a_secure_staging_jwt_secret_at_least_32_chars',
  'replace_with_a_secure_staging_wallet_secret_at_least_32_characters_long',
]);

/**
 * Checks if a string matches known insecure placeholder conventions.
 * @param {string} value
 * @returns {boolean}
 */
export function isPlaceholderSecret(value) {
  if (!value || typeof value !== 'string') return false;
  const lower = value.trim().toLowerCase();
  return (
    INSECURE_PLACEHOLDER_SECRETS.has(lower) ||
    lower.startsWith('replace_with_') ||
    lower.includes('placeholder') ||
    lower.includes('changeme')
  );
}

/**
 * Validates the strength and security of a staging mock secret.
 * 
 * Rules:
 * 1. Must be a non-empty string.
 * 2. Must meet the minimum length requirement (default: 16 characters).
 * 3. Must not match known development or template placeholder strings.
 * 
 * Note: Never logs, prints, or exposes the actual secret value in returned errors.
 * 
 * @param {string} secret - The secret value to validate.
 * @param {number} [minLength=16] - Minimum required character length.
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateStagingMockSecret(secret, minLength = 16) {
  if (!secret || typeof secret !== 'string') {
    return {
      valid: false,
      error: 'MOCK_PROVIDER_SECRET is required when staging mock ads are enabled.',
    };
  }

  const clean = secret.trim();

  if (clean.length < minLength) {
    return {
      valid: false,
      error: `MOCK_PROVIDER_SECRET must be at least ${minLength} characters long in staging.`,
    };
  }

  if (isPlaceholderSecret(clean)) {
    return {
      valid: false,
      error: 'MOCK_PROVIDER_SECRET cannot use an insecure development placeholder in staging.',
    };
  }

  return { valid: true, error: null };
}

/**
 * Validates a general staging secret (e.g. JWT or Wallet Integrity).
 * Requires minimum 32 characters.
 * 
 * @param {string} secretName - Friendly identifier for error messages.
 * @param {string} secretValue - The secret value.
 * @param {number} [minLength=32] - Minimum required character length.
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateStagingSecret(secretName, secretValue, minLength = 32) {
  if (!secretValue || typeof secretValue !== 'string') {
    return {
      valid: false,
      error: `${secretName} is required in staging.`,
    };
  }

  const clean = secretValue.trim();

  if (clean.length < minLength) {
    return {
      valid: false,
      error: `${secretName} must be at least ${minLength} characters long in staging.`,
    };
  }

  if (isPlaceholderSecret(clean)) {
    return {
      valid: false,
      error: `${secretName} cannot use an insecure placeholder value in staging.`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Centrally validates all required secrets for the staging tier.
 * Returns { valid: true, error: null } if all pass or not in staging tier.
 * 
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateAllStagingSecrets() {
  const tier = getEnvironmentTier();
  if (tier !== 'staging') {
    return { valid: true, error: null };
  }

  // 1. Validate JWT_SECRET
  const jwtCheck = validateStagingSecret('JWT_SECRET', process.env.JWT_SECRET, 32);
  if (!jwtCheck.valid) {
    return jwtCheck;
  }

  // 2. Validate WALLET_INTEGRITY_SECRET
  const walletCheck = validateStagingSecret('WALLET_INTEGRITY_SECRET', process.env.WALLET_INTEGRITY_SECRET, 32);
  if (!walletCheck.valid) {
    return walletCheck;
  }

  // 3. Validate MOCK_PROVIDER_SECRET if mock ads are explicitly enabled
  if (process.env.ENABLE_MOCK_ADS_IN_STAGING === 'true') {
    const mockCheck = validateStagingMockSecret(process.env.MOCK_PROVIDER_SECRET, 16);
    if (!mockCheck.valid) {
      return mockCheck;
    }
  }

  return { valid: true, error: null };
}

export default {
  isPlaceholderSecret,
  validateStagingMockSecret,
  validateStagingSecret,
  validateAllStagingSecrets,
};
