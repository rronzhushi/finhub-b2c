import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  ConsentSummary,
  ConsentType,
  DocumentType,
  KycStatus,
  LifecycleStatus,
  VerificationStatus,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { LifecycleService } from '../lifecycle/lifecycle.service';
import { PrismaService } from '../prisma/prisma.service';
import { AcceptConsentDto } from './dto/accept-consent.dto';
import { ApprovalDecision, ApproveVerificationDto } from './dto/approve-verification.dto';

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: LifecycleService,
  ) {}

  getCategorization(tenantId: string) {
    return {
      tenantId,
      tenantName: 'FinHub Mock',
      complianceLevel: 'STANDARD',
      categories: {},
      features: {},
    };
  }

  async initVerification(customerId: string) {
    const customer = await this.findCustomerOrThrow(customerId);
    this.lifecycle.assertCanInitVerification(customer);

    const verificationId = randomUUID();
    const verification = await this.prisma.verification.create({
      data: {
        verificationId,
        customerId,
        type: 'IDENTITY_VERIFICATION',
        verificationType: 'KYC',
        status: VerificationStatus.PENDING,
      },
    });
    return verification;
  }

  async uploadDocument(
    verificationId: string,
    data: { documentType: string; file: Express.Multer.File },
  ) {
    const verification = await this.prisma.verification.findUnique({
      where: { verificationId },
      include: { customer: true },
    });
    if (!verification) {
      throw new NotFoundException(`Verification ${verificationId} not found`);
    }

    const documentType = this.normalizeDocumentType(data.documentType);

    const doc = await this.prisma.document.create({
      data: {
        id: randomUUID(),
        verificationId,
        documentType,
        fileName: data.file.originalname,
        filePath: `/uploads/${data.file.filename}`,
      },
    });

    // First document upload transitions REGISTERED → PENDING_VERIFICATION
    if (verification.customer.lifecycleStatus === LifecycleStatus.REGISTERED) {
      await this.prisma.customer.update({
        where: { customerId: verification.customerId },
        data: { lifecycleStatus: LifecycleStatus.PENDING_VERIFICATION, kycStatus: KycStatus.PENDING },
      });
    }

    return {
      documentId: doc.id,
      customerId: verification.customerId,
      documentType: doc.documentType,
      fileName: doc.fileName,
      filePath: doc.filePath,
      status: 'UPLOADED',
      uploadedAt: doc.uploadedAt.toISOString(),
      message: 'Document uploaded successfully',
    };
  }

  async acceptConsent(customerId: string, consentTypeRaw: string, dto: AcceptConsentDto) {
    const customer = await this.findCustomerOrThrow(customerId);
    this.lifecycle.assertCanAcceptConsent(customer);

    const type = this.normalizeConsentType(consentTypeRaw);

    const consent = await this.prisma.consent.upsert({
      where: { customerId_type: { customerId, type } },
      update: { accepted: dto.accepted, version: dto.version ?? '1.0', acceptedAt: new Date() },
      create: {
        customerId,
        type,
        accepted: dto.accepted,
        version: dto.version ?? '1.0',
        acceptedAt: new Date(),
      },
    });

    const acceptedCount = await this.prisma.consent.count({
      where: { customerId, accepted: true },
    });
    const consentSummary =
      acceptedCount === 0
        ? ConsentSummary.NONE
        : acceptedCount < 3
          ? ConsentSummary.PARTIAL
          : ConsentSummary.ALL_ACCEPTED;

    await this.prisma.customer.update({
      where: { customerId },
      data: { consentSummary },
    });

    return {
      id: consent.id,
      customerId,
      consentType: consent.type,
      accepted: consent.accepted,
      version: consent.version ?? '1.0',
      acceptedAt: consent.acceptedAt?.toISOString() ?? new Date().toISOString(),
      status: 'APPROVED',
    };
  }

  async activateCustomer(customerId: string) {
    const customer = await this.findCustomerOrThrow(customerId);
    this.lifecycle.assertCanActivate(customer);

    // Guard: wallet must not already exist
    const existing = await this.prisma.wallet.findUnique({ where: { customerId } });
    if (existing) {
      throw new UnprocessableEntityException('Customer already has a wallet');
    }

    const walletId = `w-${customerId.slice(0, 8)}`;
    const accountId = `acc-${customerId.slice(0, 8)}`;
    const iban = `LT12${Date.now().toString().slice(-16).padStart(16, '0')}`;

    const [wallet] = await this.prisma.$transaction([
      this.prisma.wallet.create({
        data: {
          walletId,
          accountId,
          customerId,
          iban,
          currency: 'EUR',
          balanceMinor: 0,
          scale: 2,
          status: 'ACTIVE',
        },
      }),
      this.prisma.customer.update({
        where: { customerId },
        data: {
          lifecycleStatus: LifecycleStatus.ACTIVE,
          kycStatus: KycStatus.APPROVED,
        },
      }),
    ]);

    return {
      wallet: {
        walletId: wallet.walletId,
        id: wallet.walletId,
        currency: wallet.currency,
        balance: (wallet.balanceMinor / Math.pow(10, wallet.scale)).toFixed(wallet.scale),
        status: wallet.status,
      },
      iban: wallet.iban,
      activation: {
        message: 'Customer activated successfully',
        status: 'ACTIVE',
        activatedAt: new Date().toISOString(),
        warnings: [],
      },
    };
  }

  async approveVerification(verificationId: string, dto: ApproveVerificationDto) {
    const verification = await this.prisma.verification.findUnique({
      where: { verificationId },
      include: { customer: true },
    });
    if (!verification) {
      throw new NotFoundException(`Verification ${verificationId} not found`);
    }

    this.lifecycle.assertCanApproveVerification(verification.customer);

    const newVerifStatus =
      dto.status === ApprovalDecision.APPROVED
        ? VerificationStatus.APPROVED
        : VerificationStatus.REJECTED;

    const newLifecycle =
      dto.status === ApprovalDecision.APPROVED
        ? LifecycleStatus.KYC_APPROVED
        : LifecycleStatus.KYC_REJECTED;

    const newKyc =
      dto.status === ApprovalDecision.APPROVED ? KycStatus.APPROVED : KycStatus.REJECTED;

    const [updated] = await this.prisma.$transaction([
      this.prisma.verification.update({
        where: { verificationId },
        data: {
          status: newVerifStatus,
          reviewedBy: dto.userId,
          reviewNote: dto.comment,
          reviewedAt: new Date(),
        },
      }),
      this.prisma.customer.update({
        where: { customerId: verification.customerId },
        data: { lifecycleStatus: newLifecycle, kycStatus: newKyc },
      }),
    ]);

    return {
      verificationId: updated.verificationId,
      id: updated.verificationId,
      status: updated.status,
      customerId: updated.customerId,
      verificationType: updated.verificationType,
      type: updated.type,
      tenantId: 'finhub',
      startedAt: updated.submittedAt.toISOString(),
      approvedAt: updated.reviewedAt?.toISOString() ?? null,
      approvedBy: updated.reviewedBy ?? null,
      initiatedBy: updated.customerId,
      requiredDocuments: [],
      submittedDocuments: [],
      message: `Verification ${dto.status.toLowerCase()} successfully`,
    };
  }

  private async findCustomerOrThrow(customerId: string) {
    const customer = await this.prisma.customer.findUnique({ where: { customerId } });
    if (!customer) throw new NotFoundException(`Customer ${customerId} not found`);
    return customer;
  }

  private normalizeConsentType(raw: string): ConsentType {
    const s = raw.toUpperCase().replace(/-/g, '_');
    const map: Record<string, ConsentType> = {
      TERMS: ConsentType.TERMS_AND_CONDITIONS,
      TERMS_AND_CONDITIONS: ConsentType.TERMS_AND_CONDITIONS,
      PRIVACY: ConsentType.PRIVACY_POLICY,
      PRIVACY_POLICY: ConsentType.PRIVACY_POLICY,
      DATA: ConsentType.DATA_PROCESSING,
      DATA_PROCESSING: ConsentType.DATA_PROCESSING,
      DATAPROCESSING: ConsentType.DATA_PROCESSING,
    };
    const result = map[s];
    if (!result) {
      throw new UnprocessableEntityException(`Unknown consent type: ${raw}`);
    }
    return result;
  }

  private normalizeDocumentType(raw: string): DocumentType {
    const s = raw.toUpperCase().replace(/-/g, '_');
    const map: Record<string, DocumentType> = {
      PASSPORT: DocumentType.PASSPORT,
      DT_PASSPORT: DocumentType.PASSPORT,
      ID_CARD: DocumentType.ID_CARD,
      GOVERNMENT_ID: DocumentType.ID_CARD,
      DRIVER_LICENSE: DocumentType.DRIVERS_LICENSE,
      DRIVERS_LICENSE: DocumentType.DRIVERS_LICENSE,
      PROOF_OF_ADDRESS: DocumentType.PROOF_OF_ADDRESS,
      PROOF_OF_REGISTERED_ADDRESS: DocumentType.PROOF_OF_ADDRESS,
      DT_PROOF_OF_ADDRESS: DocumentType.PROOF_OF_ADDRESS,
    };
    const result = map[s];
    if (!result) {
      throw new UnprocessableEntityException(`Unknown document type: ${raw}`);
    }
    return result;
  }
}
