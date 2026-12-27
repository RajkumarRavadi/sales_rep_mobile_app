import { Alert } from 'react-native';
import { useSyncExternalStore } from 'react';

import { type ApiError, apiPost } from '@/lib/api';
import { moneyFormat } from '@/lib/moneyFormat';
import { queryClient } from '@/lib/query';

import type { Cart, CartLine } from './useCart';

const UPDATE = 'sales_rep.api.cart.cart.update_cart';
const SEND_AFTER_MS = 300;

// ---------------------------------------------------------------- whose order is being taken

export type ActiveCustomer = { id: string; name: string } | null;

let active: ActiveCustomer = null;
const activeListeners = new Set<() => void>();

/** The customer the rep is taking an order for. Item screens show Add buttons while one is set. */
export function useActiveCustomer() {
  return useSyncExternalStore(
    (listener) => {
      activeListeners.add(listener);
      return () => activeListeners.delete(listener);
    },
    () => active,
  );
}

export function setActiveCustomer(next: ActiveCustomer) {
  active = next;
  activeListeners.forEach((listener) => listener());
}

// ---------------------------------------------------------------- changes, sent in batches

/** The final state of one line, keyed by item and unit: what update_cart expects. */
export type LineChange = { item_code: string; uom: string; qty?: number; rate?: number | null; note?: string | null };

/** What the phone knows to draw a new line before the server answers. */
export type LineHint = { item_name: string; image: string | null; unitPrice: number | null; stock_uom?: string; factor?: number };

const keyOf = (c: { item_code: string; uom: string }) => `${c.item_code}|${c.uom}`;
export const cartKey = (customer: string) => ['cart', customer] as const;

type Queue = { pending: Map<string, LineChange>; timer: ReturnType<typeof setTimeout> | null; sending: boolean };
const queues = new Map<string, Queue>();
const savingListeners = new Set<() => void>();
let savingCount = 0;

function queueFor(customer: string) {
  let queue = queues.get(customer);
  if (!queue) {
    queue = { pending: new Map(), timer: null, sending: false };
    queues.set(customer, queue);
  }
  return queue;
}

function setSaving(delta: number) {
  savingCount = Math.max(0, savingCount + delta);
  savingListeners.forEach((listener) => listener());
}

/** True while changes are waiting to be sent or on their way: totals are not final yet. */
export function useCartSaving() {
  return useSyncExternalStore(
    (listener) => {
      savingListeners.add(listener);
      return () => savingListeners.delete(listener);
    },
    () => savingCount > 0,
  );
}

/**
 * Changes a line. The screen updates at once; the change is sent with any others made in the next
 * 300 ms, one request at a time, and the server's cart (real prices, offers, taxes) replaces the guess.
 */
export function changeLine(customer: string, change: LineChange, hint?: LineHint) {
  const queue = queueFor(customer);
  const key = keyOf(change);
  const before = queue.pending.get(key);
  if (!queue.pending.size && !queue.sending) setSaving(1);
  queue.pending.set(key, { ...before, ...change });
  queryClient.setQueryData<Cart>(cartKey(customer), (cart) => applyLocally(cart, customer, change, hint));
  if (queue.timer) clearTimeout(queue.timer);
  queue.timer = setTimeout(() => send(customer), SEND_AFTER_MS);
}

async function send(customer: string) {
  const queue = queueFor(customer);
  queue.timer = null;
  if (queue.sending || !queue.pending.size) return;
  const changes = [...queue.pending.values()];
  queue.pending.clear();
  queue.sending = true;
  try {
    const fresh = await apiPost<Cart>(UPDATE, { customer, changes: JSON.stringify(changes) });
    queryClient.setQueryData<Cart>(cartKey(customer), (old) => {
      // Keep the customer block from get_cart, and redraw changes made while this was on its way.
      let next: Cart = { ...fresh, customer: old?.customer ?? fresh.customer };
      for (const change of queue.pending.values()) next = applyLocally(next, customer, change) ?? next;
      return next;
    });
    queryClient.invalidateQueries({ queryKey: ['carts'] });
  } catch (error) {
    // The server's cart is the truth: drop the guesses and load it again.
    queue.pending.clear();
    queryClient.invalidateQueries({ queryKey: cartKey(customer) });
    const message = (error as ApiError).serverMessage;
    Alert.alert('Cart not updated', message ?? 'Check your connection and try again.');
  } finally {
    queue.sending = false;
    if (queue.pending.size) send(customer);
    else setSaving(-1);
  }
}

// ---------------------------------------------------------------- the guess drawn before the server answers

function emptyCart(customer: string): Cart {
  return {
    cart: null,
    customer_id: customer,
    currency: moneyFormat().currency || null,
    price_list: null,
    lines: [],
    count: 0,
    totals: { total_qty: 0, total: 0, discount: 0, net_total: 0, taxes: [], total_taxes: 0, rounding: 0, grand_total: 0, amount: 0, in_words: null },
    warnings: [],
    note: null,
    updated_on: null,
  };
}

function applyLocally(cart: Cart | undefined, customer: string, change: LineChange, hint?: LineHint): Cart {
  const base = cart ?? emptyCart(customer);
  const lines = [...base.lines];
  const index = lines.findIndex((l) => !l.is_free_item && l.item_code === change.item_code && l.uom === change.uom);
  const old = index >= 0 ? lines[index] : null;

  if (change.qty === 0) {
    if (index >= 0) lines.splice(index, 1);
  } else if (old) {
    const qty = change.qty ?? old.qty;
    const rate = change.rate === undefined ? old.rate : change.rate ?? old.price_list_rate;
    lines[index] = {
      ...old,
      qty,
      rate,
      rep_rate: change.rate === undefined ? old.rep_rate : change.rate,
      note: change.note === undefined ? old.note : change.note,
      amount: Math.round(qty * rate * 100) / 100,
    };
  } else if (change.qty && hint) {
    const rate = change.rate ?? hint.unitPrice ?? 0;
    const line: CartLine = {
      line: `local-${keyOf(change)}`,
      item_code: change.item_code,
      item_name: hint.item_name,
      image: hint.image,
      uom: change.uom,
      qty: change.qty,
      conversion_factor: hint.factor ?? 1,
      stock_uom: hint.stock_uom ?? change.uom,
      price_list_rate: hint.unitPrice ?? 0,
      rate,
      amount: Math.round(change.qty * rate * 100) / 100,
      discount_percentage: 0,
      rep_rate: change.rate ?? null,
      note: change.note ?? null,
      is_free_item: false,
      offer: null,
      stock: 0,
      short_by: 0,
    };
    lines.push(line);
  }

  // Scale the old total by how much the lines changed, so taxes stay roughly in.
  const oldItems = base.lines.reduce((sum, l) => sum + l.amount, 0);
  const newItems = lines.reduce((sum, l) => sum + l.amount, 0);
  const ratio = oldItems > 0 && base.totals.amount > 0 ? base.totals.amount / oldItems : 1;
  return {
    ...base,
    lines,
    count: lines.filter((l) => !l.is_free_item).length,
    totals: { ...base.totals, total: newItems, amount: Math.round(newItems * ratio * 100) / 100 },
  };
}

/** The quantity of an item already in the cart, in a given unit (0 when it is not there). */
export function qtyInCart(cart: Cart | undefined, item_code: string, uom: string) {
  return cart?.lines.find((l) => !l.is_free_item && l.item_code === item_code && l.uom === uom)?.qty ?? 0;
}
