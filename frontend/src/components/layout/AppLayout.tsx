import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';

const AppLayout = () => {
  const { sidebarOpen } = useUiStore();

  return (
    <div className="min-h-screen bg-[#faf9fe] flex">
      <Sidebar />
      <div className={cn(
        "flex-1 flex flex-col min-h-screen transition-all duration-300",
        "lg:ml-64" // Always margin left on large screens
      )}>
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl animate-in fade-in duration-500">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
