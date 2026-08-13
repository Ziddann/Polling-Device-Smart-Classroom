import React from 'react';

const StatCard = ({ title, value, subtitle, icon: Icon }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-end">
    <div>
      <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-1 uppercase">{title}</div>
      <div className="text-2xl font-bold text-slate-800 flex items-baseline space-x-1">
        <span>{value}</span>
        {subtitle && <span className="text-xs text-slate-400 font-normal">{subtitle}</span>}
      </div>
    </div>
    {Icon && <Icon size={20} className="text-blue-500 mb-1" />}
  </div>
);

export default StatCard;