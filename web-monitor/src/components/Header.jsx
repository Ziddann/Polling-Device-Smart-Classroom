import React from 'react';
import { Play, BarChart2, Cloud, Settings, User } from 'lucide-react';

const Header = ({ activeTab = 'live', onTabChange, appMode = 'mock', onToggleMode }) => {
  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-3 flex justify-between items-center">
      <div className="flex items-center space-x-8">
        <div className="font-bold text-xl text-slate-800 flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-900 rounded flex items-center justify-center text-white text-sm">SC</div>
          <div>
            <div className="leading-tight">Smart Classroom</div>
            <div className="text-[10px] text-slate-400 font-normal uppercase tracking-wider">Polling Device Quiz</div>
          </div>
        </div>
        
        {/* NAVIGASI MENU */}
        <div className="flex space-x-6 text-sm font-bold tracking-wide">
          <button 
            onClick={() => onTabChange && onTabChange('live')}
            className={`flex items-center space-x-2 transition-colors ${activeTab === 'live' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-800'}`}
          >
            <Play size={16} /> <span>LIVE QUIZ</span>
          </button>
          
          <button 
            onClick={() => onTabChange && onTabChange('results')}
            className={`flex items-center space-x-2 transition-colors ${activeTab === 'results' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-800'}`}
          >
            <BarChart2 size={16} /> <span>RESULTS</span>
          </button>
        </div>
      </div>

      <div className="flex items-center space-x-6">
        
        {/* TOGGLE MODE TERSEMBUNYI (Tampak seperti indikator biasa) */}
        <div 
          onClick={onToggleMode}
          title="Click to toggle Mockup / Testing mode"
          className={`px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-2 cursor-pointer transition-all select-none border ${
            appMode === 'testing' 
              ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100' 
              : 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'
          }`}
        >
          <div className={`w-2 h-2 rounded-full animate-pulse ${appMode === 'testing' ? 'bg-amber-500' : 'bg-blue-500'}`}></div>
        </div>

        <div className="flex space-x-4 text-slate-400">
          <Cloud size={20} className="cursor-pointer hover:text-slate-600 transition-colors" />
          <Settings size={20} className="cursor-pointer hover:text-slate-600 transition-colors" />
          <div className="w-8 h-8 bg-slate-300 rounded-full overflow-hidden border-2 border-white shadow-sm cursor-pointer">
            <User size={32} className="mt-1 text-slate-500" />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Header;