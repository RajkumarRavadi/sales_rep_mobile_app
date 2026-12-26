import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { type ApiError, apiGet } from '@/lib/api';

/** The server returns 10 months; the Insights tab shows the last 5 or all 10. */
export const CHART_MONTHS = 10;
const PAGE_SIZE = 20;

export type Money = number;

export type Overview = {
  customer: {
    customer: string;
    customer_name: string;
    image: string | null;
    customer_group: string | null;
    territory: string | null;
    customer_since: string | null;
    disabled: boolean;
  };
  company: string | null;
  currency: string | null;
  about: {
    credit: { limit: Money | null; used: Money; available: Money | null; used_percent: number | null };
    overdue: { amount: Money; days: number; invoices: number };
    next_due: { amount: Money; due_date: string } | null;
    contact: {
      name: string | null;
      designation: string | null;
      mobile_no: string | null;
      phone: string | null;
      email: string | null;
    } | null;
    address: { one_line: string | null; address_line1: string | null; city: string | null; pincode: string | null } | null;
    best_time_to_visit: string | null;
    tax_id: string | null;
    price_list: string | null;
    payment_terms: { template: string; credit_days: number | null } | null;
    sales_team: {
      sales_person: string;
      employee: string | null;
      mobile_no: string | null;
      role: 'Sales rep' | 'Manager';
      is_you: boolean;
      allocated_percentage: number | null;
    }[];
  };
  insights: {
    monthly_sales: { month: string; amount: Money; partial: boolean }[];
    sales_total: Money;
    order_gap_days: number | null;
    next_order_expected: string | null;
    average_order_value: Money | null;
    average_days_late: number | null;
    top_items: { item_code: string; item_name: string; image: string | null; qty: number; amount: Money }[];
    suggestions: {
      item_code: string;
      item_name: string;
      image: string | null;
      reason: 'stopped' | 'similar_customers';
      last_bought: string | null;
    }[];
  };
};

export function useCustomerOverview(customer: string) {
  return useQuery<Overview, ApiError>({
    queryKey: ['customer', customer, 'overview'],
    queryFn: ({ signal }) =>
      apiGet<Overview>(
        'sales_rep.api.customers.customer_details.get_customer_overview',
        { customer, months: CHART_MONTHS },
        signal,
      ),
  });
}

export type TransactionType = 'orders' | 'invoices';

export type OrderRow = {
  name: string;
  transaction_date: string | null;
  delivery_date: string | null;
  grand_total: Money;
  items_count: number;
  per_delivered: number;
  per_billed: number;
  status: string;
  app_status: 'placed' | 'partly_delivered' | 'delivered' | 'on_hold' | 'closed';
};

export type InvoiceRow = {
  name: string;
  posting_date: string | null;
  due_date: string | null;
  grand_total: Money;
  outstanding_amount: Money;
  is_return: boolean;
  status: string;
  app_status: 'overdue' | 'due' | 'paid' | 'return';
  days_late: number | null;
};

export type OrdersSummary = { amount_since: Money; since: string; to_deliver: number };
export type InvoicesSummary = {
  overdue: { amount: Money; days: number; invoices: number };
  next_due: { amount: Money; due_date: string } | null;
  outstanding_total: Money;
};

type Page<Row, Summary> = {
  type: TransactionType;
  summary: Summary;
  data: Row[];
  pagination: { page: number; total: number; has_next: boolean };
};

export type Transactions =
  | { type: 'orders'; rows: OrderRow[]; summary: OrdersSummary; total: number }
  | { type: 'invoices'; rows: InvoiceRow[]; summary: InvoicesSummary; total: number };

type AnyPage = Page<OrderRow, OrdersSummary> | Page<InvoiceRow, InvoicesSummary>;

export function useCustomerTransactions(customer: string, type: TransactionType, enabled: boolean) {
  return useInfiniteQuery<AnyPage, ApiError, Transactions, [string, string, string, TransactionType], number>({
    queryKey: ['customer', customer, 'transactions', type],
    queryFn: ({ pageParam, signal }) =>
      apiGet<AnyPage>(
        'sales_rep.api.customers.customer_transactions.get_customer_transactions',
        { customer, type, page: pageParam, page_size: PAGE_SIZE },
        signal,
      ),
    enabled,
    initialPageParam: 1,
    getNextPageParam: ({ data, pagination }) =>
      pagination.has_next && data.length > 0 ? pagination.page + 1 : undefined,
    select: ({ pages }) => {
      // The summary is the same on every page; rows are kept once each by name.
      const first = pages[0];
      const last = pages[pages.length - 1];
      const byName = new Map<string, OrderRow | InvoiceRow>();
      for (const page of pages) for (const row of page.data) byName.set(row.name, row);
      const rows = [...byName.values()];
      return first.type === 'orders'
        ? { type: 'orders', rows: rows as OrderRow[], summary: first.summary as OrdersSummary, total: last.pagination.total }
        : {
            type: 'invoices',
            rows: rows as InvoiceRow[],
            summary: first.summary as InvoicesSummary,
            total: last.pagination.total,
          };
    },
  });
}
