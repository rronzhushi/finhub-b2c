import { useState } from 'react';
import { API_BASE } from '../../api/client';
import { useAuth } from '../../context/auth';
import { useAdminVerifications, useApproveVerification, useRejectVerification } from '../../hooks/useAdmin';
import type { AdminVerification } from '../../api/types';

export function KycQueue() {
  const { data: verifications = [], isLoading } = useAdminVerifications('PENDING');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) return <p style={styles.muted}>Loading KYC queue…</p>;

  if (verifications.length === 0) {
    return (
      <div style={styles.empty}>
        <p style={{ margin: 0, fontWeight: 600, color: '#374151' }}>KYC Queue is empty</p>
        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#9ca3af' }}>
          No pending verifications to review.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={styles.queueCount}>{verifications.length} pending review</p>
      {verifications.map((v) => (
        <VerificationRow
          key={v.verificationId}
          verification={v}
          expanded={expandedId === v.verificationId}
          onToggle={() =>
            setExpandedId((prev) => (prev === v.verificationId ? null : v.verificationId))
          }
        />
      ))}
    </div>
  );
}

function VerificationRow({
  verification: v,
  expanded,
  onToggle,
}: {
  verification: AdminVerification;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { user } = useAuth();
  const approve = useApproveVerification();
  const reject = useRejectVerification();
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [actionError, setActionError] = useState('');

  const adminId = user?.sub ?? user?.email ?? 'admin';

  function handleApprove() {
    setActionError('');
    approve.mutate(
      { verificationId: v.verificationId, userId: adminId },
      { onError: (err) => setActionError((err as Error).message) },
    );
  }

  function handleReject() {
    if (!rejectNote.trim()) { setActionError('Rejection note is required.'); return; }
    setActionError('');
    reject.mutate(
      { verificationId: v.verificationId, userId: adminId, reviewNote: rejectNote.trim() },
      { onError: (err) => setActionError((err as Error).message) },
    );
  }

  const isPending = approve.isPending || reject.isPending;

  return (
    <div style={styles.row}>
      {/* Row header — always visible */}
      <div style={styles.rowHeader} onClick={onToggle}>
        <div style={styles.rowLeft}>
          <p style={styles.name}>
            {v.customer.firstName} {v.customer.lastName}
          </p>
          <p style={styles.email}>{v.customer.email}</p>
        </div>
        <div style={styles.rowRight}>
          {v.submittedAt && (
            <span style={styles.date}>
              {new Date(v.submittedAt).toLocaleDateString('en-GB')}
            </span>
          )}
          <span style={styles.docCount}>{v.documents.length} doc{v.documents.length !== 1 ? 's' : ''}</span>
          <span style={styles.chevron}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Expandable detail */}
      {expanded && (
        <div style={styles.detail}>
          {/* Documents */}
          {v.documents.length > 0 ? (
            <div style={{ marginBottom: 12 }}>
              <p style={styles.detailLabel}>Submitted Documents</p>
              {v.documents.map((doc) => (
                <div key={doc.id} style={styles.docRow}>
                  <span style={styles.docBadge}>{doc.documentType.replace(/_/g, ' ')}</span>
                  <span style={styles.docName}>{doc.fileName}</span>
                  {doc.filePath && (
                    <a
                      href={`${API_BASE}${doc.filePath}`}
                      target="_blank"
                      rel="noreferrer"
                      style={styles.viewLink}
                    >
                      View ↗
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: 12 }}>
              No documents uploaded.
            </p>
          )}

          {/* Action buttons */}
          {!showRejectForm && (
            <div style={styles.actions}>
              <button
                style={styles.approveBtn}
                onClick={handleApprove}
                disabled={isPending}
              >
                {approve.isPending ? 'Approving…' : '✓ Approve'}
              </button>
              <button
                style={styles.rejectOpenBtn}
                onClick={() => setShowRejectForm(true)}
                disabled={isPending}
              >
                ✕ Reject
              </button>
            </div>
          )}

          {/* Reject form */}
          {showRejectForm && (
            <div style={styles.rejectForm}>
              <p style={styles.detailLabel}>Rejection Note (required)</p>
              <textarea
                style={styles.textarea}
                rows={3}
                placeholder="Explain why this verification is being rejected…"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
              />
              <div style={styles.actions}>
                <button
                  style={styles.rejectConfirmBtn}
                  onClick={handleReject}
                  disabled={isPending}
                >
                  {reject.isPending ? 'Rejecting…' : 'Confirm Rejection'}
                </button>
                <button
                  style={styles.cancelBtn}
                  onClick={() => { setShowRejectForm(false); setRejectNote(''); setActionError(''); }}
                  disabled={isPending}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {actionError && <p style={styles.error}>{actionError}</p>}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  muted: { color: '#9ca3af', fontSize: '0.9rem' },
  empty: {
    padding: '24px',
    background: '#f9fafb',
    borderRadius: 8,
    border: '1px solid #e5e7eb',
    textAlign: 'center',
  },
  queueCount: { margin: '0 0 4px', fontSize: '0.85rem', color: '#6b7280', fontWeight: 600 },
  row: {
    background: '#fff',
    borderRadius: 8,
    border: '1px solid #e5e7eb',
    overflow: 'hidden',
  },
  rowHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    cursor: 'pointer',
    userSelect: 'none' as const,
  },
  rowLeft: { display: 'flex', flexDirection: 'column', gap: 2 },
  rowRight: { display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 },
  name: { margin: 0, fontWeight: 700, fontSize: '0.9rem', color: '#1a1a2e' },
  email: { margin: 0, fontSize: '0.78rem', color: '#6b7280' },
  date: { fontSize: '0.78rem', color: '#9ca3af' },
  docCount: {
    fontSize: '0.72rem',
    padding: '2px 8px',
    background: '#e0e7ff',
    color: '#3730a3',
    borderRadius: 99,
    fontWeight: 600,
  },
  chevron: { fontSize: '0.7rem', color: '#9ca3af' },
  detail: {
    padding: '0 14px 14px',
    borderTop: '1px solid #f3f4f6',
  },
  detailLabel: { margin: '10px 0 6px', fontSize: '0.8rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase' as const, letterSpacing: '0.04em' },
  docRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' },
  docBadge: {
    padding: '2px 8px',
    borderRadius: 4,
    background: '#f3f4f6',
    color: '#374151',
    fontSize: '0.72rem',
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
  },
  docName: { fontSize: '0.82rem', color: '#555', flex: 1 },
  viewLink: {
    fontSize: '0.78rem',
    color: '#1d4ed8',
    fontWeight: 600,
    textDecoration: 'none',
    flexShrink: 0,
  },
  actions: { display: 'flex', gap: 8, marginTop: 4 },
  approveBtn: {
    padding: '0.45rem 1rem',
    borderRadius: 6,
    border: 'none',
    background: '#16a34a',
    color: '#fff',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  rejectOpenBtn: {
    padding: '0.45rem 1rem',
    borderRadius: 6,
    border: '1px solid #fca5a5',
    background: '#fff',
    color: '#dc2626',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  rejectForm: { marginTop: 8 },
  textarea: {
    width: '100%',
    padding: '0.5rem 0.75rem',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    fontSize: '0.88rem',
    resize: 'vertical' as const,
    boxSizing: 'border-box' as const,
    marginBottom: 8,
    fontFamily: 'inherit',
  },
  rejectConfirmBtn: {
    padding: '0.45rem 1rem',
    borderRadius: 6,
    border: 'none',
    background: '#dc2626',
    color: '#fff',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  cancelBtn: {
    padding: '0.45rem 1rem',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    background: '#fff',
    color: '#374151',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
  },
  error: { color: '#dc2626', fontSize: '0.82rem', marginTop: 6 },
};
