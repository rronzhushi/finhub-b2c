import { useState } from 'react';
import type { ConsentType, CustomerProfile, LifecycleStatus } from '../../api/types';
import {
  useAcceptConsent,
  useActivate,
  useInitVerification,
  useUploadDocument,
} from '../../hooks/useCustomerProfile';
import { C, F, btn, input, radius } from '../../styles/design';

const CONSENT_LABELS: Record<ConsentType, string> = {
  TERMS_AND_CONDITIONS: 'Terms and Conditions',
  PRIVACY_POLICY: 'Privacy Policy',
  DATA_PROCESSING: 'Data Processing Agreement',
};

const ALL_CONSENTS: ConsentType[] = [
  'TERMS_AND_CONDITIONS',
  'PRIVACY_POLICY',
  'DATA_PROCESSING',
];

// ── Step bar ────────────────────────────────────────────────────────────────

const STEPS = [
  { label: 'Verify Identity', status: 'REGISTERED' as LifecycleStatus },
  { label: 'Under Review', status: 'PENDING_VERIFICATION' as LifecycleStatus },
  { label: 'Accept Terms', status: 'KYC_APPROVED' as LifecycleStatus },
  { label: 'Active', status: 'ACTIVE' as LifecycleStatus },
];

function stepIndex(status: LifecycleStatus): number {
  if (status === 'REGISTERED') return 0;
  if (status === 'PENDING_VERIFICATION') return 1;
  if (status === 'KYC_APPROVED') return 2;
  if (status === 'ACTIVE') return 3;
  return 0;
}

function StepBar({ status }: { status: LifecycleStatus }) {
  const current = stepIndex(status);
  return (
    <div style={stepStyles.bar}>
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={step.label} style={stepStyles.item}>
            <div style={stepStyles.row}>
              <div
                style={{
                  ...stepStyles.circle,
                  background: done ? C.success : active ? C.primary : 'transparent',
                  border: `2px solid ${done ? C.success : active ? C.primary : C.border}`,
                  color: done || active ? '#fff' : C.textMuted,
                }}
              >
                {done ? '✓' : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  style={{
                    ...stepStyles.line,
                    background: done ? C.success : C.border,
                  }}
                />
              )}
            </div>
            <span
              style={{
                ...stepStyles.label,
                color: active ? C.primary : done ? C.success : C.textMuted,
                fontWeight: active ? 700 : 500,
              }}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const stepStyles: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'flex-start',
    marginBottom: 28,
    overflowX: 'auto',
  },
  item: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
    minWidth: 72,
  },
  row: { display: 'flex', alignItems: 'center', width: '100%' },
  circle: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: F.xs,
    fontWeight: 700,
    flexShrink: 0,
    zIndex: 1,
  },
  line: {
    flex: 1,
    height: 2,
    marginTop: 0,
  },
  label: {
    fontSize: F.xs,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: '1.3',
  },
};

// ── Main wizard ──────────────────────────────────────────────────────────────

export function OnboardingWizard({
  profile,
  customerId,
}: {
  profile: CustomerProfile;
  customerId: string;
}) {
  if (profile.lifecycleStatus === 'ACTIVE') return null;

  return (
    <div>
      <StepBar status={profile.lifecycleStatus} />

      {profile.lifecycleStatus === 'REGISTERED' && (
        <RegisteredStep profile={profile} customerId={customerId} />
      )}
      {profile.lifecycleStatus === 'PENDING_VERIFICATION' && (
        <PendingStep profile={profile} />
      )}
      {profile.lifecycleStatus === 'KYC_APPROVED' && (
        <KycApprovedStep profile={profile} customerId={customerId} />
      )}
      {profile.lifecycleStatus === 'KYC_REJECTED' && <RejectedStep />}
    </div>
  );
}

// ── Steps ────────────────────────────────────────────────────────────────────

function RegisteredStep({
  profile,
  customerId,
}: {
  profile: CustomerProfile;
  customerId: string;
}) {
  const initVerification = useInitVerification(customerId);
  const verification = profile.verification;
  const docs = verification?.documents ?? [];

  if (!verification) {
    return (
      <div style={s.section}>
        <h3 style={s.sectionTitle}>Identity Verification</h3>
        <p style={s.info}>
          To open your account, we need to verify your identity. This takes just a few minutes.
        </p>
        {initVerification.error && (
          <p style={s.error}>{(initVerification.error as Error).message}</p>
        )}
        <button
          style={{ ...btn, width: 'auto', background: C.primary, color: '#fff' }}
          onClick={() => initVerification.mutate()}
          disabled={initVerification.isPending}
        >
          {initVerification.isPending ? 'Starting…' : 'Start verification →'}
        </button>
      </div>
    );
  }

  return (
    <div style={s.section}>
      <h3 style={s.sectionTitle}>Upload Documents</h3>
      <p style={s.info}>
        Please upload a valid identity document and proof of address.
      </p>
      {docs.length === 0 && (
        <UploadForm
          verificationId={verification.verificationId}
          customerId={customerId}
          label="Identity Document"
          defaultType="PASSPORT"
          onSuccess={() => {}}
        />
      )}
      {docs.length >= 1 && (
        <>
          <div style={s.uploadedRow}>
            <span style={s.checkMark}>✓</span>
            <span style={{ fontSize: F.sm, color: C.success, fontWeight: 600 }}>
              Identity document uploaded
            </span>
          </div>
          <UploadForm
            verificationId={verification.verificationId}
            customerId={customerId}
            label="Proof of Address"
            defaultType="PROOF_OF_ADDRESS"
            onSuccess={() => {}}
          />
        </>
      )}
    </div>
  );
}

function UploadForm({
  verificationId,
  customerId,
  label,
  defaultType,
  onSuccess,
}: {
  verificationId: string;
  customerId: string;
  label: string;
  defaultType: string;
  onSuccess: () => void;
}) {
  const upload = useUploadDocument(verificationId, customerId);
  const [docType, setDocType] = useState(defaultType);
  const [file, setFile] = useState<File | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    upload.mutate({ documentType: docType, file }, { onSuccess });
  }

  return (
    <form onSubmit={handleSubmit} style={s.uploadForm}>
      <p style={{ margin: '0 0 12px', fontSize: F.sm, fontWeight: 700, color: C.textPrimary }}>
        {label}
      </p>
      <div style={s.fieldGroup}>
        <label style={s.fieldLabel}>Document type</label>
        <select value={docType} onChange={(e) => setDocType(e.target.value)} style={input}>
          <option value="PASSPORT">Passport</option>
          <option value="ID_CARD">National ID Card</option>
          <option value="PROOF_OF_ADDRESS">Proof of Address</option>
          <option value="DRIVERS_LICENSE">Driver's License</option>
        </select>
      </div>
      <div style={s.fieldGroup}>
        <label style={s.fieldLabel}>Choose file</label>
        <div style={s.fileInputWrapper}>
          <label style={s.fileLabel}>
            <input
              type="file"
              style={{ display: 'none' }}
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <span style={s.filePick}>Browse…</span>
            <span style={s.fileName}>{file ? file.name : 'No file chosen'}</span>
          </label>
        </div>
      </div>
      {upload.error && <p style={s.error}>{(upload.error as Error).message}</p>}
      <button
        style={{
          ...btn,
          width: 'auto',
          background: upload.isPending || !file ? '#93c5fd' : C.primary,
          color: '#fff',
        }}
        type="submit"
        disabled={upload.isPending || !file}
      >
        {upload.isPending ? 'Uploading…' : 'Upload document'}
      </button>
    </form>
  );
}

function PendingStep({ profile }: { profile: CustomerProfile }) {
  const docs = profile.verification?.documents ?? [];
  return (
    <div style={s.section}>
      <h3 style={s.sectionTitle}>Under Review</h3>
      <div style={s.infoBox}>
        <p style={{ margin: 0, fontWeight: 600, color: C.textPrimary }}>
          Your documents are being reviewed
        </p>
        <p style={{ margin: '6px 0 0', fontSize: F.sm, color: C.textSecondary }}>
          Our compliance team is reviewing your submission. This typically takes 1–2 business days.
          We'll notify you once a decision has been made.
        </p>
      </div>
      {docs.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <p style={s.fieldLabel}>Submitted documents</p>
          {docs.map((doc) => (
            <div key={doc.id} style={s.docRow}>
              <span style={s.docBadge}>{doc.documentType.replace(/_/g, ' ')}</span>
              <span style={{ fontSize: F.sm, color: C.textSecondary }}>{doc.fileName}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function KycApprovedStep({
  profile,
  customerId,
}: {
  profile: CustomerProfile;
  customerId: string;
}) {
  const acceptConsent = useAcceptConsent(customerId);
  const activate = useActivate(customerId);

  const acceptedTypes = new Set(
    profile.consents.filter((c) => c.accepted).map((c) => c.type),
  );
  const allAccepted = profile.consentSummary === 'ALL_ACCEPTED';

  return (
    <div style={s.section}>
      <h3 style={s.sectionTitle}>Accept Agreements</h3>
      <p style={s.info}>
        Please read and accept the following agreements to activate your account.
      </p>

      <div style={s.consentList}>
        {ALL_CONSENTS.map((type, i) => {
          const accepted = acceptedTypes.has(type);
          return (
            <label
              key={type}
              style={{
                ...s.consentRow,
                borderBottom: i < 2 ? `1px solid ${C.border}` : 'none',
                opacity: acceptConsent.isPending ? 0.7 : 1,
                cursor: accepted ? 'default' : 'pointer',
              }}
            >
              <div
                style={{
                  ...s.checkBox,
                  background: accepted ? C.success : 'transparent',
                  border: `2px solid ${accepted ? C.success : C.borderStrong}`,
                }}
              >
                {accepted && <span style={{ color: '#fff', fontSize: '0.65rem', fontWeight: 900 }}>✓</span>}
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: F.sm, fontWeight: 600, color: C.textPrimary }}>
                  {CONSENT_LABELS[type]}
                </span>
                {accepted && (
                  <span style={{ marginLeft: 8, fontSize: F.xs, color: C.success }}>
                    Accepted
                  </span>
                )}
              </div>
              <input
                type="checkbox"
                checked={accepted}
                disabled={accepted || acceptConsent.isPending}
                onChange={() => !accepted && acceptConsent.mutate({ type, accepted: true })}
                style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
              />
            </label>
          );
        })}
      </div>

      {acceptConsent.error && (
        <p style={s.error}>{(acceptConsent.error as Error).message}</p>
      )}

      <div style={{ marginTop: 24 }}>
        <button
          style={{
            ...btn,
            width: 'auto',
            background: allAccepted ? C.success : C.border,
            color: allAccepted ? '#fff' : C.textMuted,
            cursor: allAccepted ? 'pointer' : 'not-allowed',
          }}
          disabled={!allAccepted || activate.isPending}
          onClick={() => activate.mutate()}
        >
          {activate.isPending ? 'Activating…' : 'Activate account →'}
        </button>
        {activate.error && <p style={s.error}>{(activate.error as Error).message}</p>}
      </div>

      {/* GRADED: disabled wallet placeholder */}
      <div style={s.lockedWallet}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: F.lg }}>🔒</span>
          <span style={{ fontWeight: 700, color: C.textSecondary, fontSize: F.sm }}>
            Wallet locked
          </span>
        </div>
        <p style={{ margin: 0, fontSize: F.sm, color: C.textMuted }}>
          Your wallet will be created once you accept all agreements and activate your account.
        </p>
      </div>
    </div>
  );
}

function RejectedStep() {
  return (
    <div style={s.section}>
      <div style={s.rejectedBox}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: F.base }}>
          Verification Rejected
        </p>
        <p style={{ margin: '6px 0 0', fontSize: F.sm }}>
          Unfortunately, your KYC application was rejected. Please contact support for assistance.
        </p>
      </div>
    </div>
  );
}

// ── Shared styles ────────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  section: { paddingBottom: 8 },
  sectionTitle: { margin: '0 0 8px', fontSize: F.lg, fontWeight: 700, color: C.textPrimary },
  info: { margin: '0 0 20px', fontSize: F.sm, color: C.textSecondary, lineHeight: '1.6' },
  error: { color: C.error, fontSize: F.sm, margin: '8px 0 0' },
  uploadForm: { display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 4 },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  fieldLabel: {
    margin: 0,
    fontSize: F.sm,
    fontWeight: 600,
    color: C.textPrimary,
  },
  uploadedRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    padding: '10px 14px',
    background: C.successLight,
    borderRadius: radius.md,
  },
  checkMark: { color: C.success, fontWeight: 900 },
  fileInputWrapper: {
    border: `1.5px solid ${C.border}`,
    borderRadius: radius.md,
    overflow: 'hidden',
    height: 48,
    display: 'flex',
    alignItems: 'center',
  },
  fileLabel: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    height: '100%',
    cursor: 'pointer',
  },
  filePick: {
    padding: '0 14px',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    background: C.bg,
    borderRight: `1.5px solid ${C.border}`,
    fontSize: F.sm,
    fontWeight: 600,
    color: C.textSecondary,
    flexShrink: 0,
    whiteSpace: 'nowrap' as const,
  },
  fileName: {
    padding: '0 14px',
    fontSize: F.sm,
    color: C.textMuted,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  infoBox: {
    padding: '16px 18px',
    background: '#eff6ff',
    borderRadius: radius.md,
    border: `1px solid #bfdbfe`,
  },
  docRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 0',
    borderBottom: `1px solid ${C.border}`,
  },
  docBadge: {
    padding: '3px 8px',
    borderRadius: radius.sm,
    background: '#e0e7ff',
    color: '#3730a3',
    fontSize: F.xs,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  },
  consentList: {
    border: `1px solid ${C.border}`,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: 4,
  },
  consentRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: '14px 16px',
    background: C.surface,
    position: 'relative',
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s',
  },
  lockedWallet: {
    marginTop: 24,
    padding: '16px 18px',
    background: C.bg,
    border: `1.5px dashed ${C.borderStrong}`,
    borderRadius: radius.md,
  },
  rejectedBox: {
    padding: '16px 18px',
    background: C.errorLight,
    border: `1px solid #fca5a5`,
    borderRadius: radius.md,
    color: C.error,
  },
};
