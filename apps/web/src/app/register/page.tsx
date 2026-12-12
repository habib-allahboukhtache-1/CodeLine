"use client";

import { useState } from 'react';
import Link from 'next/link';
import { GlobalNav } from '../../components/ui/Navigation';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  // Basic validation checks for the visual checkmarks
  const isUsernameValid = username.length > 2;
  const isEmailValid = email.includes('@') && email.includes('.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (signUpError) throw signUpError;
      
      if (data.user) {
        // Create the profile via our secure API route that bypasses RLS
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: data.user.id, username }),
        });
        
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || 'Failed to create user profile');
        }
      }
      
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      <GlobalNav />
      
      <main className="flex-grow max-w-4xl w-full mx-auto px-6 md:px-12 py-12 relative z-10 flex flex-col">
        <h1 className="font-stamp text-4xl font-bold text-ink-black mb-12 uppercase tracking-tight">Register</h1>
        
        <form onSubmit={handleSubmit} className="w-full max-w-md space-y-8 flex flex-col items-start">
          
          <div className="w-full flex items-center gap-4">
            <span className="w-36 font-sans text-lg font-medium text-ink-black">Username:</span>
            <div className="flex-grow">
              <Input 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                isValid={isUsernameValid}
                required
              />
            </div>
          </div>
          
          <div className="w-full flex items-center gap-4">
            <span className="w-36 font-sans text-lg font-medium text-ink-black">Email Address:</span>
            <div className="flex-grow">
              <Input 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                isValid={isEmailValid}
                required
              />
            </div>
          </div>
          
          <div className="w-full flex items-center gap-4">
            <span className="w-36 font-sans text-lg font-medium text-ink-black">Password:</span>
            <div className="flex-grow">
              <Input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>
          
          <div className="w-full flex items-center gap-4 mb-4">
            <span className="w-36 font-sans text-lg font-medium text-ink-black">Confirm Password:</span>
            <div className="flex-grow">
              <Input 
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={error}
                required
              />
            </div>
          </div>
          
          <div className="mt-8 flex flex-col gap-6 w-full items-start">
            <Button type="submit" variant="primary">Register</Button>
            
            <div className="font-sans text-lg text-ink-black">
              Already have an account? <Link href="/login" className="hover:underline underline-offset-4 decoration-2">Sign In</Link>
            </div>
          </div>

        </form>
      </main>

      {/* Decorative torn paper/ink elements could go here */}
      <div className="fixed bottom-4 right-8 opacity-40 pointer-events-none -z-10 text-6xl">
        🖋️
      </div>
    </div>
  );
}
