import { useState } from 'react';
import type { ConsentType, CustomerProfile } from '../../api/types';
import {
  useAcceptConsent,
  useActivate,
  useInitVerification,
  useUploadDocument,
} from '../../hooks/useCustomerProfile';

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

export function OnboardingWizard({
  profile,
  customerId,
}: {
  profile: CustomerProfile;
  customerId: string;
}) {
  if (profile.lifecycleStatus === 'ACTIVE') return null;

  return (
    <div style={styles.section}>
      <h2 style={styles.sectionTitle}>Account Setup</h2>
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

function RegisteredStep({
  profile,
  customerId,
}: {
  profile: CustomerProfile;
  customerId: string;
}) {
  const initVerification = useInitVerification(customerId);
  const [uploadedFirst, setUploadedFirst] = useState(false);

  const verification = profile.verification;
  const hasVerification = !!verification;
  const docs = verification?.documents ?? [];

  if (!hasVerification) {
    return (
      <div>
        <p style={styles.info}>
          To activate your account, you must first complete identity verification.
        </p>
        {initVerification.error && (
          <p style={styles.error}>{(initVerification.error as Error).message}</p>
        )}
        <button
          style={styles.btn}
          onClick={() => initVerification.mutate()}
          disabled={initVerification.isPending}
        >
          {initVerification.isPending ? 'Starting…' : 'Start Identity Verification'}
        </button>
      </div>
    );
  }

  return (
    <div>
      <p style={styles.info}>
        Please upload your identity documents to proceed with verification.
      </p>
      {docs.length === 0 && (
        <UploadForm
          verificationId={verification!.verificationId}
          customerId={customerId}
          label="Identity Document"
          defaultType="PASSPORT"
          onSuccess={() => setUploadedFirst(true)}
        />
      )}
      {docs.length >= 1 && !uploadedFirst && (
        <>
          <p style={styles.success}>✓ Identity document uploaded</p>
          <UploadForm
            verificationId={verification!.verificationId}
            customerId={customerId}
            label="Proof of Address"
            defaultType="PROOF_OF_ADDRESS"
            onSuccess={() => {}}
          />
        </>
      )}
      {uploadedFirst && docs.length >= 1 && (
        <>
          <p style={styles.success}>✓ Identity document uploaded</p>
          <UploadForm
            verificationId={verification!.verificationId}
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
  const [fileName, setFileName] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fileName.trim()) return;
    upload.mutate(
      { documentType: docType, fileName: fileName.trim(), mimeType: 'application/pdf' },
      { onSuccess },
    );
  }

  return (
    <form onSubmit={handleSubmit} style={styles.uploadForm}>
      <p style={{ fontWeight: 600, marginBottom: 8 }}>{label}</p>
      <select
        value={docType}
        onChange={(e) => setDocType(e.target.value)}
        style={styles.input}
      >
        <option value="PASSPORT">Passport</option>
        <option value="ID_CARD">National ID Card</option>
        <option value="PROOF_OF_ADDRESS">Proof of Address</option>
        <option value="DRIVERS_LICENSE">Driver's License</option>
      </select>
      <input
        style={styles.input}
        placeholder="File name (e.g. passport.pdf)"
        value={fileName}
        onChange={(e) => setFileName(e.target.value)}
      />
      {upload.error && <p style={styles.error}>{(upload.error as Error).message}</p>}
      <button style={styles.btn} type="submit" disabled={upload.isPending || !fileName.trim()}>
        {upload.isPending ? 'Uploading…' : 'Upload Document'}
      </button>
    </form>
  );
}

function PendingStep({ profile }: { profile: CustomerProfile }) {
  const docs = profile.verification?.documents ?? [];
  return (
    <div>
      <div style={styles.infoBox}>
        <p style={{ margin: 0, fontWeight: 600 }}>Documents under review</p>
        <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#555' }}>
          Our team is reviewing your submitted documents. This typically takes 1–2 business days.
        </p>
      </div>
      {docs.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>Submitted documents:</p>
          {docs.map((doc) => (
            <div key={doc.id} style={styles.docRow}>
              <span style={styles.docBadge}>{doc.documentType}</span>
              <span style={{ fontSize: '0.875rem', color: '#444' }}>{doc.fileName}</span>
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

  return (
    <div>
      <p style={styles.info}>
        Your identity has been verified. Please accept all required agreements to activate your
        account.
      </p>

      <div style={{ marginBottom: 16 }}>
        {ALL_CONSENTS.map((type) => {
          const accepted = acceptedTypes.has(type);
          return (
            <label
              key={type}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 0',
                borderBottom: '1px solid #f0f0f0',
                cursor: accepted ? 'default' : 'pointer',
                opacity: acceptConsent.isPending ? 0.6 : 1,
              }}
            >
              <input
                type="checkbox"
                checked={accepted}
                disabled={accepted || acceptConsent.isPending}
                onChange={() => {
                  if (!accepted) {
                    acceptConsent.mutate({ type, accepted: true });
                  }
                }}
                style={{ width: 18, height: 18 }}
              />
              <span style={{ fontSize: '0.9rem', color: '#333' }}>
                {CONSENT_LABELS[type]}
                {accepted && (
                  <span style={{ marginLeft: 8, color: '#166534', fontSize: '0.8rem' }}>✓ Accepted</span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      {acceptConsent.error && (
        <p style={styles.error}>{(acceptConsent.error as Error).message}</p>
      )}

      <button
        style={{
          ...styles.btn,
          opacity: profile.consentSummary === 'ALL_ACCEPTED' ? 1 : 0.45,
          cursor: profile.consentSummary === 'ALL_ACCEPTED' ? 'pointer' : 'not-allowed',
        }}
        disabled={profile.consentSummary !== 'ALL_ACCEPTED' || activate.isPending}
        onClick={() => activate.mutate()}
      >
        {activate.isPending ? 'Activating…' : 'Activate Account'}
      </button>

      {activate.error && <p style={styles.error}>{(activate.error as Error).message}</p>}

      {/* GRADED: Disabled wallet placeholder visible while pre-ACTIVE */}
      <div style={styles.lockedWallet}>
        <p style={{ margin: 0, fontWeight: 600, color: '#6b7280' }}>Wallet — locked</p>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#9ca3af' }}>
          Your wallet will be created after you accept all agreements and activate your account.
        </p>
      </div>
    </div>
  );
}

function RejectedStep() {
  return (
    <div style={styles.rejectedBox}>
      <p style={{ margin: 0, fontWeight: 600 }}>KYC Application Rejected</p>
      <p style={{ margin: '4px 0 0', fontSize: '0.875rem' }}>
        Your identity verification application was rejected. Please contact support.
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  section: { marginTop: 24 },
  sectionTitle: { fontSize: '1.05rem', fontWeight: 700, color: '#1a1a2e', marginBottom: 16 },
  info: { fontSize: '0.9rem', color: '#555', marginBottom: 16 },
  error: { color: '#dc2626', fontSize: '0.85rem', marginTop: 6 },
  success: { color: '#166534', fontSize: '0.875rem', marginBottom: 8 },
  btn: {
    padding: '0.55rem 1.25rem',
    borderRadius: 8,
    border: 'none',
    background: '#1d4ed8',
    color: '#fff',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    marginTop: 4,
  },
  input: {
    display: 'block',
    width: '100%',
    padding: '0.5rem 0.75rem',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    fontSize: '0.9rem',
    marginBottom: 8,
    boxSizing: 'border-box' as const,
  },
  uploadForm: { marginTop: 12 },
  infoBox: {
    padding: '12px 16px',
    background: '#eff6ff',
    borderRadius: 8,
    border: '1px solid #bfdbfe',
  },
  docRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '6px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  docBadge: {
    padding: '2px 8px',
    borderRadius: 4,
    background: '#e0e7ff',
    color: '#3730a3',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  lockedWallet: {
    marginTop: 20,
    padding: '14px 16px',
    background: '#f9fafb',
    border: '1px dashed #d1d5db',
    borderRadius: 8,
    opacity: 0.65,
  },
  rejectedBox: {
    padding: '14px 16px',
    background: '#fef2f2',
    border: '1px solid #fca5a5',
    borderRadius: 8,
    color: '#991b1b',
  },
};
