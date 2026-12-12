"use client";

import React from 'react';
import { Button } from '../../components/ui/Button';
import { VerdictStamp } from '../../components/ui/VerdictStamp';
import { DifficultyTag } from '../../components/ui/DifficultyTag';
import { Input } from '../../components/ui/Input';
import { Table, TableHead, TableHeader, TableBody, TableRow, TableCell } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';
import { GlobalNav, Footer } from '../../components/ui/Navigation';

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen pb-20 relative">
      <GlobalNav />
      
      <main className="max-w-6xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-12 mt-8 relative z-10">
        
        {/* COLUMN 1 */}
        <div className="space-y-12">
          <section>
            <h2 className="font-stamp text-2xl font-bold mb-4 uppercase">Buttons</h2>
            <div className="flex gap-6 items-end">
              <div>
                <p className="text-sm font-sans font-medium mb-2">Primary button (Stamp Red)</p>
                <Button variant="primary">Register</Button>
              </div>
              <div>
                <p className="text-sm font-sans font-medium mb-2">Secondary button (Ink-outline)</p>
                <Button variant="secondary">Sign In</Button>
              </div>
            </div>
          </section>

          <section>
            <h2 className="font-stamp text-2xl font-bold mb-8 uppercase">Verdict Stamp</h2>
            <div className="flex flex-col gap-8 relative">
              {/* Splatter decorations could go here in a real implementation */}
              <div className="absolute -z-10 -inset-8 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30 mix-blend-multiply rounded-full blur-xl pointer-events-none"></div>
              <VerdictStamp verdict="ACCEPTED" size="lg" className="ml-4" />
              <VerdictStamp verdict="WRONG_ANSWER" size="lg" className="ml-12" />
              
              <div className="flex gap-8 mt-4 opacity-80 scale-75 origin-left">
                <VerdictStamp verdict="ACCEPTED" size="sm" />
                <VerdictStamp verdict="WRONG_ANSWER" size="sm" />
              </div>
            </div>
          </section>

          <section>
            <h2 className="font-stamp text-2xl font-bold mb-4 uppercase">Difficulty Tags</h2>
            <div className="grid grid-cols-2 gap-4">
              <DifficultyTag difficulty="Easy" />
              <DifficultyTag difficulty="Medium" />
              <DifficultyTag difficulty="Medium" />
              <DifficultyTag difficulty="Hard" />
            </div>
          </section>
        </div>

        {/* COLUMN 2 */}
        <div className="space-y-12">
          <section>
            <h2 className="font-stamp text-2xl font-bold mb-6 uppercase">Form Inputs</h2>
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <span className="w-16 font-sans text-sm">Default</span>
                <Input label="Username" placeholder="enter username" />
              </div>
              
              <div className="flex items-center gap-4">
                <span className="w-16 font-sans text-sm">Focus</span>
                <div className="w-full relative">
                  <Input label="Email|" />
                  <div className="absolute bottom-0 left-0 w-full h-[2px] bg-ink-black" />
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <span className="w-16 font-sans text-sm">Valid</span>
                <Input label="Problem Title" isValid defaultValue="Graph Traversal" />
              </div>
              
              <div className="flex items-start gap-4">
                <span className="w-16 font-sans text-sm mt-8">Error</span>
                <Input 
                  label="Stamp Red" 
                  error="Invalid input format" 
                  defaultValue="user@email" 
                />
              </div>

              <div className="flex items-center gap-4">
                <span className="w-16 font-sans text-sm"></span>
                <div className="w-full relative">
                  <Input label="Password" type="password" defaultValue="secret" />
                  <span className="absolute right-2 top-8 text-gray-500">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="font-stamp text-2xl font-bold mb-4 uppercase">Modal / Dialog</h2>
            <div className="relative h-64 border border-dashed border-gray-300 rounded p-4 bg-gray-50/50">
              <Modal 
                isOpen={true} 
                onClose={() => {}} 
                title="DELETE ACCOUNT" 
                description="A primary action that cannot be undone."
                primaryActionText="DELETE ACCOUNT"
                onPrimaryAction={() => {}}
              >
                <div className="mb-2">Content structure</div>
                <div className="text-xl">Large hero-sized</div>
              </Modal>
            </div>
          </section>
        </div>

        {/* COLUMN 3 */}
        <div className="space-y-12">
          <section>
            <h2 className="font-stamp text-2xl font-bold mb-4 uppercase">Table List States</h2>
            <p className="font-sans text-sm mb-4">Displayed condition as a ruled-table list as seen in past lists.</p>
            
            <Table className="mb-8">
              <TableHead>
                <TableHeader>Problem</TableHeader>
                <TableHeader>Title</TableHeader>
                <TableHeader className="text-right">Acceptance Rate</TableHeader>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>1</TableCell>
                  <TableCell><div className="w-20 h-2 bg-gray-400"></div></TableCell>
                  <TableCell className="text-right">67%</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>2</TableCell>
                  <TableCell><div className="w-24 h-2 bg-gray-400"></div></TableCell>
                  <TableCell className="text-right"><div className="w-4 h-4 rounded-full border-2 border-gray-400 border-t-transparent animate-spin ml-auto"></div></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>3</TableCell>
                  <TableCell><div className="w-16 h-2 bg-gray-400"></div></TableCell>
                  <TableCell className="text-right">0%</TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <div className="mb-8">
              <h3 className="font-stamp font-bold text-sm mb-2">Empty condition</h3>
              <div className="border-t border-b border-ink-black py-2">
                <p className="font-sans text-sm">No problems found for filter condition.</p>
              </div>
            </div>

            <div>
              <h3 className="font-stamp font-bold text-sm mb-2">Error condition</h3>
              <div className="bg-stamp-red-error/50 border border-stamp-red-error text-stamp-red font-sans text-sm py-2 px-3 flex justify-between">
                <span>Failed to load problems. (Error 500)</span>
                <span className="font-stamp font-bold">!</span>
              </div>
            </div>
          </section>

          <section>
            <h2 className="font-stamp text-2xl font-bold mb-4 uppercase">Toast Notifications</h2>
            <div className="space-y-4 flex flex-col items-end">
              <Toast type="info" message="Info: Ink text message with subtle border" />
              <Toast type="success" message="Success (Accepted)" />
              <Toast type="error" message="Error" />
            </div>
          </section>
        </div>
      </main>

      <div className="fixed bottom-0 w-full bg-paper">
        <div className="max-w-6xl mx-auto px-8 py-4">
          <h2 className="font-stamp text-xl font-bold mb-4 uppercase hidden">Global Navigation & Footer</h2>
          {/* We already rendered GlobalNav at top, so just rendering Footer here to show what it looks like */}
        </div>
        <Footer />
      </div>
    </div>
  );
}
