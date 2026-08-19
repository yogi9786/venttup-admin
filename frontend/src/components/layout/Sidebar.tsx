import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  ShoppingBag,
  Factory,
  Boxes,
  Clock,
  BookOpen,
  BarChart3,
  CheckSquare,
  Mail,
  FileText,
  Users,
  Settings,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavItem {
  name: string;
  href?: string;
  icon: React.ElementType;
  badge?: number | string;
  permission?: string;
  children?: { name: string; href: string; badge?: string }[];
}

export const Sidebar: React.FC<{ pendingApprovalsCount?: number; lowStockCount?: number }> = ({
  pendingApprovalsCount = 0,
  lowStockCount = 0,
}) => {
  const location = useLocation();
  const { hasPermission } = useAuth();
  
  // Track open state of submenu accordions
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    Sales: true,
    Purchases: false,
    Manufacturing: false,
    Inventory: false,
    Accounting: false,
    Reports: false,
  });

  const toggleMenu = (name: string) => {
    setOpenMenus((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const navItems: NavItem[] = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'Sales',
      icon: ShoppingCart,
      children: [
        { name: 'Customers', href: '/sales/customers' },
        { name: 'Quotes', href: '/sales/quotes' },
        { name: 'Sales Orders', href: '/sales/orders' },
        { name: 'Invoices', href: '/sales/invoices' },
        { name: 'Delivery Challans', href: '/sales/delivery-challans' },
        { name: 'Payments Received', href: '/sales/payments-received' },
        { name: 'Credit Notes', href: '/sales/credit-notes' },
        { name: 'e-Way Bills', href: '/sales/eway-bills' },
      ],
    },
    {
      name: 'Purchases',
      icon: ShoppingBag,
      children: [
        { name: 'Vendors', href: '/purchases/vendors' },
        { name: 'Purchase Orders', href: '/purchases/orders' },
        { name: 'Bills', href: '/purchases/bills' },
        { name: 'Payments Made', href: '/purchases/payments-made' },
      ],
    },
    {
      name: 'Manufacturing',
      icon: Factory,
      children: [
        { name: 'Bill of Materials (BOM)', href: '/manufacturing/bom' },
        { name: 'Work Orders', href: '/manufacturing/work-orders' },
        { name: 'Quality Control (QC)', href: '/manufacturing/qc' },
      ],
    },
    {
      name: 'Inventory',
      icon: Boxes,
      badge: lowStockCount > 0 ? `${lowStockCount} Low` : undefined,
      children: [
        { name: 'Products & SKUs', href: '/inventory/products' },
        { name: 'Categories', href: '/inventory/categories' },
        { name: 'Warehouses', href: '/inventory/warehouses' },
        { name: 'Stock Movements', href: '/inventory/movements' },
      ],
    },
    {
      name: 'Time Tracking',
      icon: Clock,
      href: '/time-tracking/timesheets',
    },
    {
      name: 'Accounting & GST',
      icon: BookOpen,
      children: [
        { name: 'Chart of Accounts', href: '/accounting/chart-of-accounts' },
        { name: 'Journal Entries', href: '/accounting/journal-entries' },
        { name: 'Expenses', href: '/accounting/expenses' },
      ],
    },
    {
      name: 'Approvals Hub',
      href: '/approvals',
      icon: CheckSquare,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    {
      name: 'Financial Reports',
      icon: BarChart3,
      children: [
        { name: 'Sales Reports', href: '/reports/sales' },
        { name: 'GST Summary', href: '/reports/gst' },
        { name: 'Profit & Loss', href: '/reports/pl' },
      ],
    },
    {
      name: 'Brevo Email Logs',
      href: '/emails',
      icon: Mail,
    },
    {
      name: 'Documents',
      href: '/documents',
      icon: FileText,
    },
    {
      name: 'Activity Audit Log',
      href: '/activity-logs',
      icon: ShieldCheck,
    },
    {
      name: 'Users & Roles',
      href: '/users',
      icon: Users,
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: Settings,
    },
  ];

  return (
    <aside className="w-64 bg-[#0F172A] text-slate-300 flex flex-col shrink-0 h-screen sticky top-0 border-r border-slate-800 select-none">
      {/* Full Brand Logo Header */}
      <div className="px-5 py-4 border-b border-slate-800/90 flex flex-col justify-center bg-slate-950/50">
        <div className="w-full bg-white/95 rounded-2xl p-2.5 shadow-lg shadow-black/30 border border-slate-700/50 flex items-center justify-center group hover:bg-white transition-all">
          <img
            src="/venttup-logo.webp"
            alt="Venttup Official Logo"
            className="h-8.5 w-auto max-w-[200px] object-contain transition-transform group-hover:scale-[1.02]"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://venttup.com/wp-content/uploads/2023/12/venttup-logo.webp';
            }}
          />
        </div>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const hasChildren = item.children && item.children.length > 0;
          const isChildActive = hasChildren && item.children?.some((c) => location.pathname === c.href);
          const isOpen = openMenus[item.name] || isChildActive;

          if (hasChildren) {
            return (
              <div key={item.name} className="space-y-1">
                <button
                  onClick={() => toggleMenu(item.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                    isChildActive
                      ? 'text-white bg-slate-800/60'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <item.icon className={`w-4 h-4 ${isChildActive ? 'text-brand-400' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300">
                        {item.badge}
                      </span>
                    )}
                    {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="pl-8 pr-1 space-y-0.5 pt-0.5">
                    {item.children?.map((child) => {
                      const isActive = location.pathname === child.href;
                      return (
                        <NavLink
                          key={child.href}
                          to={child.href}
                          className={({ isActive }) =>
                            `flex items-center justify-between px-3 py-1.5 rounded-lg text-[12.5px] transition-all ${
                              isActive
                                ? 'bg-white text-slate-900 font-semibold shadow-sm shadow-slate-950/20 translate-x-0.5'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                            }`
                          }
                        >
                          <span>{child.name}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // Single Link
          return (
            <NavLink
              key={item.name}
              to={item.href!}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                  isActive
                    ? 'bg-white text-slate-900 font-semibold shadow-sm shadow-slate-950/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center space-x-2.5">
                    <item.icon className={`w-4 h-4 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isActive
                          ? 'bg-rose-500 text-white'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-[#0B1120]/60">
        <div className="flex items-center space-x-3 px-2 py-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <div className="text-[11px] text-slate-400 leading-tight">
            <span className="font-semibold text-slate-200 block">GST Production Node</span>
            Connected (Maharashtra 27)
          </div>
        </div>
      </div>
    </aside>
  );
};
