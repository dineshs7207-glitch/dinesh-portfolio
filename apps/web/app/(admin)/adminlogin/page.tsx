import { Login } from '@/components/admin/Login';
import { signInState } from '@/lib/owner';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = { title: 'Sign in' };

export default async function AdminLogin() {
  const state = await signInState();
  if (state?.signedIn) redirect('/admin');
  return <Login state={state} />;
}
