'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, FileText, Plus, Printer, TrendingUp, Upload, X, CheckCircle2, Trash2, Eye, Bell, Receipt } from 'lucide-react';
import { uploadFileAction } from '@/app/actions/uploadAction';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import InvoiceModal, { InvoiceData, makeInvoiceNo } from '@/components/InvoiceModal';

export default function InvestmentDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('investments', 'EDIT');
  const canDelete = hasPermission('investments', 'FULL');
  
  const [investment, setInvestment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Profit Form
  const [showProfitForm, setShowProfitForm] = useState(false);
  const [profitForm, setProfitForm] = useState({ amount: 0, note: '', date: new Date().toISOString().split('T')[0] });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Preview State
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);

  // Document Upload State
  const [showDocModal, setShowDocModal] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const fetchInvestment = async () => {
    try {
      const res = await fetch(`/api/investments/${id}`);
      if (res.ok) {
        const data = await res.json();
        setInvestment(data);
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to load investment');
      }
    } catch (err: any) {
      setError('System error: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestment();
  }, [id]);

  const handleAddProfit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/investments/${id}/profit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profitForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setShowProfitForm(false);
      setProfitForm({ amount: 0, note: '', date: new Date().toISOString().split('T')[0] });
      await fetchInvestment(); // Refresh data
      openProfitInvoice(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDocUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) return;
    setDocLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', docFile);
      const uploadData = await uploadFileAction(formData);
      
      if (!uploadData.success) throw new Error(uploadData.error || 'Upload failed');
      
      const res = await fetch(`/api/investments/${id}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: uploadData.url, name: docFile.name })
      });
      
      if (!res.ok) throw new Error('Failed to add document');
      
      setShowDocModal(false);
      setDocFile(null);
      await fetchInvestment();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDocLoading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const res = await fetch(`/api/investments/${id}/documents?docId=${docId}`, {
        method: 'DELETE'
      });
      if (res.ok) await fetchInvestment();
      else throw new Error('Failed to delete document');
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', color: 'var(--text-muted)' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ marginBottom: '1rem' }}></div>
        <p>Loading investment details...</p>
      </div>
    </div>
  );

  if (error || !investment) return (
    <div style={{ padding: '4rem 2rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '16px', border: '1px solid var(--border)' }}>
      <div style={{ width: 80, height: 80, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
        <X size={40} />
      </div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>Oops! Something went wrong</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>{error || 'The investment record you are looking for could not be found.'}</p>
      <button className="btn btn-primary" onClick={() => router.push('/dashboard/investments')}>
        Back to Investments
      </button>
    </div>
  );

  // Helper to determine if a profit is due/overdue
  const isProfitOverdue = (inv: any): { overdue: boolean; nextDueDate?: string } => {
    if (inv.status !== 'RUNNING') return { overdue: false };
    if (!inv.profitPeriod || inv.profitPeriod === 'NONE') return { overdue: false };

    const startDate = new Date(inv.date);
    const currentDate = new Date();
    // Only count profits recorded after the start date to filter out setup/legacy profits registered on the start date
    const profitsCount = (inv.profits && Array.isArray(inv.profits))
      ? inv.profits.filter((p: any) => new Date(p.date).getTime() > startDate.getTime()).length
      : 0;

    // Calculate next due date chronologically from startDate based on count of profits submitted
    const getNextDate = (start: Date, period: string, count: number): Date => {
      const d = new Date(start);
      let monthsToAdd = 0;
      if (period === 'YEARLY') {
        monthsToAdd = 12 * (count + 1);
      } else if (period === 'EVERY_6_MONTHS') {
        monthsToAdd = 6 * (count + 1);
      } else if (period === 'EVERY_3_MONTHS') {
        monthsToAdd = 3 * (count + 1);
      } else {
        // Default to MONTHLY (1 month)
        monthsToAdd = 1 * (count + 1);
      }
      
      const targetMonth = start.getMonth() + monthsToAdd;
      d.setMonth(targetMonth);
      if (d.getMonth() !== (targetMonth % 12 + 12) % 12) {
        d.setDate(0);
      }
      return d;
    };

    const nextDueDate = getNextDate(startDate, inv.profitPeriod, profitsCount);

    return {
      overdue: nextDueDate <= currentDate,
      nextDueDate: formatDate(nextDueDate)
    };
  };

  const overdueCheck = isProfitOverdue(investment);

  const openInvestmentInvoice = () => {
    const memos: { label: string; value: string }[] = [];
    if (Number(investment.profit) > 0) memos.push({ label: 'Total Profit Earned', value: `+ ৳ ${Number(investment.profit).toLocaleString('en-IN')}` });
    if (Number(investment.refund) > 0) memos.push({ label: 'Principal Refunded', value: `৳ ${Number(investment.refund).toLocaleString('en-IN')}` });
    if (investment.closeDate) memos.push({ label: 'Closed On', value: formatDate(investment.closeDate) });

    const statusMap: Record<string, InvoiceData['status']> = {
      RUNNING: 'RUNNING',
      COMPLETED: 'COMPLETED',
      CLOSED: 'CLOSED',
    };

    setActiveInvoice({
      kind: 'INVESTMENT',
      invoiceNo: makeInvoiceNo('VCH-INV', investment.id, investment.date),
      date: investment.date || new Date(),
      status: statusMap[investment.status] || 'DISBURSED',
      partyTitle: investment.title,
      partySubtitle: investment.contactName || undefined,
      partyExtra: [investment.contactPhone, investment.contactEmail].filter(Boolean).join(' • ') || undefined,
      metaCategory: investment.type || 'Other Investment',
      items: [
        {
          label: `Capital Investment — ${investment.title}`,
          sublabel: investment.type || 'Other Investment',
          amount: Number(investment.amount) || 0,
        },
      ],
      totalAmount: Number(investment.amount) || 0,
      isOutflow: true,
      memos: memos.length > 0 ? memos : undefined,
      partySignLabel: { en: 'Investee / Recipient', bn: 'বিনিয়োগ গ্রহীতা' },
    });
  };

  const openProfitInvoice = (p: any) => {
    if (!investment) return;
    setActiveInvoice({
      kind: 'INVESTMENT_PROFIT',
      invoiceNo: makeInvoiceNo('RCP-PRF', p.id, p.date),
      date: p.date || new Date(),
      status: 'RECEIVED',
      partyTitle: investment.title,
      partySubtitle: investment.contactName || undefined,
      partyExtra: [investment.contactPhone, investment.contactEmail].filter(Boolean).join(' • ') || undefined,
      metaCategory: investment.type || 'Other Investment',
      items: [
        {
          label: `Investment Profit — ${investment.title}`,
          sublabel: p.note?.trim() || 'Profit payout received',
          amount: Number(p.amount) || 0,
        },
      ],
      totalAmount: Number(p.amount) || 0,
      isOutflow: false,
      note: p.note?.trim() || undefined,
      memos: [
        { label: 'Original Capital', value: `৳ ${Number(investment.amount).toLocaleString('en-IN')}` },
      ],
      partySignLabel: { en: 'Authorized / Payer', bn: 'প্রদানকারী / প্রতিনিধি' },
    });
  };

  return (
    <div className="print-container">
      {/* Header Actions (Hidden when printing) */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <button className="btn btn-outline" onClick={() => router.push('/dashboard/investments')}>
          <ArrowLeft size={18} style={{ marginRight: '0.5rem' }} /> Back to Investments
        </button>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={openInvestmentInvoice} style={{ color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
            <Receipt size={16} /> Voucher / Invoice
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={18} style={{ marginRight: '0.5rem' }} /> Print / Download PDF
          </button>
        </div>
      </div>

      {overdueCheck.overdue && (
        <div className="no-print" style={{ 
          background: 'rgba(245, 158, 11, 0.1)', 
          border: '1px solid rgba(245, 158, 11, 0.3)', 
          borderRadius: '16px', 
          padding: '1.25rem 1.5rem', 
          marginBottom: '2rem', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1.25rem',
          color: '#fbbf24'
        }}>
          <div className="pulse-warning-icon" style={{ display: 'flex', width: '36px', height: '36px', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}>
            <Bell size={18} />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>Profit Overdue Notice</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              A profit payment has been due since <strong>{overdueCheck.nextDueDate}</strong> for this investment. Please record the new profit under the **Profit History** section below.
            </p>
          </div>
        </div>
      )}

      {/* Modern Minimal Header Card */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem 1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
          {/* Left: Title + Status + Contact Strip */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.02em' }}>
                {investment.title}
              </h1>
              <span className={`badge ${investment.status === 'RUNNING' ? 'badge-warning' : investment.status === 'COMPLETED' ? 'badge-success' : 'badge-danger'}`}>
                {investment.status}
              </span>
            </div>

            {/* Minimal Clean Contact Strip below title */}
            {(() => {
              let extraFields: { label: string; value: string }[] = [];
              if (investment.extraContactInfo) {
                try {
                  const parsed = JSON.parse(investment.extraContactInfo);
                  if (Array.isArray(parsed)) extraFields = parsed;
                } catch (e) {
                  extraFields = [];
                }
              }

              const hasContact = investment.contactName || investment.contactPhone || investment.contactEmail || extraFields.length > 0;
              if (!hasContact) return null;

              return (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.25rem', fontSize: '0.85rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact:</span>
                  {investment.contactName && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)' }}>
                      <span>👤</span> <strong>{investment.contactName}</strong>
                    </span>
                  )}
                  {investment.contactPhone && (
                    <a href={`tel:${investment.contactPhone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-light)', textDecoration: 'none' }}>
                      <span>📱</span> {investment.contactPhone}
                    </a>
                  )}
                  {investment.contactEmail && (
                    <a href={`mailto:${investment.contactEmail}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-light)', textDecoration: 'none' }}>
                      <span>✉️</span> {investment.contactEmail}
                    </a>
                  )}
                  {extraFields.map((field, idx) => (
                    <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-main)', background: 'rgba(255,255,255,0.03)', padding: '0.2rem 0.6rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 500 }}>{field.label}:</span>
                      <strong style={{ fontWeight: 600 }}>{field.value}</strong>
                    </span>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Right: Type, Started Date, Cycle Info */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem', textAlign: 'right', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Type:</span>
              <span style={{ color: 'var(--text-main)', fontWeight: 600, background: 'var(--background)', padding: '0.2rem 0.6rem', borderRadius: '6px', border: '1px solid var(--border)' }}>
                {investment.type || 'Other Investment'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Started:</span>
              <strong style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatDate(investment.date)}</strong>
            </div>
            {investment.closeDate && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>Closed:</span>
                <strong style={{ color: 'var(--text-main)', fontWeight: 600 }}>{formatDate(investment.closeDate)}</strong>
              </div>
            )}
            {investment.status === 'RUNNING' && investment.profitPeriod && investment.profitPeriod !== 'NONE' && (
              <div style={{ fontSize: '0.8rem', color: overdueCheck.overdue ? '#f87171' : 'var(--text-muted)', fontWeight: overdueCheck.overdue ? 600 : 400 }}>
                Cycle: {
                  investment.profitPeriod === 'YEARLY' ? 'Yearly' :
                  investment.profitPeriod === 'EVERY_6_MONTHS' ? '6 Months' :
                  investment.profitPeriod === 'EVERY_3_MONTHS' ? '3 Months' : 'Monthly'
                } ({overdueCheck.overdue ? 'Overdue since' : 'Next due'}: {overdueCheck.nextDueDate})
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean 4-Metric Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>Original Investment</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>৳ {investment.amount.toLocaleString()}</p>
        </div>

        <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>Active Running Amount</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#38bdf8', margin: 0 }}>৳ {(investment.amount - investment.refund).toLocaleString()}</p>
        </div>

        <div className="card" style={{ padding: '1.1rem 1.25rem', background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.25)' }}>
          <p style={{ color: '#059669', fontSize: '0.8rem', fontWeight: 600, margin: '0 0 0.4rem 0' }}>Total Profit Earned</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981', margin: 0 }}>+ ৳ {investment.profit.toLocaleString()}</p>
        </div>

        <div className="card" style={{ padding: '1.1rem 1.25rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, margin: '0 0 0.4rem 0' }}>Principal Refunded</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-muted)', margin: 0 }}>৳ {investment.refund.toLocaleString()}</p>
        </div>
      </div>

      {/* Balanced 2-Column: Profit History (Left, wider) & Investment Papers (Right) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Profit History Card */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
              <TrendingUp size={18} color="var(--primary)" /> Profit History
            </h3>
            {canEdit && (
              <button className="btn btn-primary no-print" onClick={() => setShowProfitForm(!showProfitForm)} style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}>
                <Plus size={15} style={{ marginRight: '0.2rem' }} /> Add Profit
              </button>
            )}
          </div>

          {showProfitForm && (
            <div className="no-print" style={{ background: 'var(--background)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.85rem 0', fontWeight: 600, fontSize: '0.9rem' }}>Record New Profit</h4>
              {error && <div style={{ background: 'var(--danger)', color: 'white', padding: '0.5rem', borderRadius: '4px', marginBottom: '0.85rem', fontSize: '0.85rem' }}>{error}</div>}
              <form onSubmit={handleAddProfit} style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 130px' }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: 500 }}>Date</label>
                  <input type="date" className="input" required value={profitForm.date} onChange={e => setProfitForm({...profitForm, date: e.target.value})} />
                </div>
                <div style={{ flex: '1 1 130px' }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: 500 }}>Profit Amount (৳)</label>
                  <input type="number" className="input" required min="1" value={profitForm.amount} onChange={e => setProfitForm({...profitForm, amount: parseInt(e.target.value) || 0})} />
                </div>
                <div style={{ flex: '2 1 170px' }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: 500 }}>Note / Source</label>
                  <input type="text" className="input" placeholder="e.g. Month 1 Return" value={profitForm.note} onChange={e => setProfitForm({...profitForm, note: e.target.value})} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submitLoading} style={{ height: '38px', minWidth: '100px', fontSize: '0.85rem' }}>
                  {submitLoading ? 'Saving...' : 'Save'}
                </button>
              </form>
            </div>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.8rem' }}>Date</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.8rem' }}>Amount</th>
                  <th style={{ padding: '0.65rem 0.75rem', fontSize: '0.8rem' }}>Note</th>
                  <th className="no-print" style={{ padding: '0.65rem 0.75rem', fontSize: '0.8rem', textAlign: 'right' }}>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {(!investment.profits || investment.profits.length === 0) ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem', fontSize: '0.875rem' }}>No profit recorded yet.</td></tr>
                ) : (
                  investment.profits.map((p: any) => (
                    <tr key={p.id}>
                      <td style={{ padding: '0.65rem 0.75rem', fontSize: '0.85rem' }}>{formatDate(p.date)}</td>
                      <td style={{ padding: '0.65rem 0.75rem', color: 'var(--success)', fontWeight: 600, fontSize: '0.85rem' }}>+ ৳ {p.amount.toLocaleString()}</td>
                      <td style={{ padding: '0.65rem 0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.note || '-'}</td>
                      <td className="no-print" style={{ padding: '0.65rem 0.75rem', textAlign: 'right' }}>
                        <button
                          className="btn btn-outline"
                          style={{ width: '30px', height: '30px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '7px', color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                          onClick={() => openProfitInvoice(p)}
                          title="Generate Profit Receipt"
                        >
                          <Receipt size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Investment Papers Card */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
              <FileText size={18} color="var(--primary)" /> Investment Papers
            </h3>
            {canEdit && (
              <button
                onClick={() => setShowDocModal(true)}
                className="btn btn-outline no-print"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
              >
                <Plus size={15} style={{ marginRight: '0.2rem' }} /> Add Paper
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {(!investment.documents || investment.documents.length === 0) && !investment.documentUrl ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', border: '1px dashed var(--border)' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>No documents uploaded yet.</p>
              </div>
            ) : (
              <>
                {investment.documentUrl && (
                  <div style={{ padding: '0.65rem 0.85rem', background: 'var(--background)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                      <FileText size={16} color="var(--text-muted)" />
                      <span style={{ fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Primary Document (Legacy)</span>
                    </div>
                    <button onClick={() => setPreviewUrl(investment.documentUrl)} className="btn btn-outline" style={{ padding: '0.35rem' }}><Eye size={14} /></button>
                  </div>
                )}
                {investment.documents?.map((doc: any) => (
                  <div key={doc.id} style={{ padding: '0.65rem 0.85rem', background: 'var(--background)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                      <FileText size={16} color="var(--primary)" />
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{formatDate(doc.createdAt)}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button onClick={() => setPreviewUrl(doc.url)} className="btn btn-outline" style={{ padding: '0.35rem' }} title="View"><Eye size={14} /></button>
                      {canDelete && (
                        <button onClick={() => handleDeleteDoc(doc.id)} className="btn btn-outline" style={{ padding: '0.35rem', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }} title="Delete"><Trash2 size={14} /></button>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
      
      {/* Document Preview Modal */}
      {previewUrl && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(10px)',
          display: 'flex', flexDirection: 'column', zIndex: 1000, padding: '2rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', color: 'white' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Document Preview</h3>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <a href={previewUrl} download className="btn btn-primary" style={{ padding: '0.5rem 1.25rem' }}>Download File</a>
              <button onClick={() => setPreviewUrl(null)} className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.2)', color: 'white' }}>Close Preview</button>
            </div>
          </div>
          
          <div style={{ flex: 1, background: 'white', borderRadius: '12px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {previewUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
              <img src={previewUrl} alt="Document" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            ) : previewUrl.toLowerCase().endsWith('.pdf') ? (
              <embed src={previewUrl} type="application/pdf" style={{ width: '100%', height: '100%', border: 'none' }} />
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <FileText size={64} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                <p style={{ color: '#1e293b', fontSize: '1.125rem', fontWeight: 600 }}>Preview not available for this file type.</p>
                <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Please download the file to view it on your device.</p>
                <a href={previewUrl} download className="btn btn-primary" style={{ marginTop: '1.5rem' }}>Download Now</a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Document Upload Modal */}
      {showDocModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, padding: '1.5rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Upload Document</h3>
              <button onClick={() => setShowDocModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'white' }}><X size={24} /></button>
            </div>
            {error && <div style={{ background: 'var(--danger)', color: 'white', padding: '0.5rem', borderRadius: '4px', marginBottom: '1rem' }}>{error}</div>}
            <form onSubmit={handleDocUpload} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ border: '2px dashed var(--border)', borderRadius: '12px', padding: '2rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                <input type="file" id="detailDoc" style={{ display: 'none' }} accept=".pdf,image/*,.doc,.docx,.xls,.xlsx" onChange={e => setDocFile(e.target.files?.[0] || null)} />
                <label htmlFor="detailDoc" style={{ cursor: 'pointer' }}>
                  <div style={{ width: 64, height: 64, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                    <Upload size={32} />
                  </div>
                  <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Click to select file</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PDF, Word, Excel or Images up to 10MB</p>
                </label>
                {docFile && (
                  <div style={{ marginTop: '1.5rem', padding: '0.75rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#22c55e', fontSize: '0.875rem' }}>
                    <CheckCircle2 size={16} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{docFile.name}</span>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowDocModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={docLoading || !docFile}>
                  {docLoading ? 'Uploading...' : 'Upload Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          body:not(.printing-invoice) .print-container,
          body:not(.printing-invoice) .print-container * {
            visibility: visible;
          }
          body:not(.printing-invoice) .print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
          .card {
            box-shadow: none !important;
            border: 1px solid #e5e7eb !important;
            break-inside: avoid;
          }
        }
      `}} />
      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
}
