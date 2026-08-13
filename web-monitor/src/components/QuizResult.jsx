import React, { useState } from 'react';
import { BarChart2, Clock, Target, Users, AlertTriangle, CheckCircle, FileSpreadsheet, Activity } from 'lucide-react';

const QuizResult = ({ submissions = [], onBack }) => {
  
  // ==========================================
  // STATE KUNCI JAWABAN DOSEN
  // ==========================================
  const [answerKeyString, setAnswerKeyString] = useState('');
  const answerKeyArray = answerKeyString.toUpperCase().replace(/[^A-D]/g, '').split('');

  const totalSubmissions = submissions.length; 

  // Jika data dari Live Monitor masih kosong
  if (totalSubmissions === 0) {
    return (
      <div className="w-full bg-white rounded-xl border border-slate-200 shadow-sm p-12 mt-6 text-center text-slate-400 flex flex-col items-center justify-center">
        <Activity size={48} className="mb-4 opacity-50 animate-pulse text-blue-500" />
        <h3 className="font-bold text-slate-700 text-lg mb-1">Belum Ada Data Kuis Masuk</h3>
        <p className="text-sm max-w-md mb-6">
          Silakan kembali ke halaman Monitor dan mulai sesi kuis terlebih dahulu agar sistem dapat menangkap paket data dari perangkat IoT.
        </p>
        <button onClick={onBack} className="px-4 py-2 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
          Kembali ke Live Monitor
        </button>
      </div>
    );
  }

  // ==========================================
  // 1. DATA DISTRIBUSI GLOBAL
  // ==========================================
  const globalDistribution = { A: 0, B: 0, C: 0, D: 0 };
  let totalSpeed = 0;
  
  submissions.forEach(sub => {
    if (globalDistribution[sub.answer] !== undefined) {
      globalDistribution[sub.answer]++;
    }
    totalSpeed += Number(sub.speed);
  });

  const avgGlobalSpeed = (totalSpeed / totalSubmissions).toFixed(1);

  let dominantAnswer = 'A';
  let maxGlobalCount = -1;
  Object.keys(globalDistribution).forEach(key => {
    if (globalDistribution[key] > maxGlobalCount) {
      maxGlobalCount = globalDistribution[key];
      dominantAnswer = key;
    }
  });
  const dominantPercent = Math.round((maxGlobalCount / totalSubmissions) * 100);

  // ==========================================
  // 2. KELOMPOK DATA DINAMIS BERDASARKAN NO SOAL
  // ==========================================
  // Mencari nomor soal tertinggi dari data yang masuk
  const totalQuestionsCount = Math.max(...submissions.map(s => s.question || 1));
  
  const questionDistributions = Array.from({ length: totalQuestionsCount }, (_, i) => {
    const qNum = i + 1;
    const qSubmissions = submissions.filter(sub => sub.question === qNum);
    
    const dist = { A: 0, B: 0, C: 0, D: 0 };
    let chunkSpeedSum = 0;

    qSubmissions.forEach(sub => {
      if (dist[sub.answer] !== undefined) dist[sub.answer]++;
      chunkSpeedSum += Number(sub.speed);
    });

    const avgTime = qSubmissions.length > 0 ? (chunkSpeedSum / qSubmissions.length).toFixed(1) : 0;

    return { id: qNum, label: `Soal ${qNum}`, dist, time: Number(avgTime) };
  });

  let maxAnsCount = 0;
  questionDistributions.forEach(q => {
    Object.values(q.dist).forEach(val => {
      if (val > maxAnsCount) maxAnsCount = val;
    });
  });
  maxAnsCount = maxAnsCount || 1; 

  // ==========================================
  // 3. DETEKSI SOAL TERSULIT (Beban Kognitif / Latensi Tertinggi)
  // ==========================================
  let hardestQuestionId = 1;
  let maxQuestionTime = -1;
  
  questionDistributions.forEach(q => {
    if (q.time > maxQuestionTime) {
      maxQuestionTime = q.time;
      hardestQuestionId = q.id;
    }
  });
  const hardestQuestionText = `Soal ${hardestQuestionId}`;

  // Warna dinamis untuk pie chart berapapun jumlah soalnya
  const timeColors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e', '#84cc16'];
  const totalAnalyticTime = questionDistributions.reduce((acc, curr) => acc + curr.time, 0) || 1;
  
  const timeData = questionDistributions.map((q, i) => ({
    label: q.label,
    time: q.time,
    color: timeColors[i % timeColors.length],
    percent: (q.time / totalAnalyticTime) * 100
  }));

  let accTime = 0;
  const timeConic = timeData.map(d => {
    const start = accTime;
    accTime += d.percent;
    return `${d.color} ${start}% ${accTime}%`;
  }).join(', ');

// ==========================================
  // 4. FUNGSI EKSPORT CSV: MURNI RAW DATA LOG
  // ==========================================
  const handleDownloadCSV = () => {
    if (answerKeyArray.length === 0) {
      return alert("Silakan isi Kunci Jawaban terlebih dahulu untuk mengkalkulasi metrik akurasi!");
    }

    // --- LANGSUNG TULIS HEADER KOLOM CSV ---
    let csvContent = "Timestamp Masuk,Nama Mahasiswa,NIM,Nomor Soal,Opsi Terpilih,Kunci Jawaban,Status (1=Benar),Latensi (ms),RSSI (dBm)\n";
    
    // Sortir data berdasarkan waktu masuk (chronological) biar kayak log server asli
    const sortedSubmissions = [...submissions].sort((a, b) => a.id - b.id);

    sortedSubmissions.forEach(sub => {
      // Hilangkan koma di nama agar tidak merusak pemisah kolom CSV
      const cleanName = sub.name.replace(/,/g, ''); 
      const qIndex = sub.question - 1;
      const key = answerKeyArray[qIndex] || "N/A";
      
      const isCorrect = (sub.answer === key) ? "1" : "0"; 

      const dateObj = new Date(sub.id);
      const timeString = `${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}:${dateObj.getSeconds().toString().padStart(2, '0')}.${dateObj.getMilliseconds()}`;

      // Tambahkan default value 0 untuk RSSI jika undefined
      const rssiVal = sub.rssi || 0;

      csvContent += `${timeString},${cleanName},${sub.nim},${sub.question},${sub.answer},${key},${isCorrect},${sub.speed},${rssiVal}\n`;
    });
    
    // Eksekusi Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `IoT_Telemetry_Log_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full bg-white rounded-xl border border-slate-200 shadow-sm p-8 mt-6 animate-in fade-in zoom-in-95 duration-300">
      
      {/* HEADER RESULT */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center space-x-2">
            <BarChart2 className="text-blue-600" />
            <span>Post-Quiz Analytics</span>
            <span className="text-[10px] ml-2 px-2 py-1 rounded-md font-bold uppercase tracking-wider border bg-blue-100 text-blue-700 border-blue-200">
              LIVE METRIC EVALUATION
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Visualisasi analitik kognitif dan sistem *auto-grading* berdasarkan tangkapan payload MQTT dari ESP32.
          </p>
        </div>
        <div className="flex space-x-3">
          <button onClick={onBack} className="px-4 py-2 border border-slate-200 text-slate-600 font-bold text-sm rounded-lg hover:bg-slate-50 transition-colors">
            Back to Monitor
          </button>
          <button 
            onClick={handleDownloadCSV} 
            className="px-4 py-2 font-bold text-sm rounded-lg flex items-center space-x-2 transition-colors shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <FileSpreadsheet size={16} /> <span>Export Score CSV</span>
          </button>
        </div>
      </div>

      {/* INPUT KUNCI JAWABAN */}
      <div className="mb-8 p-4 bg-blue-50/50 border border-blue-100 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 pr-6">
          <h3 className="font-bold text-blue-800 text-sm mb-1 flex items-center space-x-2">
            <span>Automated Grading System</span>
          </h3>
          <p className="text-xs text-blue-600">Masukkan kunci jawaban untuk mengkalkulasi skor akhir saat Export CSV. (Contoh untuk 5 soal: <code className="bg-blue-100 px-1 rounded font-mono">ABCAD</code>).</p>
        </div>
        <div className="flex-1 flex space-x-3 items-center">
          <input
            type="text"
            placeholder={`Ketik ${totalQuestionsCount} Kunci Jawaban di sini...`}
            value={answerKeyString}
            onChange={(e) => setAnswerKeyString(e.target.value)}
            className="flex-1 px-4 py-2.5 text-sm border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono shadow-sm tracking-[0.2em]"
          />
          <div className={`px-4 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap shadow-sm border ${answerKeyArray.length >= totalQuestionsCount ? 'bg-emerald-600 text-white border-emerald-700' : answerKeyArray.length > 0 ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-slate-400 border-slate-200'}`}>
            {answerKeyArray.length} / {totalQuestionsCount} Kunci
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
          <div className="text-slate-400 mb-2"><Users size={20} /></div>
          <div className="text-2xl font-bold text-slate-800">{totalSubmissions}</div>
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Raw Packets</div>
        </div>
        <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
          <div className="text-blue-400 mb-2"><Clock size={20} /></div>
          <div className="text-2xl font-bold text-slate-800">{avgGlobalSpeed} <span className="text-sm">ms</span></div>
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Avg. Response Time</div>
        </div>
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
          <div className="text-emerald-500 mb-2"><CheckCircle size={20} /></div>
          <div className="text-2xl font-bold text-emerald-700">{dominantPercent}%</div>
          <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Trend: Opsi {dominantAnswer}</div>
        </div>
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
          <div className="text-red-400 mb-2"><AlertTriangle size={20} /></div>
          <div className="text-2xl font-bold text-red-700">{hardestQuestionText}</div>
          <div className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Highest Complexity</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* GRAFIK 1: BAR CHART DISTRIBUSI JAWABAN */}
        <div className="border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <h3 className="font-bold text-slate-700 flex items-center space-x-2 text-sm">
              <Target size={18} className="text-slate-400" />
              <span>Answer Distribution per Question</span>
            </h3>
            <div className="flex space-x-3 text-[10px] font-bold text-slate-500">
              <div className="flex items-center space-x-1"><div className="w-2 h-2 bg-blue-500 rounded"></div><span>A</span></div>
              <div className="flex items-center space-x-1"><div className="w-2 h-2 bg-emerald-500 rounded"></div><span>B</span></div>
              <div className="flex items-center space-x-1"><div className="w-2 h-2 bg-amber-500 rounded"></div><span>C</span></div>
              <div className="flex items-center space-x-1"><div className="w-2 h-2 bg-red-500 rounded"></div><span>D</span></div>
            </div>
          </div>
          
          <div className="flex-1 flex items-end justify-around border-b border-l border-slate-200 pb-2 pl-2 relative min-h-[200px] mt-4 overflow-x-auto">
            <div className="absolute top-0 left-0 w-full border-t border-dashed border-slate-200 flex items-center">
              <span className="absolute -left-5 -top-2 text-[10px] text-slate-400 font-bold">{maxAnsCount}</span>
            </div>

            {questionDistributions.map(q => (
              <div key={q.id} className="flex flex-col items-center h-full min-w-[60px] w-full mx-1">
                <div className="flex items-end space-x-0.5 md:space-x-1 h-full w-full justify-center pb-1">
                  {['A', 'B', 'C', 'D'].map(opt => {
                    const count = q.dist[opt];
                    const heightPct = (count / maxAnsCount) * 100;
                    
                    const colorClass = opt === 'A' ? 'bg-blue-500' : opt === 'B' ? 'bg-emerald-500' : opt === 'C' ? 'bg-amber-500' : 'bg-red-500';
                    const hoverColor = opt === 'A' ? 'bg-blue-600' : opt === 'B' ? 'bg-emerald-600' : opt === 'C' ? 'bg-amber-600' : 'bg-red-600';

                    return (
                      <div key={opt} className="w-1/4 max-w-[16px] md:max-w-[20px] flex flex-col justify-end group relative h-full">
                        {count > 0 && (
                          <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 z-10 transition-opacity">
                            {count}
                          </div>
                        )}
                        <div 
                          className={`w-full rounded-t-sm transition-all duration-700 ease-out ${count > 0 ? 'cursor-pointer' : ''} ${colorClass} hover:${hoverColor}`}
                          style={{ height: `${heightPct > 0 ? heightPct : 0}%` }}
                        ></div>
                      </div>
                    )
                  })}
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 mt-2 whitespace-nowrap">{q.label}</span>
              </div>
            ))}
          </div>
          <div className="w-full mt-6 text-[9px] md:text-[10px] text-slate-400 text-center uppercase tracking-wider font-bold">
            X-Axis: Nomor Soal • Y-Axis: Jumlah Pemilih Opsi
          </div>
        </div>

        {/* GRAFIK 2: PIE CHART WAKTU RESPON */}
        <div className="border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center">
          <h3 className="font-bold text-slate-700 mb-6 w-full flex items-center space-x-2 text-sm">
            <Clock size={18} className="text-slate-400" />
            <span>Time Spent per Question (Difficulty)</span>
          </h3>
          
          <div className="flex flex-col md:flex-row w-full items-center justify-around mt-2 gap-6">
            <div 
              className="w-40 h-40 md:w-48 md:h-48 rounded-full shadow-inner border border-slate-200 relative overflow-hidden flex-shrink-0"
              style={{ background: `conic-gradient(${timeConic})` }}
            ></div>
            
            <div className="flex flex-col space-y-2 w-full max-h-[200px] overflow-y-auto custom-scrollbar pr-2">
              {timeData.map((d, idx) => (
                <div key={idx} className="flex items-center space-x-3 p-1.5 hover:bg-slate-50 rounded transition-colors">
                  <div className="w-3 h-3 md:w-4 md:h-4 rounded shadow-sm flex-shrink-0" style={{ backgroundColor: d.color }}></div>
                  <div className="text-xs md:text-sm font-bold text-slate-700 w-16">{d.label}</div>
                  <div className="text-[10px] md:text-xs font-semibold text-slate-500 whitespace-nowrap">
                    {d.time.toFixed(1)} ms ({Math.round(d.percent)}%)
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full mt-8 pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
            * Pie chart memvisualisasikan persentase beban kognitif/latensi tiap soal. Potongan terbesar mengindikasikan soal yang paling lama dijawab (tersulit).
          </div>
        </div>

      </div>
    </div>
  );
};

export default QuizResult;