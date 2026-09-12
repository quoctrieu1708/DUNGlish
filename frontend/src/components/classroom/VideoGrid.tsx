import React from 'react';
import { cn } from '../../utils/cn';

interface VideoGridProps {
  children: React.ReactNode;
  count: number;
}

export const VideoGrid: React.FC<VideoGridProps> = ({ children, count }) => {
  // Simple grid logic based on participant count
  let gridCols = "grid-cols-1";
  if (count === 2) gridCols = "grid-cols-1 md:grid-cols-2";
  else if (count === 3 || count === 4) gridCols = "grid-cols-2";
  else if (count >= 5 && count <= 9) gridCols = "grid-cols-2 md:grid-cols-3";
  else if (count > 9) gridCols = "grid-cols-3 lg:grid-cols-4";

  return (
    <div className={cn("grid gap-4 w-full h-full p-4 items-center justify-center", gridCols)}>
      {children}
    </div>
  );
};
