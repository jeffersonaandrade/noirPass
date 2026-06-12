'use client'

import React, { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Header from './Header';
import Footer from './Footer';
import BottomNav from './BottomNav';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col">
      <Header />
      <main className={`flex-1 ${isHome ? '' : 'pt-16'}`}>
        {children}
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default Layout;
