import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '../../utils/cn';

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[#F4EFFF] text-[#2B1F4B] relative overflow-x-hidden flex">
      {/* Ambient Glass Violet 60-30-10 Background Blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -left-32 -top-36 w-[520px] h-[520px] rounded-full bg-[#8B5CF6]/18 blur-[110px]" />
        <div className="absolute right-[-120px] top-[120px] w-[500px] h-[500px] rounded-full bg-[#38BDF8]/18 blur-[110px]" />
        <div className="absolute left-[38%] bottom-[-160px] w-[540px] h-[540px] rounded-full bg-[#A47FFB]/16 blur-[120px]" />
      </div>

      <Sidebar />

      <div
        className={cn(
          'relative z-10 flex-1 flex flex-col min-h-screen transition-all duration-300',
          'lg:pl-[304px]'
        )}
      >
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto px-3 pb-6 sm:px-6 lg:pr-6 lg:pl-2">
          <div className="mx-auto max-w-[1280px] animate-in fade-in duration-300">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
