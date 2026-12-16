'use client';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatDate } from '@/lib/utils';

const LEDGER_PDF_LABELS = {
  en: {
    orgSubtitle: 'Community Welfare & Mutual Investment Fund',
    statementTitle: 'GENERAL LEDGER STATEMENT',
    continued: 'Cont.',
    refLabel: 'Ref',
    issuedLabel: 'Issued',
    accountTitleLabel: 'Account Title',
    accountTitleValue: 'CFF General Fund',
    statementBasisLabel: 'Statement Type',
    statementBasisValue: 'General Ledger Cash Book',
    currencyLabel: 'Currency',
    currencyValue: 'BDT (৳)',
    entriesLabel: 'Transactions',
    entriesCount: (n: number) => `${n} ${n === 1 ? 'Entry' : 'Entries'}`,
    openingBalance: 'Opening Balance',
    openingSub: 'Balance before period',
    totalCredits: 'Total Credits (In)',
    creditsSub: 'Filtered period inflows',
    totalDebits: 'Total Debits (Out)',
    debitsSub: 'Filtered period outflows',
    closingBalance: 'Closing Balance',
    closingSub: 'End of period balance',
    scheduleTitle: 'Transaction Ledger (Cash Book)',
    colNo: 'No',
    colDate: 'Date',
    colDescription: 'Particulars / Description',
    colCredit: 'Credit (BDT)',
    colDebit: 'Debit (BDT)',
    colBalance: 'Balance (BDT)',
    emptyMsg: 'No ledger transactions found for the selected filter criteria.',
    totalLabel: 'Period Totals & Closing Balance',
    preparedBy: 'Prepared By',
    preparedRole: 'Treasurer / Accountant',
    verifiedBy: 'Verified By',
    verifiedRole: 'General Secretary',
    approvedBy: 'Approved By',
    approvedRole: 'President',
    footerLeft: (ref: string) => `Chakalmua Friends Federation (CFF)  •  Ref: ${ref}`,
    footerCenter: (date: string) => `Issued: ${date}`,
    pageOf: (p: number, total: number) => `Page ${p} of ${total}`,
  },
  bn: {
    orgSubtitle: 'সামাজিক কল্যাণ ও যৌথ বিনিয়োগ তহবিল',
    statementTitle: 'সাধারণ খতিয়ান বিবরণী',
    continued: 'চলমান',
    refLabel: 'রেফারেন্স',
    issuedLabel: 'ইস্যু তারিখ',
    accountTitleLabel: 'অ্যাকাউন্টের নাম',
    accountTitleValue: 'সিএফএফ সাধারণ তহবিল',
    statementBasisLabel: 'বিবরণীর ধরন',
    statementBasisValue: 'জেনারেল লেজার ক্যাশ বুক',
    currencyLabel: 'মুদ্রা',
    currencyValue: 'টাকা (৳)',
    entriesLabel: 'মোট লেনদেন',
    entriesCount: (n: number) => `${n}টি এন্ট্রি`,
    openingBalance: 'প্রারম্ভিক জের',
    openingSub: 'পূর্ববর্তী ব্যালেন্স',
    totalCredits: 'মোট আয় (জমা)',
    creditsSub: 'ফিল্টারকৃত মোট জমা',
    totalDebits: 'মোট ব্যয় (খরচ)',
    debitsSub: 'ফিল্টারকৃত মোট খরচ',
    closingBalance: 'সমাপনী জের',
    closingSub: 'সময়কাল শেষে স্থিতি',
    scheduleTitle: 'লেনদেন খতিয়ান (ক্যাশ বুক)',
    colNo: 'নং',
    colDate: 'তারিখ',
    colDescription: 'বিবরণ',
    colCredit: 'আয় (৳)',
    colDebit: 'ব্যয় (৳)',
    colBalance: 'জের / ব্যালেন্স (৳)',
    emptyMsg: 'নির্বাচিত ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।',
    totalLabel: 'সর্বমোট আয়, ব্যয় ও সমাপনী জের',
    preparedBy: 'প্রস্তুতকারী',
    preparedRole: 'কোষাধ্যক্ষ / হিসাবরক্ষক',
    verifiedBy: 'যাচাইকারী',
    verifiedRole: 'সাধারণ সম্পাদক',
    approvedBy: 'অনুমোদনকারী',
    approvedRole: 'সভাপতি',
    footerLeft: (ref: string) => `চাকালমুয়া ফ্রেন্ডস ফেডারেশন (CFF)  •  রেফারেন্স: ${ref}`,
    footerCenter: (date: string) => `ইস্যু তারিখ: ${date}`,
    pageOf: (p: number, total: number) => `পৃষ্ঠা ${p} / ${total}`,
  },
} as const;

export interface LedgerPdfEntry {
  id: string;
  date: string;
  description: string;
  income: number;
  expense: number;
  runningBalance: number;
}

interface LedgerPdfDocumentProps {
  entries: LedgerPdfEntry[];
  periodLabel: string;
  refCode: string;
  openingBalance: number;
  totalIncome: number;
  totalExpense: number;
  closingBalance: number;
  lang: 'en' | 'bn';
  onPageCountChange?: (count: number) => void;
}

type PageItem =
  | { kind: 'summary' }
  | {
      kind: 'ledger-slice';
      id: string;
      rowStart: number;
      rowEnd: number;
      isContinuation: boolean;
      includeFooter: boolean;
      isEmpty: boolean;
    }
  | { kind: 'signatories' };

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const PAD_X = 40;
const PAD_TOP = 30;
const PAD_BOTTOM = 26;
const CONTENT_WIDTH_PX = A4_WIDTH_PX - PAD_X * 2; // 714px

const formatNum = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatRowDate = (dateStr: string) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

export default function LedgerPdfDocument({
  entries,
  periodLabel,
  refCode,
  openingBalance,
  totalIncome,
  totalExpense,
  closingBalance,
  lang,
  onPageCountChange,
}: LedgerPdfDocumentProps) {
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pages, setPages] = useState<PageItem[][] | null>(null);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);

  const t = LEDGER_PDF_LABELS[lang];
  const issuedDateStr = useMemo(() => formatDate(new Date()), []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => setFontsLoadedTick((v) => v + 1)).catch(() => {});
    }
  }, []);

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;

    const fullHeaderH = (root.querySelector('[data-m="full-header"]') as HTMLElement)?.offsetHeight || 165;
    const contHeaderH = (root.querySelector('[data-m="cont-header"]') as HTMLElement)?.offsetHeight || 50;
    const footerH = (root.querySelector('[data-m="footer"]') as HTMLElement)?.offsetHeight || 32;
    const summaryH = (root.querySelector('[data-m="summary"]') as HTMLElement)?.offsetHeight || 90;
    const secHeadH = (root.querySelector('[data-m="sec-head"]') as HTMLElement)?.offsetHeight || 28;
    const theadH = (root.querySelector('[data-m="thead"]') as HTMLElement)?.offsetHeight || 30;
    const tfootH = (root.querySelector('[data-m="tfoot"]') as HTMLElement)?.offsetHeight || 34;
    const emptyH = (root.querySelector('[data-m="empty"]') as HTMLElement)?.offsetHeight || 48;
    const sigH = (root.querySelector('[data-m="signatories"]') as HTMLElement)?.offsetHeight || 82;

    const safety = 14;
    const page1Budget = A4_HEIGHT_PX - PAD_TOP - PAD_BOTTOM - fullHeaderH - footerH - safety;
    const contBudget = A4_HEIGHT_PX - PAD_TOP - PAD_BOTTOM - contHeaderH - footerH - safety;

    const resultPages: PageItem[][] = [[{ kind: 'summary' }]];
    let currentY = summaryH + 18;
    const getBudget = () => (resultPages.length === 1 ? page1Budget : contBudget);
    const startNewPage = () => {
      resultPages.push([]);
      currentY = 0;
    };

    if (entries.length === 0) {
      resultPages[0].push({
        kind: 'ledger-slice',
        id: 'ledger-empty',
        rowStart: 0,
        rowEnd: 0,
        isContinuation: false,
        includeFooter: false,
        isEmpty: true,
      });
      currentY += secHeadH + theadH + emptyH + 16;
    } else {
      const rowEls = Array.from(root.querySelectorAll('[data-m-row]')) as HTMLElement[];
      const rowHeights = entries.map((_, idx) => rowEls[idx]?.offsetHeight || 30);

      let rowIdx = 0;
      let isCont = false;

      while (rowIdx < entries.length) {
        const headerCost = secHeadH + theadH;
        const firstH = rowHeights[rowIdx];
        const minNeeded = headerCost + firstH + (rowIdx === entries.length - 1 ? tfootH : 0);

        if (resultPages[resultPages.length - 1].length > 0 && currentY + minNeeded > getBudget()) {
          startNewPage();
        }

        const budget = getBudget();
        let sliceH = headerCost;
        const start = rowIdx;

        while (rowIdx < entries.length) {
          const nextH = rowHeights[rowIdx];
          const isLast = rowIdx === entries.length - 1;
          const extraFooter = isLast ? tfootH : 0;

          if (rowIdx > start && currentY + sliceH + nextH + extraFooter > budget) {
            break;
          }
          sliceH += nextH;
          rowIdx++;
        }

        const isFinalSlice = rowIdx >= entries.length;
        if (isFinalSlice) sliceH += tfootH + 16;

        resultPages[resultPages.length - 1].push({
          kind: 'ledger-slice',
          id: `slice-${start}-${rowIdx}`,
          rowStart: start,
          rowEnd: rowIdx,
          isContinuation: isCont,
          includeFooter: isFinalSlice,
          isEmpty: false,
        });

        currentY += sliceH;
        isCont = true;

        if (!isFinalSlice) {
          startNewPage();
        }
      }
    }

    // Place signatories cleanly (move to new page if won't fit)
    if (resultPages[resultPages.length - 1].length > 0 && currentY + sigH > getBudget()) {
      startNewPage();
    }
    resultPages[resultPages.length - 1].push({ kind: 'signatories' });

    setPages(resultPages);
    onPageCountChange?.(resultPages.length);
  }, [entries, lang, periodLabel, fontsLoadedTick, onPageCountChange]);

  const renderFullHeader = () => (
    <div style={{ paddingBottom: '14px' }}>
      <div style={{ height: '3px', background: '#064e3b', marginBottom: '16px' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.25rem', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <img
            src="/cff-logo.png"
            alt="Chakalmua Friends Federation Logo"
            crossOrigin="anonymous"
            style={{ width: '52px', height: '52px', objectFit: 'contain', flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: '1.22rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
              চাকালমুয়া ফ্রেন্ডস ফেডারেশন
            </div>
            <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#475569', letterSpacing: '0.11em', textTransform: 'uppercase', marginTop: '0.18rem' }}>
              Chakalmua Friends Federation
            </div>
            <div style={{ fontSize: '0.69rem', color: '#94a3b8', marginTop: '0.08rem' }}>
              {t.orgSubtitle}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', letterSpacing: lang === 'en' ? '0.07em' : '0.01em', textTransform: lang === 'en' ? 'uppercase' : 'none' }}>
            {t.statementTitle}
          </div>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#065f46', marginTop: '0.2rem' }}>
            {periodLabel}
          </div>
          <div style={{ fontSize: '0.69rem', color: '#64748b', marginTop: '0.2rem' }}>
            {t.refLabel}: <strong style={{ color: '#334155' }}>{refCode}</strong>
            <span style={{ margin: '0 0.4rem', color: '#cbd5e1' }}>|</span>
            {t.issuedLabel}: <strong style={{ color: '#334155' }}>{issuedDateStr}</strong>
          </div>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: '0.65rem',
        padding: '0.5rem 0.8rem',
        background: '#f8fafc',
        borderTop: '1.5px solid #0f172a',
        borderBottom: '1px solid #cbd5e1'
      }}>
        <div>
          <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0' }}>{t.accountTitleLabel}</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.accountTitleValue}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0' }}>{t.statementBasisLabel}</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.statementBasisValue}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0' }}>{t.currencyLabel}</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.currencyValue}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.07em' : '0' }}>{t.entriesLabel}</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.entriesCount(entries.length)}</div>
        </div>
      </div>
    </div>
  );

  const renderContinuationHeader = () => (
    <div style={{ paddingBottom: '12px' }}>
      <div style={{ height: '2px', background: '#064e3b', marginBottom: '9px' }} />
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: '7px',
        borderBottom: '1px solid #cbd5e1'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <img
            src="/cff-logo.png"
            alt="CFF Logo"
            crossOrigin="anonymous"
            style={{ width: '22px', height: '22px', objectFit: 'contain', flexShrink: 0 }}
          />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>চাকালমুয়া ফ্রেন্ডস ফেডারেশন</span>
          <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>•</span>
          <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#475569' }}>{t.statementTitle}</span>
        </div>
        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
          {periodLabel}
          <span style={{ margin: '0 0.4rem', color: '#cbd5e1' }}>|</span>
          <strong style={{ color: '#334155' }}>{refCode}</strong>
        </div>
      </div>
    </div>
  );

  const renderSummaryStrip = () => (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      border: '1px solid #cbd5e1',
      borderRadius: '3px',
      overflow: 'hidden'
    }}>
      <div style={{ padding: '0.7rem 0.85rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.06em' : '0' }}>
          {t.openingBalance}
        </div>
        <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
          ৳ {formatNum(openingBalance)}
        </div>
        <div style={{ fontSize: '0.63rem', color: '#94a3b8', marginTop: '0.08rem' }}>{t.openingSub}</div>
      </div>

      <div style={{ padding: '0.7rem 0.85rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.06em' : '0' }}>
          {t.totalCredits}
        </div>
        <div style={{ fontSize: '1.02rem', fontWeight: 700, color: '#065f46', marginTop: '0.2rem' }}>
          + ৳ {formatNum(totalIncome)}
        </div>
        <div style={{ fontSize: '0.63rem', color: '#94a3b8', marginTop: '0.08rem' }}>{t.creditsSub}</div>
      </div>

      <div style={{ padding: '0.7rem 0.85rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.06em' : '0' }}>
          {t.totalDebits}
        </div>
        <div style={{ fontSize: '1.02rem', fontWeight: 700, color: totalExpense > 0 ? '#991b1b' : '#475569', marginTop: '0.2rem' }}>
          {totalExpense > 0 ? `- ৳ ${formatNum(totalExpense)}` : '৳ 0.00'}
        </div>
        <div style={{ fontSize: '0.63rem', color: '#94a3b8', marginTop: '0.08rem' }}>{t.debitsSub}</div>
      </div>

      <div style={{
        padding: '0.7rem 0.85rem',
        background: closingBalance >= 0 ? '#f0fdf4' : '#fef2f2',
        borderLeft: `3px solid ${closingBalance >= 0 ? '#065f46' : '#991b1b'}`
      }}>
        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: closingBalance >= 0 ? '#065f46' : '#991b1b', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.06em' : '0' }}>
          {t.closingBalance}
        </div>
        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: closingBalance >= 0 ? '#064e3b' : '#991b1b', marginTop: '0.2rem' }}>
          ৳ {formatNum(closingBalance)}
        </div>
        <div style={{ fontSize: '0.63rem', color: closingBalance >= 0 ? '#047857' : '#b91c1c', marginTop: '0.08rem' }}>{t.closingSub}</div>
      </div>
    </div>
  );

  const renderSectionHeader = (isContinuation: boolean) => (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      paddingBottom: '0.35rem',
      borderBottom: '1.5px solid #0f172a',
      marginBottom: '0.1rem'
    }}>
      <h4 style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? '0.06em' : '0', margin: 0 }}>
        {t.scheduleTitle}
        {isContinuation && (
          <span style={{ fontWeight: 400, color: '#64748b', marginLeft: '0.4rem', fontSize: '0.7rem', textTransform: 'none', letterSpacing: 0 }}>
            ({t.continued})
          </span>
        )}
      </h4>
      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
        {t.entriesCount(entries.length)}
      </div>
    </div>
  );

  const renderTheadRow = () => (
    <tr>
      <th style={{ textAlign: 'center', width: '40px', padding: '0.45rem 0.4rem' }}>{t.colNo}</th>
      <th style={{ textAlign: 'left', width: '86px', padding: '0.45rem 0.5rem' }}>{t.colDate}</th>
      <th style={{ textAlign: 'left', padding: '0.45rem 0.5rem' }}>{t.colDescription}</th>
      <th className="num-col" style={{ width: '102px', padding: '0.45rem 0.5rem' }}>{t.colCredit}</th>
      <th className="num-col" style={{ width: '102px', padding: '0.45rem 0.5rem' }}>{t.colDebit}</th>
      <th className="num-col" style={{ width: '112px', padding: '0.45rem 0.5rem' }}>{t.colBalance}</th>
    </tr>
  );

  const renderEntryRow = (e: LedgerPdfEntry, globalIndex: number, extraProps?: Record<string, any>) => (
    <tr key={e.id} style={{ background: globalIndex % 2 === 1 ? '#fcfcfd' : '#ffffff' }} {...extraProps}>
      <td style={{ textAlign: 'center', color: '#64748b', fontSize: '0.74rem', padding: '0.42rem 0.4rem', fontWeight: 400 }}>
        {globalIndex + 1}
      </td>
      <td style={{ color: '#475569', whiteSpace: 'nowrap', fontSize: '0.74rem', padding: '0.42rem 0.5rem', fontWeight: 400 }}>
        {formatRowDate(e.date)}
      </td>
      <td style={{ color: '#0f172a', fontSize: '0.76rem', padding: '0.42rem 0.5rem', fontWeight: 400, lineHeight: 1.35 }}>
        {e.description}
      </td>
      <td className="num-col" style={{ color: e.income > 0 ? '#065f46' : '#cbd5e1', fontSize: '0.75rem', padding: '0.42rem 0.5rem', fontWeight: 400 }}>
        {e.income > 0 ? `৳ ${formatNum(e.income)}` : '—'}
      </td>
      <td className="num-col" style={{ color: e.expense > 0 ? '#991b1b' : '#cbd5e1', fontSize: '0.75rem', padding: '0.42rem 0.5rem', fontWeight: 400 }}>
        {e.expense > 0 ? `৳ ${formatNum(e.expense)}` : '—'}
      </td>
      <td className="num-col" style={{ color: e.runningBalance >= 0 ? '#0f172a' : '#991b1b', fontSize: '0.75rem', padding: '0.42rem 0.5rem', fontWeight: 400 }}>
        ৳ {formatNum(e.runningBalance)}
      </td>
    </tr>
  );

  const renderTfootRow = () => (
    <tr>
      <td colSpan={3} style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', fontSize: '0.71rem', letterSpacing: lang === 'en' ? '0.04em' : '0', padding: '0.55rem 0.5rem' }}>
        {t.totalLabel}
      </td>
      <td className="num-col" style={{ color: '#065f46', fontSize: '0.76rem', padding: '0.55rem 0.5rem' }}>
        ৳ {formatNum(totalIncome)}
      </td>
      <td className="num-col" style={{ color: '#991b1b', fontSize: '0.76rem', padding: '0.55rem 0.5rem' }}>
        ৳ {formatNum(totalExpense)}
      </td>
      <td className="num-col" style={{ color: closingBalance >= 0 ? '#0f172a' : '#991b1b', fontSize: '0.76rem', padding: '0.55rem 0.5rem' }}>
        ৳ {formatNum(closingBalance)}
      </td>
    </tr>
  );

  const renderSignatories = () => (
    <div style={{ paddingTop: '2.25rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2.25rem', textAlign: 'center' }}>
        <div>
          <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.75rem', color: '#0f172a' }}>{t.preparedBy}</div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.1rem' }}>{t.preparedRole}</div>
          </div>
        </div>
        <div>
          <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.75rem', color: '#0f172a' }}>{t.verifiedBy}</div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.1rem' }}>{t.verifiedRole}</div>
          </div>
        </div>
        <div>
          <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.75rem', color: '#0f172a' }}>{t.approvedBy}</div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.1rem' }}>{t.approvedRole}</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFooter = (pageNum: number, totalPages: number) => (
    <div style={{
      paddingTop: '9px',
      borderTop: '1px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: '0.66rem',
      color: '#64748b'
    }}>
      <span>{t.footerLeft(refCode)}</span>
      <span style={{ color: '#94a3b8' }}>{t.footerCenter(issuedDateStr)}</span>
      <strong style={{ color: '#334155', fontWeight: 700 }}>{t.pageOf(pageNum, totalPages)}</strong>
    </div>
  );

  const langClass = `bank-statement ${lang === 'bn' ? 'lang-bn' : ''}`;

  const displayPages: PageItem[][] = pages || [
    [
      { kind: 'summary' },
      {
        kind: 'ledger-slice',
        id: 'init',
        rowStart: 0,
        rowEnd: entries.length,
        isContinuation: false,
        includeFooter: entries.length > 0,
        isEmpty: entries.length === 0,
      },
      { kind: 'signatories' },
    ],
  ];

  return (
    <>
      {/* Hidden A4-width measurement sandbox */}
      <div
        ref={measureRef}
        aria-hidden="true"
        data-html2canvas-ignore="true"
        className={`no-print ${langClass}`}
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: `${CONTENT_WIDTH_PX}px`,
          visibility: 'hidden',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <div data-m="full-header">{renderFullHeader()}</div>
        <div data-m="cont-header">{renderContinuationHeader()}</div>
        <div data-m="footer">{renderFooter(1, 1)}</div>
        <div data-m="summary">{renderSummaryStrip()}</div>
        <div data-m="sec-head">{renderSectionHeader(false)}</div>
        <table>
          <thead data-m="thead">{renderTheadRow()}</thead>
          <tbody>
            {entries.length === 0 ? (
              <tr data-m="empty">
                <td colSpan={6} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8' }}>
                  {t.emptyMsg}
                </td>
              </tr>
            ) : (
              entries.map((e, idx) => renderEntryRow(e, idx, { 'data-m-row': idx }))
            )}
          </tbody>
          <tfoot data-m="tfoot">{renderTfootRow()}</tfoot>
        </table>
        <div data-m="signatories">{renderSignatories()}</div>
      </div>

      {/* Visible Stacked A4 Pages */}
      <div
        id="ledger-pages-container"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px',
        }}
      >
        {displayPages.map((pageItems, pageIndex) => (
          <div
            key={pageIndex}
            className={`a4-page ${langClass}`}
            style={{
              width: `${A4_WIDTH_PX}px`,
              height: `${A4_HEIGHT_PX}px`,
              padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px ${PAD_X}px`,
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '3px',
              boxShadow: '0 22px 46px -12px rgba(0, 0, 0, 0.5)',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <div style={{ flex: 1, overflow: 'hidden' }}>
              {pageIndex === 0 ? renderFullHeader() : renderContinuationHeader()}

              {pageItems.map((item) => {
                if (item.kind === 'summary') {
                  return (
                    <div key="summary" style={{ marginBottom: '18px' }}>
                      {renderSummaryStrip()}
                    </div>
                  );
                }

                if (item.kind === 'signatories') {
                  return <div key="signatories">{renderSignatories()}</div>;
                }

                const slice = entries.slice(item.rowStart, item.rowEnd);
                return (
                  <div key={item.id} style={{ marginBottom: '12px' }}>
                    {renderSectionHeader(item.isContinuation)}
                    <table>
                      <thead>{renderTheadRow()}</thead>
                      <tbody>
                        {item.isEmpty ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                              {t.emptyMsg}
                            </td>
                          </tr>
                        ) : (
                          slice.map((e, i) => renderEntryRow(e, item.rowStart + i))
                        )}
                      </tbody>
                      {item.includeFooter && <tfoot>{renderTfootRow()}</tfoot>}
                    </table>
                  </div>
                );
              })}
            </div>

            {renderFooter(pageIndex + 1, displayPages.length)}
          </div>
        ))}
      </div>
    </>
  );
}
