import React from 'react';
import { TrendingUp, CheckCircle, Activity } from 'lucide-react';
import StatCard from './StatCard'; 

// Hanya menerima parameter metrik nyata dari App.jsx
const Telemetry = ({ testingMetrics, currentSlide = 0, totalSlides = 0, totalSubmissions = 0 }) => {
  
  // 1. Ekstrak dan Parse Data Latency untuk Efek Warna Dinamis
  const latencyValue = parseInt(testingMetrics?.latency || "0");
  
  // Cegah warna peringatan nyala kalau sistem lagi idle (0 submission)
  const isHighLatency = latencyValue > 60 && totalSubmissions > 0; 
  
  const metricsStyle = {
    color: isHighLatency ? 'text-amber-600' : 'text-emerald-600',
    bg: isHighLatency ? 'bg-amber-50' : 'bg-emerald-50'
  };

  // 2. Kalkulasi Success Rate (Fix untuk Idle State)
  let deliveryRate = "0.0";
  if (totalSubmissions > 0) {
    const packetLossFloat = parseFloat(testingMetrics?.packetLoss || "0");
    deliveryRate = (100 - packetLossFloat).toFixed(1);
  }

  // 3. Kalkulasi Progres Bar PDF
  const progressPercent = totalSlides > 0 ? Math.round((currentSlide / totalSlides) * 100) : 0;

  return (
    <div className="grid grid-cols-4 gap-6 mt-6">
      
      <StatCard 
        title="Throughput" 
        value={totalSubmissions > 0 ? (testingMetrics?.throughput || "0.0") : "0.0"} 
        subtitle="KB/S" 
        icon={TrendingUp} 
      />
      
      {/* Kartu Latency Kustom (Karena butuh transisi warna dinamis) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-end">
        <div>
          <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-1 uppercase">Avg. Latency</div>
          <div className={`text-2xl font-bold transition-all duration-300 ${metricsStyle.color}`}>
            {totalSubmissions > 0 ? (testingMetrics?.latency || "0 ms") : "0 ms"}
          </div>
        </div>
        <div className={`w-8 h-8 rounded-full transition-all duration-300 ${metricsStyle.bg} flex items-center justify-center mb-1`}>
           <Activity size={16} className={metricsStyle.color} />
        </div>
      </div>

      <StatCard 
        title="Packet Delivery" 
        value={`${deliveryRate}%`} 
        subtitle="SUCCESS RATE" 
        icon={CheckCircle} 
      />

      {/* Kartu Progres Quiz Kustom (Karena butuh Bar Progress) */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
        <div className="flex justify-between items-end mb-2">
          <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">Quiz Progress</div>
          <div className="text-[10px] font-bold text-slate-600">
            {totalSlides > 0 ? `Slide ${currentSlide} / ${totalSlides}` : 'Waiting for PDF'}
          </div>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 mb-1 overflow-hidden">
          <div className={`h-2 rounded-full transition-all duration-500 ease-out ${progressPercent === 100 ? 'bg-green-500' : 'bg-blue-600'}`} style={{ width: `${progressPercent}%` }}></div>
        </div>
        <div className="flex justify-between text-[9px] font-bold text-slate-400 tracking-wider mt-0.5">
          <span>{totalSubmissions} RESPONSES</span>
          <span>{progressPercent}% COMPLETE</span>
        </div>
      </div>

    </div>
  );
};

export default Telemetry;