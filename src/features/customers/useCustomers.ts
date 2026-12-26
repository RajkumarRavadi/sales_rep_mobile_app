import { useInfiniteQuery } from '@tanstack/react-query';

import { type ApiError, apiGet } from '@/lib/api';

const PAGE_SIZE = 20;

export type Customer = {
  customer: string;
  customer_name: string;
  mobile_no: string | null;
  territory: string | null;
  address: string | null;
  city: string | null;
  pincode: string | null;
  image: string | null;
  overdue_amount: number;
  overdue_days: number;
  last_order_date: string | null;
  days_since_last_order: number | null;
  orders_last_30_days: number;
};

type CustomerPage = {
  data: Customer[];
  pagination: { page: number; total: number; has_next: boolean };
  /** Sent when the user is not linked to a Sales Person. */
  warning?: string;
};

export type CustomerFilters = { list: 'mine' | 'all'; overdue: boolean; search: string };

function fetchCustomers({ list, overdue, search }: CustomerFilters, page: number, signal: AbortSignal) {
  return apiGet<CustomerPage>(
    'sales_rep.api.customers.customer_listing.get_customers',
    {
      page,
      page_size: PAGE_SIZE,
      sales_person: list === 'mine' ? 'me' : undefined,
      overdue: overdue ? 1 : undefined,
      sort: overdue ? 'overdue' : undefined,
      search: search || undefined,
    },
    signal,
  );
}

export function useCustomers(filters: CustomerFilters) {
  const { list, overdue } = filters;
  return useInfiniteQuery<CustomerPage, ApiError, CustomerList, [string, CustomerFilters], number>({
    queryKey: ['customers', filters],
    queryFn: ({ pageParam, signal }) => fetchCustomers(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ data, pagination }) =>
      pagination.has_next && data.length > 0 ? pagination.page + 1 : undefined,
    // While typing, keep the last results on screen. A different list starts fresh.
    placeholderData: (previous, previousQuery) => {
      const before = previousQuery?.queryKey[1];
      return before?.list === list && before.overdue === overdue ? previous : undefined;
    },
    select: ({ pages }) => {
      // A customer can move between pages if data changes while scrolling.
      const byId = new Map(pages.flatMap((page) => page.data).map((row) => [row.customer, row]));
      const last = pages[pages.length - 1];
      return { rows: [...byId.values()], total: last.pagination.total, warning: last.warning };
    },
  });
}

type CustomerList = { rows: Customer[]; total: number; warning?: string };
