import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearchModal } from './GlobalSearchModal';
import { api } from '../../api/client';

export const AdminLayout: React.FC = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [lowStock, setLowStock] = useState(0);

  const fetchBadges = async () => {
    try {
      const res = await api.getDashboard();
      setPendingApprovals(res.data.pending_approvals_count || 0);
      setLowStock(res.data.low_stock_count || 0);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchBadges();
    const interval = setInterval(fetchBadges, 45000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden">
      {/* Sidebar (Desktop Fixed + Mobile Top Drawer) */}
      <Sidebar
        pendingApprovalsCount={pendingApprovals}
        lowStockCount={lowStock}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onOpenSearch={() => setIsSearchOpen(true)}
          pendingApprovalsCount={pendingApprovals}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-[#F8FAFC]">
          <Outlet />
        </main>
      </div>

      {/* Global Search Dialog Modal */}
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
};
