import { ToastProvider } from '@/components/ToastProvider';

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <main className="flex-1 flex flex-col w-full relative">{children}</main>
    </ToastProvider>
  );
}
