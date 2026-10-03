import React from 'react';
import { cn } from '../../utils/cn';

interface VideoGridProps {
  children: React.ReactNode;
  count: number;
}

export const VideoGrid: React.FC<VideoGridProps> = ({ children, count }) => {
  let gridLayout = "grid-cols-1 max-w-4xl max-h-[85vh]";
  if (count === 2) {
    gridLayout = "grid-cols-1 md:grid-cols-2 max-w-5xl";
  } else if (count === 3 || count === 4) {
    gridLayout = "grid-cols-2 max-w-5xl";
  } else if (count >= 5 && count <= 6) {
    gridLayout = "grid-cols-2 lg:grid-cols-3 max-w-6xl";
  } else if (count >= 7 && count <= 9) {
    gridLayout = "grid-cols-2 md:grid-cols-3 lg:grid-cols-3 max-w-6xl";
  } else if (count > 9) {
    gridLayout = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-7xl";
  }

  return (
    <div className="w-full h-full flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className={cn("grid gap-3 sm:gap-4 w-full h-full items-center justify-center", gridLayout)}>
        {children}
      </div>
    </div>
  );
};
