'use client';

import React, { useEffect, useMemo, useState } from 'react';
import FarmerFlowMap from './FarmerFlowMap';

type GateStatus = 'PASSED' | 'FAILED' | 'PENDING';
type FundingEligibility = 'ELIGIBLE' | 'BLOCKED' | 'PENDING_VALIDATION';
type PackageStatus =
  | 'DRAFT'
  | 'READY_FOR_APPROVAL'
  | 'APPROVED_FOR_EXECUTION'
  | 'FUNDED'
  | 'IN_EXECUTION'
  | 'PARTIALLY_CONFIRMED'
  | 'COMPLETED'
  | 'FAILED'
  | 'FROZEN';
type InstructionStatus =
  | 'CREATED'
  | 'VALIDATED'
  | 'APPROVED'
  | 'FUNDED'
  | 'SENT_TO_RAIL'
  | 'CONFIRMED'
  | 'FAILED'
  | 'REVERSED'
  | 'PENDING_CONFIRMATION';
type ObligationStatus =
  | 'CAPTURED'
  | 'VALIDATED'
  | 'APPROVED_FOR_PAYMENT'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'FAILED';
type RailType = 'mobile_money' | 'bank_transfer' | 'agent_assisted';
type BeneficiaryType = 'FARMER' | 'LBC_MARGIN' | 'LOGISTICS';
type ExceptionSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

type BatchRecord = {
  batchId: string;
  lbcId: string;
  lbcName: string;
  farmerId: string;
  farmerName: string;
  district: string;
  region: string;
  lotId: string;
  ctorNumber: string;
  loanId: string;
  paymentPackageId: string;
  paymentInstructionId: string;
  farmerPaymentAmount: number;
  marginAmount: number;
  financeableAmount: number;
  allocatedTonnage: number;
  paymentChannel: RailType;
  beneficiaryType: BeneficiaryType;
  obligationStatus: ObligationStatus;
  instructionStatus: InstructionStatus;
  packageStatus: PackageStatus;
  fundingEligibility: FundingEligibility;
  districtQuality: GateStatus;
  traceability: GateStatus;
  esg: GateStatus;
  portCompliance: GateStatus;
  paymentConfirmed: boolean;
  confirmationReference: string;
  exceptionFlag: boolean;
  exceptionSeverity: ExceptionSeverity | 'NONE';
  purchaseDate: string;
  updatedAt: string;
};

type ColumnKey =
  | 'batchId'
  | 'ctorNumber'
  | 'loanId'
  | 'paymentPackageId'
  | 'farmerId'
  | 'farmerName'
  | 'region'
  | 'district'
  | 'paymentChannel'
  | 'beneficiaryType'
  | 'farmerPaymentAmount'
  | 'financeableAmount'
  | 'fundingEligibility'
  | 'obligationStatus'
  | 'instructionStatus'
  | 'packageStatus'
  | 'paymentConfirmed'
  | 'exceptionSeverity'
  | 'updatedAt';

type GroupKey = 'none' | ColumnKey;

type SortState = {
  key: ColumnKey;
  direction: 'asc' | 'desc';
};

type SavedView = {
  name: string;
  search: string;
  groupBy: GroupKey;
  sort: SortState;
  columnOrder: ColumnKey[];
  fundingFilter: 'all' | FundingEligibility;
  instructionFilter: 'all' | InstructionStatus;
  regionFilter: 'all' | string;
  exceptionFilter: 'all' | 'withExceptions' | 'clean';
};

type TableRow =
  | { type: 'group'; label: string; count: number; totalAmount: number }
  | { type: 'data'; record: BatchRecord };

const STORAGE_KEYS = {
  columnOrder: 'sbp-dap-column-order-v2',
  savedViews: 'sbp-dap-saved-views-v2',
};

const COLUMN_LABELS: Record<ColumnKey, string> = {
  batchId: 'Batch ID',
  ctorNumber: 'CTOR',
  loanId: 'Loan',
  paymentPackageId: 'Package',
  farmerId: 'Farmer ID',
  farmerName: 'Farmer',
  region: 'Region',
  district: 'District',
  paymentChannel: 'Rail',
  beneficiaryType: 'Beneficiary',
  farmerPaymentAmount: 'Farmer Payment',
  financeableAmount: 'Financeable',
  fundingEligibility: 'Eligibility',
  obligationStatus: 'Obligation',
  instructionStatus: 'Instruction',
  packageStatus: 'Package Status',
  paymentConfirmed: 'Confirmed',
  exceptionSeverity: 'Exception',
  updatedAt: 'Updated',
};

const DEFAULT_COLUMN_ORDER: ColumnKey[] = [
  'batchId',
  'ctorNumber',
  'loanId',
  'paymentPackageId',
  'farmerId',
  'farmerName',
  'region',
  'district',
  'paymentChannel',
  'beneficiaryType',
  'farmerPaymentAmount',
  'financeableAmount',
  'fundingEligibility',
  'obligationStatus',
  'instructionStatus',
  'packageStatus',
  'paymentConfirmed',
  'exceptionSeverity',
  'updatedAt',
];

const REGIONS = ['Western North', 'Ashanti', 'Western', 'Ahafo', 'Bono East'];
const DISTRICTS_BY_REGION: Record<string, string[]> = {
  'Western North': ['Sefwi Wiawso', 'Bibiani', 'Bodi'],
  Ashanti: ['Bekwai', 'Adansi South', 'Atwima Mponua'],
  Western: ['Tarkwa', 'Wassa Amenfi', 'Nzema East'],
  Ahafo: ['Goaso', 'Asunafo North', 'Tano North'],
  'Bono East': ['Kintampo South', 'Atebubu', 'Techiman North'],
};
const LBCS = [
  { id: 'LBC-204', name: 'FEDCO' },
  { id: 'LBC-118', name: 'Kuapa Kokoo' },
  { id: 'LBC-332', name: 'Olam LBC' },
  { id: 'LBC-287', name: 'Cocoa Merchants Ghana' },
];
const FIRST_NAMES = [
  'Kwame',
  'Akosua',
  'Kojo',
  'Abena',
  'Yaw',
  'Efua',
  'Kofi',
  'Ama',
  'Kwesi',
  'Adwoa',
  'Nana',
  'Yaa',
];
const LAST_NAMES = [
  'Mensah',
  'Owusu',
  'Asare',
  'Boateng',
  'Osei',
  'Appiah',
  'Darko',
  'Agyeman',
  'Badu',
  'Ampofo',
  'Agyei',
  'Opoku',
];

const CHAIN_STEPS = [
  'Facility',
  'Loan',
  'Approved farmer payment instructions',
  'Controlled payout rail',
  'Payment confirmation',
  'CTOR funding completion',
  'Shipment / export',
  'Escrow proceeds',
  'Repayment',
];

const UI_MODULES = [
  {
    key: 'A',
    title: 'Sourcing Batch Intake',
    purpose:
      'Capture farmer obligations and validate source data before financing.',
    widgets: [
      'Batch totals',
      'Bad data counter',
      'Duplicate detector',
      'Provisional CTOR linkage',
      'Funding readiness',
    ],
  },
  {
    key: 'B',
    title: 'CTOR Eligibility Console',
    purpose: 'Show whether a CTOR is financeable.',
    widgets: [
      'CTOR profile',
      'District quality status',
      'Traceability status',
      'ESG status',
      'Financeable amount',
      'Blocked reason list',
    ],
  },
  {
    key: 'C',
    title: 'Funding Decision Workspace',
    purpose: 'Allow bank credit team to approve the funding envelope.',
    widgets: [
      'Facility utilization',
      'LBC risk snapshot',
      'Collateral coverage',
      'Approved amount',
      'Policy exception alerts',
    ],
  },
  {
    key: 'D',
    title: 'Payment Package Builder',
    purpose: 'Convert approved funding into beneficiary-level instructions.',
    widgets: [
      'Farmer payment totals',
      'Approved LBC margin',
      'Per-beneficiary instruction rows',
      'Disallowed payee detection',
      'Package approval state',
    ],
  },
  {
    key: 'E',
    title: 'Approval Queue',
    purpose: 'Enforce maker-checker control.',
    widgets: [
      'Pending packages',
      'Risk flags',
      'Approval comments',
      'Dual approval indicator',
    ],
  },
  {
    key: 'F',
    title: 'Live Payment Monitor',
    purpose: 'Watch execution in real time.',
    widgets: [
      'Success rate',
      'Failed instructions',
      'Rail status',
      'Not-yet-paid farmers',
      'Reserve balance remaining',
    ],
  },
  {
    key: 'G',
    title: 'Farmer Payment Reconciliation',
    purpose: 'Prove money actually reached intended recipients.',
    widgets: [
      'Beneficiary confirmation table',
      'Short-paid rows',
      'Unmatched confirmations',
      'Retry queue',
    ],
  },
  {
    key: 'H',
    title: 'Diversion / Misuse Exceptions',
    purpose: 'Catch attempts to redirect funds.',
    widgets: [
      'Blocked account attempts',
      'Manual override attempts',
      'Package/account mismatch',
      'Unmatched payout',
      'Debt-diversion suspicion flag',
    ],
  },
];

const CORE_APIS = [
  'POST /v1/sourcing-batches',
  'GET /v1/sourcing-batches/{batchId}',
  'POST /v1/ctors/{ctorNumber}/evaluate-funding-eligibility',
  'POST /v1/loans',
  'GET /v1/loans/{loanId}',
  'POST /v1/loans/{loanId}/approve',
  'POST /v1/loans/{loanId}/payment-packages/generate',
  'GET /v1/payment-packages/{paymentPackageId}',
  'POST /v1/payment-packages/{paymentPackageId}/approve',
  'POST /v1/payment-packages/{paymentPackageId}/reject',
  'POST /v1/payment-packages/{paymentPackageId}/fund',
  'POST /v1/payment-packages/{paymentPackageId}/execute',
  'POST /v1/payment-confirmations',
  'POST /v1/payment-instructions/{paymentInstructionId}/retry',
  'POST /v1/loans/{loanId}/recalculate-funding-status',
  'GET /v1/exceptions',
  'POST /v1/exceptions/{exceptionId}/resolve',
];

const SYSTEM_RULES = [
  'No payment package may be generated unless the linked CTOR is eligible.',
  'No funding may be released to a general LBC operating account.',
  'Every payment instruction must map to an approved obligation.',
  'Every confirmation must map to a sent payment instruction.',
  'Unconfirmed payouts beyond threshold time create an exception.',
  'Any attempted payment to a blocked beneficiary or account is rejected automatically.',
  'Loan utilization is not treated as properly deployed until farmer payment confirmation is received.',
  'Repayment eligibility for subsequent cycles depends on prior payment completion and exception clearance.',
];

const EVENT_FLOW = [
  'sourcing.batch.created',
  'ctor.eligibility.passed',
  'loan.approved',
  'payment.package.generated',
  'payment.package.approved',
  'payment.package.funded',
  'payment.instruction.sent',
  'payment.confirmation.received',
  'funding.completion.updated',
  'exception.opened',
];

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function fmtUsd(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function fmtNumber(value: number, digits = 0) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function compareValues(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean')
    return Number(a) - Number(b);
  return String(a).localeCompare(String(b));
}

function pillClass(value: string) {
  if (
    value === 'PASSED' ||
    value === 'ELIGIBLE' ||
    value === 'CONFIRMED' ||
    value === 'PAID' ||
    value === 'COMPLETED'
  ) {
    return 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/30';
  }

  if (
    value === 'PENDING' ||
    value === 'PENDING_VALIDATION' ||
    value === 'READY_FOR_APPROVAL' ||
    value === 'APPROVED_FOR_EXECUTION' ||
    value === 'FUNDED' ||
    value === 'IN_EXECUTION' ||
    value === 'PARTIALLY_CONFIRMED' ||
    value === 'VALIDATED' ||
    value === 'APPROVED' ||
    value === 'PENDING_CONFIRMATION' ||
    value === 'PARTIALLY_PAID' ||
    value === 'MEDIUM'
  ) {
    return 'bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-400/30';
  }

  if (value === 'LOW' || value === 'NONE') {
    return 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-400/30';
  }

  return 'bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-400/30';
}

function MetricCard({
  label,
  value,
  sublabel,
}: {
  label: string;
  value: string;
  sublabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        {label}
      </div>
      <div className="mt-2 whitespace-nowrap text-2xl font-semibold text-white sm:text-3xl">
        {value}
      </div>
      {sublabel ? (
        <div className="mt-1 text-xs text-zinc-500">{sublabel}</div>
      ) : null}
    </div>
  );
}

function SectionHeader({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-sm font-medium tracking-wide text-zinc-200">
        {title}
      </h2>
      {note ? <span className="text-xs text-zinc-500">{note}</span> : null}
    </div>
  );
}

function FlowChainCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
      <SectionHeader title="Core Design Goal" note="Controlled funding chain" />
      <p className="max-w-5xl text-sm leading-6 text-zinc-400">
        The system must guarantee a closed chain from facility approval through
        farmer payment confirmation, CTOR funding completion, shipment, escrow
        proceeds, and repayment. The LBC does not receive loose cash. The
        platform converts approved sourcing obligations into controlled payment
        instructions.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {CHAIN_STEPS.map((step, index) => (
          <React.Fragment key={step}>
            <div className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-300">
              {step}
            </div>
            {index < CHAIN_STEPS.length - 1 ? (
              <div className="text-zinc-600">→</div>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function LedgerModelCard() {
  const ledgers = [
    {
      title: 'Credit Ledger',
      bullets: [
        'Facility',
        'Loan',
        'Loan amount',
        'Disbursement authorization',
        'Outstanding balance',
      ],
    },
    {
      title: 'Sourcing Obligation Ledger',
      bullets: [
        'Farmer purchase records',
        'Amounts due to farmers',
        'LBC buyer margin',
        'CTOR linkage',
        'Payment eligibility',
      ],
    },
    {
      title: 'Payment Execution Ledger',
      bullets: [
        'Payment instructions',
        'Payment rail status',
        'Beneficiary confirmation',
        'Reversals / failures',
        'Reconciliation',
      ],
    },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
      <SectionHeader
        title="Payment Orchestration Model"
        note="3 linked ledgers"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {ledgers.map((ledger) => (
          <div
            key={ledger.title}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="text-sm font-semibold text-white">
              {ledger.title}
            </div>
            <div className="mt-3 space-y-2">
              {ledger.bullets.map((bullet) => (
                <div key={bullet} className="text-sm text-zinc-400">
                  • {bullet}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function generateRecord(index: number): BatchRecord {
  const region = REGIONS[index % REGIONS.length];
  const district =
    DISTRICTS_BY_REGION[region][index % DISTRICTS_BY_REGION[region].length];
  const lbc = LBCS[index % LBCS.length];
  const farmerName = `${FIRST_NAMES[index % FIRST_NAMES.length]} ${
    LAST_NAMES[(index * 7) % LAST_NAMES.length]
  }`;

  const districtQuality: GateStatus =
    seededRandom(index + 1) > 0.06 ? 'PASSED' : 'FAILED';
  const traceability: GateStatus =
    seededRandom(index + 2) > 0.09 ? 'PASSED' : 'FAILED';
  const esg: GateStatus = seededRandom(index + 3) > 0.08 ? 'PASSED' : 'FAILED';
  const portCompliance: GateStatus =
    seededRandom(index + 4) > 0.11 ? 'PASSED' : 'PENDING';

  const allRequiredPassed =
    districtQuality === 'PASSED' &&
    traceability === 'PASSED' &&
    esg === 'PASSED';

  const fundingEligibility: FundingEligibility = allRequiredPassed
    ? 'ELIGIBLE'
    : seededRandom(index + 5) > 0.5
    ? 'BLOCKED'
    : 'PENDING_VALIDATION';

  const paymentChannelSeed = seededRandom(index + 6);
  const paymentChannel: RailType =
    paymentChannelSeed > 0.66
      ? 'mobile_money'
      : paymentChannelSeed > 0.2
      ? 'bank_transfer'
      : 'agent_assisted';

  const beneficiaryType: BeneficiaryType =
    seededRandom(index + 7) > 0.94
      ? 'LOGISTICS'
      : seededRandom(index + 8) > 0.88
      ? 'LBC_MARGIN'
      : 'FARMER';

  const farmerPaymentAmount = Math.round(400 + seededRandom(index + 9) * 2600);
  const marginAmount = Math.round(
    farmerPaymentAmount * (0.04 + seededRandom(index + 10) * 0.03)
  );
  const financeableAmount = farmerPaymentAmount + marginAmount;
  const allocatedTonnage = Number(
    (1 + seededRandom(index + 11) * 17.5).toFixed(1)
  );

  let obligationStatus: ObligationStatus = 'CAPTURED';
  let instructionStatus: InstructionStatus = 'CREATED';
  let packageStatus: PackageStatus = 'DRAFT';
  let paymentConfirmed = false;

  if (fundingEligibility === 'ELIGIBLE') {
    obligationStatus = 'APPROVED_FOR_PAYMENT';
    packageStatus =
      seededRandom(index + 12) > 0.08
        ? 'APPROVED_FOR_EXECUTION'
        : 'READY_FOR_APPROVAL';
    instructionStatus = 'APPROVED';

    if (seededRandom(index + 13) > 0.12) {
      packageStatus = 'FUNDED';
      instructionStatus = 'FUNDED';
    }
    if (seededRandom(index + 14) > 0.18) {
      packageStatus = 'IN_EXECUTION';
      instructionStatus = 'SENT_TO_RAIL';
    }
    if (seededRandom(index + 15) > 0.24) {
      instructionStatus = 'CONFIRMED';
      obligationStatus = 'PAID';
      paymentConfirmed = true;
      packageStatus =
        seededRandom(index + 16) > 0.72 ? 'COMPLETED' : 'PARTIALLY_CONFIRMED';
    } else if (instructionStatus === 'SENT_TO_RAIL') {
      instructionStatus =
        seededRandom(index + 17) > 0.5 ? 'PENDING_CONFIRMATION' : 'FAILED';
      obligationStatus =
        instructionStatus === 'FAILED' ? 'FAILED' : 'PARTIALLY_PAID';
      packageStatus =
        instructionStatus === 'FAILED' ? 'FAILED' : 'PARTIALLY_CONFIRMED';
    }
  } else if (fundingEligibility === 'PENDING_VALIDATION') {
    obligationStatus = 'VALIDATED';
    packageStatus = 'READY_FOR_APPROVAL';
    instructionStatus = 'VALIDATED';
  } else {
    obligationStatus = seededRandom(index + 18) > 0.5 ? 'FAILED' : 'VALIDATED';
    packageStatus = seededRandom(index + 19) > 0.5 ? 'FAILED' : 'FROZEN';
    instructionStatus = seededRandom(index + 20) > 0.5 ? 'FAILED' : 'CREATED';
  }

  const exceptionFlag =
    fundingEligibility === 'BLOCKED' ||
    instructionStatus === 'FAILED' ||
    instructionStatus === 'PENDING_CONFIRMATION' ||
    (beneficiaryType === 'LOGISTICS' && seededRandom(index + 21) > 0.6);

  const exceptionSeverity: ExceptionSeverity | 'NONE' = !exceptionFlag
    ? 'NONE'
    : fundingEligibility === 'BLOCKED'
    ? 'HIGH'
    : instructionStatus === 'FAILED'
    ? 'HIGH'
    : instructionStatus === 'PENDING_CONFIRMATION'
    ? 'MEDIUM'
    : 'LOW';

  const day = (index % 28) + 1;
  const hour = 8 + (index % 10);

  return {
    batchId: `BATCH-2026-08-${String(index + 100).padStart(5, '0')}`,
    lbcId: lbc.id,
    lbcName: lbc.name,
    farmerId: `FARM-${String(90000 + index).padStart(5, '0')}`,
    farmerName,
    district,
    region,
    lotId: `LOT-${String((index % 320) + 1).padStart(3, '0')}`,
    ctorNumber: `CTOR-${String(778000 + index).padStart(6, '0')}`,
    loanId: `LOAN-${String(440000 + index).padStart(6, '0')}`,
    paymentPackageId: `PKG-${String(99000 + index).padStart(5, '0')}`,
    paymentInstructionId: `PI-${String(9900000 + index).padStart(7, '0')}`,
    farmerPaymentAmount,
    marginAmount,
    financeableAmount,
    allocatedTonnage,
    paymentChannel,
    beneficiaryType,
    obligationStatus,
    instructionStatus,
    packageStatus,
    fundingEligibility,
    districtQuality,
    traceability,
    esg,
    portCompliance,
    paymentConfirmed,
    confirmationReference: paymentConfirmed
      ? `MOMO-REF-${771000 + index}`
      : '—',
    exceptionFlag,
    exceptionSeverity,
    purchaseDate: `2026-08-${String(day).padStart(2, '0')}`,
    updatedAt: `2026-08-${String(day).padStart(2, '0')} ${String(hour).padStart(
      2,
      '0'
    )}:${index % 2 === 0 ? '15' : '45'}`,
  };
}

function DomainObjectCard({ title, code }: { title: string; code: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-3 text-sm font-semibold text-white">{title}</div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-words text-xs leading-6 text-zinc-400">
        {code}
      </pre>
    </div>
  );
}

export default function Page() {
  const [records] = useState<BatchRecord[]>(() =>
    Array.from({ length: 2400 }, (_, i) => generateRecord(i))
  );

  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState<GroupKey>('none');
  const [sort, setSort] = useState<SortState>({
    key: 'updatedAt',
    direction: 'desc',
  });
  const [columnOrder, setColumnOrder] =
    useState<ColumnKey[]>(DEFAULT_COLUMN_ORDER);
  const [fundingFilter, setFundingFilter] = useState<
    'all' | FundingEligibility
  >('all');
  const [instructionFilter, setInstructionFilter] = useState<
    'all' | InstructionStatus
  >('all');
  const [regionFilter, setRegionFilter] = useState<'all' | string>('all');
  const [exceptionFilter, setExceptionFilter] = useState<
    'all' | 'withExceptions' | 'clean'
  >('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [draggingColumn, setDraggingColumn] = useState<ColumnKey | null>(null);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [viewName, setViewName] = useState('');

  useEffect(() => {
    try {
      const savedOrder = localStorage.getItem(STORAGE_KEYS.columnOrder);
      const savedViewsRaw = localStorage.getItem(STORAGE_KEYS.savedViews);

      if (savedOrder) {
        const parsed = JSON.parse(savedOrder) as ColumnKey[];
        if (
          Array.isArray(parsed) &&
          parsed.length === DEFAULT_COLUMN_ORDER.length &&
          DEFAULT_COLUMN_ORDER.every((key) => parsed.includes(key))
        ) {
          setColumnOrder(parsed);
        }
      }

      if (savedViewsRaw) {
        const parsedViews = JSON.parse(savedViewsRaw) as SavedView[];
        if (Array.isArray(parsedViews)) {
          setSavedViews(parsedViews);
        }
      }
    } catch {
      // no-op
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.columnOrder, JSON.stringify(columnOrder));
  }, [columnOrder]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.savedViews, JSON.stringify(savedViews));
  }, [savedViews]);

  useEffect(() => {
    setPage(1);
  }, [
    search,
    groupBy,
    sort,
    fundingFilter,
    instructionFilter,
    regionFilter,
    exceptionFilter,
    pageSize,
  ]);

  const metrics = useMemo(() => {
    const totalFinanceable = records.reduce(
      (sum, r) => sum + r.financeableAmount,
      0
    );
    const totalFarmerPayments = records
      .filter((r) => r.beneficiaryType === 'FARMER')
      .reduce((sum, r) => sum + r.farmerPaymentAmount, 0);
    const eligibleCount = records.filter(
      (r) => r.fundingEligibility === 'ELIGIBLE'
    ).length;
    const confirmedCount = records.filter((r) => r.paymentConfirmed).length;
    const sentCount = records.filter(
      (r) => r.instructionStatus === 'SENT_TO_RAIL'
    ).length;
    const failedCount = records.filter(
      (r) => r.instructionStatus === 'FAILED'
    ).length;
    const exceptions = records.filter((r) => r.exceptionFlag).length;
    const completionPct = Math.round((confirmedCount / records.length) * 100);

    return {
      totalFinanceable,
      totalFarmerPayments,
      eligibleCount,
      confirmedCount,
      sentCount,
      failedCount,
      exceptions,
      completionPct,
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();

    return records.filter((record) => {
      if (
        fundingFilter !== 'all' &&
        record.fundingEligibility !== fundingFilter
      )
        return false;
      if (
        instructionFilter !== 'all' &&
        record.instructionStatus !== instructionFilter
      )
        return false;
      if (regionFilter !== 'all' && record.region !== regionFilter)
        return false;
      if (exceptionFilter === 'withExceptions' && !record.exceptionFlag)
        return false;
      if (exceptionFilter === 'clean' && record.exceptionFlag) return false;

      if (!term) return true;

      const haystack = [
        record.batchId,
        record.ctorNumber,
        record.loanId,
        record.paymentPackageId,
        record.farmerId,
        record.farmerName,
        record.region,
        record.district,
        record.paymentChannel,
        record.beneficiaryType,
        record.fundingEligibility,
        record.obligationStatus,
        record.instructionStatus,
        record.packageStatus,
        record.exceptionSeverity,
        record.updatedAt,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [
    records,
    search,
    fundingFilter,
    instructionFilter,
    regionFilter,
    exceptionFilter,
  ]);

  const sortedRecords = useMemo(() => {
    const next = [...filteredRecords];
    next.sort((a, b) => {
      const cmp = compareValues(a[sort.key], b[sort.key]);
      return sort.direction === 'asc' ? cmp : -cmp;
    });
    return next;
  }, [filteredRecords, sort]);

  const processedRows = useMemo<TableRow[]>(() => {
    if (groupBy === 'none') {
      return sortedRecords.map((record) => ({ type: 'data', record }));
    }

    const groups = new Map<string, BatchRecord[]>();
    for (const record of sortedRecords) {
      const value = String(record[groupBy]);
      const arr = groups.get(value) ?? [];
      arr.push(record);
      groups.set(value, arr);
    }

    const rows: TableRow[] = [];
    for (const [label, items] of groups.entries()) {
      rows.push({
        type: 'group',
        label,
        count: items.length,
        totalAmount: items.reduce(
          (sum, item) => sum + item.financeableAmount,
          0
        ),
      });
      for (const item of items) {
        rows.push({ type: 'data', record: item });
      }
    }
    return rows;
  }, [sortedRecords, groupBy]);

  const totalPages = Math.max(1, Math.ceil(processedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return processedRows.slice(start, start + pageSize);
  }, [processedRows, safePage, pageSize]);

  function toggleSort(key: ColumnKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  }

  function onDropColumn(target: ColumnKey) {
    if (!draggingColumn || draggingColumn === target) return;
    const next = [...columnOrder];
    const fromIndex = next.indexOf(draggingColumn);
    const toIndex = next.indexOf(target);
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setColumnOrder(next);
    setDraggingColumn(null);
  }

  function saveCurrentView() {
    const name = viewName.trim();
    if (!name) return;

    const nextView: SavedView = {
      name,
      search,
      groupBy,
      sort,
      columnOrder,
      fundingFilter,
      instructionFilter,
      regionFilter,
      exceptionFilter,
    };

    setSavedViews((current) => {
      const withoutSame = current.filter((view) => view.name !== name);
      return [nextView, ...withoutSame].slice(0, 12);
    });

    setViewName('');
  }

  function applyView(view: SavedView) {
    setSearch(view.search);
    setGroupBy(view.groupBy);
    setSort(view.sort);
    setColumnOrder(view.columnOrder);
    setFundingFilter(view.fundingFilter);
    setInstructionFilter(view.instructionFilter);
    setRegionFilter(view.regionFilter);
    setExceptionFilter(view.exceptionFilter);
    setPage(1);
  }

  function deleteView(name: string) {
    setSavedViews((current) => current.filter((view) => view.name !== name));
  }

  function renderCell(record: BatchRecord, key: ColumnKey) {
    switch (key) {
      case 'farmerPaymentAmount':
      case 'financeableAmount':
        return <span className="whitespace-nowrap">{fmtUsd(record[key])}</span>;
      case 'paymentConfirmed':
        return (
          <span
            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
              record.paymentConfirmed
                ? pillClass('CONFIRMED')
                : pillClass('FAILED')
            }`}
          >
            {record.paymentConfirmed ? 'YES' : 'NO'}
          </span>
        );
      case 'fundingEligibility':
      case 'obligationStatus':
      case 'instructionStatus':
      case 'packageStatus':
      case 'exceptionSeverity':
        return (
          <span
            className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${pillClass(
              String(record[key])
            )}`}
          >
            {String(record[key])}
          </span>
        );
      default:
        return String(record[key]);
    }
  }

  return (
    <main className="min-h-screen bg-[#090b11] text-white">
      <div className="mx-auto max-w-[1700px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              SBP Digital Audit Protocol
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Controlled Funding & Payout Orchestration
            </h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-zinc-400">
              Executive view of the closed-loop architecture linking facility
              usage, CTOR-backed obligations, approved beneficiary payment
              instructions, restricted payout execution, confirmation, escrow
              proceeds, and repayment.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard
              label="Financeable Volume"
              value={fmtUsd(metrics.totalFinanceable)}
              sublabel="Approved funding envelope"
            />
            <MetricCard
              label="Farmer Obligations"
              value={fmtUsd(metrics.totalFarmerPayments)}
              sublabel="Direct beneficiary target"
            />
            <MetricCard
              label="Eligible Records"
              value={fmtNumber(metrics.eligibleCount)}
              sublabel="CTOR-backed + gate passed"
            />
            <MetricCard
              label="Funding Completion"
              value={`${metrics.completionPct}%`}
              sublabel="Confirmed payment ratio"
            />
          </div>
        </div>

        <section className="space-y-4">
          <FlowChainCard />
          <LedgerModelCard />
        </section>

        <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
              <SectionHeader
                title="Process Flow Map"
                note="Facility to repayment"
              />
              <div className="overflow-hidden rounded-xl border border-white/10">
                <FarmerFlowMap />
              </div>
            </div>
          </div>

          <div className="space-y-4 xl:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
              <SectionHeader
                title="Controlled Payout Monitor"
                note="No loose cash to LBC"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/8 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-emerald-300/80">
                    Confirmed
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-semibold text-emerald-300 sm:text-2xl">
                    {fmtNumber(metrics.confirmedCount)}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-400/20 bg-amber-500/8 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-amber-300/80">
                    Sent To Rail
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-semibold text-amber-300 sm:text-2xl">
                    {fmtNumber(metrics.sentCount)}
                  </div>
                </div>
                <div className="rounded-xl border border-red-400/20 bg-red-500/8 p-4">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-red-300/80">
                    Failed / Exceptions
                  </div>
                  <div className="mt-2 whitespace-nowrap text-xl font-semibold text-red-300 sm:text-2xl">
                    {fmtNumber(metrics.failedCount + metrics.exceptions)}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
              <SectionHeader
                title="Non-Negotiable System Rules"
                note="Rules engine"
              />
              <div className="space-y-2">
                {SYSTEM_RULES.map((rule, index) => (
                  <div
                    key={rule}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-zinc-400"
                  >
                    <span className="mr-2 text-zinc-500">{index + 1}.</span>
                    {rule}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-white/10 bg-[#0d111a] p-4">
          <SectionHeader
            title="Key UI Modules"
            note="Bank-operable surface area"
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-4">
            {UI_MODULES.map((module) => (
              <div
                key={module.key}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  Module {module.key}
                </div>
                <div className="mt-2 text-base font-semibold text-white">
                  {module.title}
                </div>
                <div className="mt-2 text-sm leading-6 text-zinc-400">
                  {module.purpose}
                </div>
                <div className="mt-3 space-y-1">
                  {module.widgets.map((widget) => (
                    <div key={widget} className="text-sm text-zinc-500">
                      • {widget}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-white/10 bg-[#0d111a] p-4">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-sm font-medium tracking-wide text-zinc-200">
                  Transactional History
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Linked view across batch, CTOR, loan, payment package,
                  instruction, confirmation, and exception state.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={viewName}
                  onChange={(e) => setViewName(e.target.value)}
                  placeholder="View name"
                  className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-white/20"
                />
                <button
                  onClick={saveCurrentView}
                  className="h-10 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm font-medium text-white transition hover:bg-white/[0.1]"
                >
                  Save View
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.6fr_repeat(4,minmax(0,0.7fr))]">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search batch, CTOR, loan, farmer, rail, exception..."
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-white/20"
              />

              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as GroupKey)}
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-white/20"
              >
                <option value="none">No Grouping</option>
                {DEFAULT_COLUMN_ORDER.map((key) => (
                  <option key={key} value={key}>
                    Group by {COLUMN_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                value={fundingFilter}
                onChange={(e) =>
                  setFundingFilter(e.target.value as 'all' | FundingEligibility)
                }
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-white/20"
              >
                <option value="all">All Eligibility</option>
                <option value="ELIGIBLE">Eligible</option>
                <option value="BLOCKED">Blocked</option>
                <option value="PENDING_VALIDATION">Pending Validation</option>
              </select>

              <select
                value={instructionFilter}
                onChange={(e) =>
                  setInstructionFilter(
                    e.target.value as 'all' | InstructionStatus
                  )
                }
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-white/20"
              >
                <option value="all">All Instruction States</option>
                <option value="CREATED">Created</option>
                <option value="VALIDATED">Validated</option>
                <option value="APPROVED">Approved</option>
                <option value="FUNDED">Funded</option>
                <option value="SENT_TO_RAIL">Sent To Rail</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="FAILED">Failed</option>
                <option value="REVERSED">Reversed</option>
                <option value="PENDING_CONFIRMATION">
                  Pending Confirmation
                </option>
              </select>

              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-white/20"
              >
                <option value="all">All Regions</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <select
                value={exceptionFilter}
                onChange={(e) =>
                  setExceptionFilter(
                    e.target.value as 'all' | 'withExceptions' | 'clean'
                  )
                }
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-white/20"
              >
                <option value="all">All Exception States</option>
                <option value="withExceptions">With Exceptions</option>
                <option value="clean">Clean Only</option>
              </select>

              <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-zinc-400">
                Direct-to-farmer payout from controlled settlement account is
                the preferred model.
              </div>

              <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-zinc-400">
                Loan deployment is not valid until payment confirmation exists.
              </div>
            </div>

            {savedViews.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {savedViews.map((view) => (
                  <div
                    key={view.name}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-zinc-300"
                  >
                    <button
                      onClick={() => applyView(view)}
                      className="font-medium hover:text-white"
                    >
                      {view.name}
                    </button>
                    <button
                      onClick={() => deleteView(view.name)}
                      className="text-zinc-500 hover:text-red-300"
                      aria-label={`Delete ${view.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-white/[0.04] text-zinc-300">
                  <tr>
                    {columnOrder.map((key) => (
                      <th
                        key={key}
                        draggable
                        onDragStart={() => setDraggingColumn(key)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => onDropColumn(key)}
                        className="select-none whitespace-nowrap border-b border-white/10 px-3 py-3 text-left font-medium"
                      >
                        <button
                          onClick={() => toggleSort(key)}
                          className="inline-flex items-center gap-2"
                        >
                          <span>{COLUMN_LABELS[key]}</span>
                          {sort.key === key ? (
                            <span className="text-zinc-500">
                              {sort.direction === 'asc' ? '↑' : '↓'}
                            </span>
                          ) : (
                            <span className="text-zinc-700">↕</span>
                          )}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/10">
                  {pagedRows.map((row, idx) => {
                    if (row.type === 'group') {
                      return (
                        <tr
                          key={`group-${row.label}-${idx}`}
                          className="bg-white/[0.03]"
                        >
                          <td
                            colSpan={columnOrder.length}
                            className="px-3 py-3 text-sm text-zinc-300"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="font-medium text-white">
                                {COLUMN_LABELS[groupBy as ColumnKey]}:{' '}
                                {row.label}
                              </div>
                              <div className="flex items-center gap-4 text-xs text-zinc-500">
                                <span>{fmtNumber(row.count)} rows</span>
                                <span className="whitespace-nowrap">
                                  {fmtUsd(row.totalAmount)} financeable
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr
                        key={row.record.paymentInstructionId}
                        className="text-zinc-200 transition hover:bg-white/[0.03]"
                      >
                        {columnOrder.map((key) => (
                          <td
                            key={`${row.record.paymentInstructionId}-${key}`}
                            className="whitespace-nowrap px-3 py-3 align-middle"
                          >
                            {renderCell(row.record, key)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}

                  {pagedRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columnOrder.length}
                        className="px-3 py-10 text-center text-sm text-zinc-500"
                      >
                        No matching records.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-white/10 bg-white/[0.03] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-zinc-500">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, processedRows.length)} of{' '}
                {fmtNumber(processedRows.length)} rows
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="h-9 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none"
                >
                  <option value={25}>25 / page</option>
                  <option value={50}>50 / page</option>
                  <option value={100}>100 / page</option>
                </select>

                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="h-9 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Prev
                </button>

                <div className="min-w-[96px] text-center text-sm text-zinc-300">
                  Page {safePage} / {totalPages}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="h-9 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
            <SectionHeader title="Core APIs" note="Operational surface" />
            <div className="grid grid-cols-1 gap-2">
              {CORE_APIS.map((api) => (
                <div
                  key={api}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-zinc-400"
                >
                  {api}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0d111a] p-4">
            <SectionHeader title="Event Flow" note="Auditable orchestration" />
            <div className="grid grid-cols-1 gap-2">
              {EVENT_FLOW.map((eventName, index) => (
                <div
                  key={eventName}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-zinc-400"
                >
                  <span className="mr-2 text-zinc-500">{index + 1}.</span>
                  <span className="font-mono text-zinc-300">{eventName}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-white/10 bg-[#0d111a] p-4">
          <SectionHeader title="API Domain Model" note="Core objects" />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <DomainObjectCard
              title="Loan"
              code={`{
  "loanId": "LOAN-440182",
  "facilityId": "FAC-61M-ACCESS-01",
  "lbcId": "LBC-204",
  "status": "APPROVED_NOT_DISBURSED",
  "approvedAmount": 87500.00
}`}
            />
            <DomainObjectCard
              title="Loan CTOR Allocation"
              code={`{
  "loanCtorAllocationId": "LCA-10082",
  "loanId": "LOAN-440182",
  "ctorNumber": "CTOR-778812",
  "allocatedAmount": 87500.00,
  "allocatedTonnage": 18.5
}`}
            />
            <DomainObjectCard
              title="Farmer Payment Obligation"
              code={`{
  "farmerPaymentObligationId": "FPO-81111",
  "lbcId": "LBC-204",
  "farmerId": "FARM-90021",
  "ctorNumber": "CTOR-778812",
  "amountDue": 1200.00,
  "status": "APPROVED_FOR_PAYMENT"
}`}
            />
            <DomainObjectCard
              title="Payment Package"
              code={`{
  "paymentPackageId": "PKG-99271",
  "loanId": "LOAN-440182",
  "status": "APPROVED_FOR_EXECUTION",
  "fundedAmount": 87500.00
}`}
            />
            <DomainObjectCard
              title="Payment Instruction"
              code={`{
  "paymentInstructionId": "PI-9900211",
  "paymentPackageId": "PKG-99271",
  "beneficiaryType": "FARMER",
  "beneficiaryId": "FARM-90021",
  "beneficiaryAccountRef": "MOMO-233XXXXXXXXX",
  "amount": 1200.00,
  "status": "SENT_TO_RAIL"
}`}
            />
            <DomainObjectCard
              title="Payment Confirmation"
              code={`{
  "paymentInstructionId": "PI-9900211",
  "railReference": "MOMO-REF-771882",
  "status": "CONFIRMED",
  "confirmedAmount": 1200.00
}`}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
