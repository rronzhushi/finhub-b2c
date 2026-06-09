import { UnprocessableEntityException } from '@nestjs/common';
import { ConsentSummary, LifecycleStatus } from '@prisma/client';
import { LifecycleService } from './lifecycle.service';

describe('LifecycleService', () => {
  let svc: LifecycleService;

  beforeEach(() => {
    svc = new LifecycleService();
  });

  // ── assertCanActivate ────────────────────────────────────────────────────

  describe('assertCanActivate', () => {
    it('throws 422 when consentSummary is PARTIAL', () => {
      expect(() =>
        svc.assertCanActivate({
          lifecycleStatus: LifecycleStatus.KYC_APPROVED,
          consentSummary: ConsentSummary.PARTIAL,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('throws 422 when consentSummary is NONE', () => {
      expect(() =>
        svc.assertCanActivate({
          lifecycleStatus: LifecycleStatus.KYC_APPROVED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('throws 422 when lifecycleStatus is not KYC_APPROVED', () => {
      expect(() =>
        svc.assertCanActivate({
          lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION,
          consentSummary: ConsentSummary.ALL_ACCEPTED,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('does not throw when KYC_APPROVED + ALL_ACCEPTED', () => {
      expect(() =>
        svc.assertCanActivate({
          lifecycleStatus: LifecycleStatus.KYC_APPROVED,
          consentSummary: ConsentSummary.ALL_ACCEPTED,
        }),
      ).not.toThrow();
    });
  });

  // ── assertCanAcceptConsent ───────────────────────────────────────────────

  describe('assertCanAcceptConsent', () => {
    it('throws 422 when lifecycleStatus is REGISTERED', () => {
      expect(() =>
        svc.assertCanAcceptConsent({
          lifecycleStatus: LifecycleStatus.REGISTERED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('throws 422 when lifecycleStatus is PENDING_VERIFICATION', () => {
      expect(() =>
        svc.assertCanAcceptConsent({
          lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('throws 422 when lifecycleStatus is ACTIVE', () => {
      expect(() =>
        svc.assertCanAcceptConsent({
          lifecycleStatus: LifecycleStatus.ACTIVE,
          consentSummary: ConsentSummary.ALL_ACCEPTED,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('does not throw when lifecycleStatus is KYC_APPROVED', () => {
      expect(() =>
        svc.assertCanAcceptConsent({
          lifecycleStatus: LifecycleStatus.KYC_APPROVED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).not.toThrow();
    });
  });

  // ── assertCanInitVerification ────────────────────────────────────────────

  describe('assertCanInitVerification', () => {
    it('throws 422 when lifecycleStatus is PENDING_VERIFICATION', () => {
      expect(() =>
        svc.assertCanInitVerification({
          lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('throws 422 when lifecycleStatus is KYC_APPROVED', () => {
      expect(() =>
        svc.assertCanInitVerification({
          lifecycleStatus: LifecycleStatus.KYC_APPROVED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('does not throw when lifecycleStatus is REGISTERED', () => {
      expect(() =>
        svc.assertCanInitVerification({
          lifecycleStatus: LifecycleStatus.REGISTERED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).not.toThrow();
    });
  });

  // ── assertCanApproveVerification ─────────────────────────────────────────

  describe('assertCanApproveVerification', () => {
    it('throws 422 when lifecycleStatus is REGISTERED', () => {
      expect(() =>
        svc.assertCanApproveVerification({
          lifecycleStatus: LifecycleStatus.REGISTERED,
          consentSummary: ConsentSummary.NONE,
        }),
      ).toThrow(UnprocessableEntityException);
    });

    it('does not throw when lifecycleStatus is PENDING_VERIFICATION', () => {
      expect(() =>
        svc.assertCanApproveVerification({
          lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION,
          consentSummary: ConsentSummary.NONE,
        }),
      ).not.toThrow();
    });
  });
});
