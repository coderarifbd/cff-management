'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Download,
  Printer,
  Calendar,
  TrendingUp,
  Eye,
  FileSpreadsheet,
  Check,
  X,
  RefreshCw,
  SlidersHorizontal,
  Languages
} from 'lucide-react';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import { formatDate } from '@/lib/utils';
import BankStatementDocument, { ReportFilters } from './BankStatementDocument';

export default function ReportsPage() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [monthlyMonth, setMonthlyMonth] = useState(currentMonth);
  const [monthlyYear, setMonthlyYear] = useState(currentYear);
  const [annualYear, setAnnualYear] = useState<number | 'ALL'>(currentYear);

  const [loadingType, setLoadingType] = useState('');
  const [minYear, setMinYear] = useState(2019);

  // Preview States
  const [previewData, setPreviewData] = useState<any>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewMeta, setPreviewMeta] = useState<{
    type: 'monthly' | 'annual';
    refCode: string;
    month: number;
    year: number | 'ALL';
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [activeReportType, setActiveReportType] = useState<'monthly' | 'annual'>('monthly');
  const [reportLang, setReportLang] = useState<'en' | 'bn'>('en');
  const [pageCount, setPageCount] = useState(1);

  const [filters, setFilters] = useState<ReportFilters>({
    invest: true,
    investReturn: true,
    profit: true,
    income: true,
    memberMonthly: true,
    otherIncome: true,
    expense: true
  });

  const handleSetThisMonth = () => {
    setMonthlyMonth(currentMonth);
    setMonthlyYear(currentYear);
  };

  const handleSetLastMonth = () => {
    if (currentMonth === 1) {
      setMonthlyMonth(12);
      setMonthlyYear(currentYear - 1);
    } else {
      setMonthlyMonth(currentMonth - 1);
      setMonthlyYear(currentYear);
    }
  };

  const handleSetThisYear = () => {
    setAnnualYear(currentYear);
  };

  const handleSetLastYear = () => {
    setAnnualYear(currentYear - 1);
  };

  const handleSelectAllFilters = () => {
    setFilters({
      invest: true,
      investReturn: true,
      profit: true,
      income: true,
      memberMonthly: true,
      otherIncome: true,
      expense: true
    });
  };

  const handleClearAllFilters = () => {
    setFilters({
      invest: false,
      investReturn: false,
      profit: false,
      income: false,
      memberMonthly: false,
      otherIncome: false,
      expense: false
    });
  };

  useEffect(() => {
    fetch('/api/reports/years')
      .then(res => res.json())
      .then(data => {
        if (data.minYear) setMinYear(data.minYear);
      })
      .catch(console.error);
  }, []);

  // Generate dynamic years from database minimum to currentYear + 1
  const years = Array.from({ length: currentYear - minYear + 2 }, (_, i) => currentYear + 1 - i);

  const months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  const fetchReportData = useCallback(async (type: 'monthly' | 'annual') => {
    let url = `/api/reports?type=${type}`;
    if (type === 'monthly') url += `&month=${monthlyMonth}&year=${monthlyYear}`;
    if (type === 'annual') url += `&year=${annualYear}`;

    url += `&_t=${new Date().getTime()}`; // Cache buster

    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch data');
    return await res.json();
  }, [monthlyMonth, monthlyYear, annualYear]);

  const handleViewReport = useCallback(async (type: 'monthly' | 'annual') => {
    setActiveReportType(type);
    setPreviewLoading(true);
    setPreviewData(null);
    setExpandedMember(null);
    try {
      const data = await fetchReportData(type);
      const monthObj = months.find(m => m.value === monthlyMonth);
      const title =
        type === 'monthly'
          ? `Monthly Statement — ${monthObj?.label} ${monthlyYear}`
          : annualYear === 'ALL'
            ? 'All-Time Audit Statement (All Years)'
            : `Annual Audit Statement — ${annualYear}`;
      const refCode =
        type === 'monthly'
          ? `CFF-${monthlyYear}-${String(monthlyMonth).padStart(2, '0')}`
          : annualYear === 'ALL'
            ? 'CFF-ALL-YEARS'
            : `CFF-${annualYear}-FY`;

      setPreviewData(data);
      setPreviewTitle(title);
      setPreviewMeta({
        type,
        refCode,
        month: monthlyMonth,
        year: type === 'monthly' ? monthlyYear : annualYear,
      });
    } catch (error) {
      alert('Failed to load preview');
    } finally {
      setPreviewLoading(false);
    }
  }, [fetchReportData, monthlyMonth, monthlyYear, annualYear, months]);

  const handleDownloadPDF = async (type: 'monthly' | 'annual') => {
    setLoadingType(`${type}-pdf`);
    try {
      // Ensure preview is loaded for the selected report & period
      const expectedYear = type === 'monthly' ? monthlyYear : annualYear;
      const isAlreadyLoaded =
        previewData &&
        previewMeta &&
        previewMeta.type === type &&
        previewMeta.year === expectedYear &&
        (type === 'annual' || previewMeta.month === monthlyMonth);

      if (!isAlreadyLoaded) {
        await handleViewReport(type);
        await new Promise(resolve => setTimeout(resolve, 900));
      } else {
        setExpandedMember(null);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      const pageElements = Array.from(
        document.querySelectorAll('#report-pages-container .a4-page')
      ) as HTMLElement[];

      if (pageElements.length === 0) {
        alert('Please click View first to load the report preview.');
        setLoadingType('');
        return;
      }

      const doc = new jsPDF('p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
      const pageHeight = doc.internal.pageSize.getHeight(); // 297mm

      for (let i = 0; i < pageElements.length; i++) {
        if (i > 0) doc.addPage();
        const el = pageElements[i];
        const canvas = await html2canvas(el, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          width: el.offsetWidth,
          height: el.offsetHeight,
        });
        const imgData = canvas.toDataURL('image/png');
        doc.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);
      }

      const fileTitle =
        type === 'monthly'
          ? `CFF_Monthly_Statement_${monthlyYear}_${String(monthlyMonth).padStart(2, '0')}`
          : annualYear === 'ALL'
            ? 'CFF_All_Years_Audit_Statement'
            : `CFF_Annual_Audit_Statement_${annualYear}`;

      doc.save(`${fileTitle}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setLoadingType('');
    }
  };

  const handleDownloadExcel = async (type: 'monthly' | 'annual') => {
    setLoadingType(`${type}-excel`);
    try {
      const data = await fetchReportData(type);
      const title =
        type === 'monthly'
          ? `Monthly_Report_${monthlyYear}_${monthlyMonth}`
          : annualYear === 'ALL'
            ? 'All_Years_Report'
            : `Annual_Report_${annualYear}`;

      const wb = XLSX.utils.book_new();

      // Collections Sheet (Member Income)
      if (filters.income) {
        const paidPayments = data.payments.filter((p: any) => p.isPaid).map((p: any) => ({
          'Member Name': p.user.name,
          'Member ID': p.user.memberNo,
          ...(type === 'annual' ? { 'Month': months[p.month - 1]?.label || p.month, 'Year': p.year } : {}),
          'Fee Amount': p.amount,
          'Late Fine': p.fine,
          'Total Collected': p.amount + p.fine,
          'Notes': p.notes || ''
        }));
        const wsCollections = XLSX.utils.json_to_sheet(paidPayments);
        XLSX.utils.book_append_sheet(wb, wsCollections, 'Member Income');
      }

      // Member-Wise Monthly Payment Matrix Sheet
      if (filters.memberMonthly) {
        const isAllYearsExcel = type === 'annual' && annualYear === 'ALL';
        const matrixMap = new Map<string, any>();
        const shortM = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        (data.payments || []).forEach((p: any) => {
          if (!p.user) return;
          const mKey = p.userId || p.user.id || p.user.memberNo || p.user.name;
          const rowKey = isAllYearsExcel ? `${p.year}::${mKey}` : String(mKey);
          if (!matrixMap.has(rowKey)) {
            const base: any = {
              'Member Name': p.user.name,
              'Member ID': p.user.memberNo || '-',
            };
            if (isAllYearsExcel) base['Year'] = p.year;
            shortM.forEach(m => { base[m] = 0; });
            base['Total'] = 0;
            base['Notes'] = '';
            matrixMap.set(rowKey, base);
          }
          const row = matrixMap.get(rowKey);
          if (p.isPaid && p.month >= 1 && p.month <= 12) {
            const amt = (p.amount || 0) + (p.fine || 0);
            row[shortM[p.month - 1]] += amt;
            row['Total'] += amt;
          }
          if (p.notes && String(p.notes).trim() && p.month >= 1 && p.month <= 12) {
            const noteEntry = `[${shortM[p.month - 1]}] ${String(p.notes).trim()}`;
            row['Notes'] = row['Notes'] ? `${row['Notes']} | ${noteEntry}` : noteEntry;
          }
        });

        const matrixRows = Array.from(matrixMap.values()).sort((a, b) => {
          if (isAllYearsExcel && a['Year'] !== b['Year']) return a['Year'] - b['Year'];
          return String(a['Member ID']).localeCompare(String(b['Member ID']), undefined, { numeric: true });
        });
        const wsMatrix = XLSX.utils.json_to_sheet(matrixRows);
        XLSX.utils.book_append_sheet(wb, wsMatrix, 'Member Monthly Matrix');
      }

      // Other Incomes Sheet
      if (filters.otherIncome) {
        const otherIncomesData = data.incomes.map((inc: any) => ({
          'Date': formatDate(inc.date),
          'Category': inc.category,
          'Description': inc.description,
          'Amount': inc.amount
        }));
        const wsOtherIncomes = XLSX.utils.json_to_sheet(otherIncomesData);
        XLSX.utils.book_append_sheet(wb, wsOtherIncomes, 'Other Income');
      }

      // Expenses Sheet
      if (filters.expense) {
        const expensesData = data.expenses.map((e: any) => ({
          'Date': formatDate(e.date),
          'Category': e.category,
          'Description': e.description,
          'Amount': e.amount
        }));
        const wsExpenses = XLSX.utils.json_to_sheet(expensesData);
        XLSX.utils.book_append_sheet(wb, wsExpenses, 'Expenses');
      }

      // Investments Sheet
      if (filters.invest) {
        const investmentsData = data.investments.map((inv: any) => ({
          'Date': formatDate(inv.date),
          'Investment Project': inv.title,
          'Type': inv.type || '-',
          'Amount Invested': inv.amount
        }));
        const wsInvestments = XLSX.utils.json_to_sheet(investmentsData);
        XLSX.utils.book_append_sheet(wb, wsInvestments, 'Investments');
      }

      // Returned Investments Sheet
      if (filters.investReturn) {
        const returnedData = (data.returnedInvestments || []).map((inv: any) => ({
          'Return Date': formatDate(inv.closeDate || inv.updatedAt),
          'Investment Project': inv.title,
          'Original Invested': inv.amount,
          'Amount Returned': inv.refund,
          'Total Profit': inv.profit || 0
        }));
        const wsReturned = XLSX.utils.json_to_sheet(returnedData);
        XLSX.utils.book_append_sheet(wb, wsReturned, 'Returned Investments');
      }

      // Profits Sheet
      if (filters.profit) {
        const profitSummaryArray = Object.values(data.profits.reduce((acc: any, p: any) => {
          const title = p.investment?.title || 'Unknown Project';
          if (!acc[title]) acc[title] = { title, amount: 0, count: 0 };
          acc[title].amount += p.amount;
          acc[title].count += 1;
          return acc;
        }, {}));

        const profitsData = profitSummaryArray.map((inv: any) => ({
          'Investment Project': inv.title,
          'Number of Payouts': inv.count,
          'Total Profit Generated': inv.amount
        }));
        const wsProfits = XLSX.utils.json_to_sheet(profitsData);
        XLSX.utils.book_append_sheet(wb, wsProfits, 'Investment Profits');
      }

      XLSX.writeFile(wb, `${title}.xlsx`);
    } catch (err) {
      console.error(err);
      alert('Failed to generate Excel');
    } finally {
      setLoadingType('');
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div className="no-print" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.35rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
            <FileText size={18} />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-main)' }}>
            Financial Reports &amp; Statements
          </h1>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Generate, preview, and export itemized monthly statements and aggregated annual audit reports.
        </p>
      </div>

      {/* Report Data Scope Filters */}
      <div className="card no-print" style={{ marginBottom: '1.75rem', padding: '1.25rem 1.5rem', background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <SlidersHorizontal size={16} className="text-primary" />
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Report Data Scope</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '0.15rem 0.5rem', borderRadius: '12px' }}>
              {Object.values(filters).filter(Boolean).length} of 7 active
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            {/* Report Label Language Toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <Languages size={14} className="text-primary" />
                Report Labels:
              </span>
              <div style={{
                display: 'inline-flex',
                padding: '2px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid var(--border)'
              }}>
                <button
                  type="button"
                  onClick={() => setReportLang('en')}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: reportLang === 'en' ? 600 : 400,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    background: reportLang === 'en' ? 'var(--primary)' : 'transparent',
                    color: reportLang === 'en' ? '#0b0f19' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setReportLang('bn')}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: reportLang === 'bn' ? 600 : 400,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    background: reportLang === 'bn' ? 'var(--primary)' : 'transparent',
                    color: reportLang === 'bn' ? '#0b0f19' : 'var(--text-muted)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  বাংলা
                </button>
              </div>
            </div>

            <span style={{ color: 'var(--border)' }}>|</span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={handleSelectAllFilters}
                style={{ fontSize: '0.75rem', color: 'var(--primary)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.2rem 0.4rem', fontWeight: 600 }}
              >
                Select All
              </button>
              <span style={{ color: 'var(--border)' }}>•</span>
              <button
                type="button"
                onClick={handleClearAllFilters}
                style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.2rem 0.4rem' }}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          {[
            { key: 'income', label: 'Member Income' },
            { key: 'memberMonthly', label: 'Member Monthly Payments' },
            { key: 'otherIncome', label: 'Other Income' },
            { key: 'expense', label: 'Expenses' },
            { key: 'invest', label: 'Investments' },
            { key: 'investReturn', label: 'Returned Investments' },
            { key: 'profit', label: 'Investment Profits' },
          ].map(f => {
            const isChecked = filters[f.key as keyof ReportFilters];
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilters({ ...filters, [f.key]: !isChecked })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.8125rem',
                  fontWeight: isChecked ? 600 : 400,
                  cursor: 'pointer',
                  border: isChecked ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border)',
                  background: isChecked ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                  color: isChecked ? '#34d399' : 'var(--text-muted)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isChecked ? 'var(--primary)' : 'rgba(255, 255, 255, 0.08)',
                  color: '#0b0f19',
                  transition: 'all 0.15s ease'
                }}>
                  {isChecked && <Check size={12} strokeWidth={3} />}
                </div>
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Generator Cards Grid */}
      <div className="grid-2 no-print">
        {/* Monthly Report Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                  <Calendar size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)' }}>Monthly Statement</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Month-by-month financial ledger</p>
                </div>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--primary)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                Monthly
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', lineHeight: '1.4', marginBottom: '1.25rem' }}>
              Generate complete records for member collections, itemized expenses, and net surplus for a given month.
            </p>

            {/* Quick shortcuts */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Quick Select:</span>
              <button
                type="button"
                onClick={handleSetThisMonth}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  background: (monthlyMonth === currentMonth && monthlyYear === currentYear) ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: (monthlyMonth === currentMonth && monthlyYear === currentYear) ? '#34d399' : 'var(--text-muted)',
                  border: (monthlyMonth === currentMonth && monthlyYear === currentYear) ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              >
                This Month
              </button>
              <button
                type="button"
                onClick={handleSetLastMonth}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              >
                Last Month
              </button>
            </div>

            {/* Inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Month</label>
                <select className="input" value={monthlyMonth} onChange={e => setMonthlyMonth(parseInt(e.target.value))}>
                  {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Year</label>
                <select className="input" value={monthlyYear} onChange={e => setMonthlyYear(parseInt(e.target.value))}>
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => handleViewReport('monthly')}
              disabled={previewLoading}
              title="Preview statement on screen"
            >
              <Eye size={16} /> View
            </button>
            <button
              className="btn btn-outline"
              onClick={() => handleDownloadPDF('monthly')}
              disabled={loadingType === 'monthly-pdf'}
              title="Download formal printable PDF"
            >
              {loadingType === 'monthly-pdf' ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />} PDF
            </button>
            <button
              className="btn btn-outline"
              onClick={() => handleDownloadExcel('monthly')}
              disabled={loadingType === 'monthly-excel'}
              title="Export structured Excel sheet"
            >
              {loadingType === 'monthly-excel' ? <RefreshCw size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />} Excel
            </button>
          </div>
        </div>

        {/* Annual Report Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                  <TrendingUp size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)' }}>Annual Audit Report</h3>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Aggregated full-year accounting</p>
                </div>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--primary)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.2rem 0.55rem', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                Annual
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', lineHeight: '1.4', marginBottom: '1.25rem' }}>
              Consolidated yearly statement detailing all membership fees, operational expenses, and investment profits.
            </p>

            {/* Quick shortcuts */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Quick Select:</span>
              <button
                type="button"
                onClick={() => setAnnualYear('ALL')}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  background: annualYear === 'ALL' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: annualYear === 'ALL' ? '#34d399' : 'var(--text-muted)',
                  border: annualYear === 'ALL' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              >
                All Years
              </button>
              <button
                type="button"
                onClick={handleSetThisYear}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  background: annualYear === currentYear ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: annualYear === currentYear ? '#34d399' : 'var(--text-muted)',
                  border: annualYear === currentYear ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              >
                {currentYear} (Current)
              </button>
              <button
                type="button"
                onClick={handleSetLastYear}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '6px',
                  background: annualYear === currentYear - 1 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: annualYear === currentYear - 1 ? '#34d399' : 'var(--text-muted)',
                  border: annualYear === currentYear - 1 ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              >
                {currentYear - 1} (Last Year)
              </button>
            </div>

            {/* Input */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Fiscal Year</label>
              <select
                className="input"
                value={annualYear}
                onChange={e => setAnnualYear(e.target.value === 'ALL' ? 'ALL' : parseInt(e.target.value))}
              >
                <option value="ALL">All Years (সকল বছর)</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => handleViewReport('annual')}
              disabled={previewLoading}
              title="Preview annual audit on screen"
            >
              <Eye size={16} /> View
            </button>
            <button
              className="btn btn-outline"
              onClick={() => handleDownloadPDF('annual')}
              disabled={loadingType === 'annual-pdf'}
              title="Download formal printable PDF"
            >
              {loadingType === 'annual-pdf' ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />} PDF
            </button>
            <button
              className="btn btn-outline"
              onClick={() => handleDownloadExcel('annual')}
              disabled={loadingType === 'annual-excel'}
              title="Export structured Excel sheet"
            >
              {loadingType === 'annual-excel' ? <RefreshCw size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />} Excel
            </button>
          </div>
        </div>
      </div>

      {/* Preview Section */}
      {previewLoading && (
        <div className="card no-print" style={{ marginTop: '2.5rem', padding: '3.5rem 2rem', textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--primary)', marginBottom: '1rem' }}>
            <RefreshCw size={24} className="animate-spin" />
          </div>
          <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-main)' }}>Generating Statement Preview...</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginTop: '0.35rem' }}>Aggregating collections, expenses, and investment balances</p>
        </div>
      )}

      {previewData && !previewLoading && (
        <div style={{ marginTop: '2.25rem' }}>
          {/* Sticky Statement Control Bar */}
          <div
            data-html2canvas-ignore="true"
            className="no-print"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.25rem',
              padding: '0.8rem 1.25rem',
              background: '#111827',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              position: 'sticky',
              top: '74px',
              zIndex: 25,
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.35)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--primary)',
                background: 'rgba(16, 185, 129, 0.12)',
                padding: '0.25rem 0.65rem',
                borderRadius: '20px',
                border: '1px solid rgba(16, 185, 129, 0.25)'
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)' }}></span>
                A4 Preview
              </span>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                {previewTitle}
              </span>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                border: '1px solid var(--border)'
              }}>
                {pageCount} {pageCount === 1 ? 'A4 Page' : 'A4 Pages'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: '2px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border)',
                  height: '36px',
                  alignItems: 'center'
                }}
                title="Switch statement label language"
              >
                <button
                  type="button"
                  onClick={() => setReportLang('en')}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: reportLang === 'en' ? 600 : 400,
                    padding: '0 0.6rem',
                    height: '30px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    background: reportLang === 'en' ? 'var(--primary)' : 'transparent',
                    color: reportLang === 'en' ? '#0b0f19' : 'var(--text-muted)'
                  }}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setReportLang('bn')}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: reportLang === 'bn' ? 600 : 400,
                    padding: '0 0.6rem',
                    height: '30px',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    background: reportLang === 'bn' ? 'var(--primary)' : 'transparent',
                    color: reportLang === 'bn' ? '#0b0f19' : 'var(--text-muted)'
                  }}
                >
                  বাংলা
                </button>
              </div>
              <button
                className="btn btn-outline"
                onClick={() => window.print()}
                style={{ height: '36px', fontSize: '0.8125rem', padding: '0 0.85rem' }}
                title="Print A4 pages via system dialog"
              >
                <Printer size={15} /> Print
              </button>
              <button
                className="btn btn-primary"
                onClick={() => handleDownloadPDF(activeReportType)}
                disabled={loadingType.includes('pdf')}
                style={{ height: '36px', fontSize: '0.8125rem', padding: '0 0.95rem' }}
                title="Export exact A4 PDF"
              >
                {loadingType.includes('pdf') ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />} Download PDF
              </button>
              <button
                className="btn btn-outline"
                onClick={() => handleDownloadExcel(activeReportType)}
                disabled={loadingType.includes('excel')}
                style={{ height: '36px', fontSize: '0.8125rem', padding: '0 0.85rem' }}
                title="Export Excel workbook"
              >
                {loadingType.includes('excel') ? <RefreshCw size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />} Excel
              </button>
              <button
                className="btn btn-outline"
                onClick={() => setPreviewData(null)}
                style={{ height: '36px', fontSize: '0.8125rem', padding: '0 0.85rem', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)' }}
                title="Close preview"
              >
                <X size={15} /> Close
              </button>
            </div>
          </div>

          {/* A4 Pages Workspace */}
          <div
            className="report-sheet-shell"
            style={{
              padding: '2rem 1rem',
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '14px',
              border: '1px solid var(--border)',
              overflowX: 'auto'
            }}
          >
            <BankStatementDocument
              data={previewData}
              filters={filters}
              reportLang={reportLang}
              reportType={previewMeta?.type || activeReportType}
              month={previewMeta?.month || monthlyMonth}
              year={previewMeta?.year || (activeReportType === 'monthly' ? monthlyYear : annualYear)}
              refCode={
                previewMeta?.refCode ||
                (activeReportType === 'monthly'
                  ? `CFF-${monthlyYear}-${String(monthlyMonth).padStart(2, '0')}`
                  : annualYear === 'ALL'
                    ? 'CFF-ALL-YEARS'
                    : `CFF-${annualYear}-FY`)
              }
              expandedMember={expandedMember}
              onToggleMember={setExpandedMember}
              onPageCountChange={setPageCount}
            />
          </div>
        </div>
      )}
    </div>
  );
}
