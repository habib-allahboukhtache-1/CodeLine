"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GlassBackdrop, GlobalNav } from '../../components/ui/Navigation';

export default function ProfileRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col relative bg-[#f4f5fb] text-[#12142b]">
      <GlassBackdrop />
      <GlobalNav />
      <div className="relative z-10 flex-grow flex items-center justify-center text-sm text-[#565d7d]">
        Redirecting to Dashboard...
      </div>
    </div>
  );
}
