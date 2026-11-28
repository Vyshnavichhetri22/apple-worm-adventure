/**
 * @file environmentTier.js
 * @description Centralized, fail-closed application environment tier resolution.
 * Decouples the application deployment tier (AWA_ENVIRONMENT) from Node.js runtime build optimizations (NODE_ENV).
 *
 * Supported tiers:
 *   - 'development': Local workstation development.
 *   - 'test': Local automated testing and CI runners.
 *   - 'staging': Isolated pre-production cloud verification.
 *   - 'production': Live player-facing production deployment.
 */

export const SUPPORTED_TIERS = Object.freeze(['development', 'test', 'staging', 'production']);

/**
 * Resolves the authoritative application environment tier.
 * 
 * Rules:
 * 1. If AWA_ENVIRONMENT is defined, it MUST be one of SUPPORTED_TIERS (case-insensitive).
 *    Any invalid or unrecognized value strictly throws to prevent ambiguous runtime states.
 * 2. If AWA_ENVIRONMENT is not set:
 *    - Falls back to 'test' if NODE_ENV === 'test'.
 *    - Falls back to 'production' if NODE_ENV === 'production'.
 *    - Defaults to 'development'.
 * 3. STAGING IS NEVER INFERRED FROM NODE_ENV. Staging authorization strictly requires
 *    an explicit AWA_ENVIRONMENT='staging' declaration.
 *
 * @returns {'development' | 'test' | 'staging' | 'production'}
 */
export function getEnvironmentTier() {
  const explicit = process.env.AWA_ENVIRONMENT ? process.env.AWA_ENVIRONMENT.trim().toLowerCase() : null;

  if (explicit) {
    if (!SUPPORTED_TIERS.includes(explicit)) {
      throw new Error(
        `Invalid AWA_ENVIRONMENT: "${explicit}". Supported tiers are: ${SUPPORTED_TIERS.join(', ')}`
      );
    }
    return explicit;
  }

  // Fallback resolution when AWA_ENVIRONMENT is absent:
  if (process.env.NODE_ENV === 'test') {
    return 'test';
  }
  if (process.env.NODE_ENV === 'production') {
    return 'production';
  }

  return 'development';
}

/**
 * Check if the active tier is explicitly staging.
 * @returns {boolean}
 */
export function isStagingTier() {
  return getEnvironmentTier() === 'staging';
}

/**
 * Check if the active tier is production.
 * @returns {boolean}
 */
export function isProductionTier() {
  return getEnvironmentTier() === 'production';
}

/**
 * Check if the active tier is local development or test runner.
 * @returns {boolean}
 */
export function isDevelopmentOrTestTier() {
  const tier = getEnvironmentTier();
  return tier === 'development' || tier === 'test';
}

export default {
  SUPPORTED_TIERS,
  getEnvironmentTier,
  isStagingTier,
  isProductionTier,
  isDevelopmentOrTestTier,
};
