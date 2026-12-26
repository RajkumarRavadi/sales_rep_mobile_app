import { useQuery } from '@tanstack/react-query';

import { type ApiError, apiGet, apiPost } from '@/lib/api';
import { queryClient } from '@/lib/query';

import { cartKey } from './cartState';

export type CartLine = {
  line: string;
  item_code: string;
  item_name: string;
  image: string | null;
  uom: string;
  qty: number;
  conversion_factor: number;
  stock_uom: string;
  price_list_rate: number;
  rate: number;
  amount: number;
  discount_percentage: number;
  rep_rate: number | null;
  note: string | null;
  is_free_item: boolean;
  offer: string | null;
  stock: number;
  short_by: number;
};

export type Cart = {
  cart: string | null;
  customer_id: string;
  currency: string | null;
  price_list: string | null;
  lines: CartLine[];
  count: number;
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
  warnings: { kind: 'stock' | 'credit'; item_code: string | null; text: string }[];
  note: string | null;
  updated_on: string | null;
  customer?: {
    id: string;
    name: string;
    image: string | null;
    mobile: string | null;
    address: string | null;
    credit_limit: number | null;
    outstanding: number;
    credit_left: number | null;
    over_credit_by: number;
  };
};

export const useCart = (customer: string | null | undefined) =>
  useQuery<Cart, ApiError>({
    queryKey: cartKey(customer ?? ''),
    queryFn: ({ signal }) => apiGet('sales_rep.api.cart.cart.get_cart', { customer: customer ?? '' }, signal),
    enabled: !!customer,
    staleTime: 30_000,
  });

export type OpenCart = {
  cart: string;
  customer: string;
  customer_name: string;
  count: number;
  amount: number;
  currency: string | null;
  updated_on: string;
};

export const useMyCarts = () =>
  useQuery<{ data: OpenCart[] }, ApiError>({
    queryKey: ['carts'],
    queryFn: ({ signal }) => apiGet('sales_rep.api.cart.my_carts.get_my_carts', {}, signal),
  });

export async function clearCart(customer: string) {
  const cart = await apiPost<Cart>('sales_rep.api.cart.cart.clear_cart', { customer });
  queryClient.setQueryData(cartKey(customer), (old: Cart | undefined) => ({ ...cart, customer: old?.customer }));
  queryClient.invalidateQueries({ queryKey: ['carts'] });
}

export type Placed = { doctype: string; name: string; quotation: string; amount: number };

export async function placeOrder(params: { customer: string; place_as: 'order' | 'quote'; delivery_date: string; note: string }) {
  const placed = await apiPost<Placed>('sales_rep.api.cart.checkout.place_order', params);
  queryClient.removeQueries({ queryKey: cartKey(params.customer) });
  queryClient.invalidateQueries({ queryKey: ['carts'] });
  queryClient.invalidateQueries({ queryKey: ['transactions'] });
  return placed;
}
