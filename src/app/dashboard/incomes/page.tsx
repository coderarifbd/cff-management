'use client';
import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Wallet, AlertTriangle, Search, Receipt } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import InvoiceModal, { InvoiceData, makeInvoiceNo } from '@/components/InvoiceModal';

export default function IncomesPage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('incomes', 'EDIT');
  const canDelete = hasPermission('incomes', 'FULL');

  const [incomes, setIncomes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);

  const openIncomeInvoice = (inc: any) => {
    setActiveInvoice({
      kind: 'OTHER_INCOME',
      invoiceNo: makeInvoiceNo('RCP-INC', inc.id, inc.date),
      date: inc.date || new Date(),
      status: 'RECEIVED',
      partyTitle: inc.title || inc.category || 'Other Income',
      partySubtitle: inc.category,
      metaCategory: inc.category,
      items: [
        {
          label: inc.title || `${inc.category} Income`,
          sublabel: inc.description?.trim() || inc.category,
          amount: Number(inc.amount) || 0,
        },
      ],
      totalAmount: Number(inc.amount) || 0,
      isOutflow: false,
      note: inc.description?.trim() || undefined,
      partySignLabel: { en: 'Donor / Source', bn: 'দাতা / প্রদানকারী' },
    });
  };

  // Forms
  const [addForm, setAddForm] = useState({ title: '', category: 'Donation', amount: 0, description: '', date: new Date().toISOString().split('T')[0] });
  const [addCustomCat, setAddCustomCat] = useState(false);

  const [manageForm, setManageForm] = useState({ id: '', title: '', category: 'Donation', amount: 0, description: '', date: '' });
  const [manageCustomCat, setManageCustomCat] = useState(false);

  const uniqueCategories = Array.from(new Set(['Donation', 'Sponsorship', 'Bank Interest', 'Settlement Reversal', ...incomes.map(e => e.category)]));
  
  // Search and Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [selectedYear, setSelectedYear] = useState('ALL');

  const fetchIncomes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/incomes');
      const data = await res.json();
      if (Array.isArray(data)) setIncomes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncomes();
  }, []);

  // Filter Helpers
  const availableYears = Array.from(new Set(incomes.map(e => new Date(e.date).getFullYear()))).sort((a, b) => b - a);
  const months = [
    { name: 'January', value: 0 }, { name: 'February', value: 1 }, { name: 'March', value: 2 },
    { name: 'April', value: 3 }, { name: 'May', value: 4 }, { name: 'June', value: 5 },
    { name: 'July', value: 6 }, { name: 'August', value: 7 }, { name: 'September', value: 8 },
    { name: 'October', value: 9 }, { name: 'November', value: 10 }, { name: 'December', value: 11 }
  ];

  // Filtering Logic
  const filteredIncomes = incomes.filter(inc => {
    const incDate = new Date(inc.date);
    const matchesSearch = inc.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         inc.description?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         inc.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || inc.category === categoryFilter;
    const matchesMonth = selectedMonth === 'ALL' || incDate.getMonth() === parseInt(selectedMonth);
    const matchesYear = selectedYear === 'ALL' || incDate.getFullYear() === parseInt(selectedYear);
    
    return matchesSearch && matchesCategory && matchesMonth && matchesYear;
  });

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch('/api/incomes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setShowAddModal(false);
      setAddForm({ title: '', category: 'Donation', amount: 0, description: '', date: new Date().toISOString().split('T')[0] });
      await fetchIncomes();
      openIncomeInvoice(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const openManageModal = (inc: any) => {
    setManageForm({
      id: inc.id,
      title: inc.title || '',
      category: inc.category,
      amount: inc.amount,
      description: inc.description || '',
      date: new Date(inc.date).toISOString().split('T')[0]
    });
    setError('');
    setShowManageModal(true);
  };

  const handleManageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/incomes/${manageForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(manageForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setShowManageModal(false);
      await fetchIncomes();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitLoading(true);
    try {
      const res = await fetch(`/api/incomes/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchIncomes();
        setDeleteId(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Other Incomes / Extra Funds</h2>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={18} style={{ marginRight: '0.5rem' }} /> Add Income
          </button>
        )}
      </div>

      {/* Search & Filter Section */}
      <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="input" 
            style={{ paddingLeft: '2.75rem' }}
            placeholder="Search incomes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={{ flex: '1 1 160px', minWidth: '130px' }}>
          <select 
            className="input" 
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {uniqueCategories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: '1 1 140px', minWidth: '120px' }}>
          <select 
            className="input" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="ALL">All Months</option>
            {months.map(m => (
              <option key={m.value} value={m.value}>{m.name}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
          <select 
            className="input" 
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            <option value="ALL">All Years</option>
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Category</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center' }}>Loading incomes...</td></tr>
              ) : filteredIncomes.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center' }}>No extra income records found.</td></tr>
              ) : (
                filteredIncomes.map((income) => (
                  <tr key={income.id}>
                    <td>{formatDate(income.date)}</td>
                    <td style={{ fontWeight: 600 }}>{income.title}</td>
                    <td>
                      <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--primary-light)' }}>
                        {income.category}
                      </span>
                    </td>
                    <td>{income.description || '-'}</td>
                    <td style={{ fontWeight: 600, color: 'var(--success)' }}>+ ৳ {income.amount}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                          onClick={() => openIncomeInvoice(income)}
                          title="Generate / Download Receipt"
                        >
                          <Receipt size={14} />
                        </button>
                        {canEdit && (
                          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => openManageModal(income)} title="Edit">
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => setDeleteId(income.id)} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredIncomes.length > 0 && (
              <tfoot>
                <tr style={{ background: 'rgba(255, 255, 255, 0.02)', fontWeight: 700 }}>
                  <td colSpan={4} style={{ textAlign: 'right', padding: '1.25rem' }}>Total Filtered Incomes:</td>
                  <td style={{ color: 'var(--success)', padding: '1.25rem', fontSize: '1.125rem' }}>+ ৳ {filteredIncomes.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <div className="mobile-only" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="card skeleton" style={{ height: '180px', borderRadius: '16px' }}></div>
            ))
          ) : filteredIncomes.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
              No extra income records found.
            </div>
          ) : (
            <>
              {filteredIncomes.map((income) => (
                <div key={income.id} className="card" style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.875rem',
                  border: '1px solid var(--border)',
                  background: 'var(--card-bg, rgba(30, 41, 59, 0.5))'
                }}>
                  {/* Header: Date & Amount */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'white' }}>{formatDate(income.date)}</div>
                    <div style={{ fontWeight: 700, color: 'var(--success)', fontSize: '1rem' }}>+ ৳ {income.amount}</div>
                  </div>

                  {/* Body: Title, Category & Description */}
                  <div style={{ 
                    padding: '0.75rem 0', 
                    borderTop: '1px solid var(--border)', 
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 700, color: 'white', fontSize: '0.9rem' }}>{income.title}</span>
                      <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--primary-light)', fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                        {income.category}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                      {income.description || 'No description provided'}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-outline"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 32, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary-light)', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                      onClick={() => openIncomeInvoice(income)}
                      title="Generate / Download Receipt"
                    >
                      <Receipt size={14} /> Invoice
                    </button>
                    {canEdit && (
                      <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 32, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }} onClick={() => openManageModal(income)} title="Edit">
                        <Edit2 size={14} /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: 32, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => setDeleteId(income.id)} title="Delete">
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Total Card */}
              <div className="card" style={{
                padding: '1.25rem',
                border: '1px solid var(--border)',
                background: 'rgba(255, 255, 255, 0.03)',
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
                fontSize: '0.9rem'
              }}>
                <span style={{ color: 'var(--text-muted)' }}>Total Filtered Incomes:</span>
                <span style={{ color: 'var(--success)', fontSize: '1.05rem' }}>+ ৳ {filteredIncomes.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Income Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1.5rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', maxHeight: '90vh', overflowY: 'auto', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.025em' }}>Add New Income</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', width: 36, height: 36, borderRadius: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}><X size={24} /></button>
            </div>
            {error && <div style={{ background: 'var(--danger)', color: 'white', padding: '0.5rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Income Title *</label>
                <input type="text" className="input" required value={addForm.title} onChange={e => setAddForm({...addForm, title: e.target.value})} placeholder="e.g. Eid Donation 2026" />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Category *</label>
                <select className="input" value={addCustomCat ? '__ADD_NEW__' : addForm.category} onChange={e => {
                  if (e.target.value === '__ADD_NEW__') {
                    setAddCustomCat(true);
                    setAddForm({...addForm, category: ''});
                  } else {
                    setAddCustomCat(false);
                    setAddForm({...addForm, category: e.target.value});
                  }
                }}>
                  {uniqueCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="__ADD_NEW__">+ Add new category</option>
                </select>
                {addCustomCat && (
                  <input type="text" className="input" required style={{ marginTop: '0.5rem' }} placeholder="Type new category..." value={addForm.category} onChange={e => setAddForm({...addForm, category: e.target.value})} />
                )}
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Description</label>
                <textarea className="input" style={{ minHeight: '80px', resize: 'vertical' }} value={addForm.description} onChange={e => setAddForm({...addForm, description: e.target.value})} placeholder="Optional details..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Amount (৳) *</label>
                  <input type="number" className="input" required min="1" value={addForm.amount} onChange={e => setAddForm({...addForm, amount: parseInt(e.target.value) || 0})} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Date *</label>
                  <input type="date" className="input" required value={addForm.date} onChange={e => setAddForm({...addForm, date: e.target.value})} />
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>{submitLoading ? 'Saving...' : 'Save Income'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Income Modal */}
      {showManageModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Edit Income</h3>
              <button onClick={() => setShowManageModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            {error && <div style={{ background: 'var(--danger)', color: 'white', padding: '0.5rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
            <form onSubmit={handleManageSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Income Title *</label>
                <input type="text" className="input" required value={manageForm.title} onChange={e => setManageForm({...manageForm, title: e.target.value})} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Category *</label>
                <select className="input" value={manageCustomCat ? '__ADD_NEW__' : manageForm.category} onChange={e => {
                  if (e.target.value === '__ADD_NEW__') {
                    setManageCustomCat(true);
                    setManageForm({...manageForm, category: ''});
                  } else {
                    setManageCustomCat(false);
                    setManageForm({...manageForm, category: e.target.value});
                  }
                }}>
                  {uniqueCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="__ADD_NEW__">+ Add new category</option>
                </select>
                {manageCustomCat && (
                  <input type="text" className="input" required style={{ marginTop: '0.5rem' }} placeholder="Type new category..." value={manageForm.category} onChange={e => setManageForm({...manageForm, category: e.target.value})} />
                )}
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Description</label>
                <textarea className="input" style={{ minHeight: '80px', resize: 'vertical' }} value={manageForm.description} onChange={e => setManageForm({...manageForm, description: e.target.value})} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Amount (৳) *</label>
                  <input type="number" className="input" required min="1" value={manageForm.amount} onChange={e => setManageForm({...manageForm, amount: parseInt(e.target.value) || 0})} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Date *</label>
                  <input type="date" className="input" required value={manageForm.date} onChange={e => setManageForm({...manageForm, date: e.target.value})} />
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowManageModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>{submitLoading ? 'Saving...' : 'Save Updates'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110 }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '2.5rem', textAlign: 'center', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
            <div style={{ width: 72, height: 72, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
              <AlertTriangle size={36} />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem', color: 'white' }}>Delete Income?</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem', fontSize: '0.9rem', lineHeight: '1.6' }}>
              Are you sure you want to delete this income record? This action cannot be undone and will decrease the net balance.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setDeleteId(null)} disabled={submitLoading}>
                Cancel
              </button>
              <button className="btn" style={{ flex: 1, background: '#ef4444', color: 'white', border: 'none' }} onClick={() => handleDelete(deleteId)} disabled={submitLoading}>
                {submitLoading ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      <InvoiceModal invoice={activeInvoice} onClose={() => setActiveInvoice(null)} />
    </div>
  );
}
