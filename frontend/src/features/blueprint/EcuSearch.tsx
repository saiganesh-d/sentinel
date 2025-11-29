import React from 'react';
import { Search } from 'lucide-react';

interface EcuSearchProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export const EcuSearch: React.FC<EcuSearchProps> = ({ searchTerm, setSearchTerm }) => {
  return (
    <div className="relative w-full max-w-md mx-auto mb-6">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className="h-4 w-4 text-secondary" />
      </div>
      <input
        type="text"
        className="block w-full pl-10 pr-3 py-2 border border-secondary/30 rounded-lg leading-5 bg-surface text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary sm:text-sm transition-colors"
        placeholder="Search ECU (e.g. 'Door', 'Gateway')..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
        <span className="text-gray-600 text-xs font-mono">CTRL+K</span>
      </div>
    </div>
  );
};
