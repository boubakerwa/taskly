'use client';

import { useEffect, useState } from 'react';
import Setup from '@/components/Setup';
import Dashboard from '@/components/Dashboard';
import ErrorBoundary from '@/components/ErrorBoundary';
import { isInitialized, initializeDatabase } from '@/lib/db';
import type { PersonaInput } from '@/lib/types';

export default function Home() {
  const [initialized, setInitialized] = useState<boolean | null>(null);

  useEffect(() => {
    checkInitialization();
  }, []);

  async function checkInitialization() {
    const result = await isInitialized();
    setInitialized(result);
  }

  async function handleSetupComplete(personas: PersonaInput[], defaultIndex: number) {
    await initializeDatabase(personas, defaultIndex);
    setInitialized(true);
  }

  // Loading state
  if (initialized === null) {
    return (
      <div className="h-screen w-screen bg-[#2b2b2b] flex items-center justify-center overflow-hidden">
        <div className="text-[#f5f0e6] font-mono text-xl">Loading...</div>
      </div>
    );
  }

  // Show setup if not initialized
  if (!initialized) {
    return (
      <ErrorBoundary>
        <Setup onComplete={handleSetupComplete} />
      </ErrorBoundary>
    );
  }

  // Show dashboard if initialized
  return (
    <ErrorBoundary>
      <Dashboard />
    </ErrorBoundary>
  );
}
