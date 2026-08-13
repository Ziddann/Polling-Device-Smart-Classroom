import React from 'react';
import { Filter, Download, Activity } from 'lucide-react';

// Hanya menerima Array Data (submissions) dan Status (isLive)
const LiveMonitor = ({ submissions = [], isLive = false }) => {
  
  return (
    <div className="col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
      <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
          <span className="text-sm font-bold text-slate-700">
            {isLive ? 'LIVE DATA STREAM' : 'SYSTEM STANDBY'}
          </span>
        </div>
        <div className="flex space-x-2">
          <button className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-500 transition-colors"><Filter size={16} /></button>
          <button className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-500 transition-colors"><Download size={16} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-auto max-h-[500px] custom-scrollbar bg-white">
        {submissions.length === 0 ? (
          <div className="h-[400px] flex flex-col items-center justify-center text-slate-400">
            <Activity size={48} className={`mb-4 ${isLive ? 'opacity-100 text-blue-500 animate-pulse' : 'opacity-30'}`} />
            <p className="font-bold text-sm text-slate-500">{isLive ? 'Listening to Broker...' : 'System Standby'}</p>
            <p className="text-xs text-slate-400 mt-1">{isLive ? 'Belum ada data respons mahasiswa masuk.' : 'Klik Start Quiz untuk memulai evaluasi.'}</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 z-10 shadow-sm">
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                <th className="px-6 py-4 w-1/3">Nama Mahasiswa</th>
                <th className="px-6 py-4">NIM</th>
                <th className="px-6 py-4">Jawaban (RSSI)</th>
                <th className="px-6 py-4 text-right">Kecepatan Respons</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((sub, idx) => (
                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs font-bold border border-slate-200 uppercase">
                      {sub.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-700 text-sm">{sub.name}</span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                        {sub.question ? `QUESTION ${sub.question}` : 'GENERAL SUBMISSION'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500 font-mono">{sub.nim}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1 rounded text-xs font-bold uppercase tracking-wide w-max">
                        OPTION {sub.answer}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium mt-1">Sinyal: {sub.rssi} dBm</span>
                    </div>
                  </td>
                  <td className={`px-6 py-4 text-right font-bold text-sm ${sub.slow ? 'text-amber-600' : 'text-slate-800'}`}>
                    {sub.speed} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default LiveMonitor;