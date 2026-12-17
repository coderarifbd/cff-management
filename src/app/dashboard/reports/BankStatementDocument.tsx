'use client';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatDate } from '@/lib/utils';

export const REPORT_LABELS = {
  en: {
    orgSubtitle: 'Community Welfare & Mutual Investment Fund',
    monthlyStatement: 'MONTHLY STATEMENT',
    annualStatement: 'ANNUAL AUDIT STATEMENT',
    allYearsStatement: 'ALL-TIME AUDIT STATEMENT',
    continued: 'Cont.',
    refLabel: 'Ref',
    issuedLabel: 'Issued',
    accountTitleLabel: 'Account Title',
    accountTitleValue: 'CFF General Fund',
    statementBasisLabel: 'Statement Basis',
    monthlyBasis: 'Monthly Ledger',
    annualBasis: 'Fiscal Year Audit',
    allYearsBasis: 'All-Time Consolidated Audit',
    allYearsPeriod: (minY: number, maxY: number) => `All Years (${minY} — ${maxY})`,
    allYearsPeriodSingle: 'All Years (Consolidated)',
    currencyLabel: 'Currency',
    currencyValue: 'BDT (৳)',
    scopeLabel: 'Reporting Scope',
    allCategories: 'All Categories (7/7)',
    ofCategories: (n: number) => `${n} of 7 Categories`,
    totalCredits: 'Total Credits (In)',
    verifiedInflows: 'Verified period inflows',
    totalDebits: 'Total Debits (Out)',
    operatingExpenditures: 'Operating expenditures',
    capitalDeployed: 'Capital Deployed',
    capitalReturned: 'Returned Investments',
    investmentProjects: (n: number) => `${n} investment project${n === 1 ? '' : 's'}`,
    returnedProjects: (n: number) => `${n} returned project${n === 1 ? '' : 's'}`,
    netPeriodBalance: 'Net Period Balance',
    netCashflowPosition: 'Net cashflow position',
    microCollections: 'Collections',
    microOtherIncome: 'Other Income',
    microProfits: 'Inv. Profits',
    microReturnedInv: 'Returned Inv.',
    microExpenses: 'Expenses',
    noScopeSelected: 'No categories selected in Report Data Scope. Enable at least one category above to populate this statement.',
    secMemberCollections: 'Member Fee Collections',
    secAnnualCollections: 'Monthly Collections Summary',
    secAllYearsCollections: 'Yearly Collections Summary',
    secMemberMonthlyMatrix: 'Member-Wise Monthly Payments (BDT)',
    secMemberMonthlySingle: 'Member-Wise Payment Details',
    membersCount: (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`,
    colMember: 'Member',
    colTotal: 'Total',
    colPaidDate: 'Paid Date',
    noteLabel: 'Note',
    emptyMemberMatrix: 'No member payments recorded for this statement period.',
    totalMonthlyMatrix: 'Monthly Total',
    entries: (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`,
    projects: (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`,
    payouts: (n: number) => `${n} ${n === 1 ? 'payout' : 'payouts'}`,
    colMemberName: 'Member Name',
    colMemberId: 'Member ID',
    colMonths: 'Months',
    colMonth: 'Month',
    colYear: 'Year',
    colFee: 'Fee (BDT)',
    colFeeShort: 'Fee',
    colFine: 'Late Fine',
    colFineShort: 'Fine',
    colSubtotal: 'Subtotal',
    colCredit: 'Credit (BDT)',
    colDebit: 'Debit (BDT)',
    colTransactions: 'Transactions',
    colFees: 'Fees (BDT)',
    colFines: 'Fines (BDT)',
    colDate: 'Date',
    colParticulars: 'Particulars',
    colStartDate: 'Start Date',
    colInvestmentProject: 'Investment Project',
    colType: 'Type',
    colDeployed: 'Deployed (BDT)',
    colPayoutCount: 'Payout Count',
    colProfitCredit: 'Profit Credit (BDT)',
    emptyMonthlyCollections: 'No member collections recorded for this statement period.',
    emptyAnnualCollections: 'No collections recorded for this fiscal year.',
    totalCollections: 'Total Collections',
    secOtherIncome: 'Other Income Credits',
    emptyOtherIncome: 'No other income credits recorded for this statement period.',
    totalOtherIncomes: 'Total Other Incomes',
    secExpenses: 'Operational Expenses (Debits)',
    emptyExpenses: 'No operational expenses recorded for this statement period.',
    totalExpenditure: 'Total Expenditure',
    secInvestments: 'Capital Investments Deployed',
    emptyInvestments: 'No new capital investments initiated in this period.',
    totalCapitalDeployed: 'Total Capital Deployed',
    secReturnedInvestments: 'Returned Investments (Capital Refund)',
    colReturnDate: 'Return Date',
    colOriginalInvested: 'Invested (BDT)',
    colReturnedAmount: 'Returned (BDT)',
    colReturnedProfit: 'Profit (BDT)',
    emptyReturnedInvestments: 'No investment capital returned in this period.',
    totalReturnedInvestments: 'Total Returned Investments',
    secProfits: 'Investment Profit Distributions',
    emptyProfits: 'No investment profits distributed during this period.',
    totalProfits: 'Total Investment Profits',
    reconciliationTitle: 'Statement Reconciliation',
    recCollections: 'Member Fee Collections',
    recOtherIncome: 'Other Income Credits',
    recProfits: 'Investment Profit Distributions',
    recTotalCredits: 'Total Credits (Inflow)',
    recExpenses: 'Operational Expenses (Debits)',
    recNetBalance: 'Net Statement Balance',
    recMemoInvest: 'Memo: Capital Deployed in Investments',
    recMemoReturn: 'Memo: Returned Investments (Capital Refund)',
    excluded: 'Excluded',
    preparedBy: 'Prepared By',
    preparedRole: 'Treasurer / Accountant',
    verifiedBy: 'Verified By',
    verifiedRole: 'General Secretary',
    approvedBy: 'Approved By',
    approvedRole: 'President',
    footerLeft: (ref: string) => `Chakalmua Friends Federation (CFF)  •  Ref: ${ref}`,
    footerCenter: (date: string) => `Issued: ${date}`,
    pageOf: (p: number, total: number) => `Page ${p} of ${total}`,
    monthNames: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    monthShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
  bn: {
    orgSubtitle: 'সামাজিক কল্যাণ ও যৌথ বিনিয়োগ তহবিল',
    monthlyStatement: 'মাসিক হিসাব বিবরণী',
    annualStatement: 'বার্ষিক অডিট বিবরণী',
    allYearsStatement: 'সর্বকালীন অডিট বিবরণী',
    continued: 'চলমান',
    refLabel: 'রেফারেন্স',
    issuedLabel: 'ইস্যু তারিখ',
    accountTitleLabel: 'অ্যাকাউন্টের নাম',
    accountTitleValue: 'সিএফএফ সাধারণ তহবিল',
    statementBasisLabel: 'বিবরণীর ধরন',
    monthlyBasis: 'মাসিক খতিয়ান',
    annualBasis: 'বার্ষিক নিরীক্ষা',
    allYearsBasis: 'সকল বছরের সমন্বিত নিরীক্ষা',
    allYearsPeriod: (minY: number, maxY: number) => `সকল বছর (${minY} — ${maxY})`,
    allYearsPeriodSingle: 'সকল বছর (সমন্বিত)',
    currencyLabel: 'মুদ্রা',
    currencyValue: 'টাকা (৳)',
    scopeLabel: 'প্রতিবেদনের পরিধি',
    allCategories: 'সকল খাত (7/7)',
    ofCategories: (n: number) => `৭টির মধ্যে ${n}টি খাত`,
    totalCredits: 'মোট জমা (আয়)',
    verifiedInflows: 'যাচাইকৃত মোট আয়',
    totalDebits: 'মোট খরচ (ব্যয়)',
    operatingExpenditures: 'পরিচালনা ব্যয়সমূহ',
    capitalDeployed: 'বিনিয়োগকৃত মূলধন',
    capitalReturned: 'বিনিয়োগ ফেরত',
    investmentProjects: (n: number) => `${n}টি বিনিয়োগ প্রকল্প`,
    returnedProjects: (n: number) => `${n}টি ফেরত প্রকল্প`,
    netPeriodBalance: 'নিট ব্যালেন্স',
    netCashflowPosition: 'নিট নগদ স্থিতি',
    microCollections: 'সদস্য চাঁদা',
    microOtherIncome: 'অন্যান্য আয়',
    microProfits: 'বিনিয়োগ লভ্যাংশ',
    microReturnedInv: 'বিনিয়োগ ফেরত',
    microExpenses: 'খরচ',
    noScopeSelected: 'কোনো খাত নির্বাচন করা হয়নি। বিবরণী দেখতে উপরে থেকে কমপক্ষে একটি খাত চালু করুন।',
    secMemberCollections: 'সদস্য চাঁদা আদায়',
    secAnnualCollections: 'মাসভিত্তিক চাঁদা আদায়ের সারসংক্ষেপ',
    secAllYearsCollections: 'বছরভিত্তিক চাঁদা আদায়ের সারসংক্ষেপ',
    secMemberMonthlyMatrix: 'সদস্যভিত্তিক মাসিক চাঁদা বিবরণী (৳)',
    secMemberMonthlySingle: 'সদস্যভিত্তিক চাঁদা বিবরণী',
    membersCount: (n: number) => `${n} জন সদস্য`,
    colMember: 'সদস্য',
    colTotal: 'মোট',
    colPaidDate: 'জমার তারিখ',
    noteLabel: 'নোট',
    emptyMemberMatrix: 'এই সময়কালে কোনো সদস্যের পেমেন্ট রেকর্ড নেই।',
    totalMonthlyMatrix: 'মাসিক মোট',
    entries: (n: number) => `${n}টি এন্ট্রি`,
    projects: (n: number) => `${n}টি প্রকল্প`,
    payouts: (n: number) => `${n}টি পেমেন্ট`,
    colMemberName: 'সদস্যের নাম',
    colMemberId: 'সদস্য আইডি',
    colMonths: 'মাস',
    colMonth: 'মাস',
    colYear: 'বছর',
    colFee: 'চাঁদা (৳)',
    colFeeShort: 'চাঁদা',
    colFine: 'জরিমানা',
    colFineShort: 'জরিমানা',
    colSubtotal: 'মোট',
    colCredit: 'জমা (৳)',
    colDebit: 'খরচ (৳)',
    colTransactions: 'লেনদেন',
    colFees: 'মোট চাঁদা (৳)',
    colFines: 'মোট জরিমানা (৳)',
    colDate: 'তারিখ',
    colParticulars: 'বিবরণ',
    colStartDate: 'শুরুর তারিখ',
    colInvestmentProject: 'বিনিয়োগ প্রকল্প',
    colType: 'ধরন',
    colDeployed: 'বিনিয়োগ (৳)',
    colPayoutCount: 'লভ্যাংশ সংখ্যা',
    colProfitCredit: 'মোট লভ্যাংশ (৳)',
    emptyMonthlyCollections: 'এই সময়কালে কোনো সদস্য চাঁদা আদায় হয়নি।',
    emptyAnnualCollections: 'এই অর্থবছরে কোনো চাঁদা আদায় হয়নি।',
    totalCollections: 'সর্বমোট চাঁদা আদায়',
    secOtherIncome: 'অন্যান্য আয়',
    emptyOtherIncome: 'এই সময়কালে কোনো অন্যান্য আয় লিপিবদ্ধ হয়নি।',
    totalOtherIncomes: 'সর্বমোট অন্যান্য আয়',
    secExpenses: 'পরিচালনা ব্যয় (খরচ)',
    emptyExpenses: 'এই সময়কালে কোনো পরিচালনা ব্যয় লিপিবদ্ধ হয়নি।',
    totalExpenditure: 'সর্বমোট খরচ',
    secInvestments: 'বিনিয়োগকৃত মূলধন',
    emptyInvestments: 'এই সময়কালে নতুন কোনো বিনিয়োগ শুরু হয়নি।',
    totalCapitalDeployed: 'সর্বমোট বিনিয়োগ',
    secReturnedInvestments: 'বিনিয়োগ ফেরত (মূলধন ফেরত)',
    colReturnDate: 'ফেরতের তারিখ',
    colOriginalInvested: 'বিনিয়োগ (৳)',
    colReturnedAmount: 'ফেরতকৃত (৳)',
    colReturnedProfit: 'মোট লাভ (৳)',
    emptyReturnedInvestments: 'এই সময়কালে কোনো বিনিয়োগের মূলধন ফেরত আসেনি।',
    totalReturnedInvestments: 'সর্বমোট বিনিয়োগ ফেরত',
    secProfits: 'বিনিয়োগ লভ্যাংশ',
    emptyProfits: 'এই সময়কালে কোনো বিনিয়োগ লভ্যাংশ আসেনি।',
    totalProfits: 'সর্বমোট বিনিয়োগ লভ্যাংশ',
    reconciliationTitle: 'হিসাব সমন্বয় (সারসংক্ষেপ)',
    recCollections: 'সদস্য চাঁদা আদায়',
    recOtherIncome: 'অন্যান্য আয়',
    recProfits: 'বিনিয়োগ লভ্যাংশ',
    recTotalCredits: 'মোট জমা (আয়)',
    recExpenses: 'পরিচালনা ব্যয় (খরচ)',
    recNetBalance: 'নিট বিবরণী ব্যালেন্স',
    recMemoInvest: 'নোট: বিনিয়োগকৃত মূলধন',
    recMemoReturn: 'নোট: বিনিয়োগ ফেরত (মূলধন ফেরত)',
    excluded: 'বাদ দেওয়া হয়েছে',
    preparedBy: 'প্রস্তুতকারী',
    preparedRole: 'কোষাধ্যক্ষ / হিসাবরক্ষক',
    verifiedBy: 'যাচাইকারী',
    verifiedRole: 'সাধারণ সম্পাদক',
    approvedBy: 'অনুমোদনকারী',
    approvedRole: 'সভাপতি',
    footerLeft: (ref: string) => `চাকালমুয়া ফ্রেন্ডস ফেডারেশন (CFF)  •  রেফারেন্স: ${ref}`,
    footerCenter: (date: string) => `ইস্যু তারিখ: ${date}`,
    pageOf: (p: number, total: number) => `পৃষ্ঠা ${p} / ${total}`,
    monthNames: [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ],
    monthShort: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
  },
} as const;

export interface ReportFilters {
  invest: boolean;
  investReturn: boolean;
  profit: boolean;
  income: boolean;
  memberMonthly: boolean;
  otherIncome: boolean;
  expense: boolean;
}

interface BankStatementDocumentProps {
  data: any;
  filters: ReportFilters;
  reportLang: 'en' | 'bn';
  reportType: 'monthly' | 'annual';
  month: number;
  year: number | 'ALL';
  refCode: string;
  expandedMember: string | null;
  onToggleMember: (key: string | null) => void;
  onPageCountChange?: (count: number) => void;
}

interface TableSchedule {
  kind: 'table';
  id: string;
  sectionNo: string;
  title: string;
  accentColor: string;
  countText: string;
  totalText: string;
  totalColor: string;
  tableClassName?: string;
  thead: React.ReactNode;
  rows: { key: string; node: React.ReactNode }[];
  emptyRow: React.ReactNode;
  tfoot: React.ReactNode | null;
}

interface StandaloneBlock {
  kind: 'standalone';
  id: string;
  marginBottom: number;
  node: React.ReactNode;
}

type DocBlock = TableSchedule | StandaloneBlock;

type PageItem =
  | { kind: 'standalone'; id: string; marginBottom: number; node: React.ReactNode }
  | {
      kind: 'table-slice';
      id: string;
      schedule: TableSchedule;
      rowStart: number;
      rowEnd: number; // exclusive
      isContinuation: boolean;
      includeFooter: boolean;
      isEmpty: boolean;
    };

// Exact ISO A4 proportions at 96 DPI: 210mm x 297mm = 794px x 1123px
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const PAD_X = 42;
const PAD_TOP = 32;
const PAD_BOTTOM = 26;
const CONTENT_WIDTH_PX = A4_WIDTH_PX - PAD_X * 2; // 710px
const SECTION_GAP_PX = 22;

export default function BankStatementDocument({
  data,
  filters,
  reportLang,
  reportType,
  month,
  year,
  refCode,
  expandedMember,
  onToggleMember,
  onPageCountChange,
}: BankStatementDocumentProps) {
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [pages, setPages] = useState<PageItem[][] | null>(null);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => setFontsLoadedTick(v => v + 1)).catch(() => {});
    }
  }, []);

  const t = REPORT_LABELS[reportLang];
  const issuedDateStr = useMemo(() => formatDate(new Date()), []);

  const computed = useMemo(() => {
    const paidPayments = (data.payments || []).filter((p: any) => p.isPaid);
    const totalFeeOnly = paidPayments.reduce((sum: number, p: any) => sum + p.amount, 0);
    const totalFineOnly = paidPayments.reduce((sum: number, p: any) => sum + p.fine, 0);
    const totalCollected = totalFeeOnly + totalFineOnly;
    const totalOtherIncomes = (data.incomes || []).reduce((sum: number, inc: any) => sum + inc.amount, 0);
    const totalExpenses = (data.expenses || []).reduce((sum: number, e: any) => sum + e.amount, 0);
    const totalInvested = (data.investments || []).reduce((sum: number, inv: any) => sum + inv.amount, 0);
    const returnedInvestments = data.returnedInvestments || [];
    const totalReturnedInvestments = returnedInvestments.reduce((sum: number, inv: any) => sum + (inv.refund || 0), 0);
    const totalReturnedOriginalInvested = returnedInvestments.reduce((sum: number, inv: any) => sum + (inv.amount || 0), 0);
    const totalReturnedProfit = returnedInvestments.reduce((sum: number, inv: any) => sum + (inv.profit || 0), 0);
    const totalProfits = (data.profits || []).reduce((sum: number, p: any) => sum + p.amount, 0);

    let displayTotalIn = 0;
    if (filters.income || filters.memberMonthly) displayTotalIn += totalCollected;
    if (filters.otherIncome) displayTotalIn += totalOtherIncomes;
    if (filters.profit) displayTotalIn += totalProfits;

    let displayTotalOut = 0;
    if (filters.expense) displayTotalOut += totalExpenses;

    const netBalance = displayTotalIn - displayTotalOut;

    const profitGroups: any[] = Object.values(
      (data.profits || []).reduce((acc: any, p: any) => {
        const title = p.investment?.title || 'Unknown Project';
        if (!acc[title]) acc[title] = { title, amount: 0, count: 0, notes: [] as string[] };
        acc[title].amount += p.amount;
        acc[title].count += 1;
        if (p.note && String(p.note).trim()) {
          acc[title].notes.push(String(p.note).trim());
        }
        return acc;
      }, {})
    );

    const memberGroups = Object.entries(
      paidPayments.reduce((acc: any, p: any) => {
        const key = p.userId || p.user?.id || p.user?.memberNo;
        if (!acc[key]) {
          acc[key] = {
            name: p.user.name,
            memberNo: p.user.memberNo || '-',
            months: 0,
            totalFee: 0,
            totalFine: 0,
            payments: [],
          };
        }
        acc[key].months += 1;
        acc[key].totalFee += p.amount;
        acc[key].totalFine += p.fine;
        acc[key].payments.push(p);
        return acc;
      }, {})
    ) as [string, any][];

    const annualMonthRows = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const monthPayments = paidPayments.filter((p: any) => p.month === m);
      if (monthPayments.length === 0) return null;
      return {
        m,
        idx: i,
        count: monthPayments.length,
        totalFee: monthPayments.reduce((s: number, p: any) => s + p.amount, 0),
        totalFine: monthPayments.reduce((s: number, p: any) => s + p.fine, 0),
      };
    }).filter(Boolean) as { m: number; idx: number; count: number; totalFee: number; totalFine: number }[];

    const isAllYears = reportType === 'annual' && year === 'ALL';

    // Member-Wise Monthly Payment Matrix (12 months Jan-Dec per Member, or per Member+Year for All Years)
    const memberMatrixMap = new Map<
      string,
      {
        key: string;
        name: string;
        memberNo: string;
        year: number;
        months: number[];
        notes: { month: number; text: string }[];
        total: number;
      }
    >();

    (data.payments || []).forEach((p: any) => {
      if (!p.user) return;
      const memberKey = p.userId || p.user?.id || p.user?.memberNo || p.user?.name;
      const rowKey = isAllYears ? `${p.year}::${memberKey}` : String(memberKey);
      if (!memberMatrixMap.has(rowKey)) {
        memberMatrixMap.set(rowKey, {
          key: rowKey,
          name: p.user.name || 'Unknown',
          memberNo: p.user.memberNo || '-',
          year: p.year,
          months: Array(12).fill(0),
          notes: [],
          total: 0,
        });
      }
      const entry = memberMatrixMap.get(rowKey)!;
      if (p.isPaid && p.month >= 1 && p.month <= 12) {
        const paidAmt = (p.amount || 0) + (p.fine || 0);
        entry.months[p.month - 1] += paidAmt;
        entry.total += paidAmt;
      }
      if (p.notes && String(p.notes).trim() && p.month >= 1 && p.month <= 12) {
        entry.notes.push({ month: p.month, text: String(p.notes).trim() });
      }
    });

    memberMatrixMap.forEach((entry) => {
      entry.notes.sort((a, b) => a.month - b.month);
    });

    const memberMatrixRows = Array.from(memberMatrixMap.values()).sort((a, b) => {
      if (isAllYears && a.year !== b.year) return a.year - b.year;
      const noCmp = (a.memberNo || '').localeCompare(b.memberNo || '', undefined, { numeric: true });
      if (noCmp !== 0) return noCmp;
      return a.name.localeCompare(b.name);
    });

    const memberMatrixMonthTotals = Array(12).fill(0);
    memberMatrixRows.forEach((row) => {
      row.months.forEach((val, i) => {
        memberMatrixMonthTotals[i] += val;
      });
    });

    const allYearRows = isAllYears
      ? Object.entries(
          paidPayments.reduce((acc: any, p: any) => {
            const y = p.year;
            if (!acc[y]) acc[y] = { year: y, count: 0, totalFee: 0, totalFine: 0 };
            acc[y].count += 1;
            acc[y].totalFee += p.amount;
            acc[y].totalFine += p.fine;
            return acc;
          }, {})
        )
          .map(([, v]: [string, any]) => v)
          .sort((a, b) => a.year - b.year) as { year: number; count: number; totalFee: number; totalFine: number }[]
      : [];

    const activeScopeNames = [
      filters.income && t.microCollections,
      filters.memberMonthly && t.secMemberMonthlySingle,
      filters.otherIncome && t.microOtherIncome,
      filters.expense && t.microExpenses,
      filters.invest && t.capitalDeployed,
      filters.investReturn && t.capitalReturned,
      filters.profit && t.microProfits,
    ].filter(Boolean) as string[];

    const statementPeriod = (() => {
      if (isAllYears) {
        const allDatesYears: number[] = [];
        paidPayments.forEach((p: any) => p.year && allDatesYears.push(p.year));
        (data.expenses || []).forEach((e: any) => e.date && allDatesYears.push(new Date(e.date).getFullYear()));
        (data.incomes || []).forEach((i: any) => i.date && allDatesYears.push(new Date(i.date).getFullYear()));
        (data.investments || []).forEach((i: any) => i.date && allDatesYears.push(new Date(i.date).getFullYear()));
        (data.profits || []).forEach((p: any) => p.date && allDatesYears.push(new Date(p.date).getFullYear()));
        const validYears = allDatesYears.filter(y => !isNaN(y) && y > 1900);
        if (validYears.length > 0) {
          return t.allYearsPeriod(Math.min(...validYears), Math.max(...validYears));
        }
        return t.allYearsPeriodSingle;
      }
      const numericYear = typeof year === 'number' ? year : new Date().getFullYear();
      const lastDayOfMonth = new Date(numericYear, month, 0).getDate();
      return reportType === 'monthly'
        ? `01 ${t.monthNames[month - 1]} ${numericYear} — ${String(lastDayOfMonth).padStart(2, '0')} ${t.monthNames[month - 1]} ${numericYear}`
        : `01 ${t.monthNames[0]} ${numericYear} — 31 ${t.monthNames[11]} ${numericYear}`;
    })();

    return {
      paidPayments,
      totalFeeOnly,
      totalFineOnly,
      totalCollected,
      totalOtherIncomes,
      totalExpenses,
      totalInvested,
      returnedInvestments,
      totalReturnedInvestments,
      totalReturnedOriginalInvested,
      totalReturnedProfit,
      totalProfits,
      displayTotalIn,
      displayTotalOut,
      netBalance,
      profitGroups,
      memberGroups,
      memberMatrixRows,
      memberMatrixMonthTotals,
      annualMonthRows,
      allYearRows,
      isAllYears,
      activeScopeNames,
      statementPeriod,
      hasAnyFilter: activeScopeNames.length > 0,
    };
  }, [data, filters, reportLang, reportType, month, year, t]);

  const statementTypeLabel =
    reportType === 'monthly'
      ? t.monthlyStatement
      : year === 'ALL'
        ? t.allYearsStatement
        : t.annualStatement;

  // Build ordered document blocks (standalone blocks + splittable tables)
  const blocks: DocBlock[] = useMemo(() => {
    const list: DocBlock[] = [];
    let secNo = 0;
    const nextSec = () => String(++secNo).padStart(2, '0');

    // 1. Executive Summary Strip
    list.push({
      kind: 'standalone',
      id: 'summary',
      marginBottom: 22,
      node: (
        <div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: filters.invest ? 'repeat(4, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
            border: '1px solid #cbd5e1',
            borderRadius: '3px',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '0.8rem 0.9rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.06em' : '0' }}>
                {t.totalCredits}
              </div>
              <div style={{ fontSize: '1.12rem', fontWeight: 700, color: '#065f46', marginTop: '0.2rem' }}>
                + ৳ {computed.displayTotalIn.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                {t.verifiedInflows}
              </div>
            </div>

            <div style={{ padding: '0.8rem 0.9rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.06em' : '0' }}>
                {t.totalDebits}
              </div>
              <div style={{ fontSize: '1.12rem', fontWeight: 700, color: computed.displayTotalOut > 0 ? '#991b1b' : '#475569', marginTop: '0.2rem' }}>
                {computed.displayTotalOut > 0 ? `- ৳ ${computed.displayTotalOut.toLocaleString()}` : '৳ 0'}
              </div>
              <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                {t.operatingExpenditures}
              </div>
            </div>

            {filters.invest && (
              <div style={{ padding: '0.8rem 0.9rem', borderRight: '1px solid #e2e8f0', background: '#ffffff' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.06em' : '0' }}>
                  {t.capitalDeployed}
                </div>
                <div style={{ fontSize: '1.12rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>
                  ৳ {computed.totalInvested.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                  {t.investmentProjects((data.investments || []).length)}
                </div>
              </div>
            )}

            <div style={{
              padding: '0.8rem 0.9rem',
              background: computed.netBalance >= 0 ? '#f0fdf4' : '#fef2f2',
              borderLeft: `3px solid ${computed.netBalance >= 0 ? '#065f46' : '#991b1b'}`
            }}>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, color: computed.netBalance >= 0 ? '#065f46' : '#991b1b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.06em' : '0' }}>
                {t.netPeriodBalance}
              </div>
              <div style={{ fontSize: '1.16rem', fontWeight: 800, color: computed.netBalance >= 0 ? '#064e3b' : '#991b1b', marginTop: '0.2rem' }}>
                {computed.netBalance < 0 ? `- ৳ ${Math.abs(computed.netBalance).toLocaleString()}` : `৳ ${computed.netBalance.toLocaleString()}`}
              </div>
              <div style={{ fontSize: '0.65rem', color: computed.netBalance >= 0 ? '#047857' : '#b91c1c', marginTop: '0.1rem' }}>
                {t.netCashflowPosition}
              </div>
            </div>
          </div>

          {computed.hasAnyFilter && (
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.4rem 1.1rem',
              padding: '0.45rem 0.85rem',
              background: '#f8fafc',
              borderLeft: '1px solid #cbd5e1',
              borderRight: '1px solid #cbd5e1',
              borderBottom: '1px solid #cbd5e1',
              fontSize: '0.7rem',
              color: '#475569'
            }}>
              {(filters.income || filters.memberMonthly) && (
                <span>{t.microCollections}: <strong style={{ color: '#0f172a' }}>৳ {computed.totalCollected.toLocaleString()}</strong></span>
              )}
              {filters.otherIncome && (
                <span>{t.microOtherIncome}: <strong style={{ color: '#065f46' }}>৳ {computed.totalOtherIncomes.toLocaleString()}</strong></span>
              )}
              {filters.profit && (
                <span>{t.microProfits}: <strong style={{ color: '#065f46' }}>৳ {computed.totalProfits.toLocaleString()}</strong></span>
              )}
              {filters.investReturn && (
                <span>{t.microReturnedInv}: <strong style={{ color: '#065f46' }}>৳ {computed.totalReturnedInvestments.toLocaleString()}</strong></span>
              )}
              {filters.expense && (
                <span>{t.microExpenses}: <strong style={{ color: '#991b1b' }}>৳ {computed.totalExpenses.toLocaleString()}</strong></span>
              )}
            </div>
          )}
        </div>
      ),
    });

    if (!computed.hasAnyFilter) {
      list.push({
        kind: 'standalone',
        id: 'empty-scope',
        marginBottom: 20,
        node: (
          <div style={{ padding: '2rem 1rem', textAlign: 'center', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.82rem' }}>
            {t.noScopeSelected}
          </div>
        ),
      });
    }

    // 2. Member Collections Schedule
    if (filters.income) {
      if (reportType === 'monthly') {
        const rows = computed.memberGroups.map(([key, m], idx) => {
          const isExpanded = expandedMember === key;
          return {
            key: `mem-${key}`,
            node: (
              <React.Fragment key={key}>
                <tr
                  onClick={() => onToggleMember(isExpanded ? null : key)}
                  style={{
                    cursor: 'pointer',
                    background: isExpanded ? '#f0fdf4' : idx % 2 === 1 ? '#fcfcfd' : '#ffffff'
                  }}
                >
                  <td style={{ fontWeight: 400, color: '#0f172a' }}>
                    <span
                      data-html2canvas-ignore="true"
                      className="no-print"
                      style={{
                        fontSize: '0.6rem',
                        color: '#64748b',
                        marginRight: '0.4rem',
                        transform: isExpanded ? 'rotate(90deg)' : 'none',
                        display: 'inline-block',
                        transition: 'transform 0.15s'
                      }}
                    >
                      ▶
                    </span>
                    {m.name}
                    {(() => {
                      const memNotes = m.payments
                        .map((p: any) => (p.notes ? String(p.notes).trim() : ''))
                        .filter(Boolean);
                      if (memNotes.length === 0) return null;
                      return (
                        <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.15rem', lineHeight: 1.3 }}>
                          {t.noteLabel}: {memNotes.join(' • ')}
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.74rem' }}>
                    {m.memberNo}
                  </td>
                  <td style={{ textAlign: 'center', color: '#475569' }}>{m.months}</td>
                  <td className="num-col" style={{ color: '#334155' }}>৳ {m.totalFee.toLocaleString()}</td>
                  <td className="num-col" style={{ color: m.totalFine > 0 ? '#991b1b' : '#94a3b8' }}>
                    {m.totalFine > 0 ? `৳ ${m.totalFine.toLocaleString()}` : '—'}
                  </td>
                  <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>
                    ৳ {(m.totalFee + m.totalFine).toLocaleString()}
                  </td>
                </tr>
                {isExpanded && (
                  <tr key={`${key}-detail`}>
                    <td colSpan={6} style={{ padding: '0 0 0 1.5rem', background: '#f8fafc' }}>
                      <table style={{ width: '100%' }}>
                        <thead>
                          <tr>
                            <th style={{ textAlign: 'left', fontSize: '0.65rem' }}>{t.colMonth}</th>
                            <th style={{ textAlign: 'left', fontSize: '0.65rem' }}>{t.colYear}</th>
                            <th className="num-col" style={{ fontSize: '0.65rem' }}>{t.colFeeShort}</th>
                            <th className="num-col" style={{ fontSize: '0.65rem' }}>{t.colFineShort}</th>
                            <th className="num-col" style={{ fontSize: '0.65rem' }}>{t.colSubtotal}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.payments.map((p: any) => (
                            <tr key={p.id}>
                              <td style={{ fontSize: '0.74rem', color: '#334155' }}>{t.monthShort[p.month - 1]}</td>
                              <td style={{ fontSize: '0.74rem', color: '#64748b' }}>{p.year}</td>
                              <td className="num-col" style={{ fontSize: '0.74rem', color: '#334155' }}>৳ {p.amount.toLocaleString()}</td>
                              <td className="num-col" style={{ fontSize: '0.74rem', color: p.fine > 0 ? '#991b1b' : '#94a3b8' }}>
                                {p.fine > 0 ? `৳ ${p.fine.toLocaleString()}` : '—'}
                              </td>
                              <td className="num-col" style={{ fontSize: '0.74rem', fontWeight: 400, color: '#0f172a' }}>
                                ৳ {(p.amount + p.fine).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ),
          };
        });

        list.push({
          kind: 'table',
          id: 'collections',
          sectionNo: nextSec(),
          title: t.secMemberCollections,
          accentColor: '#065f46',
          countText: t.entries(computed.paidPayments.length),
          totalText: `৳ ${computed.totalCollected.toLocaleString()}`,
          totalColor: '#0f172a',
          thead: (
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{t.colMemberName}</th>
                <th style={{ textAlign: 'left', width: '95px' }}>{t.colMemberId}</th>
                <th style={{ textAlign: 'center', width: '72px' }}>{t.colMonths}</th>
                <th className="num-col" style={{ width: '105px' }}>{t.colFee}</th>
                <th className="num-col" style={{ width: '95px' }}>{t.colFine}</th>
                <th className="num-col" style={{ width: '115px' }}>{t.colCredit}</th>
              </tr>
            </thead>
          ),
          rows,
          emptyRow: (
            <tr>
              <td colSpan={6} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                {t.emptyMonthlyCollections}
              </td>
            </tr>
          ),
          tfoot:
            computed.paidPayments.length > 0 ? (
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                    {t.totalCollections}
                  </td>
                  <td className="num-col">৳ {computed.totalFeeOnly.toLocaleString()}</td>
                  <td className="num-col" style={{ color: computed.totalFineOnly > 0 ? '#991b1b' : '#64748b' }}>
                    {computed.totalFineOnly > 0 ? `৳ ${computed.totalFineOnly.toLocaleString()}` : '—'}
                  </td>
                  <td className="num-col" style={{ color: '#065f46' }}>৳ {computed.totalCollected.toLocaleString()}</td>
                </tr>
              </tfoot>
            ) : null,
        });
      } else if (computed.isAllYears) {
        const rows = computed.allYearRows.map((row, idx) => ({
          key: `all-y-${row.year}`,
          node: (
            <tr key={row.year} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{row.year}</td>
              <td style={{ textAlign: 'center', color: '#64748b' }}>{row.count}</td>
              <td className="num-col" style={{ color: '#334155' }}>৳ {row.totalFee.toLocaleString()}</td>
              <td className="num-col" style={{ color: row.totalFine > 0 ? '#991b1b' : '#94a3b8' }}>
                {row.totalFine > 0 ? `৳ ${row.totalFine.toLocaleString()}` : '—'}
              </td>
              <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>
                ৳ {(row.totalFee + row.totalFine).toLocaleString()}
              </td>
            </tr>
          ),
        }));

        list.push({
          kind: 'table',
          id: 'collections',
          sectionNo: nextSec(),
          title: t.secAllYearsCollections,
          accentColor: '#065f46',
          countText: t.entries(computed.paidPayments.length),
          totalText: `৳ ${computed.totalCollected.toLocaleString()}`,
          totalColor: '#0f172a',
          thead: (
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{t.colYear}</th>
                <th style={{ textAlign: 'center', width: '115px' }}>{t.colTransactions}</th>
                <th className="num-col" style={{ width: '125px' }}>{t.colFees}</th>
                <th className="num-col" style={{ width: '115px' }}>{t.colFines}</th>
                <th className="num-col" style={{ width: '130px' }}>{t.colCredit}</th>
              </tr>
            </thead>
          ),
          rows,
          emptyRow: (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                {t.emptyAnnualCollections}
              </td>
            </tr>
          ),
          tfoot:
            computed.paidPayments.length > 0 ? (
              <tfoot>
                <tr>
                  <td style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                    {t.totalCollections}
                  </td>
                  <td style={{ textAlign: 'center', color: '#475569' }}>{computed.paidPayments.length}</td>
                  <td className="num-col">৳ {computed.totalFeeOnly.toLocaleString()}</td>
                  <td className="num-col" style={{ color: computed.totalFineOnly > 0 ? '#991b1b' : '#64748b' }}>
                    {computed.totalFineOnly > 0 ? `৳ ${computed.totalFineOnly.toLocaleString()}` : '—'}
                  </td>
                  <td className="num-col" style={{ color: '#065f46' }}>৳ {computed.totalCollected.toLocaleString()}</td>
                </tr>
              </tfoot>
            ) : null,
        });
      } else {
        const rows = computed.annualMonthRows.map((row, idx) => ({
          key: `ann-m-${row.m}`,
          node: (
            <tr key={row.m} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{t.monthNames[row.idx]}</td>
              <td style={{ textAlign: 'center', color: '#64748b' }}>{row.count}</td>
              <td className="num-col" style={{ color: '#334155' }}>৳ {row.totalFee.toLocaleString()}</td>
              <td className="num-col" style={{ color: row.totalFine > 0 ? '#991b1b' : '#94a3b8' }}>
                {row.totalFine > 0 ? `৳ ${row.totalFine.toLocaleString()}` : '—'}
              </td>
              <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>
                ৳ {(row.totalFee + row.totalFine).toLocaleString()}
              </td>
            </tr>
          ),
        }));

        list.push({
          kind: 'table',
          id: 'collections',
          sectionNo: nextSec(),
          title: t.secAnnualCollections,
          accentColor: '#065f46',
          countText: t.entries(computed.paidPayments.length),
          totalText: `৳ ${computed.totalCollected.toLocaleString()}`,
          totalColor: '#0f172a',
          thead: (
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{t.colMonth}</th>
                <th style={{ textAlign: 'center', width: '115px' }}>{t.colTransactions}</th>
                <th className="num-col" style={{ width: '125px' }}>{t.colFees}</th>
                <th className="num-col" style={{ width: '115px' }}>{t.colFines}</th>
                <th className="num-col" style={{ width: '130px' }}>{t.colCredit}</th>
              </tr>
            </thead>
          ),
          rows,
          emptyRow: (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                {t.emptyAnnualCollections}
              </td>
            </tr>
          ),
          tfoot:
            computed.paidPayments.length > 0 ? (
              <tfoot>
                <tr>
                  <td style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                    {t.totalCollections}
                  </td>
                  <td style={{ textAlign: 'center', color: '#475569' }}>{computed.paidPayments.length}</td>
                  <td className="num-col">৳ {computed.totalFeeOnly.toLocaleString()}</td>
                  <td className="num-col" style={{ color: computed.totalFineOnly > 0 ? '#991b1b' : '#64748b' }}>
                    {computed.totalFineOnly > 0 ? `৳ ${computed.totalFineOnly.toLocaleString()}` : '—'}
                  </td>
                  <td className="num-col" style={{ color: '#065f46' }}>৳ {computed.totalCollected.toLocaleString()}</td>
                </tr>
              </tfoot>
            ) : null,
        });
      }
    }

    // 2B. Member-Wise Monthly Payment Matrix Schedule
    if (filters.memberMonthly) {
      if (reportType === 'monthly') {
        const sortedMembers = [...computed.memberGroups].sort(([, a], [, b]) => {
          const noCmp = (a.memberNo || '').localeCompare(b.memberNo || '', undefined, { numeric: true });
          return noCmp !== 0 ? noCmp : a.name.localeCompare(b.name);
        });
        const rows = sortedMembers.map(([key, m], idx) => {
          const paidDates = m.payments
            .map((p: any) => (p.paidAt ? formatDate(p.paidAt) : null))
            .filter(Boolean);
          const displayPaidDate = paidDates.length > 0 ? paidDates[0] : '—';
          const memNotes = m.payments
            .map((p: any) => (p.notes ? String(p.notes).trim() : ''))
            .filter(Boolean);
          return {
            key: `mm-single-${key}`,
            node: (
              <tr key={key} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
                <td style={{ fontWeight: 400, color: '#0f172a' }}>
                  <div>{m.name}</div>
                  {memNotes.length > 0 && (
                    <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.15rem', lineHeight: 1.3 }}>
                      {t.noteLabel}: {memNotes.join(' • ')}
                    </div>
                  )}
                </td>
                <td style={{ color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.74rem' }}>
                  {m.memberNo}
                </td>
                <td style={{ color: '#475569' }}>{t.monthNames[month - 1]}</td>
                <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{displayPaidDate}</td>
                <td className="num-col" style={{ color: '#334155' }}>৳ {m.totalFee.toLocaleString()}</td>
                <td className="num-col" style={{ color: m.totalFine > 0 ? '#991b1b' : '#94a3b8' }}>
                  {m.totalFine > 0 ? `৳ ${m.totalFine.toLocaleString()}` : '—'}
                </td>
                <td className="num-col" style={{ fontWeight: 400, color: '#065f46' }}>
                  ৳ {(m.totalFee + m.totalFine).toLocaleString()}
                </td>
              </tr>
            ),
          };
        });

        list.push({
          kind: 'table',
          id: 'member-monthly',
          sectionNo: nextSec(),
          title: t.secMemberMonthlySingle,
          accentColor: '#065f46',
          countText: t.membersCount(sortedMembers.length),
          totalText: `৳ ${computed.totalCollected.toLocaleString()}`,
          totalColor: '#0f172a',
          thead: (
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>{t.colMemberName}</th>
                <th style={{ textAlign: 'left', width: '82px' }}>{t.colMemberId}</th>
                <th style={{ textAlign: 'left', width: '78px' }}>{t.colMonth}</th>
                <th style={{ textAlign: 'left', width: '92px' }}>{t.colPaidDate}</th>
                <th className="num-col" style={{ width: '86px' }}>{t.colFeeShort}</th>
                <th className="num-col" style={{ width: '74px' }}>{t.colFineShort}</th>
                <th className="num-col" style={{ width: '98px' }}>{t.colCredit}</th>
              </tr>
            </thead>
          ),
          rows,
          emptyRow: (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                {t.emptyMemberMatrix}
              </td>
            </tr>
          ),
          tfoot:
            sortedMembers.length > 0 ? (
              <tfoot>
                <tr>
                  <td colSpan={4} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                    {t.totalCollections}
                  </td>
                  <td className="num-col">৳ {computed.totalFeeOnly.toLocaleString()}</td>
                  <td className="num-col" style={{ color: computed.totalFineOnly > 0 ? '#991b1b' : '#64748b' }}>
                    {computed.totalFineOnly > 0 ? `৳ ${computed.totalFineOnly.toLocaleString()}` : '—'}
                  </td>
                  <td className="num-col" style={{ color: '#065f46' }}>৳ {computed.totalCollected.toLocaleString()}</td>
                </tr>
              </tfoot>
            ) : null,
        });
      } else {
        const showYearCol = computed.isAllYears;
        const totalCols = showYearCol ? 15 : 14;
        const rows = computed.memberMatrixRows.map((row, idx) => {
          const hasNotes = row.notes.length > 0;
          const rowBg = idx % 2 === 1 ? '#fcfcfd' : '#ffffff';
          return {
            key: `mm-${row.key}`,
            node: (
              <React.Fragment key={row.key}>
                <tr style={{ background: rowBg }}>
                  <td style={{ color: '#0f172a', fontWeight: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', borderBottom: hasNotes ? 'none' : undefined }}>
                    {row.name}
                  </td>
                  {showYearCol && (
                    <td style={{ textAlign: 'center', color: '#64748b', fontWeight: 400, borderBottom: hasNotes ? 'none' : undefined }}>{row.year}</td>
                  )}
                  {row.months.map((amt, mIdx) => (
                    <td
                      key={mIdx}
                      className="num-col"
                      style={{ color: amt > 0 ? '#1e293b' : '#cbd5e1', fontWeight: 400, borderBottom: hasNotes ? 'none' : undefined }}
                    >
                      {amt > 0 ? amt.toLocaleString() : '—'}
                    </td>
                  ))}
                  <td className="num-col" style={{ color: row.total > 0 ? '#065f46' : '#94a3b8', fontWeight: 400, borderBottom: hasNotes ? 'none' : undefined }}>
                    ৳ {row.total.toLocaleString()}
                  </td>
                </tr>
                {hasNotes && (
                  <tr style={{ background: rowBg }}>
                    <td
                      colSpan={totalCols}
                      style={{
                        paddingTop: '0',
                        paddingBottom: '0.35rem',
                        paddingLeft: '0.5rem',
                        color: '#64748b',
                        fontSize: '0.62rem',
                        fontWeight: 400,
                        lineHeight: 1.35,
                      }}
                    >
                      <span style={{ color: '#065f46' }}>↳ {t.noteLabel}:</span>{' '}
                      {row.notes.map((n, nIdx) => (
                        <span key={`${n.month}-${nIdx}`}>
                          {nIdx > 0 && <span style={{ margin: '0 0.4rem', color: '#cbd5e1' }}>•</span>}
                          <span style={{ color: '#475569' }}>[{t.monthShort[n.month - 1]}]</span> {n.text}
                        </span>
                      ))}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ),
          };
        });

        list.push({
          kind: 'table',
          id: 'member-monthly',
          sectionNo: nextSec(),
          title: t.secMemberMonthlyMatrix,
          accentColor: '#065f46',
          countText: t.membersCount(computed.memberMatrixRows.length),
          totalText: `৳ ${computed.totalCollected.toLocaleString()}`,
          totalColor: '#0f172a',
          tableClassName: 'matrix-table',
          thead: (
            <thead>
              <tr>
                <th style={{ textAlign: 'left', width: showYearCol ? '102px' : '122px' }}>{t.colMember}</th>
                {showYearCol && (
                  <th style={{ textAlign: 'center', width: '34px' }}>{t.colYear}</th>
                )}
                {t.monthShort.map((mLabel, i) => (
                  <th key={i} className="num-col" style={{ width: showYearCol ? '42px' : '43px' }}>
                    {mLabel}
                  </th>
                ))}
                <th className="num-col" style={{ width: showYearCol ? '70px' : '72px' }}>{t.colTotal}</th>
              </tr>
            </thead>
          ),
          rows,
          emptyRow: (
            <tr>
              <td colSpan={showYearCol ? 15 : 14} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
                {t.emptyMemberMatrix}
              </td>
            </tr>
          ),
          tfoot:
            computed.memberMatrixRows.length > 0 ? (
              <tfoot>
                <tr>
                  <td
                    colSpan={showYearCol ? 2 : 1}
                    style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.03em' : '0' }}
                  >
                    {t.totalMonthlyMatrix}
                  </td>
                  {computed.memberMatrixMonthTotals.map((mSum, i) => (
                    <td key={i} className="num-col" style={{ color: mSum > 0 ? '#0f172a' : '#94a3b8' }}>
                      {mSum > 0 ? mSum.toLocaleString() : '—'}
                    </td>
                  ))}
                  <td className="num-col" style={{ color: '#065f46' }}>
                    ৳ {computed.totalCollected.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            ) : null,
        });
      }
    }

    // 3. Other Incomes Schedule
    if (filters.otherIncome) {
      const incomes = data.incomes || [];
      list.push({
        kind: 'table',
        id: 'other-income',
        sectionNo: nextSec(),
        title: t.secOtherIncome,
        accentColor: '#065f46',
        countText: t.entries(incomes.length),
        totalText: `৳ ${computed.totalOtherIncomes.toLocaleString()}`,
        totalColor: '#0f172a',
        thead: (
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '118px' }}>{t.colDate}</th>
              <th style={{ textAlign: 'left' }}>{t.colParticulars}</th>
              <th className="num-col" style={{ width: '135px' }}>{t.colCredit}</th>
            </tr>
          </thead>
        ),
        rows: incomes.map((inc: any, idx: number) => ({
          key: `inc-${inc.id}`,
          node: (
            <tr key={inc.id} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{formatDate(inc.date)}</td>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{inc.description || inc.category || '—'}</td>
              <td className="num-col" style={{ fontWeight: 400, color: '#065f46' }}>+ ৳ {inc.amount.toLocaleString()}</td>
            </tr>
          ),
        })),
        emptyRow: (
          <tr>
            <td colSpan={3} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
              {t.emptyOtherIncome}
            </td>
          </tr>
        ),
        tfoot:
          incomes.length > 0 ? (
            <tfoot>
              <tr>
                <td colSpan={2} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                  {t.totalOtherIncomes}
                </td>
                <td className="num-col" style={{ color: '#065f46' }}>+ ৳ {computed.totalOtherIncomes.toLocaleString()}</td>
              </tr>
            </tfoot>
          ) : null,
      });
    }

    // 4. Operational Expenses Schedule
    if (filters.expense) {
      const expenses = data.expenses || [];
      list.push({
        kind: 'table',
        id: 'expenses',
        sectionNo: nextSec(),
        title: t.secExpenses,
        accentColor: '#991b1b',
        countText: t.entries(expenses.length),
        totalText: `- ৳ ${computed.totalExpenses.toLocaleString()}`,
        totalColor: '#991b1b',
        thead: (
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '118px' }}>{t.colDate}</th>
              <th style={{ textAlign: 'left' }}>{t.colParticulars}</th>
              <th className="num-col" style={{ width: '135px' }}>{t.colDebit}</th>
            </tr>
          </thead>
        ),
        rows: expenses.map((e: any, idx: number) => ({
          key: `exp-${e.id}`,
          node: (
            <tr key={e.id} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{formatDate(e.date)}</td>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{e.description || e.category || '—'}</td>
              <td className="num-col" style={{ fontWeight: 400, color: '#991b1b' }}>- ৳ {e.amount.toLocaleString()}</td>
            </tr>
          ),
        })),
        emptyRow: (
          <tr>
            <td colSpan={3} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
              {t.emptyExpenses}
            </td>
          </tr>
        ),
        tfoot:
          expenses.length > 0 ? (
            <tfoot>
              <tr>
                <td colSpan={2} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                  {t.totalExpenditure}
                </td>
                <td className="num-col" style={{ color: '#991b1b' }}>- ৳ {computed.totalExpenses.toLocaleString()}</td>
              </tr>
            </tfoot>
          ) : null,
      });
    }

    // 5. Capital Investments Deployed Schedule
    if (filters.invest) {
      const investments = data.investments || [];
      list.push({
        kind: 'table',
        id: 'investments',
        sectionNo: nextSec(),
        title: t.secInvestments,
        accentColor: '#065f46',
        countText: t.projects(investments.length),
        totalText: `৳ ${computed.totalInvested.toLocaleString()}`,
        totalColor: '#0f172a',
        thead: (
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '118px' }}>{t.colStartDate}</th>
              <th style={{ textAlign: 'left' }}>{t.colInvestmentProject}</th>
              <th className="num-col" style={{ width: '145px' }}>{t.colDeployed}</th>
            </tr>
          </thead>
        ),
        rows: investments.map((inv: any, idx: number) => ({
          key: `inv-${inv.id}`,
          node: (
            <tr key={inv.id} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{formatDate(inv.date)}</td>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{inv.title}</td>
              <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>৳ {inv.amount.toLocaleString()}</td>
            </tr>
          ),
        })),
        emptyRow: (
          <tr>
            <td colSpan={3} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
              {t.emptyInvestments}
            </td>
          </tr>
        ),
        tfoot:
          investments.length > 0 ? (
            <tfoot>
              <tr>
                <td colSpan={2} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                  {t.totalCapitalDeployed}
                </td>
                <td className="num-col">৳ {computed.totalInvested.toLocaleString()}</td>
              </tr>
            </tfoot>
          ) : null,
      });
    }

    // 6. Returned Investments Schedule
    if (filters.investReturn) {
      const returned = computed.returnedInvestments;
      list.push({
        kind: 'table',
        id: 'returned-investments',
        sectionNo: nextSec(),
        title: t.secReturnedInvestments,
        accentColor: '#065f46',
        countText: t.projects(returned.length),
        totalText: `+ ৳ ${computed.totalReturnedInvestments.toLocaleString()}`,
        totalColor: '#065f46',
        thead: (
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '112px' }}>{t.colReturnDate}</th>
              <th style={{ textAlign: 'left' }}>{t.colInvestmentProject}</th>
              <th className="num-col" style={{ width: '118px' }}>{t.colOriginalInvested}</th>
              <th className="num-col" style={{ width: '122px' }}>{t.colReturnedAmount}</th>
              <th className="num-col" style={{ width: '118px' }}>{t.colReturnedProfit}</th>
            </tr>
          </thead>
        ),
        rows: returned.map((inv: any, idx: number) => ({
          key: `ret-${inv.id}`,
          node: (
            <tr key={inv.id} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{formatDate(inv.closeDate || inv.updatedAt)}</td>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>{inv.title}</td>
              <td className="num-col" style={{ color: '#64748b' }}>৳ {inv.amount.toLocaleString()}</td>
              <td className="num-col" style={{ fontWeight: 400, color: '#0f172a' }}>৳ {inv.refund.toLocaleString()}</td>
              <td className="num-col" style={{ fontWeight: 400, color: (inv.profit || 0) > 0 ? '#065f46' : '#94a3b8' }}>
                {(inv.profit || 0) > 0 ? `+ ৳ ${(inv.profit || 0).toLocaleString()}` : '—'}
              </td>
            </tr>
          ),
        })),
        emptyRow: (
          <tr>
            <td colSpan={5} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
              {t.emptyReturnedInvestments}
            </td>
          </tr>
        ),
        tfoot:
          returned.length > 0 ? (
            <tfoot>
              <tr>
                <td colSpan={2} style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                  {t.totalReturnedInvestments}
                </td>
                <td className="num-col" style={{ color: '#475569' }}>৳ {computed.totalReturnedOriginalInvested.toLocaleString()}</td>
                <td className="num-col" style={{ color: '#0f172a' }}>৳ {computed.totalReturnedInvestments.toLocaleString()}</td>
                <td className="num-col" style={{ color: '#065f46' }}>+ ৳ {computed.totalReturnedProfit.toLocaleString()}</td>
              </tr>
            </tfoot>
          ) : null,
      });
    }

    // 7. Investment Profits Schedule
    if (filters.profit) {
      list.push({
        kind: 'table',
        id: 'profits',
        sectionNo: nextSec(),
        title: t.secProfits,
        accentColor: '#065f46',
        countText: t.payouts((data.profits || []).length),
        totalText: `+ ৳ ${computed.totalProfits.toLocaleString()}`,
        totalColor: '#065f46',
        thead: (
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>{t.colInvestmentProject}</th>
              <th style={{ textAlign: 'center', width: '125px' }}>{t.colPayoutCount}</th>
              <th className="num-col" style={{ width: '145px' }}>{t.colProfitCredit}</th>
            </tr>
          </thead>
        ),
        rows: computed.profitGroups.map((inv: any, idx: number) => ({
          key: `prof-${inv.title}`,
          node: (
            <tr key={inv.title} style={{ background: idx % 2 === 1 ? '#fcfcfd' : '#ffffff' }}>
              <td style={{ fontWeight: 400, color: '#0f172a' }}>
                <div>{inv.title}</div>
                {inv.notes && inv.notes.length > 0 && (
                  <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.15rem', lineHeight: 1.3 }}>
                    {t.noteLabel}: {inv.notes.join(' • ')}
                  </div>
                )}
              </td>
              <td style={{ textAlign: 'center', color: '#64748b' }}>{inv.count}</td>
              <td className="num-col" style={{ fontWeight: 400, color: '#065f46' }}>+ ৳ {inv.amount.toLocaleString()}</td>
            </tr>
          ),
        })),
        emptyRow: (
          <tr>
            <td colSpan={3} style={{ textAlign: 'center', padding: '1.25rem', color: '#94a3b8', fontStyle: 'italic' }}>
              {t.emptyProfits}
            </td>
          </tr>
        ),
        tfoot:
          computed.profitGroups.length > 0 ? (
            <tfoot>
              <tr>
                <td style={{ textTransform: reportLang === 'en' ? 'uppercase' : 'none', fontSize: '0.73rem', letterSpacing: reportLang === 'en' ? '0.05em' : '0' }}>
                  {t.totalProfits}
                </td>
                <td style={{ textAlign: 'center', color: '#475569' }}>{(data.profits || []).length}</td>
                <td className="num-col" style={{ color: '#065f46' }}>+ ৳ {computed.totalProfits.toLocaleString()}</td>
              </tr>
            </tfoot>
          ) : null,
      });
    }

    // 8. Statement Reconciliation Block
    list.push({
      kind: 'standalone',
      id: 'reconciliation',
      marginBottom: 28,
      node: (
        <div style={{ paddingTop: '1.25rem', borderTop: '1.5px solid #0f172a' }}>
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '3px', padding: '0.95rem 1.2rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.07em' : '0', paddingBottom: '0.45rem', borderBottom: '1px solid #cbd5e1', marginBottom: '0.6rem' }}>
              {t.reconciliationTitle}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.42rem', fontSize: '0.79rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                <span>{t.recCollections}</span>
                <span style={{ fontWeight: 600, color: (filters.income || filters.memberMonthly) ? '#0f172a' : '#94a3b8' }}>
                  {(filters.income || filters.memberMonthly) ? `৳ ${computed.totalCollected.toLocaleString()}` : t.excluded}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                <span>{t.recOtherIncome}</span>
                <span style={{ fontWeight: 600, color: filters.otherIncome ? '#0f172a' : '#94a3b8' }}>
                  {filters.otherIncome ? `৳ ${computed.totalOtherIncomes.toLocaleString()}` : t.excluded}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                <span>{t.recProfits}</span>
                <span style={{ fontWeight: 600, color: filters.profit ? '#0f172a' : '#94a3b8' }}>
                  {filters.profit ? `৳ ${computed.totalProfits.toLocaleString()}` : t.excluded}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.45rem', marginTop: '0.15rem', borderTop: '1px solid #cbd5e1', fontWeight: 700, color: '#065f46' }}>
                <span>{t.recTotalCredits}</span>
                <span>+ ৳ {computed.displayTotalIn.toLocaleString()}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', paddingTop: '0.1rem' }}>
                <span>{t.recExpenses}</span>
                <span style={{ fontWeight: 700, color: filters.expense && computed.totalExpenses > 0 ? '#991b1b' : '#94a3b8' }}>
                  {filters.expense ? `- ৳ ${computed.totalExpenses.toLocaleString()}` : t.excluded}
                </span>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginTop: '0.45rem',
                paddingTop: '0.55rem',
                paddingBottom: '0.2rem',
                borderTop: '2px solid #0f172a',
                borderBottom: '3px double #0f172a',
                fontWeight: 800,
                fontSize: '0.92rem',
                color: '#0f172a'
              }}>
                <span style={{ fontSize: '0.76rem', letterSpacing: reportLang === 'en' ? '0.06em' : '0', textTransform: reportLang === 'en' ? 'uppercase' : 'none' }}>{t.recNetBalance}</span>
                <span style={{ color: computed.netBalance >= 0 ? '#064e3b' : '#991b1b', fontSize: '1.02rem' }}>
                  {computed.netBalance < 0 ? `- ৳ ${Math.abs(computed.netBalance).toLocaleString()}` : `৳ ${computed.netBalance.toLocaleString()}`}
                </span>
              </div>

              {filters.invest && computed.totalInvested > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.71rem', color: '#64748b', paddingTop: '0.3rem', fontStyle: 'italic' }}>
                  <span>{t.recMemoInvest}</span>
                  <span>৳ {computed.totalInvested.toLocaleString()}</span>
                </div>
              )}
              {filters.investReturn && computed.totalReturnedInvestments > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.71rem', color: '#065f46', paddingTop: '0.15rem', fontStyle: 'italic' }}>
                  <span>{t.recMemoReturn}</span>
                  <span>+ ৳ {computed.totalReturnedInvestments.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ),
    });

    // 9. Authorized Signatories Block
    list.push({
      kind: 'standalone',
      id: 'signatories',
      marginBottom: 0,
      node: (
        <div style={{ paddingTop: '2.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2.25rem', textAlign: 'center' }}>
            <div>
              <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.76rem', color: '#0f172a' }}>{t.preparedBy}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.1rem' }}>{t.preparedRole}</div>
              </div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.76rem', color: '#0f172a' }}>{t.verifiedBy}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.1rem' }}>{t.verifiedRole}</div>
              </div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748b', paddingTop: '0.4rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.76rem', color: '#0f172a' }}>{t.approvedBy}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '0.1rem' }}>{t.approvedRole}</div>
              </div>
            </div>
          </div>
        </div>
      ),
    });

    return list;
  }, [data, filters, reportLang, reportType, expandedMember, onToggleMember, computed, t]);

  // Measure exact rendered heights in hidden fixed-width A4 container and pack cleanly into A4 pages
  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;

    const fullHeaderEl = root.querySelector('[data-measure="full-header"]') as HTMLElement | null;
    const contHeaderEl = root.querySelector('[data-measure="cont-header"]') as HTMLElement | null;
    const footerEl = root.querySelector('[data-measure="footer"]') as HTMLElement | null;

    const fullHeaderH = fullHeaderEl?.offsetHeight || 168;
    const contHeaderH = contHeaderEl?.offsetHeight || 52;
    const footerH = footerEl?.offsetHeight || 34;

    const safetyGap = 16;
    const page1Budget = A4_HEIGHT_PX - PAD_TOP - PAD_BOTTOM - fullHeaderH - footerH - safetyGap;
    const contBudget = A4_HEIGHT_PX - PAD_TOP - PAD_BOTTOM - contHeaderH - footerH - safetyGap;

    const resultPages: PageItem[][] = [[]];
    let currentY = 0;
    const getBudget = () => (resultPages.length === 1 ? page1Budget : contBudget);

    const startNewPage = () => {
      resultPages.push([]);
      currentY = 0;
    };

    for (const block of blocks) {
      if (block.kind === 'standalone') {
        const el = root.querySelector(`[data-measure-block="${block.id}"]`) as HTMLElement | null;
        const h = (el?.offsetHeight || 80) + block.marginBottom;

        if (resultPages[resultPages.length - 1].length > 0 && currentY + h > getBudget()) {
          startNewPage();
        }
        resultPages[resultPages.length - 1].push({
          kind: 'standalone',
          id: block.id,
          marginBottom: block.marginBottom,
          node: block.node,
        });
        currentY += h;
      } else {
        const secHeadEl = root.querySelector(`[data-measure-sechead="${block.id}"]`) as HTMLElement | null;
        const theadEl = root.querySelector(`[data-measure-thead="${block.id}"]`) as HTMLElement | null;
        const tfootEl = root.querySelector(`[data-measure-tfoot="${block.id}"]`) as HTMLElement | null;
        const emptyEl = root.querySelector(`[data-measure-empty="${block.id}"]`) as HTMLElement | null;

        const secHeadH = secHeadEl?.offsetHeight || 30;
        const theadH = theadEl?.offsetHeight || 32;
        const tfootH = tfootEl?.offsetHeight || 0;

        if (block.rows.length === 0) {
          const emptyH = emptyEl?.offsetHeight || 48;
          const totalH = secHeadH + theadH + emptyH + SECTION_GAP_PX;
          if (resultPages[resultPages.length - 1].length > 0 && currentY + totalH > getBudget()) {
            startNewPage();
          }
          resultPages[resultPages.length - 1].push({
            kind: 'table-slice',
            id: `${block.id}-empty`,
            schedule: block,
            rowStart: 0,
            rowEnd: 0,
            isContinuation: false,
            includeFooter: false,
            isEmpty: true,
          });
          currentY += totalH;
          continue;
        }

        // Measure each row's exact height (handles multi-line Bangla descriptions + expanded member rows)
        const rowHeights = block.rows.map((r) => {
          const rowEls = root.querySelectorAll(`[data-measure-row="${block.id}::${r.key}"]`);
          let sum = 0;
          rowEls.forEach((el) => {
            sum += (el as HTMLElement).offsetHeight;
          });
          return sum || 34;
        });

        let rowIdx = 0;
        let isCont = false;

        while (rowIdx < block.rows.length) {
          const headerCost = secHeadH + theadH;
          const firstRowH = rowHeights[rowIdx];
          const minNeeded = headerCost + firstRowH + (rowIdx === block.rows.length - 1 ? tfootH : 0);

          // Don't orphan a table header at the bottom of a page
          if (resultPages[resultPages.length - 1].length > 0 && currentY + minNeeded > getBudget()) {
            startNewPage();
          }

          const budget = getBudget();
          let sliceH = headerCost;
          const start = rowIdx;

          while (rowIdx < block.rows.length) {
            const nextH = rowHeights[rowIdx];
            const isLastRow = rowIdx === block.rows.length - 1;
            const extraFooter = isLastRow ? tfootH : 0;

            if (rowIdx > start && currentY + sliceH + nextH + extraFooter > budget) {
              break;
            }
            sliceH += nextH;
            rowIdx++;
          }

          const isFinalSlice = rowIdx >= block.rows.length;
          if (isFinalSlice) {
            sliceH += tfootH + SECTION_GAP_PX;
          } else {
            sliceH += 10;
          }

          resultPages[resultPages.length - 1].push({
            kind: 'table-slice',
            id: `${block.id}-${start}-${rowIdx}`,
            schedule: block,
            rowStart: start,
            rowEnd: rowIdx,
            isContinuation: isCont,
            includeFooter: isFinalSlice && block.tfoot !== null,
            isEmpty: false,
          });

          currentY += sliceH;
          isCont = true;

          if (!isFinalSlice) {
            startNewPage();
          }
        }
      }
    }

    setPages(resultPages);
    onPageCountChange?.(resultPages.length);
  }, [blocks, onPageCountChange, fontsLoadedTick]);

  const renderFullHeader = () => (
    <div style={{ paddingBottom: '16px' }}>
      <div style={{ height: '3px', background: '#064e3b', marginBottom: '18px' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.25rem', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <img
            src="/cff-logo.png"
            alt="Chakalmua Friends Federation Logo"
            crossOrigin="anonymous"
            style={{ width: '54px', height: '54px', objectFit: 'contain', flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
              চাকালমুয়া ফ্রেন্ডস ফেডারেশন
            </div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', letterSpacing: '0.11em', textTransform: 'uppercase', marginTop: '0.2rem' }}>
              Chakalmua Friends Federation
            </div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.1rem' }}>
              {t.orgSubtitle}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', letterSpacing: reportLang === 'en' ? '0.07em' : '0.01em', textTransform: reportLang === 'en' ? 'uppercase' : 'none' }}>
            {statementTypeLabel}
          </div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#065f46', marginTop: '0.2rem' }}>
            {computed.statementPeriod}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.2rem' }}>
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
        padding: '0.55rem 0.8rem',
        background: '#f8fafc',
        borderTop: '1.5px solid #0f172a',
        borderBottom: '1px solid #cbd5e1'
      }}>
        <div>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.07em' : '0' }}>{t.accountTitleLabel}</div>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.accountTitleValue}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.07em' : '0' }}>{t.statementBasisLabel}</div>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>
            {reportType === 'monthly' ? t.monthlyBasis : year === 'ALL' ? t.allYearsBasis : t.annualBasis}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.07em' : '0' }}>{t.currencyLabel}</div>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem' }}>{t.currencyValue}</div>
        </div>
        <div>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748b', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.07em' : '0' }}>{t.scopeLabel}</div>
          <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#0f172a', marginTop: '0.12rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {computed.activeScopeNames.length === 7 ? t.allCategories : t.ofCategories(computed.activeScopeNames.length)}
          </div>
        </div>
      </div>
    </div>
  );

  const renderContinuationHeader = () => (
    <div style={{ paddingBottom: '14px' }}>
      <div style={{ height: '2px', background: '#064e3b', marginBottom: '10px' }} />
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: '8px',
        borderBottom: '1px solid #cbd5e1'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <img
            src="/cff-logo.png"
            alt="CFF Logo"
            crossOrigin="anonymous"
            style={{ width: '24px', height: '24px', objectFit: 'contain', flexShrink: 0 }}
          />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
            চাকালমুয়া ফ্রেন্ডস ফেডারেশন
          </span>
          <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>•</span>
          <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#475569' }}>
            {statementTypeLabel}
          </span>
        </div>
        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
          {computed.statementPeriod}
          <span style={{ margin: '0 0.4rem', color: '#cbd5e1' }}>|</span>
          <strong style={{ color: '#334155' }}>{refCode}</strong>
        </div>
      </div>
    </div>
  );

  const renderPageFooter = (pageNum: number, totalPages: number) => (
    <div style={{
      paddingTop: '10px',
      borderTop: '1px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: '0.67rem',
      color: '#64748b'
    }}>
      <span>{t.footerLeft(refCode)}</span>
      <span style={{ color: '#94a3b8' }}>{t.footerCenter(issuedDateStr)}</span>
      <strong style={{ color: '#334155', fontWeight: 700 }}>{t.pageOf(pageNum, totalPages)}</strong>
    </div>
  );

  const renderSectionHeader = (schedule: TableSchedule, isContinuation: boolean) => (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      paddingBottom: '0.4rem',
      borderBottom: '1.5px solid #0f172a',
      marginBottom: '0.1rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: schedule.accentColor, letterSpacing: '0.05em' }}>
          {schedule.sectionNo}
        </span>
        <h4 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', textTransform: reportLang === 'en' ? 'uppercase' : 'none', letterSpacing: reportLang === 'en' ? '0.06em' : '0', margin: 0 }}>
          {schedule.title}
          {isContinuation && (
            <span style={{ fontWeight: 500, color: '#64748b', marginLeft: '0.4rem', fontSize: '0.72rem', textTransform: 'none', letterSpacing: 0 }}>
              ({t.continued})
            </span>
          )}
        </h4>
      </div>
      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
        {schedule.countText}
        <span style={{ margin: '0 0.4rem', color: '#cbd5e1' }}>•</span>
        <strong style={{ color: schedule.totalColor }}>{schedule.totalText}</strong>
      </div>
    </div>
  );

  const displayPages: PageItem[][] = pages || [
    blocks.map((b) =>
      b.kind === 'standalone'
        ? { kind: 'standalone', id: b.id, marginBottom: b.marginBottom, node: b.node }
        : {
            kind: 'table-slice',
            id: `${b.id}-init`,
            schedule: b,
            rowStart: 0,
            rowEnd: b.rows.length,
            isContinuation: false,
            includeFooter: b.tfoot !== null,
            isEmpty: b.rows.length === 0,
          }
    ),
  ];

  const langClass = `bank-statement ${reportLang === 'bn' ? 'lang-bn' : ''}`;

  return (
    <>
      {/* Hidden offscreen A4-width measurement sandbox (excluded from PDF & Print) */}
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
        <div data-measure="full-header">{renderFullHeader()}</div>
        <div data-measure="cont-header">{renderContinuationHeader()}</div>
        <div data-measure="footer">{renderPageFooter(1, 1)}</div>

        {blocks.map((b) =>
          b.kind === 'standalone' ? (
            <div key={b.id} data-measure-block={b.id}>
              {b.node}
            </div>
          ) : (
            <div key={b.id}>
              <div data-measure-sechead={b.id}>{renderSectionHeader(b, false)}</div>
              <table className={b.tableClassName}>
                <thead data-measure-thead={b.id}>
                  {(b.thead as React.ReactElement<any>)?.props?.children}
                </thead>
                <tbody>
                  {b.rows.length === 0 ? (
                    <tr data-measure-empty={b.id}>
                      {(b.emptyRow as React.ReactElement<any>)?.props?.children}
                    </tr>
                  ) : (
                    b.rows.map((r) => (
                      <React.Fragment key={r.key}>
                        {React.isValidElement(r.node) && r.node.type === React.Fragment
                          ? React.Children.map((r.node.props as any).children, (child, cIdx) =>
                              React.isValidElement(child)
                                ? React.cloneElement(child as React.ReactElement<any>, {
                                    'data-measure-row': `${b.id}::${r.key}`,
                                    key: `${r.key}-${cIdx}`,
                                  })
                                : child
                            )
                          : React.isValidElement(r.node)
                            ? React.cloneElement(r.node as React.ReactElement<any>, {
                                'data-measure-row': `${b.id}::${r.key}`,
                              })
                            : r.node}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
                {b.tfoot && (
                  <tfoot data-measure-tfoot={b.id}>
                    {(b.tfoot as React.ReactElement<any>)?.props?.children}
                  </tfoot>
                )}
              </table>
            </div>
          )
        )}
      </div>

      {/* Visible Stacked A4 Pages (Preview + Print + Direct 1-to-1 PDF Capture) */}
      <div
        id="report-pages-container"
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

              <div>
                {pageItems.map((item, idx) => {
                  const isLastOnPage = idx === pageItems.length - 1;
                  if (item.kind === 'standalone') {
                    return (
                      <div key={item.id} style={{ marginBottom: isLastOnPage ? 0 : `${item.marginBottom}px` }}>
                        {item.node}
                      </div>
                    );
                  }

                  const { schedule, rowStart, rowEnd, isContinuation, includeFooter, isEmpty } = item;
                  const sliceRows = schedule.rows.slice(rowStart, rowEnd);

                  return (
                    <div key={item.id} style={{ marginBottom: isLastOnPage ? 0 : `${SECTION_GAP_PX}px` }}>
                      {renderSectionHeader(schedule, isContinuation)}
                      <table className={schedule.tableClassName}>
                        {schedule.thead}
                        <tbody>
                          {isEmpty
                            ? schedule.emptyRow
                            : sliceRows.map((r) => <React.Fragment key={r.key}>{r.node}</React.Fragment>)}
                        </tbody>
                        {includeFooter && schedule.tfoot}
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>

            {renderPageFooter(pageIndex + 1, displayPages.length)}
          </div>
        ))}
      </div>
    </>
  );
}
