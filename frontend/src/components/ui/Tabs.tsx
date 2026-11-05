import React from 'react';
import { cn } from '../../utils/cn';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  content: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (id: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange }) => {
  return (
    <div>
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-[16px] bg-[rgba(139,92,246,0.14)] border border-[rgba(255,255,255,0.85)]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-[12px] transition-all',
                isActive
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white shadow-[0px_4px_12px_0px_rgba(139,92,246,0.32)]'
                  : 'text-[#6A5E8E] hover:text-[#2B1F4B] hover:bg-white/60'
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="pt-5">
        {tabs.find((t) => t.id === activeTab)?.content}
      </div>
    </div>
  );
};
