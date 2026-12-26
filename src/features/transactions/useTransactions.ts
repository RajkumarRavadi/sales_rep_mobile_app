import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { type ApiError, apiGet } from '@/lib/api';

const PAGE_SIZE = 20;
const LIST = 'sales_rep.api.transactions.transaction_listing.get_transactions';
const DETAIL = 'sales_rep.api.transactions.transaction_details.get_transaction';

export type Kind = 'orders' | 'quotes' | 'invoices' | 'deliveries' | 'payments' | 'returns';
export type Scope = 'all' | 'mine';
export type DocState = 'submitted' | 'draft' | 'cancelled';
export type Tone = 'blue' | 'orange' | 'green' | 'grey' | 'red';

export const KINDS: { id: Kind; label: string; noun: string }[] = [
  { id: 'orders', label: 'Orders', noun: 'Order' },
  { id: 'quotes', label: 'Quotes', noun: 'Quote' },
  { id: 'invoices', label: 'Invoices', noun: 'Invoice' },
  { id: 'deliveries', label: 'Deliveries', noun: 'Delivery' },
  { id: 'payments', label: 'Payments', noun: 'Payment' },
  { id: 'returns', label: 'Returns', noun: 'Return' },
];

export const nounOf = (kind: Kind) => KINDS.find((k) => k.id === kind)?.noun ?? 'Transaction';

/** A list row: what every tab returns, plus the few fields one tab adds. */
export type TransactionRow = {
  doctype: string;
  name: string;
  customer: string | null;
  customer_name: string | null;
  date: string | null;
  amount: number;
  currency: string | null;
  app_status: string;
  label: string;
  tone: Tone;
  workflow_state: string | null;
  delivery_date?: string | null;
  per_delivered?: number;
  valid_till?: string | null;
  due_date?: string | null;
  outstanding?: number;
  total_qty?: number;
  mode_of_payment?: string | null;
  unallocated?: number;
  return_against?: string | null;
};

export type StatusOption = { id: string; label: string; tone: Tone };

type Page = {
  data: TransactionRow[];
  pagination: { page: number; total: number; has_next: boolean };
  statuses: StatusOption[];
  warning: string | null;
};

export type ListParams = { kind: Kind; scope: Scope; state: DocState; status?: string; search?: string; customer?: string };

export function useTransactionList(params: ListParams) {
  return useInfiniteQuery<
    Page,
    ApiError,
    { rows: TransactionRow[]; total: number; statuses: StatusOption[]; warning: string | null },
    [string, ListParams],
    number
  >({
    queryKey: ['transactions', params],
    queryFn: ({ pageParam, signal }) =>
      apiGet<Page>(
        LIST,
        {
          type: params.kind,
          scope: params.scope,
          state: params.state,
          status: params.status || undefined,
          search: params.search || undefined,
          customer: params.customer || undefined,
          page: pageParam,
          page_size: PAGE_SIZE,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: ({ data, pagination }) => (pagination.has_next && data.length ? pagination.page + 1 : undefined),
    placeholderData: keepPreviousData,
    select: ({ pages }) => {
      // A document can move between pages if something changes while scrolling.
      const byName = new Map(pages.flatMap((page) => page.data).map((row) => [`${row.doctype}/${row.name}`, row]));
      const last = pages[pages.length - 1];
      return {
        rows: [...byName.values()],
        total: last?.pagination.total ?? 0,
        statuses: pages[0]?.statuses ?? [],
        warning: pages[0]?.warning ?? null,
      };
    },
  });
}

// ---------------------------------------------------------------- detail

export type Step = { id: string; label: string; state: 'done' | 'current' | 'todo'; tone: Tone | null };

export type Track = {
  source: 'workflow' | 'lifecycle';
  name: string | null;
  current: string | null;
  steps: Step[];
  stopped: { label: string; detail: string | null; tone: Tone } | null;
  alert: { label: string; tone: Tone } | null;
  next: { action: string; next_state: string; role: string; mine: boolean }[];
};

export type Line = {
  item_code: string;
  item_name: string;
  image: string | null;
  qty: number;
  uom: string;
  rate: number;
  price_list_rate: number;
  discount_percentage: number;
  amount: number;
  is_free_item: boolean;
  warehouse: string | null;
  delivered_qty?: number;
  delivery_date?: string | null;
};

export type LinkedDoc = {
  doctype: string;
  type: Kind;
  noun: string;
  name: string;
  date: string | null;
  amount: number;
  app_status: string;
  label: string;
  tone: Tone;
};

export type TransactionDetail = {
  doctype: string;
  name: string;
  type: Kind;
  noun: string;
  docstatus: number;
  status: string | null;
  app_status: string;
  label: string;
  tone: Tone;
  workflow_state: string | null;
  date: string | null;
  time: string | null;
  created_on: string;
  created_by: string;
  company: string;
  currency: string | null;
  customer: {
    id: string | null;
    name: string | null;
    type: string;
    mobile: string | null;
    email: string | null;
    contact: string | null;
    image: string | null;
  };
  track: Track;
  items: Line[];
  totals: {
    total_qty: number;
    total: number;
    discount: number;
    net_total: number;
    taxes: { description: string; rate: number; amount: number }[];
    total_taxes: number;
    rounding: number;
    grand_total: number;
    amount: number;
    in_words: string | null;
  };
  info: Record<string, string | number>;
  payment_schedule: { due_date: string | null; amount: number; paid: number; outstanding: number }[];
  references: { doctype: string; name: string; due_date: string | null; total: number; outstanding: number; allocated: number }[];
  addresses: { billing: string | null; shipping: string | null };
  terms: string | null;
  links: LinkedDoc[];
  actions: { id: 'share' | 'whatsapp' | 'call' | 'customer'; label: string }[];
};

export const useTransaction = (doctype: string, name: string) =>
  useQuery<TransactionDetail, ApiError>({
    queryKey: ['transaction', doctype, name],
    queryFn: ({ signal }) => apiGet(DETAIL, { doctype, name }, signal),
    enabled: !!doctype && !!name,
  });
