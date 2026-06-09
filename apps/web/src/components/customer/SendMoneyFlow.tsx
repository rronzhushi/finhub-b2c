import { useState } from 'react';
import { formatMoney, type Beneficiary, type PrepareResult } from '../../api/types';
import { useAddBeneficiary, useExecuteTransfer, usePrepareTransfer } from '../../hooks/useWallet';
import { C, F, btn, input, radius } from '../../styles/design';

type Step = 'form' | 'confirm' | 'done';

const STEP_LABELS: Record<Step, string> = {
  form: 'Enter details',
  confirm: 'Review & confirm',
  done: 'Done',
};
const STEP_ORDER: Step[] = ['form', 'confirm', 'done'];

function StepBar({ current }: { current: Step }) {
  const idx = STEP_ORDER.indexOf(current);
  return (
    <div style={sb.bar}>
      {STEP_ORDER.map((s, i) => {
        const done = i < idx;
        const active = i === idx;
        return (
          <div key={s} style={sb.item}>
            <div
              style={{
                ...sb.pill,
                background: done ? C.success : active ? C.primary : 'transparent',
                border: `2px solid ${done ? C.success : active ? C.primary : C.border}`,
                color: done || active ? '#fff' : C.textMuted,
                fontWeight: active ? 700 : 500,
              }}
            >
              {done ? '✓' : i + 1}
            </div>
            <span
              style={{
                ...sb.label,
                color: active ? C.primary : done ? C.success : C.textMuted,
                fontWeight: active ? 700 : 500,
              }}
            >
              {STEP_LABELS[s]}
            </span>
            {i < STEP_ORDER.length - 1 && (
              <div style={{ ...sb.line, background: done ? C.success : C.border }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

const sb: Record<string, React.CSSProperties> = {
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: 0,
    marginBottom: 20,
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  pill: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: F.xs,
    flexShrink: 0,
  },
  label: {
    fontSize: F.xs,
    whiteSpace: 'nowrap' as const,
  },
  line: {
    flex: 1,
    height: 2,
    minWidth: 8,
  },
};

export function SendMoneyFlow({
  accountId,
  customerId,
  beneficiaries,
}: {
  accountId: string;
  customerId: string;
  beneficiaries: Beneficiary[];
}) {
  const [step, setStep] = useState<Step>('form');
  const [selectedId, setSelectedId] = useState('');
  const [amountEuros, setAmountEuros] = useState('');
  const [reference, setReference] = useState('');
  const [prepareResult, setPrepareResult] = useState<PrepareResult | null>(null);
  const [otp, setOtp] = useState('');
  const [formError, setFormError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const prepare = usePrepareTransfer(accountId);
  const execute = useExecuteTransfer(accountId, customerId);
  const addBeneficiary = useAddBeneficiary(accountId, customerId);

  const [newName, setNewName] = useState('');
  const [newIban, setNewIban] = useState('');
  const [newBic, setNewBic] = useState('');
  const [newCountry, setNewCountry] = useState('');

  function handlePrepare(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!selectedId) { setFormError('Please select a beneficiary.'); return; }
    const parsed = parseFloat(amountEuros);
    if (isNaN(parsed) || parsed <= 0) { setFormError('Enter a valid amount.'); return; }
    const minorUnits = Math.round(parsed * 100);
    prepare.mutate(
      {
        sourceAccount: { accountId },
        target: { beneficiaryId: selectedId },
        amount: { value: String(minorUnits), currency: 'EUR', scale: 2 },
        reference: reference || undefined,
      },
      {
        onSuccess: (result) => { setPrepareResult(result); setStep('confirm'); },
        onError: (err) => setFormError((err as Error).message),
      },
    );
  }

  function handleExecute(e: React.FormEvent) {
    e.preventDefault();
    if (!prepareResult) return;
    execute.mutate(
      {
        preparedOrderId: prepareResult.preparedOrderId,
        confirmationCode: otp,
        consentConfirmation: { otp, approved: true },
      },
      {
        onSuccess: () => setStep('done'),
        onError: (err) => setFormError((err as Error).message),
      },
    );
  }

  function handleAddBeneficiary(e: React.FormEvent) {
    e.preventDefault();
    addBeneficiary.mutate(
      { name: newName, iban: newIban, bic: newBic || undefined, country: newCountry || undefined },
      {
        onSuccess: (b) => {
          setSelectedId(b.id);
          setShowAddForm(false);
          setNewName(''); setNewIban(''); setNewBic(''); setNewCountry('');
        },
        onError: (err) => setFormError((err as Error).message),
      },
    );
  }

  const selectedBeneficiary = beneficiaries.find((b) => b.id === selectedId);

  // ── Done ──────────────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <div>
        <StepBar current="done" />
        <div style={s.doneBox}>
          <div style={s.doneTick}>✓</div>
          <p style={{ margin: '12px 0 4px', fontWeight: 700, fontSize: F.lg, color: C.success }}>
            Transfer sent!
          </p>
          <p style={{ margin: 0, fontSize: F.sm, color: C.textSecondary }}>
            Your balance has been updated.
          </p>
          <button
            style={{ ...btn, width: 'auto', background: C.primary, color: '#fff', marginTop: 20 }}
            onClick={() => {
              setStep('form');
              setAmountEuros(''); setReference(''); setOtp('');
              setPrepareResult(null); setFormError('');
            }}
          >
            New transfer
          </button>
        </div>
      </div>
    );
  }

  // ── Confirm ───────────────────────────────────────────────────────────────
  if (step === 'confirm' && prepareResult) {
    const feesMinor = parseInt(prepareResult.fees.value);
    const debitMinor = parseInt(prepareResult.summary.debit.value);
    const sendMinor = debitMinor - feesMinor;

    return (
      <form onSubmit={handleExecute} style={s.form}>
        <StepBar current="confirm" />

        <div style={s.summaryCard}>
          <div style={s.summaryRow}>
            <span style={s.summaryLabel}>Recipient</span>
            <span style={s.summaryValue}>{selectedBeneficiary?.name ?? 'Beneficiary'}</span>
          </div>
          <div style={s.summaryRow}>
            <span style={s.summaryLabel}>Sending</span>
            <span style={s.summaryValue}>€{formatMoney(sendMinor, 2).split(' ')[0]}</span>
          </div>
          <div style={s.summaryRow}>
            <span style={s.summaryLabel}>Fee</span>
            <span style={s.summaryValue}>€{formatMoney(feesMinor, 2).split(' ')[0]}</span>
          </div>
          <div style={{ ...s.summaryRow, ...s.summaryTotal }}>
            <span>Total debit</span>
            <span>€{formatMoney(debitMinor, 2).split(' ')[0]}</span>
          </div>
          <div style={{ ...s.summaryRow, marginTop: 6 }}>
            <span style={s.summaryLabel}>Valid until</span>
            <span style={{ ...s.summaryValue, fontSize: F.xs, color: C.textMuted }}>
              {new Date(prepareResult.validUntil).toLocaleTimeString()}
            </span>
          </div>
        </div>

        <div style={s.otpGroup}>
          <label style={s.fieldLabel}>Confirmation code</label>
          <input
            style={s.otpInput}
            placeholder="123456"
            value={otp}
            maxLength={6}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          />
          <span style={{ fontSize: F.xs, color: C.textMuted }}>Hint: use 123456</span>
        </div>

        {(formError || execute.error) && (
          <p style={s.error}>{formError || (execute.error as Error).message}</p>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            style={{ ...btn, width: 'auto', background: 'transparent', border: `1px solid ${C.border}`, color: C.textSecondary }}
            onClick={() => { setStep('form'); setFormError(''); }}
          >
            Back
          </button>
          <button
            style={{ ...btn, flex: 1, background: execute.isPending || !otp ? '#93c5fd' : C.primary, color: '#fff' }}
            type="submit"
            disabled={execute.isPending || !otp}
          >
            {execute.isPending ? 'Processing…' : 'Confirm transfer →'}
          </button>
        </div>
      </form>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <form onSubmit={handlePrepare} style={s.form}>
      <StepBar current="form" />

      <div style={s.fieldGroup}>
        <label style={s.fieldLabel}>Recipient</label>
        <select
          style={input}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">— Select beneficiary —</option>
          {beneficiaries.map((b) => (
            <option key={b.id} value={b.id}>{b.name} ({b.iban})</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        style={s.addBtn}
        onClick={() => setShowAddForm((v) => !v)}
      >
        {showAddForm ? '− Cancel' : '+ Add new beneficiary'}
      </button>

      {showAddForm && (
        <div style={s.addForm}>
          <p style={{ fontWeight: 700, margin: '0 0 12px', fontSize: F.sm, color: C.textPrimary }}>
            New Beneficiary
          </p>
          <input style={input} placeholder="Full name *" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input style={input} placeholder="IBAN *" value={newIban} onChange={(e) => setNewIban(e.target.value)} />
          <input style={input} placeholder="BIC (optional)" value={newBic} onChange={(e) => setNewBic(e.target.value)} />
          <input style={input} placeholder="Country code (e.g. DE)" value={newCountry} onChange={(e) => setNewCountry(e.target.value)} />
          <button
            type="button"
            style={{ ...btn, width: 'auto', background: C.success, color: '#fff' }}
            onClick={handleAddBeneficiary}
            disabled={addBeneficiary.isPending || !newName || !newIban}
          >
            {addBeneficiary.isPending ? 'Adding…' : 'Add Beneficiary'}
          </button>
          {addBeneficiary.error && <p style={s.error}>{(addBeneficiary.error as Error).message}</p>}
        </div>
      )}

      <div style={s.fieldGroup}>
        <label style={s.fieldLabel}>Amount (EUR)</label>
        <div style={s.amountWrapper}>
          <span style={s.amountPrefix}>€</span>
          <input
            style={{ ...input, paddingLeft: 32 }}
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={amountEuros}
            onChange={(e) => setAmountEuros(e.target.value)}
          />
        </div>
      </div>

      <div style={s.fieldGroup}>
        <label style={s.fieldLabel}>Reference <span style={{ fontWeight: 400, color: C.textMuted }}>(optional)</span></label>
        <input
          style={input}
          placeholder="Payment reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </div>

      {formError && <p style={s.error}>{formError}</p>}

      <button
        style={{ ...btn, background: prepare.isPending ? '#93c5fd' : C.primary, color: '#fff' }}
        type="submit"
        disabled={prepare.isPending}
      >
        {prepare.isPending ? 'Preparing…' : 'Review transfer →'}
      </button>
    </form>
  );
}

const s: Record<string, React.CSSProperties> = {
  form: { display: 'flex', flexDirection: 'column', gap: 14 },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: 6 },
  fieldLabel: { margin: 0, fontSize: F.sm, fontWeight: 600, color: C.textPrimary },
  error: { color: C.error, fontSize: F.sm, margin: 0 },
  amountWrapper: { position: 'relative', display: 'flex', alignItems: 'center' },
  amountPrefix: {
    position: 'absolute',
    left: 14,
    color: C.textSecondary,
    fontSize: F.base,
    fontWeight: 600,
    pointerEvents: 'none',
    zIndex: 1,
  },
  addBtn: {
    background: 'none',
    border: `1px solid ${C.border}`,
    borderRadius: radius.md,
    color: C.primary,
    fontSize: F.sm,
    cursor: 'pointer',
    padding: '6px 14px',
    fontWeight: 600,
    alignSelf: 'flex-start',
  },
  addForm: {
    padding: '14px 16px',
    background: C.bg,
    borderRadius: radius.md,
    border: `1px solid ${C.border}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  summaryCard: {
    background: C.bg,
    borderRadius: radius.md,
    padding: '16px 18px',
    border: `1px solid ${C.border}`,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: F.sm, color: C.textSecondary },
  summaryValue: { fontSize: F.sm, fontWeight: 600, color: C.textPrimary },
  summaryTotal: {
    fontWeight: 700,
    fontSize: F['2xl'],
    borderTop: `1px solid ${C.border}`,
    paddingTop: 12,
    marginTop: 2,
    color: C.textPrimary,
  },
  otpGroup: { display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' },
  otpInput: {
    height: 56,
    width: 160,
    borderRadius: radius.md,
    border: `2px solid ${C.border}`,
    textAlign: 'center',
    fontSize: F['2xl'],
    fontWeight: 700,
    letterSpacing: '0.3em',
    outline: 'none',
    boxSizing: 'border-box',
  },
  doneBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '24px 16px',
  },
  doneTick: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    background: C.successLight,
    border: `2px solid ${C.success}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    color: C.success,
    fontWeight: 900,
  },
};
