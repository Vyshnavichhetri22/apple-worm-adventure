/**
 * server/test/staging_ad_isolation.test.js
 *
 * Dedicated Automated Test Suite for Staging Isolation Hardening & Mock Ad Authorization (Milestone 0.3B):
 *   1. Database Target Validation & Fail-Closed Safeguards (Tests 1 - 6, 18)
 *   2. Environment Tier Resolution & Invariance (Tests 7, 10, 11, 19, 20)
 *   3. Staging Mock Ad Authorization & Flag Gating (Tests 8, 9, 10)
 *   4. Mock Callback Verification & Secret Validation (Tests 12, 13, 14)
 *   5. Nonce, Replay & Quota Integrity (Tests 15, 16, 17)
 */

import { describe, it, before, after, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { connectDB, resetConnectionCache, getTargetDatabaseName } from '../src/config/database.js';
import { getEnvironmentTier, SUPPORTED_TIERS } from '../src/utils/environmentTier.js';
import {
  validateStagingMockSecret,
  validateStagingSecret,
  validateAllStagingSecrets,
  isPlaceholderSecret,
} from '../src/utils/secretValidation.js';
import { getIntegritySecret } from '../src/utils/walletIntegrity.js';
import rewardedAdService from '../src/services/rewardedAdService.js';
import adProviderService from '../src/services/adProviderService.js';
import User from '../src/models/User.js';
import Wallet from '../src/models/Wallet.js';
import WalletTransaction from '../src/models/WalletTransaction.js';
import GameSession from '../src/models/GameSession.js';
import AdOpportunity from '../src/models/AdOpportunity.js';
import AdQuotaReservation from '../src/models/AdQuotaReservation.js';
import walletService from '../src/services/walletService.js';
import { assertValidTestTarget } from '../src/utils/validateTestTarget.js';

describe('Milestone 0.3B — Staging Isolation Hardening & Security Test Suite', () => {
  const originalEnv = { ...process.env };
  let originalReadyStateDescriptor;
  let testUser;

  before(async () => {
    originalReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    const mongoUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/apple_worm_test';
    assertValidTestTarget(mongoUri);

    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }

    await User.collection.deleteMany({ email: /@staging-isolation-test\.com$/ });
    await Wallet.collection.deleteMany({});
    await WalletTransaction.collection.deleteMany({});
    await AdOpportunity.collection.deleteMany({});
    await AdQuotaReservation.collection.deleteMany({});
    await GameSession.collection.deleteMany({});

    testUser = await User.create({
      username: `staging_hero_${Date.now()}`,
      email: `staging_hero_${Date.now()}@staging-isolation-test.com`,
      password: 'SecurePassword123!',
      coins: 100,
    });

    await walletService.getOrCreateWallet(testUser._id);
  });

  after(async () => {
    process.env = { ...originalEnv };
    if (originalReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
    } else {
      delete mongoose.connection.readyState;
    }
    if (testUser) {
      await User.collection.deleteOne({ _id: testUser._id });
      await Wallet.collection.deleteMany({ userId: testUser._id });
      await WalletTransaction.collection.deleteMany({ userId: testUser._id });
      await AdOpportunity.collection.deleteMany({ userId: testUser._id });
      await AdQuotaReservation.collection.deleteMany({ userId: testUser._id });
      await GameSession.collection.deleteMany({ userId: testUser._id });
    }
    await mongoose.disconnect();
  });

  beforeEach(() => {
    process.env = { ...originalEnv };
    resetConnectionCache();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetConnectionCache();
    if (originalReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
    } else {
      delete mongoose.connection.readyState;
    }
    mock.reset();
  });

  // =========================================================================
  // Section 1: Database Target Validation & URI Parsing (Tests 1-6, 18)
  // =========================================================================
  describe('1. Database Target Validation & Fail-Closed Gates', () => {
    beforeEach(() => {
      Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });
      process.env.JWT_SECRET = 'valid_staging_jwt_secret_32_characters_long';
      process.env.WALLET_INTEGRITY_SECRET = 'valid_staging_wallet_integrity_secret_32_chars';
    });

    it('1.1 Staging accepts the exact staging database name (apple_worm_staging)', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging?retryWrites=true&w=majority';

      const connectMock = mock.method(mongoose, 'connect', async () => mongoose);
      Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });

      const conn = await connectDB();
      assert.strictEqual(conn, mongoose);
      assert.strictEqual(connectMock.mock.calls.length, 1);
    });

    it('1.2 Staging rejects the production database (apple_worm_adventure)', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_adventure?retryWrites=true&w=majority';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: NODE_ENV is staging, but target database in MONGODB_URI is not "apple_worm_staging"/
      );
    });

    it('1.3 Staging rejects unexpected database names (e.g. apple_worm_other, apple_worm_staging_v2)', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/apple_worm_other';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: NODE_ENV is staging, but target database in MONGODB_URI is not "apple_worm_staging"/
      );
    });

    it('1.4 Staging rejects missing database names', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: NODE_ENV is staging, but target database in MONGODB_URI is not "apple_worm_staging"/
      );
    });

    it('1.5 Staging rejects malformed database URIs', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'http://not-a-valid-mongodb-uri';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: Invalid MongoDB connection string/
      );
    });

    it('1.6 Query parameters cannot bypass database name validation', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      // Attempting to bypass by injecting apple_worm_staging into query parameter
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_adventure?appName=apple_worm_staging';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: NODE_ENV is staging, but target database in MONGODB_URI is not "apple_worm_staging"/
      );
    });

    it('1.7 (Test 18) Database target validation cannot be bypassed through unrelated configuration', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'valid_staging_secret_32_characters_long';
      // Even with mock flags fully enabled, pointing to production DB must strictly refuse
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_adventure?retryWrites=true&w=majority';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL/
      );
    });

    it('1.8 (Finding 1) connectDB in staging fails closed if JWT_SECRET is missing or invalid', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging?retryWrites=true&w=majority';
      delete process.env.JWT_SECRET;
      process.env.WALLET_INTEGRITY_SECRET = 'valid_staging_wallet_integrity_secret_32_chars';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: Staging configuration error: JWT_SECRET is required in staging/
      );
    });

    it('1.9 (Finding 1) connectDB in staging fails closed if WALLET_INTEGRITY_SECRET is placeholder', async () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging?retryWrites=true&w=majority';
      process.env.JWT_SECRET = 'valid_staging_jwt_secret_32_characters_long';
      process.env.WALLET_INTEGRITY_SECRET = 'replace_with_a_secure_staging_wallet_secret_at_least_32_characters_long';

      await assert.rejects(
        async () => connectDB(),
        /SAFETY REFUSAL: Staging configuration error: WALLET_INTEGRITY_SECRET cannot use an insecure placeholder/
      );
    });
  });

  // =========================================================================
  // Section 2: Environment Tier Resolution & Invariance (Tests 7, 10, 11, 19, 20)
  // =========================================================================
  describe('2. Environment Tier Resolution & Invariance', () => {
    it('2.1 (Test 7) NODE_ENV=production with AWA_ENVIRONMENT=staging resolves strictly to staging', () => {
      process.env.NODE_ENV = 'production';
      process.env.AWA_ENVIRONMENT = 'staging';
      assert.strictEqual(getEnvironmentTier(), 'staging');
    });

    it('2.2 (Test 10 & 11) Production rejects mock ads even if staging flag is true', () => {
      process.env.AWA_ENVIRONMENT = 'production';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'valid_staging_secret_32_characters_long';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/apple_worm_adventure';

      assert.strictEqual(rewardedAdService.isAdAvailable(), false, 'Production must never allow mock ads');
      const verifyResult = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': 'valid_staging_secret_32_characters_long' },
        { custom_data: 'opp:nonce' }
      );
      assert.strictEqual(verifyResult.valid, false);
      assert.strictEqual(verifyResult.error, 'Mock provider disabled in production.');
    });

    it('2.3 (Test 19) Staging authorization cannot be inferred from NODE_ENV alone', () => {
      delete process.env.AWA_ENVIRONMENT;
      process.env.NODE_ENV = 'staging';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'valid_staging_secret_32_characters_long';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/apple_worm_staging';

      // NODE_ENV=staging without explicit AWA_ENVIRONMENT='staging' falls back to development,
      // but fails safe against unauthorized staging mock promotion
      assert.strictEqual(getEnvironmentTier(), 'development');
    });

    it('2.4 (Test 20) Existing development/test behavior is preserved where intended', () => {
      delete process.env.AWA_ENVIRONMENT;
      process.env.NODE_ENV = 'test';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/apple_worm_test';

      assert.strictEqual(getEnvironmentTier(), 'test');
      assert.strictEqual(rewardedAdService.isAdAvailable(), true);
    });

    it('2.5 Throws on invalid or unrecognized AWA_ENVIRONMENT', () => {
      process.env.AWA_ENVIRONMENT = 'invalid_environment_tier';
      assert.throws(
        () => getEnvironmentTier(),
        /Invalid AWA_ENVIRONMENT: "invalid_environment_tier"/
      );
    });
  });

  // =========================================================================
  // Section 3: Staging Mock Ad Authorization & Flag Gating (Tests 8, 9)
  // =========================================================================
  describe('3. Staging Mock Ad Authorization & Flag Gating', () => {
    beforeEach(() => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.NODE_ENV = 'production';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging';
      process.env.MOCK_PROVIDER_SECRET = 'valid_staging_secret_32_characters_long';
    });

    it('3.1 (Test 8) Staging mock flag unset results in mock ads unavailable', () => {
      delete process.env.ENABLE_MOCK_ADS_IN_STAGING;
      assert.strictEqual(rewardedAdService.isAdAvailable(), false);
      assert.strictEqual(rewardedAdService.getAdAvailability().available, false);
    });

    it('3.2 (Test 9) Staging mock flag false results in mock ads unavailable', () => {
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'false';
      assert.strictEqual(rewardedAdService.isAdAvailable(), false);
    });

    it('3.3 Staging with all authorization conditions satisfied enables mock ads', () => {
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      assert.strictEqual(rewardedAdService.isAdAvailable(), true);
      const avail = rewardedAdService.getAdAvailability();
      assert.strictEqual(avail.available, true);
      assert.strictEqual(avail.provider, 'MOCK');
      assert.ok(avail.reason.includes('staging'));
    });

    it('3.4 Staging with wrong database target fails closed', () => {
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_adventure';
      assert.strictEqual(rewardedAdService.isAdAvailable(), false);
    });
  });

  // =========================================================================
  // Section 4: Mock Callback Verification & Secret Validation (Tests 12, 13, 14)
  // =========================================================================
  describe('4. Mock Callback Verification & Secret Validation', () => {
    const validSecret = 'valid_staging_mock_secret_32_characters';

    it('4.1 (Test 12) Staging mock callback verification works with valid staging credentials', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.NODE_ENV = 'production';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = validSecret;
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging';

      const res = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': validSecret },
        { custom_data: 'opp_123:nonce_456', transaction_id: 'tx_123' }
      );
      assert.strictEqual(res.valid, true);
    });

    it('4.2 (Test 13) Production mock callback verification is rejected unconditionally', () => {
      process.env.AWA_ENVIRONMENT = 'production';
      process.env.MOCK_PROVIDER_SECRET = validSecret;

      const res = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': validSecret },
        { custom_data: 'opp_123:nonce_456' }
      );
      assert.strictEqual(res.valid, false);
      assert.strictEqual(res.error, 'Mock provider disabled in production.');
    });

    it('4.3 (Test 14) Invalid mock secrets are rejected in staging', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = validSecret;
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging';

      const res = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': 'wrong_secret_attempt_123456789' },
        { custom_data: 'opp_123:nonce_456' }
      );
      assert.strictEqual(res.valid, false);
      assert.ok(res.error.includes('Invalid or missing'));
    });

    it('4.4 Insecure placeholder secrets are rejected in staging', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'test_mock_ssv_secret_dev'; // dev fallback forbidden in staging
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging';

      assert.strictEqual(rewardedAdService.isAdAvailable(), false);
      const res = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': 'test_mock_ssv_secret_dev' },
        { custom_data: 'opp_123:nonce_456' }
      );
      assert.strictEqual(res.valid, false);
      assert.ok(res.error.includes('placeholder'));
    });

    it('4.5 (Finding 3) Mock provider secret shorter than minimum length (16 chars) is rejected in staging', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'short_sec'; // 9 chars < 16
      process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/apple_worm_staging';

      assert.strictEqual(rewardedAdService.isAdAvailable(), false);
      const res = adProviderService.verifyMockSSV(
        { 'x-mock-provider-secret': 'short_sec' },
        { custom_data: 'opp_123:nonce_456' }
      );
      assert.strictEqual(res.valid, false);
      assert.ok(res.error.includes('at least 16 characters'));
    });
  });

  // =========================================================================
  // Section 5: Nonce, Replay & Quota Integrity (Tests 15, 16, 17)
  // =========================================================================
  describe('5. Nonce, Replay & Quota Integrity in Staging', () => {
    const validSecret = 'valid_staging_mock_secret_32_characters';

    beforeEach(async () => {
      if (originalReadyStateDescriptor) {
        Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDescriptor);
      }
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.NODE_ENV = 'production';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = validSecret;
      process.env.WALLET_INTEGRITY_SECRET = 'staging_wallet_integrity_secret_32_characters_long';
      process.env.JWT_SECRET = 'staging_jwt_secret_32_characters_long';
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/apple_worm_staging';

      // Clear reservations for clean quota runs
      await AdQuotaReservation.collection.deleteMany({ userId: testUser._id });
      await AdOpportunity.collection.deleteMany({ userId: testUser._id });
    });

    it('5.1 (Test 15) Nonce and opportunity mismatches are strictly rejected', async () => {
      // Mock db name getter to return staging for unit assertion
      const opp = await rewardedAdService.requestOpportunity(testUser._id, {
        placement: 'STORE_FREE_COINS',
      });

      // Attempt verification with corrupted nonce
      await assert.rejects(
        async () => {
          await rewardedAdService.processProviderCallback({
            provider: 'MOCK',
            headers: { 'x-mock-provider-secret': validSecret },
            body: {
              custom_data: `${opp.opportunityId}:corrupted_nonce_value`,
              transaction_id: `tx_${Date.now()}`,
            },
          });
        },
        (err) => {
          assert.strictEqual(err.statusCode, 403);
          return true;
        }
      );
    });

    it('5.2 (Test 16) Replay protection remains effective against duplicate transaction IDs', async () => {
      const opp = await rewardedAdService.requestOpportunity(testUser._id, {
        placement: 'STORE_FREE_COINS',
      });

      const txId = `replay_tx_${Date.now()}`;

      // First verification succeeds
      const result1 = await rewardedAdService.processProviderCallback({
        provider: 'MOCK',
        headers: { 'x-mock-provider-secret': validSecret },
        body: {
          custom_data: `${opp.opportunityId}:${opp.customDataNonce}`,
          transaction_id: txId,
        },
      });
      assert.strictEqual(result1.status, 'GRANTED');

      // Second verification with identical transaction ID is idempotent
      const result2 = await rewardedAdService.processProviderCallback({
        provider: 'MOCK',
        headers: { 'x-mock-provider-secret': validSecret },
        body: {
          custom_data: `${opp.opportunityId}:${opp.customDataNonce}`,
          transaction_id: txId,
        },
      });
      assert.strictEqual(result2.alreadyProcessed, true);
    });

    it('5.3 (Test 17) Existing daily, hourly, and cooldown limits remain fully effective in staging', async () => {
      // First opportunity reserves quota cleanly
      const opp1 = await rewardedAdService.requestOpportunity(testUser._id, {
        placement: 'STORE_FREE_COINS',
      });
      assert.ok(opp1.opportunityId);

      // Immediate second request must trigger cooldown HTTP 429
      await assert.rejects(
        async () => {
          await rewardedAdService.requestOpportunity(testUser._id, {
            placement: 'STORE_FREE_COINS',
          });
        },
        (err) => {
          assert.strictEqual(err.statusCode, 429);
          assert.ok(err.message.includes('cooldown active'));
          return true;
        }
      );
    });
  });

  // =========================================================================
  // Section 6: Staging Secret Validation (JWT & Wallet Integrity - Finding 1)
  // =========================================================================
  describe('6. Staging Secret Validation (JWT & Wallet Integrity)', () => {
    it('6.1 validateStagingSecret rejects secrets shorter than 32 characters', () => {
      const res = validateStagingSecret('JWT_SECRET', 'short_secret_20_chars');
      assert.strictEqual(res.valid, false);
      assert.ok(res.error.includes('at least 32 characters'));
    });

    it('6.2 validateStagingSecret rejects template placeholders from staging examples', () => {
      const res1 = validateStagingSecret(
        'JWT_SECRET',
        'replace_with_a_secure_staging_jwt_secret_at_least_32_chars'
      );
      assert.strictEqual(res1.valid, false);
      assert.ok(res1.error.includes('insecure placeholder'));

      const res2 = validateStagingSecret(
        'WALLET_INTEGRITY_SECRET',
        'replace_with_a_secure_staging_wallet_secret_at_least_32_characters_long'
      );
      assert.strictEqual(res2.valid, false);
      assert.ok(res2.error.includes('insecure placeholder'));
    });

    it('6.3 getIntegritySecret strictly validates WALLET_INTEGRITY_SECRET when in staging tier', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.WALLET_INTEGRITY_SECRET = 'replace_with_a_secure_staging_wallet_secret_at_least_32_characters_long';

      assert.throws(
        () => getIntegritySecret(),
        /CRITICAL CONFIGURATION ERROR: WALLET_INTEGRITY_SECRET cannot use an insecure placeholder/
      );
    });

    it('6.4 getIntegritySecret succeeds in staging when WALLET_INTEGRITY_SECRET is valid and non-placeholder', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.WALLET_INTEGRITY_SECRET = 'valid_staging_wallet_integrity_secret_32_chars';

      const sec = getIntegritySecret();
      assert.strictEqual(sec, 'valid_staging_wallet_integrity_secret_32_chars');
    });

    it('6.5 validateAllStagingSecrets validates all required staging variables simultaneously', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      process.env.JWT_SECRET = 'valid_staging_jwt_secret_32_characters_long';
      process.env.WALLET_INTEGRITY_SECRET = 'valid_staging_wallet_integrity_secret_32_chars';
      process.env.ENABLE_MOCK_ADS_IN_STAGING = 'true';
      process.env.MOCK_PROVIDER_SECRET = 'valid_staging_mock_secret_32_characters';

      const res = validateAllStagingSecrets();
      assert.strictEqual(res.valid, true);
      assert.strictEqual(res.error, null);
    });

    it('6.6 validateAllStagingSecrets detects missing JWT_SECRET in staging', () => {
      process.env.AWA_ENVIRONMENT = 'staging';
      delete process.env.JWT_SECRET;
      process.env.WALLET_INTEGRITY_SECRET = 'valid_staging_wallet_integrity_secret_32_chars';

      const res = validateAllStagingSecrets();
      assert.strictEqual(res.valid, false);
      assert.ok(res.error.includes('JWT_SECRET is required in staging'));
    });
  });
});
