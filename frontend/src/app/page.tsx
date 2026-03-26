'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createCompany } from '@/lib/api';

export default function HomePage() {
  const [companyName, setCompanyName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;

    setIsLoading(true);
    try {
      const response = await createCompany(companyName.trim());
      router.push(`/org/${response.data.id}`);
    } catch (error) {
      console.error('Failed to create company:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-2xl w-full text-center space-y-8"
      >
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Map Any Organization
          </h1>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto">
            Enter a company name and let AI build an interactive organizational chart
            from public data sources.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-3 max-w-md mx-auto">
          <Input
            type="text"
            placeholder="Enter company name..."
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="h-12 text-lg"
            disabled={isLoading}
          />
          <Button type="submit" size="lg" disabled={isLoading || !companyName.trim()}>
            {isLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Building...
              </span>
            ) : (
              'Build Org Chart'
            )}
          </Button>
        </form>

        <div className="pt-8 grid grid-cols-3 gap-6 text-sm text-muted-foreground">
          <div className="space-y-2">
            <div className="text-2xl">🔍</div>
            <p className="font-medium text-foreground">Multi-Source Data</p>
            <p>LinkedIn, company websites, and Google search</p>
          </div>
          <div className="space-y-2">
            <div className="text-2xl">🤖</div>
            <p className="font-medium text-foreground">AI-Powered</p>
            <p>GPT-4o infers reporting hierarchy from titles</p>
          </div>
          <div className="space-y-2">
            <div className="text-2xl">✏️</div>
            <p className="font-medium text-foreground">Editable</p>
            <p>Drag, drop, and manually refine the org chart</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
