import { router } from 'expo-router';

import { Button } from '@/components/Button';
import { formatMoney } from '@/lib/format';

import { setActiveCustomer } from './cartState';
import { useCart } from './useCart';

/** On a customer's page: start taking their order, or carry on with the cart already open for them. */
export function TakeOrderButton({ customer, name }: { customer: string; name: string }) {
  const cart = useCart(customer);
  const count = cart.data?.count ?? 0;
  const start = () => {
    setActiveCustomer({ id: customer, name });
    if (count) router.push({ pathname: '/cart', params: { customer, name } });
    else router.navigate('/items');
  };
  return (
    <Button
      icon="cart"
      label={count ? `Cart · ${count} · ${formatMoney(cart.data?.totals.amount ?? 0)}` : 'Take order'}
      onPress={start}
    />
  );
}
