import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalElements: number;
  size: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalElements,
  size,
  onPageChange,
}) => {
  const { t } = useTranslation();
  
  if (totalPages <= 1) return null;

  const start = currentPage * size + 1;
  const end = Math.min((currentPage + 1) * size, totalElements);

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 0; i < totalPages; i++) {
        pages.push(i);
      }
    } else {
      let startPage = Math.max(0, currentPage - 2);
      let endPage = Math.min(totalPages - 1, currentPage + 2);
      
      if (startPage === 0) endPage = 4;
      if (endPage === totalPages - 1) startPage = totalPages - 5;
      
      if (startPage > 0) {
        pages.push(0);
        if (startPage > 1) pages.push('...');
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      
      if (endPage < totalPages - 1) {
        if (endPage < totalPages - 2) pages.push('...');
        pages.push(totalPages - 1);
      }
    }

    return pages.map((page, index) => {
      if (page === '...') {
        return <span key={`ellipsis-${index}`} className="px-3 py-2 text-slate-500">...</span>;
      }
      return (
        <button
          key={page}
          onClick={() => onPageChange(page as number)}
          className={`w-10 h-10 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
            currentPage === page
              ? 'bg-primary-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {(page as number) + 1}
        </button>
      );
    });
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
      <div className="text-sm text-slate-500">
        Hiển thị <span className="font-medium text-slate-700">{start}-{end}</span> trong số <span className="font-medium text-slate-700">{totalElements}</span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 0}
          className="w-10 px-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        {renderPageNumbers()}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages - 1}
          className="w-10 px-0"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
};
