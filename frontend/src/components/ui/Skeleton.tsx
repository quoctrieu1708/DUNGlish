import React from 'react';
import { cn } from '../../utils/cn';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, ...props }) => {
  return (
    <div
      className={cn(
        'animate-pulse bg-gradient-to-r from-[#F3EEFF] via-[#E9DFFF] to-[#F3EEFF] rounded-[12px]',
        className
      )}
      {...props}
    />
  );
};

export const StatCardSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] border-[1.5px] border-[rgba(255,255,255,0.85)] p-5 flex flex-col gap-3.5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)]"
        >
          <Skeleton className="w-11 h-11 rounded-[12px]" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
};

export const CardGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] border-[1.5px] border-[rgba(255,255,255,0.85)] overflow-hidden shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)]"
        >
          <Skeleton className="h-32 w-full rounded-none" />
          <div className="p-6 space-y-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-1/2" />
            <div className="pt-4 border-t border-[#D8C6FF]/50 flex justify-between items-center">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-24 rounded-[12px]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({ rows = 5, columns = 4 }) => {
  return (
    <div className="w-full backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] border-[1.5px] border-[rgba(255,255,255,0.85)] overflow-hidden shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)]">
      <div className="p-4 bg-[rgba(139,92,246,0.08)] border-b border-[#D8C6FF]/60 flex justify-between">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="divide-y divide-[#D8C6FF]/40">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            {Array.from({ length: columns }).map((_, j) => (
              <Skeleton key={j} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
