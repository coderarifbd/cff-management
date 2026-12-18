'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, X, RefreshCw, Image as ImageIcon, PenTool } from 'lucide-react';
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
      MEMBER_PAYMENT: 'Payment Receipt',
      INVESTMENT: 'Investment Voucher',
      INVESTMENT_PROFIT: 'Profit Receipt',
      EXPENSE: 'Expense Voucher',
      OTHER_INCOME: 'Income Receipt',
    },
    partyHeading: {
      MEMBER_PAYMENT: 'Received From',
      INVESTMENT: 'Investment Project / Party',
      INVESTMENT_PROFIT: 'Received From',
      EXPENSE: 'Paid For / Expense Head',
      OTHER_INCOME: 'Received From / Source',
    },
    statusText: {
      PAID: 'Paid',
      DUE: 'Due',
      CONFIRMED: 'Confirmed',
      DISBURSED: 'Disbursed',
      RECEIVED: 'Received',
      COMPLETED: 'Completed',
      RUNNING: 'Running',
      CLOSED: 'Closed',
    },
    detailsHeading: 'Document Details',
    invoiceNo: 'Reference No',
    txDate: 'Date',
    issuedDate: 'Issued On',
    category: 'Category',
    period: 'Period',
    colSl: '#',
    colDesc: 'Description',
    colAmount: 'Amount (BDT)',
    totalLabel: 'Total Amount',
    amountLabel: {
      inflow: 'Amount Received',
      outflow: 'Amount Disbursed',
      due: 'Amount Due',
    },
    inWords: 'In words',
    noteLabel: 'Note',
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
    amountLabel: {
      inflow: 'মোট গৃহীত',
      outflow: 'মোট প্রদান',
      due: 'মোট বকেয়া',
    },
    inWords: 'কথায়',
    noteLabel: 'নোট / মন্তব্য',
    preparedBy: 'প্রস্তুতকারী',
    preparedRole: 'কোষাধ্যক্ষ / হিসাবরক্ষক',
    defaultPartySign: 'প্রাপক / অনুমোদনকারী',
    defaultPartyRole: 'স্বাক্ষর ও তারিখ',
    footer: 'চাকালমুয়া ফ্রেন্ডস ফেডারেশন (CFF)  •  সিস্টেম-জেনারেটেড অফিশিয়াল রশিদ  •  সিল ছাড়াই বৈধ',
    takaOnly: 'টাকা মাত্র',
  },
} as const;

export function makeInvoiceNo(prefix: string, id?: string, dateVal?: string | Date): string {
  const d = dateVal ? new Date(dateVal) : new Date();
  const validD = isNaN(d.getTime()) ? new Date() : d;
  const ym = `${validD.getFullYear()}${String(validD.getMonth() + 1).padStart(2, '0')}`;
  const suffix = id
    ? id.replace(/[^a-zA-Z0-9]/g, '').slice(-5).toUpperCase()
    : String(Math.floor(10000 + Math.random() * 90000));
  return `${prefix}-${ym}-${suffix}`;
}

function numberToWordsEn(num: number): string {
  const n = Math.round(Math.abs(num));
  if (n === 0) return 'Zero';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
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

function formatMoney(val: number): string {
  return (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface InvoiceSheetProps {
  invoice: InvoiceData;
  lang: 'en' | 'bn';
  sigData: SavedSignature;
  mode: 'preview' | 'export';
}

const InvoiceSheet = React.forwardRef<HTMLDivElement, InvoiceSheetProps>(
  ({ invoice, lang, sigData, mode }, ref) => {
    const t = INV_LABELS[lang];
    const isOutflow = invoice.isOutflow ?? invoice.kind === 'EXPENSE';
    const isDue = invoice.status === 'DUE';
    const isExport = mode === 'export';

    // Refined, restrained institutional palette
    const accent = isDue
      ? { bar: '#d97706', dot: '#d97706', pillBg: '#fffbeb', pillBorder: '#fde68a', text: '#b45309' }
      : isOutflow
        ? { bar: '#be123c', dot: '#be123c', pillBg: '#fff1f2', pillBorder: '#fecdd3', text: '#9f1239' }
        : { bar: '#059669', dot: '#059669', pillBg: '#ecfdf5', pillBorder: '#a7f3d0', text: '#047857' };

    const amountHeading = isDue
      ? t.amountLabel.due
      : isOutflow
        ? t.amountLabel.outflow
        : t.amountLabel.inflow;

    return (
      <div
        ref={ref}
        id={isExport ? undefined : 'cff-invoice-sheet'}
        className={`inv-sheet ${isExport ? 'inv-sheet-export' : 'inv-sheet-preview'} ${lang === 'bn' ? 'lang-bn' : ''}`}
        onClick={isExport ? undefined : (e) => e.stopPropagation()}
        style={
          isExport
            ? { width: '720px', minWidth: '720px', maxWidth: '720px' }
            : undefined
        }
      >
        {/* Subtle Top Accent Bar */}
        <div style={{ height: '4px', background: accent.bar, width: '100%' }} />

        <div className="inv-body">
          {/* Header Masthead */}
          <div className="inv-masthead">
            <div className="inv-brand">
              <img
                src="/cff-logo.png"
                alt="CFF Logo"
                crossOrigin="anonymous"
                className="inv-logo"
              />
              <div>
                <div className="inv-org-bn">চাকালমুয়া ফ্রেন্ডস ফেডারেশন</div>
                <div className="inv-org-en">Chakalmua Friends Federation</div>
                <div className="inv-org-sub">{t.orgSubtitle}</div>
              </div>
            </div>

            <div className="inv-doc-head">
              <div className="inv-doc-title">{t.titles[invoice.kind]}</div>
              <div className="inv-doc-no">{invoice.invoiceNo}</div>
              <div
                className="inv-status-pill"
                style={{
                  background: accent.pillBg,
                  borderColor: accent.pillBorder,
                  color: accent.text,
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: accent.dot,
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
                {t.statusText[invoice.status]}
              </div>
            </div>
          </div>

          {/* Clean 2-Column Metadata Card */}
          <div className="inv-meta-card">
            <div className="inv-meta-party">
              <div className="inv-micro-label">{t.partyHeading[invoice.kind]}</div>
              <div className="inv-party-name">{invoice.partyTitle}</div>
              {invoice.partySubtitle && (
                <div className="inv-party-sub">{invoice.partySubtitle}</div>
              )}
              {invoice.partyExtra && (
                <div className="inv-party-extra">{invoice.partyExtra}</div>
              )}
            </div>

            <div className="inv-meta-details">
              <div className="inv-micro-label">{t.detailsHeading}</div>
              <div className="inv-detail-grid">
                <span className="inv-detail-k">{t.txDate}</span>
                <span className="inv-detail-v">{formatDate(invoice.date)}</span>

                {invoice.metaPeriod && (
                  <>
                    <span className="inv-detail-k">{t.period}</span>
                    <span className="inv-detail-v">{invoice.metaPeriod}</span>
                  </>
                )}

                {invoice.metaCategory && (
                  <>
                    <span className="inv-detail-k">{t.category}</span>
                    <span className="inv-detail-v">{invoice.metaCategory}</span>
                  </>
                )}

                <span className="inv-detail-k">{t.issuedDate}</span>
                <span className="inv-detail-v inv-muted">{formatDate(new Date())}</span>
              </div>
            </div>
          </div>

          {/* Airy Modern Line Items Table */}
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th className="inv-col-sl">{t.colSl}</th>
                  <th className="inv-col-desc">{t.colDesc}</th>
                  <th className="inv-col-amt">{t.colAmount}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="inv-col-sl inv-muted">{String(idx + 1).padStart(2, '0')}</td>
                    <td className="inv-col-desc">
                      <div className="inv-item-title">{item.label}</div>
                      {item.sublabel && <div className="inv-item-sub">{item.sublabel}</div>}
                    </td>
                    <td className="inv-col-amt inv-num">৳ {formatMoney(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Row: Optional Memos (left) + Total Callout (right) */}
          <div className="inv-summary-row">
            <div className="inv-summary-left">
              {invoice.memos && invoice.memos.length > 0 && (
                <div className="inv-memos">
                  {invoice.memos.map((m, i) => (
                    <div key={i} className="inv-memo-item">
                      <span className="inv-memo-k">{m.label}</span>
                      <span className="inv-memo-v inv-num">{m.value}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="inv-words">
                <span className="inv-words-k">{t.inWords}:</span>{' '}
                <span className="inv-words-v">
                  {numberToWordsEn(invoice.totalAmount)} {t.takaOnly}
                </span>
              </div>
            </div>

            <div className="inv-total-box" style={{ background: accent.pillBg, borderColor: accent.pillBorder }}>
              <div className="inv-total-label" style={{ color: accent.text }}>{amountHeading}</div>
              <div className="inv-total-val inv-num" style={{ color: '#0f172a' }}>
                {isOutflow ? '− ' : ''}৳ {formatMoney(invoice.totalAmount)}
              </div>
            </div>
          </div>

          {/* Optional Note */}
          {invoice.note && invoice.note.trim() && (
            <div className="inv-note" style={{ borderLeftColor: accent.bar }}>
              <span className="inv-note-label">{t.noteLabel}:</span>{' '}
              <span>{invoice.note.trim()}</span>
            </div>
          )}

          {/* Signatures */}
          <div className="inv-signatures">
            <div className="inv-sign-col">
              <div className="inv-sign-slot">
                {sigData.signature && (
                  <img
                    src={sigData.signature}
                    alt="Authorized Signature"
                    style={{ maxHeight: '46px', maxWidth: '185px', objectFit: 'contain', display: 'block' }}
                  />
                )}
              </div>
              <div className="inv-sign-line">
                <div className="inv-sign-name">{sigData.signerName || t.preparedBy}</div>
                <div className="inv-sign-role">
                  {sigData.signerName ? `${t.preparedBy} · ${t.preparedRole}` : t.preparedRole}
                </div>
              </div>
            </div>

            <div className="inv-sign-col">
              <div className="inv-sign-slot" />
              <div className="inv-sign-line">
                <div className="inv-sign-name">
                  {invoice.partySignLabel ? invoice.partySignLabel[lang] : t.defaultPartySign}
                </div>
                <div className="inv-sign-role">{t.defaultPartyRole}</div>
              </div>
            </div>
          </div>

          {/* Minimal Footer */}
          <div className="inv-footer">{t.footer}</div>
        </div>
      </div>
    );
  }
);
InvoiceSheet.displayName = 'InvoiceSheet';

interface InvoiceModalProps {
  invoice: InvoiceData | null;
  onClose: () => void;
}

const EXPORT_WIDTH_PX = 720;

export default function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  const { hasPermission } = useAuth();
  const canEditSignature = hasPermission('settings', 'EDIT');
  const exportRef = useRef<HTMLDivElement | null>(null);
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

  const captureExportCanvas = async () => {
    const el = exportRef.current;
    if (!el) return null;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
    return html2canvas(el, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: EXPORT_WIDTH_PX,
      height: el.scrollHeight,
      windowWidth: 1280,
      scrollX: 0,
      scrollY: 0,
    });
  };

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    try {
      const canvas = await captureExportCanvas();
      if (!canvas) return;

      const doc = new jsPDF('p', 'mm', 'a4');
      const pageW = doc.internal.pageSize.getWidth(); // 210mm
      const pageH = doc.internal.pageSize.getHeight(); // 297mm
      const margin = 12;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;

      let imgW = maxW;
      let imgH = (canvas.height * imgW) / canvas.width;
      if (imgH > maxH) {
        const ratio = maxH / imgH;
        imgH = maxH;
        imgW = imgW * ratio;
      }

      const x = (pageW - imgW) / 2;
      const imgData = canvas.toDataURL('image/png');
      doc.addImage(imgData, 'PNG', x, margin, imgW, imgH);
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
      const canvas = await captureExportCanvas();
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
        background: 'rgba(6, 10, 20, 0.86)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 200,
        padding: '1.25rem 0.85rem',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      {/* Floating Control Toolbar */}
      <div
        className="inv-toolbar no-print"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inv-toolbar-left">
          <span className="inv-toolbar-badge">{invoice.invoiceNo}</span>
          {/* EN / BN Toggle */}
          <div className="inv-lang-toggle">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={lang === 'en' ? 'active' : ''}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={lang === 'bn' ? 'active' : ''}
            >
              বাংলা
            </button>
          </div>
        </div>

        <div className="inv-toolbar-actions">
          {canEditSignature && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setShowSigEditor(true)}
              style={{
                height: '34px',
                fontSize: '0.76rem',
                padding: '0 0.65rem',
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
            style={{ height: '34px', fontSize: '0.76rem', padding: '0 0.65rem' }}
            title="Print Invoice"
          >
            <Printer size={14} /> <span className="inv-btn-label">Print</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadImage}
            disabled={downloading !== null}
            style={{ height: '34px', fontSize: '0.76rem', padding: '0 0.7rem' }}
            title="Download as PNG Image (Fixed Standard Format)"
          >
            {downloading === 'png' ? <RefreshCw size={14} className="animate-spin" /> : <ImageIcon size={14} />}
            Image
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={downloading !== null}
            style={{ height: '34px', fontSize: '0.76rem', padding: '0 0.8rem' }}
            title="Download as A4 PDF (Fixed Standard Format)"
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

      {/* Responsive Visible Preview Sheet */}
      <InvoiceSheet
        invoice={invoice}
        lang={lang}
        sigData={sigData}
        mode="preview"
      />

      {/* Dedicated Off-Screen Fixed-Width Sheet for Identical Mobile & PC Downloads */}
      <div
        className="no-print"
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: `${EXPORT_WIDTH_PX}px`,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <InvoiceSheet
          ref={exportRef}
          invoice={invoice}
          lang={lang}
          sigData={sigData}
          mode="export"
        />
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
