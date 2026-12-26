import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { useActiveCustomer } from '@/features/cart/cartState';
import { type ApiError, apiGet } from '@/lib/api';

const PAGE_SIZE = 20;

export type Offer = {
  kind: 'discount' | 'free_item';
  label: string;
  title: string | null;
  until: string | null;
  min_qty: number;
  discount_percentage?: number | null;
  discount_amount?: number | null;
  rate?: number | null;
  free_qty?: number;
};

/** A unit the item is sold in, with its price in the price list in use. `default` is where the app starts. */
export type Unit = { uom: string; factor: number; rate: number | null; default: boolean };

/** The minimal row every list returns, plus the fields some lists add. */
export type ItemRow = {
  item_code: string;
  item_name: string;
  item_group: string | null;
  image: string | null;
  uom: string;
  pack: { uom: string; factor: number } | null;
  price: number | null;
  price_uom: string | null;
  offer_price: number | null;
  offer: Offer | null;
  stock: number;
  units: Unit[];
  // Top
  sold_qty?: number;
  // Overstock
  days_of_cover?: number | null;
  // Low
  reorder_level?: number | null;
  out_of_stock?: boolean;
  // Low and Soon
  incoming_qty?: number;
  // Soon
  arriving_on?: string | null;
  late?: boolean;
};

export type ListKind = 'top' | 'overstock' | 'low' | 'soon' | 'all';

const METHODS: Record<ListKind, string> = {
  top: 'sales_rep.api.items.top_selling.get_top_selling',
  overstock: 'sales_rep.api.items.overstock.get_overstock',
  low: 'sales_rep.api.items.low_stock.get_low_stock',
  soon: 'sales_rep.api.items.coming_soon.get_coming_soon',
  all: 'sales_rep.api.items.all_items.get_all_items',
};

export type ListParams = {
  search?: string;
  item_group?: string;
  sort?: string;
  in_stock?: boolean;
  with_offer?: boolean;
};

type Page = { data: ItemRow[]; pagination: { page: number; total: number; has_next: boolean } };

export function useItemList(kind: ListKind, params: ListParams, enabled = true) {
  // While taking an order, prices come from that customer's price list and offers.
  const customer = useActiveCustomer()?.id;
  return useInfiniteQuery<
    Page,
    ApiError,
    { rows: ItemRow[]; total: number },
    [string, ListKind, ListParams, string | undefined],
    number
  >({
    queryKey: ['items', kind, params, customer],
    queryFn: ({ pageParam, signal }) =>
      apiGet<Page>(
        METHODS[kind],
        {
          page: pageParam,
          page_size: PAGE_SIZE,
          search: params.search || undefined,
          item_group: params.item_group || undefined,
          sort: params.sort || undefined,
          in_stock: params.in_stock ? 1 : undefined,
          with_offer: params.with_offer ? 1 : undefined,
          customer,
        },
        signal,
      ),
    enabled,
    initialPageParam: 1,
    getNextPageParam: ({ data, pagination }) => (pagination.has_next && data.length ? pagination.page + 1 : undefined),
    // While typing or changing a filter, keep the last results on screen.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === kind ? previous : undefined),
    select: ({ pages }) => {
      const byCode = new Map(pages.flatMap((page) => page.data).map((row) => [row.item_code, row]));
      return { rows: [...byCode.values()], total: pages[pages.length - 1]?.pagination.total ?? 0 };
    },
  });
}

export type Category = { item_group: string; image: string | null; is_group: boolean; item_count: number; sub_groups: string[] };

export const useCategories = () =>
  useQuery<{ parent: string; data: Category[]; offers_running: number }, ApiError>({
    queryKey: ['items', 'categories'],
    queryFn: ({ signal }) => apiGet('sales_rep.api.items.item_categories.get_categories', {}, signal),
    staleTime: 5 * 60_000,
  });

export type ItemDetail = {
  item: {
    item_code: string;
    item_name: string;
    item_group: string | null;
    brand: string | null;
    description: string | null;
    image: string | null;
    stock_uom: string;
    sales_uom: string | null;
    is_stock_item: boolean;
    min_order_qty: number | null;
    disabled: boolean;
    barcodes: string[];
  };
  price: { rate: number; uom: string; price_list: string | null; offer_price: number | null; offer: Offer | null } | null;
  prices: { price_list: string; uom: string | null; rate: number; currency: string | null; customer: string | null; valid_upto: string | null }[];
  uoms: { uom: string; factor: number; is_stock_uom: boolean; is_sales_uom: boolean }[];
  units: Unit[];
  stock: {
    total: number;
    reserved: number;
    projected: number;
    by_warehouse: { warehouse: string; warehouse_name: string; actual: number; reserved: number; projected: number; ordered: number }[];
  };
  incoming: { purchase_order: string; expected_on: string | null; qty: number; late: boolean }[];
  offers: Offer[];
  specs: { label: string; value: string }[];
  sales: { sold_this_month: number; my_sold_this_month: number; last_sold_on: string | null };
  customer: { customer: string; last_bought: { date: string; qty: number; uom: string; rate: number } | null } | null;
  similar: ItemRow[];
};

export function useItemDetail(code: string) {
  const customer = useActiveCustomer()?.id;
  return useQuery<ItemDetail, ApiError>({
    queryKey: ['item', code, customer],
    queryFn: ({ signal }) =>
      apiGet<ItemDetail>('sales_rep.api.items.item_details.get_item_details', { item_code: code, customer }, signal),
    enabled: !!code,
  });
}
