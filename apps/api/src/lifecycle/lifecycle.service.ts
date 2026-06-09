import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ConsentSummary, LifecycleStatus } from '@prisma/client';

type CustomerSnapshot = {
  lifecycleStatus: LifecycleStatus;
  consentSummary: ConsentSummary;
};

@Injectable()
export class LifecycleService {
  assertCanInitVerification(customer: CustomerSnapshot): void {
    if (customer.lifecycleStatus !== LifecycleStatus.REGISTERED) {
      throw new UnprocessableEntityException(
        `Cannot initiate verification from status ${customer.lifecycleStatus}. Expected REGISTERED.`,
      );
    }
  }

  assertCanAcceptConsent(customer: CustomerSnapshot): void {
    if (customer.lifecycleStatus !== LifecycleStatus.KYC_APPROVED) {
      throw new UnprocessableEntityException(
        `Cannot accept consent from status ${customer.lifecycleStatus}. Expected KYC_APPROVED.`,
      );
    }
  }

  assertCanActivate(customer: CustomerSnapshot): void {
    if (customer.lifecycleStatus !== LifecycleStatus.KYC_APPROVED) {
      throw new UnprocessableEntityException(
        `Cannot activate from status ${customer.lifecycleStatus}. Expected KYC_APPROVED.`,
      );
    }
    if (customer.consentSummary !== ConsentSummary.ALL_ACCEPTED) {
      throw new UnprocessableEntityException(
        `Cannot activate: not all consents accepted (current: ${customer.consentSummary}).`,
      );
    }
  }

  assertCanApproveVerification(customer: CustomerSnapshot): void {
    if (customer.lifecycleStatus !== LifecycleStatus.PENDING_VERIFICATION) {
      throw new UnprocessableEntityException(
        `Cannot approve verification from status ${customer.lifecycleStatus}. Expected PENDING_VERIFICATION.`,
      );
    }
  }
}
