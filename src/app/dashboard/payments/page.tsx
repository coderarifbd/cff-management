'use client';
import { useState, useEffect, useCallback } from 'react';
import { Search, AlertCircle, CheckCircle, Plus, Copy, X, Edit2, Filter, Trash2, AlertTriangle, Calendar, Wallet, DollarSign, ArrowRight, User, Activity, Receipt } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import InvoiceModal, { InvoiceData, makeInvoiceNo } from '@/components/InvoiceModal';

export default function PaymentsPage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('payments', 'EDIT');
  const canDelete = hasPermission('payments', 'FULL');

  const [payments, setPayments] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);

  // Filters
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const [selectedMonths, setSelectedMonths] = useState<number[]>([currentMonth]);
  const [selectedYears, setSelectedYears] = useState<number[]>([currentYear]);

  // Form states
  const [addForm, setAddForm] = useState({ userId: '', month: currentMonth, year: currentYear, amount: 500, fine: 0, isPaid: false, notes: '', paidAt: `${currentYear}-${String(currentMonth).padStart(2, '0')}-10` });
  const [bulkForm, setBulkForm] = useState({ month: currentMonth, year: currentYear, amount: 500 });
  const [editForm, setEditForm] = useState({ id: '', amount: 0, fine: 0, isPaid: false, notes: '', userName: '', memberNo: '', month: 1, year: 2026, paidAt: '' });

  // History state
  const [memberHistory, setMemberHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchPayments = useCallback(async (silent = false) => {
    if (selectedMonths.length === 0 || selectedYears.length === 0) {
      setPayments([]);
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      let url = `/api/payments?months=${selectedMonths.join(',')}&years=${selectedYears.join(',')}`;
      
      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) setPayments(data);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedMonths, selectedYears]);

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/members?membersOnly=true');
      const data = await res.json();
      if (Array.isArray(data)) setMembers(data.filter((m: any) => m.status === 'ACTIVE'));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    if (addForm.userId) {
      const fetchHistory = async () => {
        setHistoryLoading(true);
        try {
          const res = await fetch(`/api/payments?userId=${addForm.userId}`);
          const data = await res.json();
          if (Array.isArray(data)) setMemberHistory(data);
        } catch(err) {
          console.error(err);
        } finally {
          setHistoryLoading(false);
        }
      };
      fetchHistory();
    } else {
      setMemberHistory([]);
    }
  }, [addForm.userId]);

  const handleMarkPaid = async (id: string) => {
    try {
      const paymentToMark = payments.find(p => p.id === id);
      const defaultPaidAt = paymentToMark 
        ? new Date(paymentToMark.year, paymentToMark.month - 1, 10).toISOString()
        : new Date().toISOString();

      setPayments(prev => prev.map(p => p.id === id ? { ...p, isPaid: true, paidAt: defaultPaidAt } : p));
      
      const res = await fetch(`/api/payments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPaid: true, paidAt: defaultPaidAt })
      });
      if (res.ok) {
        if (paymentToMark) {
          openPaymentInvoice({ ...paymentToMark, isPaid: true, paidAt: defaultPaidAt });
        }
        await fetchPayments(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openPaymentInvoice = (payment: any) => {
    const memberObj = payment.user || members.find(m => m.id === payment.userId);
    const items = [
      {
        label: `Monthly Membership Fee (${monthNames[(payment.month || 1) - 1]} ${payment.year})`,
        amount: Number(payment.amount || 0),
      },
    ];
    if (Number(payment.fine || 0) > 0) {
      items.push({
        label: 'Late Payment Fine',
        amount: Number(payment.fine),
      });
    }
    const txDate = payment.paidAt || payment.createdAt || new Date().toISOString();
    setActiveInvoice({
      kind: 'MEMBER_PAYMENT',
      invoiceNo: makeInvoiceNo('RCP-PAY', payment.id, txDate),
      date: txDate,
      status: payment.isPaid ? 'PAID' : 'DUE',
      partyTitle: memberObj?.name || 'Member',
      partySubtitle: memberObj?.memberNo ? `Member ID: ${memberObj.memberNo}` : undefined,
      partyExtra: memberObj?.phone || undefined,
      metaPeriod: `${monthNames[(payment.month || 1) - 1]} ${payment.year}`,
      items,
      totalAmount: Number(payment.amount || 0) + Number(payment.fine || 0),
      note: payment.notes || undefined,
      partySignLabel: { en: 'Member / Payer', bn: 'সদস্য / প্রদানকারী' },
    });
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...addForm,
          paidAt: addForm.isPaid && addForm.paidAt ? new Date(addForm.paidAt).toISOString() : null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setShowAddModal(false);
      if (data && data.isPaid) {
        const memberObj = members.find(m => m.id === (data.userId || addForm.userId));
        openPaymentInvoice({ ...data, user: data.user || memberObj });
      }
      await fetchPayments(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payments/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bulkForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      alert(data.message);
      setShowBulkModal(false);
      await fetchPayments(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const openEditModal = (payment: any) => {
    setEditForm({
      id: payment.id,
      amount: payment.amount,
      fine: payment.fine,
      isPaid: payment.isPaid,
      notes: payment.notes || '',
      userName: payment.user?.name || 'Unknown',
      memberNo: payment.user?.memberNo || '',
      month: payment.month,
      year: payment.year,
      paidAt: payment.paidAt 
        ? new Date(payment.paidAt).toISOString().split('T')[0] 
        : `${payment.year}-${String(payment.month).padStart(2, '0')}-10`
    });
    setError('');
    setShowEditModal(true);
  };

  const handleEditPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/payments/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: editForm.amount,
          fine: editForm.fine,
          isPaid: editForm.isPaid,
          notes: editForm.notes,
          paidAt: editForm.isPaid && editForm.paidAt ? new Date(editForm.paidAt).toISOString() : null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPayments(prev => prev.map(p => p.id === editForm.id ? { ...p, amount: editForm.amount, fine: editForm.fine, isPaid: editForm.isPaid, notes: editForm.notes, paidAt: editForm.isPaid && editForm.paidAt ? new Date(editForm.paidAt).toISOString() : null } : p));
      setShowEditModal(false);
      await fetchPayments(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitLoading(true);
    try {
      const res = await fetch(`/api/payments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchPayments(true);
        setDeleteId(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitLoading(false);
    }
  };

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const startYear = 2019;
  const maxYear = new Date().getFullYear() + 1;
  const yearsList = Array.from({ length: maxYear - startYear + 1 }, (_, i) => startYear + i);

  const totalBaseCollected = payments.reduce((sum, p) => p.isPaid ? sum + p.amount : sum, 0);
  const totalFineCollected = payments.reduce((sum, p) => p.isPaid ? sum + p.fine : sum, 0);
  const totalCollected = totalBaseCollected + totalFineCollected;
  const totalDue = payments.reduce((sum, p) => !p.isPaid ? sum + (p.amount + p.fine) : sum, 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>Payments</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.2rem' }}>Monitor and manage monthly membership fees and penalties.</p>
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-outline" onClick={() => { setError(''); setShowBulkModal(true); }}>
              <Copy size={16} /> Bulk Generate
            </button>
            <button className="btn btn-primary" onClick={() => { setError(''); setShowAddModal(true); }}>
              <Plus size={16} /> Add Payment
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Checkbox Filters Card */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={18} className="text-primary" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>Filter Registry</h3>
          </div>
          <button 
            className="btn btn-outline" 
            style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', height: 'auto' }}
            onClick={() => {
              setSelectedMonths([new Date().getMonth() + 1]);
              setSelectedYears([new Date().getFullYear()]);
            }}
          >
            Reset Filters
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Months */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label className="reset-label" style={{ marginBottom: 0, fontWeight: 700 }}>Select Months</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  type="button" 
                  style={{ background: 'none', border: 'none', color: 'var(--primary-light)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => setSelectedMonths([1,2,3,4,5,6,7,8,9,10,11,12])}
                >
                  Select All
                </button>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>|</span>
                <button 
                  type="button" 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => setSelectedMonths([])}
                >
                  Clear All
                </button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.5rem', background: 'rgba(255,255,255,0.01)', padding: '0.875rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
              {monthNames.map((m, i) => {
                const monthVal = i + 1;
                const isChecked = selectedMonths.includes(monthVal);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setSelectedMonths(prev => 
                        prev.includes(monthVal) 
                          ? prev.filter(v => v !== monthVal) 
                          : [...prev, monthVal]
                      );
                    }}
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: '1px solid',
                      background: isChecked ? 'rgba(21, 128, 61, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                      borderColor: isChecked ? 'var(--primary)' : 'var(--border)',
                      color: isChecked ? 'var(--primary-light)' : 'var(--text-muted)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = isChecked ? 'rgba(21, 128, 61, 0.25)' : 'rgba(255, 255, 255, 0.08)';
                      if (!isChecked) {
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                        e.currentTarget.style.color = 'var(--text-main)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = isChecked ? 'rgba(21, 128, 61, 0.15)' : 'rgba(255, 255, 255, 0.02)';
                      e.currentTarget.style.borderColor = isChecked ? 'var(--primary)' : 'var(--border)';
                      e.currentTarget.style.color = isChecked ? 'var(--primary-light)' : 'var(--text-muted)';
                    }}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Years */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label className="reset-label" style={{ marginBottom: 0, fontWeight: 700 }}>Select Years</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  type="button" 
                  style={{ background: 'none', border: 'none', color: 'var(--primary-light)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => setSelectedYears(yearsList)}
                >
                  Select All
                </button>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>|</span>
                <button 
                  type="button" 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => setSelectedYears([])}
                >
                  Clear All
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', background: 'rgba(255,255,255,0.01)', padding: '0.875rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
              {yearsList.map((y) => {
                const isChecked = selectedYears.includes(y);
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => {
                      setSelectedYears(prev => 
                        prev.includes(y) 
                          ? prev.filter(v => v !== y) 
                          : [...prev, y]
                      );
                    }}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: '1px solid',
                      background: isChecked ? 'rgba(21, 128, 61, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                      borderColor: isChecked ? 'var(--primary)' : 'var(--border)',
                      color: isChecked ? 'var(--primary-light)' : 'var(--text-muted)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = isChecked ? 'rgba(21, 128, 61, 0.25)' : 'rgba(255, 255, 255, 0.08)';
                      if (!isChecked) {
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                        e.currentTarget.style.color = 'var(--text-main)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = isChecked ? 'rgba(21, 128, 61, 0.15)' : 'rgba(255, 255, 255, 0.02)';
                      e.currentTarget.style.borderColor = isChecked ? 'var(--primary)' : 'var(--border)';
                      e.currentTarget.style.color = isChecked ? 'var(--primary-light)' : 'var(--text-muted)';
                    }}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Policy Card (Full Width, Low Height) */}
      <div className="card" style={{ background: 'rgba(245, 158, 11, 0.03)', borderColor: 'rgba(245, 158, 11, 0.15)', display: 'flex', flexDirection: 'row', gap: '1.25rem', padding: '1rem 1.5rem', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <AlertCircle size={20} />
        </div>
        <div>
          <h4 style={{ fontWeight: 700, color: '#f59e0b', fontSize: '0.9rem', margin: 0 }}>Late Fine Policy</h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '2px 0 0 0', lineHeight: 1.3 }}>৳100 auto-applied for payments after the 10th of each month.</p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: '2.5rem' }}>
        <div className="card stat-card" style={{ background: 'rgba(34, 197, 94, 0.05)', borderColor: 'rgba(34, 197, 94, 0.2)' }}>
          <div className="stat-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}><CheckCircle size={24} /></div>
          <div className="stat-info">
            <h3>Collected (Base)</h3>
            <p>৳ {totalBaseCollected.toLocaleString()}</p>
          </div>
        </div>
        <div className="card stat-card" style={{ background: 'rgba(59, 130, 246, 0.05)', borderColor: 'rgba(59, 130, 246, 0.2)' }}>
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}><DollarSign size={24} /></div>
          <div className="stat-info">
            <h3>Collected (Fine)</h3>
            <p>৳ {totalFineCollected.toLocaleString()}</p>
          </div>
        </div>
        <div className="card stat-card" style={{ background: 'rgba(168, 85, 247, 0.05)', borderColor: 'rgba(168, 85, 247, 0.2)' }}>
          <div className="stat-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}><Wallet size={24} /></div>
          <div className="stat-info">
            <h3>Total Collected</h3>
            <p>৳ {totalCollected.toLocaleString()}</p>
          </div>
        </div>
        <div className="card stat-card" style={{ background: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
          <div className="stat-icon" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}><AlertCircle size={24} /></div>
          <div className="stat-info">
            <h3>Total Outstanding</h3>
            <p>৳ {totalDue.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Member Information</th>
                <th>Billing Period</th>
                <th>Collection Details</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Management</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}><td colSpan={5} className="skeleton" style={{ height: '70px' }}></td></tr>
                ))
              ) : payments.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>No collection records found.</td></tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                          {payment.user?.name?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{payment.user?.name || 'Deleted User'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{payment.user?.memberNo || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                        <Calendar size={14} className="text-muted" />
                        {monthNames[payment.month - 1]} {payment.year}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>৳ {(payment.amount + payment.fine).toLocaleString()}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          Base: ৳{payment.amount.toLocaleString()} {payment.fine > 0 && <span style={{ color: '#ef4444' }}>+ Fine: ৳{payment.fine.toLocaleString()}</span>}
                        </div>
                        {payment.notes && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Edit2 size={12} /> {payment.notes}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${payment.isPaid ? 'badge-success' : 'badge-danger'}`} style={{ letterSpacing: '0.025em' }}>
                        {payment.isPaid ? 'CONFIRMED' : 'DUE'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                        <button
                          className="btn btn-outline"
                          style={{ width: 32, height: 32, padding: 0, color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.25)' }}
                          onClick={() => openPaymentInvoice(payment)}
                          title="View / Download Invoice"
                        >
                          <Receipt size={14} />
                        </button>
                        {canEdit && (
                          <button className="btn btn-outline" style={{ width: 32, height: 32, padding: 0 }} onClick={() => openEditModal(payment)} title="Edit Record">
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button className="btn btn-outline" style={{ width: 32, height: 32, padding: 0, color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={() => setDeleteId(payment.id)} title="Delete Record">
                            <Trash2 size={14} />
                          </button>
                        )}
                        {!payment.isPaid ? (
                          canEdit ? (
                            <button className="btn btn-primary" style={{ padding: '0.4rem 0.875rem', fontSize: '0.75rem' }} onClick={() => handleMarkPaid(payment.id)}>
                              Collect
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '0 0.5rem' }}>DUE</span>
                          )
                        ) : (
                          <div style={{ color: '#22c55e', display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: 600, padding: '0 0.5rem' }}>
                            <CheckCircle size={14} /> {formatDate(payment.paidAt)}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mobile-only" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="card skeleton" style={{ height: '220px', borderRadius: '16px' }}></div>
            ))
          ) : payments.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
              No collection records found.
            </div>
          ) : (
            payments.map((payment) => (
              <div key={payment.id} className="card" style={{
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                border: '1px solid var(--border)',
                background: 'var(--card-bg, rgba(30, 41, 59, 0.5))'
              }}>
                {/* Header: Member Avatar & Name / Member No */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                      {payment.user?.name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'white' }}>{payment.user?.name || 'Deleted User'}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{payment.user?.memberNo || '—'}</div>
                    </div>
                  </div>
                  <span className={`badge ${payment.isPaid ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                    {payment.isPaid ? 'CONFIRMED' : 'DUE'}
                  </span>
                </div>

                {/* Body Details */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '1fr 1fr', 
                  gap: '1rem', 
                  padding: '0.875rem 0', 
                  borderTop: '1px solid var(--border)', 
                  borderBottom: '1px solid var(--border)' 
                }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Billing Period</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.85rem', fontWeight: 600, color: 'white' }}>
                      <Calendar size={12} className="text-muted" />
                      {monthNames[payment.month - 1]} {payment.year}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Collection Details</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>৳ {(payment.amount + payment.fine).toLocaleString()}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.125rem' }}>
                      Base: ৳{payment.amount.toLocaleString()} {payment.fine > 0 && <span style={{ color: '#ef4444' }}>+ Fine: ৳{payment.fine.toLocaleString()}</span>}
                    </div>
                  </div>

                  {payment.notes && (
                    <div style={{ gridColumn: 'span 2', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.5rem', borderRadius: '6px' }}>
                      <Edit2 size={12} /> Remarks: {payment.notes}
                    </div>
                  )}
                </div>

                {/* Footer: Date & Management Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    {payment.isPaid ? (
                      <div style={{ color: '#22c55e', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                        <CheckCircle size={12} /> {formatDate(payment.paidAt)}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Pending Payment</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button
                      className="btn btn-outline"
                      style={{ width: 32, height: 32, padding: 0, color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.25)' }}
                      onClick={() => openPaymentInvoice(payment)}
                      title="View / Download Invoice"
                    >
                      <Receipt size={14} />
                    </button>
                    {canEdit && (
                      <button className="btn btn-outline" style={{ width: 32, height: 32, padding: 0 }} onClick={() => openEditModal(payment)} title="Edit Record">
                        <Edit2 size={14} />
                      </button>
                    )}
                    {canDelete && (
                      <button className="btn btn-outline" style={{ width: 32, height: 32, padding: 0, color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={() => setDeleteId(payment.id)} title="Delete Record">
                        <Trash2 size={14} />
                      </button>
                    )}
                    {!payment.isPaid && canEdit && (
                      <button className="btn btn-primary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', height: 32 }} onClick={() => handleMarkPaid(payment.id)}>
                        Collect
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Payment Modal */}
      {showEditModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1.5rem' }} onClick={() => setShowEditModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', background: 'var(--background)', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>Adjust Record</h3>
              <button onClick={() => setShowEditModal(false)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', width: 36, height: 36, borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', transition: 'all 0.2s' }}><X size={20} /></button>
            </div>
            
            <div style={{ marginBottom: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
               <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                 {editForm.userName.charAt(0).toUpperCase()}
               </div>
               <div>
                 <p style={{ fontWeight: 700, color: 'white', fontSize: '0.95rem' }}>{editForm.userName}</p>
                 <p style={{ fontSize: '0.75rem', color: 'var(--primary-light)' }}>{monthNames[editForm.month - 1]} {editForm.year} Statement</p>
               </div>
            </div>

            {error && <div className="reset-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
            <form onSubmit={handleEditPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="reset-label">Base Fee (৳)</label>
                  <input type="number" className="input" value={editForm.amount} onChange={e => setEditForm({...editForm, amount: parseInt(e.target.value) || 0})} required />
                </div>
                <div>
                  <label className="reset-label">Penalty (৳)</label>
                  <input type="number" className="input" value={editForm.fine} onChange={e => setEditForm({...editForm, fine: parseInt(e.target.value) || 0})} required />
                </div>
              </div>
              
              <div>
                <label className="reset-label">Remarks / Notes</label>
                <input type="text" className="input" value={editForm.notes} onChange={e => setEditForm({...editForm, notes: e.target.value})} placeholder="Optional notes" />
              </div>

              <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={editForm.isPaid} 
                    onChange={e => {
                      const checked = e.target.checked;
                      setEditForm({
                        ...editForm,
                        isPaid: checked,
                        paidAt: checked ? (editForm.paidAt || new Date().toISOString().split('T')[0]) : ''
                      });
                    }} 
                    style={{ width: 18, height: 18 }} 
                  />
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Mark as Verified Payment</span>
                </label>
              </div>

              {editForm.isPaid && (
                <div>
                  <label className="reset-label">Payment Date *</label>
                  <input 
                    type="date" 
                    className="input" 
                    required 
                    value={editForm.paidAt} 
                    onChange={e => setEditForm({...editForm, paidAt: e.target.value})} 
                  />
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>Discard</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading} style={{ flex: 1 }}>{submitLoading ? 'Updating...' : 'Apply Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1.5rem' }} onClick={() => setShowAddModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>Create Transaction</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', width: 36, height: 36, borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}><X size={20} /></button>
            </div>

            {error && <div className="reset-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
            
            <form onSubmit={handleAddPayment} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label className="reset-label">Associate Member</label>
                <div style={{ position: 'relative' }}>
                  <User style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={16} />
                  <select className="input" style={{ paddingLeft: '2.75rem' }} required value={addForm.userId} onChange={e => setAddForm({...addForm, userId: e.target.value})}>
                    <option value="">-- Search and Select Member --</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name} ({m.memberNo})</option>)}
                  </select>
                </div>

                {addForm.userId && (
                  <div style={{ marginTop: '1.25rem', padding: '1.25rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <Activity size={14} className="text-primary" />
                      <h4 style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Payment History</h4>
                    </div>
                    {historyLoading ? (
                      <div className="skeleton" style={{ height: '60px' }}></div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {(() => {
                          const prevMonths = [];
                          let m = addForm.month;
                          let y = addForm.year;
                          for (let i = 0; i < 3; i++) {
                            m -= 1;
                            if (m === 0) { m = 12; y -= 1; }
                            prevMonths.push({ month: m, year: y });
                          }
                          
                          return prevMonths.map((pm, idx) => {
                            const record = memberHistory.find(h => h.month === pm.month && h.year === pm.year);
                            return (
                              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}>
                                  <span style={{ fontWeight: 600 }}>{monthNames[pm.month - 1]} {pm.year}</span>
                                  {record ? (
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                      <span className={`badge ${record.isPaid ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem' }}>
                                        {record.isPaid ? 'PAID' : 'DUE'}
                                      </span>
                                      <span style={{ fontWeight: 700, fontSize: '0.75rem' }}>৳{record.amount + record.fine}</span>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No record found</span>
                                  )}
                                </div>
                                {record?.notes && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    <Edit2 size={10} /> {record.notes}
                                  </div>
                                )}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div>
                  <label className="reset-label">Collection Period</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <select 
                      className="input" 
                      value={addForm.month} 
                      onChange={e => {
                        const m = parseInt(e.target.value);
                        setAddForm({
                          ...addForm,
                          month: m,
                          paidAt: `${addForm.year}-${String(m).padStart(2, '0')}-10`
                        });
                      }}
                    >
                      {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                    </select>
                    <input 
                      type="number" 
                      className="input" 
                      value={addForm.year} 
                      onChange={e => {
                        const y = parseInt(e.target.value) || new Date().getFullYear();
                        setAddForm({
                          ...addForm,
                          year: y,
                          paidAt: `${y}-${String(addForm.month).padStart(2, '0')}-10`
                        });
                      }} 
                      style={{ width: '90px' }} 
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label className="reset-label">Amounts (৳)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input type="number" className="input" value={addForm.amount} onChange={e => setAddForm({...addForm, amount: parseInt(e.target.value) || 0})} placeholder="Fee" />
                    <input type="number" className="input" value={addForm.fine} onChange={e => setAddForm({...addForm, fine: parseInt(e.target.value) || 0})} placeholder="Fine" />
                  </div>
                </div>
              </div>

              <div>
                <label className="reset-label">Remarks / Notes</label>
                <input type="text" className="input" value={addForm.notes} onChange={e => setAddForm({...addForm, notes: e.target.value})} placeholder="Optional notes" />
              </div>

              <div style={{ padding: '1rem', background: 'rgba(34, 197, 94, 0.03)', border: '1px solid rgba(34, 197, 94, 0.1)', borderRadius: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={addForm.isPaid} 
                    onChange={e => {
                      const checked = e.target.checked;
                      setAddForm({
                        ...addForm,
                        isPaid: checked,
                        paidAt: checked ? new Date().toISOString().split('T')[0] : ''
                      });
                    }} 
                    style={{ width: 20, height: 20 }} 
                  />
                  <div>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'white' }}>Instant Receipt</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mark as paid and generate transaction timestamp.</p>
                  </div>
                </label>
              </div>

              {addForm.isPaid && (
                <div>
                  <label className="reset-label">Payment Date *</label>
                  <input 
                    type="date" 
                    className="input" 
                    required 
                    value={addForm.paidAt} 
                    onChange={e => setAddForm({...addForm, paidAt: e.target.value})} 
                  />
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading} style={{ minWidth: '150px' }}>
                  {submitLoading ? 'Processing...' : 'Secure Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Generate Modal */}
      {showBulkModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1.5rem' }} onClick={() => setShowBulkModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 72, height: 72, background: 'rgba(34, 197, 94, 0.1)', color: 'var(--primary-light)', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <Copy size={36} />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem' }}>Bulk Operations</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '2rem' }}>
              This will batch-generate fee records for all <strong>ACTIVE</strong> members for the specified period.
            </p>

            {error && <div className="reset-error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
            
            <form onSubmit={handleBulkGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', textAlign: 'left' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="reset-label">Target Month</label>
                  <select className="input" value={bulkForm.month} onChange={e => setBulkForm({...bulkForm, month: parseInt(e.target.value)})}>
                    {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="reset-label">Year</label>
                  <input type="number" className="input" value={bulkForm.year} onChange={e => setBulkForm({...bulkForm, year: parseInt(e.target.value)})} />
                </div>
              </div>
              <div>
                <label className="reset-label">Standard Assessment (৳)</label>
                <div style={{ position: 'relative' }}>
                  <DollarSign style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} size={16} />
                  <input type="number" className="input" style={{ paddingLeft: '2.5rem' }} value={bulkForm.amount} onChange={e => setBulkForm({...bulkForm, amount: parseInt(e.target.value) || 0})} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowBulkModal(false)} style={{ flex: 1 }}>Discard</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading} style={{ flex: 1.5 }}>
                  {submitLoading ? 'Generating...' : 'Start Process'} <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, padding: '1.5rem' }} onClick={() => setDeleteId(null)}>
          <div className="card" style={{ width: '100%', maxWidth: '380px', padding: '2.5rem', textAlign: 'center', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 72, height: 72, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <AlertTriangle size={36} />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem' }}>Delete Entry?</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem', fontSize: '0.875rem', lineHeight: 1.6 }}>
              This record will be permanently purged from the registry. This may impact financial reporting.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeleteId(null)} disabled={submitLoading}>
                Go Back
              </button>
              <button className="btn" style={{ flex: 1, background: '#ef4444', color: 'white', border: 'none' }} onClick={() => handleDelete(deleteId)} disabled={submitLoading}>
                {submitLoading ? 'Purging...' : 'Delete Forever'}
              </button>
            </div>
          </div>
        </div>
      )}
      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
}
