import { useQuery } from '@tanstack/react-query';

import { type ApiError, apiGet } from '@/lib/api';

export type Header = {
  full_name: string;
  first_name: string;
  month: string;
  days_left: number;
  alerts_unread: number;
};

/** Every Home response may carry this when the user has no Sales Person. */
type Linked = { header: Header; warning?: string };

export type Overview = Linked & {
  sold: {
    amount: number;
    target: number | null;
    percent: number | null;
    plan_to_date: number | null;
    status: 'ahead' | 'behind' | 'no_target';
  } | null;
  counters: {
    visits: number;
    orders: number;
    to_collect: number;
    new_customers: number;
    new_customer_target: number | null;
  } | null;
  today: {
    visits_left_today: number;
    next_visit: { visit: string; customer: string; customer_name: string; planned_at: string } | null;
  } | null;
  suggestions: (
    | { kind: 'push_item_group'; item_group: string; change: number; compared_with: string }
    | { kind: 'visit_customer'; customer: string; customer_name: string; days: number }
  )[];
};

export type Targets = Linked & {
  month?: string;
  sold?: number;
  target?: number | null;
  still_to_sell?: number | null;
  per_day_needed?: number | null;
  plan_to_date?: number | null;
  status?: 'ahead' | 'behind' | 'no_target';
  groups: { item_group: string; image: string | null; target: number; sold: number; to_go: number }[];
  visits?: { done: number; target: number | null };
  new_customers?: { count: number; target: number | null };
};

type Compared = { amount: number; before: number; change: number | null };

export type Selling = Linked & {
  period: { from: string; to: string; compare_from: string; compare_to: string };
  groups: (Compared & { item_group: string; image: string | null })[];
  items: {
    item_group?: string | null;
    total?: number | null;
    rows: (Compared & { item_code: string; item_name: string; item_group: string | null; image: string | null })[];
  };
};

export type MyWork = Linked & {
  period: { from: string; to: string };
  visits_by_day: { date: string; visits: number }[];
  visit_conversion?: number | null;
  average_order?: number | null;
  customers?: { visited: number; assigned: number };
  open_leads?: number;
  receivables?: { total: number; overdue: number; not_due: number };
  days_worked?: number;
  started_at?: string | null;
};

const home = (method: string) => `sales_rep.api.home.${method}`;

export const useOverview = (enabled: boolean) =>
  useQuery<Overview, ApiError>({
    queryKey: ['home', 'overview'],
    queryFn: ({ signal }) => apiGet<Overview>(home('home_overview.get_overview'), {}, signal),
    enabled,
  });

export const useTargets = (enabled: boolean) =>
  useQuery<Targets, ApiError>({
    queryKey: ['home', 'targets'],
    queryFn: ({ signal }) => apiGet<Targets>(home('home_targets.get_targets'), {}, signal),
    enabled,
  });

export const useSelling = (itemGroup: string | undefined, enabled: boolean) =>
  useQuery<Selling, ApiError>({
    queryKey: ['home', 'selling', itemGroup ?? ''],
    queryFn: ({ signal }) => apiGet<Selling>(home('home_selling.get_selling'), { item_group: itemGroup }, signal),
    enabled,
    // Keep the groups on screen while a filtered list loads.
    placeholderData: (previous) => previous,
  });

export const useMyWork = (enabled: boolean) =>
  useQuery<MyWork, ApiError>({
    queryKey: ['home', 'work'],
    queryFn: ({ signal }) => apiGet<MyWork>(home('home_work.get_my_work'), {}, signal),
    enabled,
  });
