import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { type ApiError, apiGet } from '@/lib/api';

type Maybe = { warning?: string };

export type TargetHistory = Maybe & {
  months: {
    month: string;
    target: number | null;
    sold: number;
    on_target: boolean | null;
    current: boolean;
    last_day: string;
  }[];
  finished_on_target?: number;
  finished_with_target?: number;
  days_left: number;
};

export type ReportKind = 'month' | 'customer' | 'item_group';

export type Report = Maybe & {
  by: ReportKind;
  period?: { from: string; to: string; months: number };
  total: number;
  rows: (
    | { month: string; amount: number }
    | { customer: string; customer_name: string; amount: number; orders: number }
    | { item_group: string; amount: number; share: number }
  )[];
  best?: { month: string; amount: number } | null;
  average?: number;
};

export type Incentives = Maybe & {
  month: string;
  current?: boolean;
  sold?: number;
  earned?: number;
  parts: (
    | { kind: 'commission'; rate: number; base: number; amount: number; earned: true }
    | { kind: 'target_bonus'; at: number; amount: number; earned: boolean }
    | { kind: 'new_customer_bonus'; goal: number; have: number; amount: number; earned: boolean }
  )[];
  next_step?:
    | { kind: 'target_bonus'; amount: number; sell_more: number }
    | { kind: 'new_customer_bonus'; amount: number; customers_more: number }
    | null;
  payouts: { month: string; amount: number; status: 'Pending' | 'Paid'; paid_on: string | null }[];
};

export type Leaderboard = Maybe & {
  month: string;
  team?: string | null;
  rank?: number;
  size?: number;
  gap_to_next?: number | null;
  rows: { rank: number; sales_person: string; sold: number; target: number | null; percent: number | null; is_you: boolean }[];
};

export type Alert = {
  name: string;
  subject: string;
  type: string | null;
  document_type: string | null;
  document_name: string | null;
  read: boolean;
  created: string;
};

type AlertPage = { data: Alert[]; unread: number; pagination: { page: number; total: number; has_next: boolean } };

const results = (method: string) => `sales_rep.api.results.${method}`;

export const useTargetHistory = () =>
  useQuery<TargetHistory, ApiError>({
    queryKey: ['results', 'targets'],
    queryFn: ({ signal }) =>
      apiGet<TargetHistory>(results('target_history.get_target_history'), { months: 6 }, signal),
  });

export const useReport = (by: ReportKind) =>
  useQuery<Report, ApiError>({
    queryKey: ['results', 'report', by],
    queryFn: ({ signal }) => apiGet<Report>(results('reports.get_report'), { by }, signal),
  });

export const useIncentives = () =>
  useQuery<Incentives, ApiError>({
    queryKey: ['results', 'incentives'],
    queryFn: ({ signal }) => apiGet<Incentives>(results('incentives.get_incentives'), {}, signal),
  });

export const useLeaderboard = () =>
  useQuery<Leaderboard, ApiError>({
    queryKey: ['results', 'leaderboard'],
    queryFn: ({ signal }) => apiGet<Leaderboard>(results('leaderboard.get_leaderboard'), {}, signal),
  });

export const useAlerts = () =>
  useInfiniteQuery<AlertPage, ApiError, { rows: Alert[]; unread: number }, string[], number>({
    queryKey: ['alerts'],
    queryFn: ({ pageParam, signal }) =>
      apiGet<AlertPage>('sales_rep.api.alerts.get_alerts', { page: pageParam, page_size: 20 }, signal),
    initialPageParam: 1,
    getNextPageParam: ({ data, pagination }) => (pagination.has_next && data.length ? pagination.page + 1 : undefined),
    select: ({ pages }) => ({
      rows: pages.flatMap((page) => page.data),
      unread: pages[pages.length - 1]?.unread ?? 0,
    }),
  });
