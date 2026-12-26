import { Redirect } from 'expo-router';

import { useSession } from '@/lib/session';

// Customers is the main screen so far. Point this at Home once it is built.
export default function Index() {
  const { status } = useSession();
  return <Redirect href={status === 'signedIn' ? '/customers' : '/sign-in'} />;
}
