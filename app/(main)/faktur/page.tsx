import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { v4 as uuidv4 } from 'uuid';

export default async function NewFakturRedirectPage() {
  const session = await auth();
  if (session?.user?.id) {
    redirect(`/faktur/${uuidv4()}`);
  }
  redirect('/embed/faktur');
}
