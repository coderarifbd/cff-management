'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, X, RefreshCw, CheckCircle2, Clock, Image as ImageIcon, PenTool } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import SignatureEditorModal, { getInvoiceSignature, SavedSignature } from './SignatureEditorModal';

export type InvoiceKind =
  | 'MEMBER_PAYMENT'
  | 'INVESTMENT'
  | 'INVESTMENT_PROFIT'
  | 'EXPENSE'
  | 'OTHER_INCOME';

export interface InvoiceLineItem {
  label: string;
  sublabel?: string;
  amount: number;
}

export interface InvoiceData {
  kind: InvoiceKind;
  invoiceNo: string;
  date: string | Date;
  status: 'PAID' | 'DUE' | 'CONFIRMED' | 'DISBURSED' | 'RECEIVED' | 'COMPLETED' | 'RUNNING' | 'CLOSED';
  partyTitle: string;
  partySubtitle?: string;
  partyExtra?: string;
  metaCategory?: string;
  metaPeriod?: string;
  items: InvoiceLineItem[];
  totalAmount: number;
  isOutflow?: boolean;
  note?: string;
  memos?: { label: string; value: string }[];
  partySignLabel?: { en: string; bn: string };
}

const INV_LABELS = {
  en: {
    orgSubtitle: 'Community Welfare & Mutual Investment Fund',
    titles: {
      MEMBER_PAYMENT: 'PAYMENT RECEIPT',
      INVESTMENT: 'INVESTMENT VOUCHER',
      INVESTMENT_PROFIT: 'PROFIT RECEIPT',
      EXPENSE: 'EXPENSE VOUCHER',
      OTHER_INCOME: 'INCOME RECEIPT',
    },
    partyHeading: {
      MEMBER_PAYMENT: 'Received From (Member)',
      INVESTMENT: 'Investment Project / Party',
      INVESTMENT_PROFIT: 'Received From (Project)',
      EXPENSE: 'Paid For / Expense Head',
      OTHER_INCOME: 'Received From / Source',
    },
    statusText: {
      PAID: 'PAID',
      DUE: 'DUE',
      CONFIRMED: 'CONFIRMED',
      DISBURSED: 'DISBURSED',
      RECEIVED: 'RECEIVED',
      COMPLETED: 'COMPLETED',
      RUNNING: 'RUNNING',
      CLOSED: 'CLOSED',
    },
    detailsHeading: 'Voucher Details',
    invoiceNo: 'Invoice No',
    txDate: 'Date',
    issuedDate: 'Issued On',
    category: 'Category / Type',
    period: 'Billing Period',
    colSl: '#',
    colDesc: 'Description / Particulars',
    colAmount: 'Amount (BDT)',
    totalLabel: 'Total Amount',
    inWords: 'In Words',
    noteLabel: 'Note / Remarks',
    preparedBy: 'Prepared By',
    preparedRole: 'Treasurer / Accountant',
    defaultPartySign: 'Authorized / Recipient',
    defaultPartyRole: 'Signature & Date',
    footer: 'Chakalmua Friends Federation (CFF)  •  Computer-Generated Official Document  •  Valid Without Physical Seal',
    takaOnly: 'Taka Only',
  },
  bn: {
    orgSubtitle: 'সামাজিক কল্যাণ ও যৌথ বিনিয়োগ তহবিল',
    titles: {
      MEMBER_PAYMENT: 'চাঁদা জমার রশিদ',
      INVESTMENT: 'বিনিয়োগ ভাউচার',
      INVESTMENT_PROFIT: 'লভ্যাংশ রশিদ',
      EXPENSE: 'ব্যয় ভাউচার',
      OTHER_INCOME: 'আয় রশিদ',
    },
    partyHeading: {
      MEMBER_PAYMENT: 'প্রদানকারী (সদস্য)',
      INVESTMENT: 'বিনিয়োগ প্রকল্প / পক্ষ',
      INVESTMENT_PROFIT: 'প্রকল্প / উৎস',
      EXPENSE: 'ব্যয়ের খাত / প্রাপক',
      OTHER_INCOME: 'আয়ের উৎস',
    },
    statusText: {
      PAID: 'পরিশোধিত',
      DUE: 'বকেয়া',
      CONFIRMED: 'নিশ্চিত',
      DISBURSED: 'প্রদানকৃত',
      RECEIVED: 'গৃহীত',
      COMPLETED: 'সম্পন্ন',
      RUNNING: 'চলমান',
      CLOSED: 'বন্ধ',
    },
    detailsHeading: 'ভাউচার তথ্য',
    invoiceNo: 'রশিদ নং',
    txDate: 'তারিখ',
    issuedDate: 'ইস্যু তারিখ',
    category: 'ধরন / খাত',
    period: 'মাস / সময়কাল',
    colSl: 'নং',
    colDesc: 'বিবরণ',
    colAmount: 'পরিমাণ (৳)',
    totalLabel: 'সর্বমোট পরিমাণ',
    inWords: 'কথায়',
    noteLabel: 'নোট / মন্তব্য',
    preparedBy: 'প্রস্তুতকারী',
    preparedRole: 'কোষাধ্যক্ষ / হিসাবরক্ষক',
    defaultPartySign: 'প্রাপক / অনুমোদনকারী',
    defaultPartyRole: 'স্বাক্ষর ও তারিখ',
    footer: 'চাকালমুয়া ফ্রেন্ডস ফেডারেশন (CFF)  •  সিস্টেম-জেনারেটেড অফিশিয়াল রশিদ  •  সিল ছাড়াই বৈধ',
    takaOnly: 'টাকা মাত্র',
  },
} as const;

export function makeInvoiceNo(prefix: string, id?: string, dateVal?: string | Date): string {
  const d = dateVal ? new Date(dateVal) : new Date();
  const validD = isNaN(d.getTime()) ? new Date() : d;
  const ym = `${validD.getFullYear()}${String(validD.getMonth() + 1).padStart(2, '0')}`;
  const suffix = id ? id.replace(/[^a-zA-Z0-9]/g, '').slice(-5).toUpperCase() : String(Math.floor(10000 + Math.random() * 90000));
  return `${prefix}-${ym}-${suffix}`;
}

function numberToWordsEn(num: number): string {
  const n = Math.round(Math.abs(num));
  if (n === 0) return 'Zero';

  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
  };

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  if (crore) parts.push(`${numberToWordsEn(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return parts.join(' ');
}

interface InvoiceModalProps {
  invoice: InvoiceData | null;
  onClose: () => void;
}

export default function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  const { hasPermission } = useAuth();
  const canEditSignature = hasPermission('settings', 'EDIT');
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [downloading, setDownloading] = useState<'pdf' | 'png' | null>(null);
  const [sigData, setSigData] = useState<SavedSignature>({ signature: null, signerName: null });
  const [showSigEditor, setShowSigEditor] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    let active = true;
    getInvoiceSignature().then((data) => {
      if (active) setSigData(data);
    });
    return () => {
      active = false;
    };
  }, [invoice]);

  if (!invoice) return null;

  const t = INV_LABELS[lang];
  const isOutflow = invoice.isOutflow ?? (invoice.kind === 'EXPENSE');
  const isDue = invoice.status === 'DUE';
  const accentColor = isDue ? '#b45309' : isOutflow ? '#991b1b' : '#064e3b';
  const accentBg = isDue ? '#fffbeb' : isOutflow ? '#fef2f2' : '#f0fdf4';
  const accentBorder = isDue ? '#fde68a' : isOutflow ? '#fecaca' : '#bbf7d0';
  const accentText = isDue ? '#92400e' : isOutflow ? '#991b1b' : '#065f46';

  const captureSheetCanvas = async () => {
    const el = sheetRef.current;
    if (!el) return null;
    return html2canvas(el, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
  };

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    try {
      const canvas = await captureSheetCanvas();
      if (!canvas) return;

      const doc = new jsPDF('p', 'mm', 'a4');
      const pageW = doc.internal.pageSize.getWidth(); // 210mm
      const margin = 12;
      const imgW = pageW - margin * 2;
      const imgH = (canvas.height * imgW) / canvas.width;
      const imgData = canvas.toDataURL('image/png');

      doc.addImage(imgData, 'PNG', margin, 14, imgW, imgH);
      doc.save(`${invoice.invoiceNo}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Failed to download invoice PDF.');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadImage = async () => {
    setDownloading('png');
    try {
      const canvas = await captureSheetCanvas();
      if (!canvas) return;

      const link = document.createElement('a');
      link.download = `${invoice.invoiceNo}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error(err);
      alert('Failed to download invoice image.');
    } finally {
      setDownloading(null);
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-invoice');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-invoice');
    }, 300);
  };

  return (
    <div
      className="invoice-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 10, 20, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 200,
        padding: '1.5rem 1rem',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      {/* Floating Control Toolbar */}
      <div
        className="no-print"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '660px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.65rem',
          marginBottom: '0.85rem',
          padding: '0.65rem 1rem',
          background: '#111827',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.4)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#34d399',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            padding: '0.2rem 0.55rem',
            borderRadius: '999px',
          }}>
            {invoice.invoiceNo}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {/* EN / BN Toggle */}
          <div style={{
            display: 'inline-flex',
            padding: '2px',
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            height: '34px',
            alignItems: 'center',
          }}>
            <button
              type="button"
              onClick={() => setLang('en')}
              style={{
                fontSize: '0.72rem',
                fontWeight: lang === 'en' ? 600 : 400,
                padding: '0 0.55rem',
                height: '28px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: lang === 'en' ? 'var(--primary)' : 'transparent',
                color: lang === 'en' ? '#0b0f19' : 'var(--text-muted)',
              }}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              style={{
                fontSize: '0.72rem',
                fontWeight: lang === 'bn' ? 600 : 400,
                padding: '0 0.55rem',
                height: '28px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: lang === 'bn' ? 'var(--primary)' : 'transparent',
                color: lang === 'bn' ? '#0b0f19' : 'var(--text-muted)',
              }}
            >
              বাংলা
            </button>
          </div>

          {canEditSignature && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowSigEditor(true)}
              style={{
                height: '34px',
                fontSize: '0.78rem',
                padding: '0 0.7rem',
                color: sigData.signature ? 'var(--primary-light)' : 'var(--text-main)',
                borderColor: sigData.signature ? 'rgba(16, 185, 129, 0.35)' : undefined,
              }}
              title={sigData.signature ? 'Edit Digital Signature' : 'Add Digital Signature'}
            >
              <PenTool size={13} /> {sigData.signature ? 'Signed' : 'Sign'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline"
            onClick={handlePrint}
            style={{ height: '34px', fontSize: '0.78rem', padding: '0 0.75rem' }}
          >
            <Printer size={14} /> Print
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadImage}
            disabled={downloading !== null}
            style={{ height: '34px', fontSize: '0.78rem', padding: '0 0.75rem' }}
            title="Download as PNG Image"
          >
            {downloading === 'png' ? <RefreshCw size={14} className="animate-spin" /> : <ImageIcon size={14} />}
            Image
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={downloading !== null}
            style={{ height: '34px', fontSize: '0.78rem', padding: '0 0.85rem' }}
            title="Download as PDF"
          >
            {downloading === 'pdf' ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
            PDF
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            style={{ height: '34px', width: '34px', padding: 0, color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
            title="Close"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Crisp Printable Invoice Sheet */}
      <div
        id="cff-invoice-sheet"
        ref={sheetRef}
        className={`bank-statement ${lang === 'bn' ? 'lang-bn' : ''}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '660px',
          background: '#ffffff',
          color: '#0f172a',
          borderRadius: '4px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {/* Top Accent Rule */}
        <div style={{ height: '4px', background: accentColor }} />

        <div style={{ padding: '2rem 2.25rem 1.75rem' }}>
          {/* Header Masthead */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1.25rem',
            flexWrap: 'wrap',
            paddingBottom: '1.25rem',
            borderBottom: '1.5px solid #0f172a',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <img
                src="/cff-logo.png"
                alt="CFF Logo"
                crossOrigin="anonymous"
                style={{ width: '50px', height: '50px', objectFit: 'contain', flexShrink: 0 }}
              />
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
                  চাকালমুয়া ফ্রেন্ডস ফেডারেশন
                </div>
                <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#475569', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: '0.18rem' }}>
                  Chakalmua Friends Federation
                </div>
                <div style={{ fontSize: '0.66rem', color: '#94a3b8', marginTop: '0.08rem' }}>
                  {t.orgSubtitle}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{
                fontSize: '0.98rem',
                fontWeight: 800,
                color: '#0f172a',
                letterSpacing: lang === 'en' ? '0.08em' : '0',
                textTransform: lang === 'en' ? 'uppercase' : 'none',
              }}>
                {t.titles[invoice.kind]}
              </div>
              <div style={{ marginTop: '0.35rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.18rem 0.6rem', borderRadius: '3px', background: accentBg, border: `1px solid ${accentBorder}`, color: accentText, fontSize: '0.66rem', fontWeight: 700, letterSpacing: lang === 'en' ? '0.06em' : '0' }}>
                {isDue ? <Clock size={11} /> : <CheckCircle2 size={11} />}
                {t.statusText[invoice.status]}
              </div>
            </div>
          </div>

          {/* 2-Column Metadata */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.15fr 1fr',
            gap: '1.5rem',
            padding: '1.15rem 0',
            borderBottom: '1px solid #e2e8f0',
          }}>
            <div>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0', marginBottom: '0.3rem' }}>
                {t.partyHeading[invoice.kind]}
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 400, color: '#0f172a', lineHeight: 1.3 }}>
                {invoice.partyTitle}
              </div>
              {invoice.partySubtitle && (
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.15rem' }}>
                  {invoice.partySubtitle}
                </div>
              )}
              {invoice.partyExtra && (
                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.12rem' }}>
                  {invoice.partyExtra}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem', fontSize: '0.76rem' }}>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0', marginBottom: '0.12rem' }}>
                {t.detailsHeading}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                <span style={{ color: '#64748b' }}>{t.invoiceNo}:</span>
                <span style={{ color: '#0f172a', fontWeight: 600, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.72rem' }}>{invoice.invoiceNo}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                <span style={{ color: '#64748b' }}>{t.txDate}:</span>
                <span style={{ color: '#0f172a' }}>{formatDate(invoice.date)}</span>
              </div>
              {invoice.metaPeriod && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <span style={{ color: '#64748b' }}>{t.period}:</span>
                  <span style={{ color: '#0f172a' }}>{invoice.metaPeriod}</span>
                </div>
              )}
              {invoice.metaCategory && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <span style={{ color: '#64748b' }}>{t.category}:</span>
                  <span style={{ color: '#0f172a' }}>{invoice.metaCategory}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                <span style={{ color: '#64748b' }}>{t.issuedDate}:</span>
                <span style={{ color: '#64748b' }}>{formatDate(new Date())}</span>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div style={{ marginTop: '1.25rem' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ width: '44px', textAlign: 'center' }}>{t.colSl}</th>
                  <th style={{ textAlign: 'left' }}>{t.colDesc}</th>
                  <th className="num-col" style={{ width: '150px' }}>{t.colAmount}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={idx} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
                    <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 400 }}>{idx + 1}</td>
                    <td style={{ fontWeight: 400, color: '#0f172a' }}>
                      <div>{item.label}</div>
                      {item.sublabel && (
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.12rem' }}>{item.sublabel}</div>
                      )}
                    </td>
                    <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>
                      ৳ {item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} style={{ textAlign: 'right', textTransform: lang === 'en' ? 'uppercase' : 'none', fontSize: '0.74rem', letterSpacing: lang === 'en' ? '0.05em' : '0' }}>
                    {t.totalLabel}
                  </td>
                  <td className="num-col" style={{ fontSize: '0.96rem', color: accentText }}>
                    {isOutflow ? '- ' : ''}৳ {invoice.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Amount in Words */}
          <div style={{
            marginTop: '0.85rem',
            padding: '0.5rem 0.75rem',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '3px',
            fontSize: '0.74rem',
            color: '#475569',
          }}>
            <span style={{ color: '#64748b' }}>{t.inWords}:</span>{' '}
            <span style={{ color: '#0f172a', fontWeight: 400 }}>
              {numberToWordsEn(invoice.totalAmount)} {t.takaOnly}
            </span>
          </div>

          {/* Optional Memos (e.g. Investment Refund / Profit summary) */}
          {invoice.memos && invoice.memos.length > 0 && (
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.74rem', color: '#475569', padding: '0 0.25rem' }}>
              {invoice.memos.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>{m.label}</span>
                  <span style={{ color: '#0f172a' }}>{m.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Optional Note */}
          {invoice.note && invoice.note.trim() && (
            <div style={{
              marginTop: '0.85rem',
              padding: '0.55rem 0.75rem',
              borderLeft: `2px solid ${accentColor}`,
              background: '#fafafa',
              fontSize: '0.74rem',
              color: '#475569',
            }}>
              <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.05em' : '0' }}>
                {t.noteLabel}:
              </span>{' '}
              <span>{invoice.note.trim()}</span>
            </div>
          )}

          {/* Signatures */}
          <div style={{
            marginTop: '1.75rem',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '4rem',
            textAlign: 'center',
          }}>
            <div>
              <div style={{
                height: '52px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: '4px',
              }}>
                {sigData.signature && (
                  <img
                    src={sigData.signature}
                    alt="Authorized Signature"
                    style={{ maxHeight: '46px', maxWidth: '185px', objectFit: 'contain', display: 'block' }}
                  />
                )}
              </div>
              <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '0.4rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  {sigData.signerName || t.preparedBy}
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.08rem' }}>
                  {sigData.signerName ? `${t.preparedBy} • ${t.preparedRole}` : t.preparedRole}
                </div>
              </div>
            </div>
            <div>
              <div style={{ height: '52px' }} />
              <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '0.4rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0f172a' }}>
                  {invoice.partySignLabel ? invoice.partySignLabel[lang] : t.defaultPartySign}
                </div>
                <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.08rem' }}>{t.defaultPartyRole}</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            marginTop: '1.75rem',
            paddingTop: '0.65rem',
            borderTop: '1px solid #e2e8f0',
            textAlign: 'center',
            fontSize: '0.65rem',
            color: '#94a3b8',
          }}>
            {t.footer}
          </div>
        </div>
      </div>

      <SignatureEditorModal
        open={showSigEditor}
        initialSignature={sigData.signature}
        initialSignerName={sigData.signerName}
        onClose={() => setShowSigEditor(false)}
        onSaved={(saved) => setSigData(saved)}
      />
    </div>
  );
}
