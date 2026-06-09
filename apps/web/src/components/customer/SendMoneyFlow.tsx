import { useState } from 'react';
import { formatMoney, type Beneficiary, type PrepareResult } from '../../api/types';
import { useAddBeneficiary, useExecuteTransfer, usePrepareTransfer } from '../../hooks/useWallet';

type Step = 'form' | 'confirm' | 'done';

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
        onSuccess: (result) => {
          setPrepareResult(result);
          setStep('confirm');
        },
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

  if (step === 'done') {
    return (
      <div style={styles.doneBox}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '1rem', color: '#166534' }}>
          Transfer successful!
        </p>
        <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: '#555' }}>
          Your balance has been updated.
        </p>
        <button
          style={{ ...styles.btn, marginTop: 12 }}
          onClick={() => {
            setStep('form');
            setAmountEuros('');
            setReference('');
            setOtp('');
            setPrepareResult(null);
            setFormError('');
          }}
        >
          New Transfer
        </button>
      </div>
    );
  }

  if (step === 'confirm' && prepareResult) {
    const feesMinor = parseInt(prepareResult.fees.value);
    const debitMinor = parseInt(prepareResult.summary.debit.value);
    const sendMinor = debitMinor - feesMinor;

    return (
      <form onSubmit={handleExecute} style={styles.form}>
        <h3 style={styles.subTitle}>Confirm Transfer</h3>
        <div style={styles.summaryBox}>
          <div style={styles.summaryRow}>
            <span>Sending</span>
            <span>€{formatMoney(sendMinor, 2).split(' ')[0]} to {selectedBeneficiary?.name ?? 'Beneficiary'}</span>
          </div>
          <div style={styles.summaryRow}>
            <span>Fee</span>
            <span>€{formatMoney(feesMinor, 2).split(' ')[0]}</span>
          </div>
          <div style={{ ...styles.summaryRow, fontWeight: 700, borderTop: '1px solid #e5e7eb', paddingTop: 8, marginTop: 4 }}>
            <span>Total debit</span>
            <span>€{formatMoney(debitMinor, 2).split(' ')[0]}</span>
          </div>
          <div style={{ ...styles.summaryRow, fontSize: '0.8rem', color: '#9ca3af' }}>
            <span>Valid until</span>
            <span>{new Date(prepareResult.validUntil).toLocaleTimeString()}</span>
          </div>
        </div>
        <label style={styles.label}>
          Confirmation Code
          <input
            style={styles.input}
            placeholder="123456"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Hint: use 123456</span>
        </label>
        {formError && <p style={styles.error}>{formError}</p>}
        {execute.error && <p style={styles.error}>{(execute.error as Error).message}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <button type="button" style={styles.cancelBtn} onClick={() => { setStep('form'); setFormError(''); }}>
            Cancel
          </button>
          <button style={styles.btn} type="submit" disabled={execute.isPending || !otp}>
            {execute.isPending ? 'Processing…' : 'Execute Transfer'}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handlePrepare} style={styles.form}>
      <h3 style={styles.subTitle}>Send Money</h3>

      <label style={styles.label}>
        Recipient
        <select
          style={styles.input}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">— Select beneficiary —</option>
          {beneficiaries.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.iban})
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        style={styles.addBtn}
        onClick={() => setShowAddForm((v) => !v)}
      >
        {showAddForm ? '− Cancel' : '+ Add new beneficiary'}
      </button>

      {showAddForm && (
        <div style={styles.addForm}>
          <p style={{ fontWeight: 600, margin: '0 0 8px' }}>New Beneficiary</p>
          <input style={styles.input} placeholder="Full name *" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input style={styles.input} placeholder="IBAN *" value={newIban} onChange={(e) => setNewIban(e.target.value)} />
          <input style={styles.input} placeholder="BIC (optional)" value={newBic} onChange={(e) => setNewBic(e.target.value)} />
          <input style={styles.input} placeholder="Country code (e.g. DE)" value={newCountry} onChange={(e) => setNewCountry(e.target.value)} />
          <button
            type="button"
            style={{ ...styles.btn, background: '#059669' }}
            onClick={handleAddBeneficiary}
            disabled={addBeneficiary.isPending || !newName || !newIban}
          >
            {addBeneficiary.isPending ? 'Adding…' : 'Add Beneficiary'}
          </button>
          {addBeneficiary.error && <p style={styles.error}>{(addBeneficiary.error as Error).message}</p>}
        </div>
      )}

      <label style={styles.label}>
        Amount (EUR)
        <input
          style={styles.input}
          type="number"
          min="0.01"
          step="0.01"
          placeholder="0.00"
          value={amountEuros}
          onChange={(e) => setAmountEuros(e.target.value)}
        />
      </label>

      <label style={styles.label}>
        Reference (optional)
        <input
          style={styles.input}
          placeholder="Payment reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </label>

      {formError && <p style={styles.error}>{formError}</p>}

      <button style={styles.btn} type="submit" disabled={prepare.isPending}>
        {prepare.isPending ? 'Preparing…' : 'Review Transfer'}
      </button>
    </form>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: { display: 'flex', flexDirection: 'column', gap: 10 },
  subTitle: { fontSize: '0.95rem', fontWeight: 700, color: '#1a1a2e', margin: '0 0 4px' },
  label: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.85rem', fontWeight: 600, color: '#374151' },
  input: {
    padding: '0.5rem 0.75rem',
    borderRadius: 6,
    border: '1px solid #d1d5db',
    fontSize: '0.9rem',
    boxSizing: 'border-box' as const,
    width: '100%',
  },
  btn: {
    padding: '0.55rem 1.25rem',
    borderRadius: 8,
    border: 'none',
    background: '#1d4ed8',
    color: '#fff',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    alignSelf: 'flex-start',
  },
  cancelBtn: {
    padding: '0.55rem 1.25rem',
    borderRadius: 8,
    border: '1px solid #d1d5db',
    background: '#fff',
    color: '#374151',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  addBtn: {
    background: 'none',
    border: 'none',
    color: '#1d4ed8',
    fontSize: '0.85rem',
    cursor: 'pointer',
    padding: '2px 0',
    fontWeight: 600,
    alignSelf: 'flex-start',
  },
  addForm: {
    padding: '12px',
    background: '#f8fafc',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  summaryBox: {
    background: '#f8fafc',
    borderRadius: 8,
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    border: '1px solid #e2e8f0',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    color: '#374151',
  },
  error: { color: '#dc2626', fontSize: '0.85rem', margin: '2px 0' },
  doneBox: {
    padding: '16px',
    background: '#f0fdf4',
    borderRadius: 8,
    border: '1px solid #bbf7d0',
    display: 'flex',
    flexDirection: 'column',
  },
};
