import React, { useRef, useEffect, useState } from 'react';
import { FileUp, ChevronLeft, ChevronRight, MonitorUp, FileText, X } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const QuizContent = ({ 
  totalStudents, rosStatus, pdfFile, fileName, numPages, pageNumber, 
  onPdfUpload, onPageChange, onLoadSuccess, onEndQuiz,
  

  activeUsers, setActiveUsers,
  serverIp, setServerIp,
  totalQuestions, setTotalQuestions,
  isLive
}) => {
  const [isProjecting, setIsProjecting] = useState(false);
  const fileInputRef = useRef(null);
  const presentationRef = useRef(null);

  useEffect(() => {
    const handleFullscreenChange = () => setIsProjecting(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/pdf') {
      onPdfUpload(file, file.name); 
    }
  };

  const toggleProjection = () => {
    if (!pdfFile) { fileInputRef.current.click(); return; }
    if (!document.fullscreenElement) {
      presentationRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div className="col-span-4 space-y-6">
      <div className="flex space-x-4">
        
        {/* CARD 1: Active Students + Input Jumlah User */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex-1 shadow-sm flex flex-col">
          <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-2 uppercase">Active Students</div>
          <div className="text-4xl font-bold text-blue-600 mb-4">{activeUsers || totalStudents}</div>
          
          <input 
            type="number" 
            value={activeUsers}
            onChange={(e) => setActiveUsers(Number(e.target.value))}
            disabled={isLive}
            className="w-full text-xs font-bold border border-slate-200 rounded p-2 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-600 mt-auto"
            placeholder="Target Users"
          />
        </div>

        {/* CARD 2: ROS2 Health + Input IP Broker */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex-1 shadow-sm flex flex-col">
          <div className="text-[10px] font-bold text-slate-400 tracking-wider mb-2 uppercase">ROS2 Bridge Health</div>
          <div className="flex items-center space-x-2 mt-1 mb-4">
            <div className={`w-3 h-3 rounded-full ${rosStatus ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="font-bold text-slate-700">{rosStatus ? 'Optimal' : 'Offline'}</span>
          </div>
          
          <input 
            type="text" 
            value={serverIp}
            onChange={(e) => setServerIp(e.target.value)}
            disabled={isLive}
            className="w-full text-xs font-mono border border-slate-200 rounded p-2 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-600 mt-auto"
            placeholder="IP Server ROS2"
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-slate-800 text-lg">Quiz Content</h2>
          <span className={`text-[10px] font-bold px-2 py-1 rounded ${isProjecting ? 'text-red-600 bg-red-50' : pdfFile ? 'text-green-600 bg-green-50' : 'text-blue-600 bg-blue-50'}`}>
            {isProjecting ? 'LIVE PROJECTING' : pdfFile ? 'QUIZ READY' : 'NO PDF'}
          </span>
        </div>

        {/* INPUT JUMLAH SOAL (Di atas tempat Upload/View PDF) */}
        <div className="mb-4">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Jumlah Soal</label>
          <input 
            type="number" 
            value={totalQuestions}
            onChange={(e) => setTotalQuestions(Number(e.target.value))}
            disabled={isLive}
            className="w-full text-sm font-bold border border-slate-200 rounded p-2 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-600"
            placeholder="Set jumlah soal per user"
          />
        </div>
        
        <input type="file" accept="application/pdf" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

        {!pdfFile ? (
          <div onClick={() => fileInputRef.current.click()} className="border-2 border-dashed border-slate-200 rounded-lg p-8 text-center bg-slate-50 mb-4 cursor-pointer hover:bg-slate-100 transition-colors">
            <FileUp size={24} className="mx-auto text-blue-500 mb-2" />
            <div className="font-semibold text-sm text-slate-700">Click to upload quiz PDF</div>
          </div>
        ) : (
          <div ref={presentationRef} className={`rounded-lg mb-4 flex flex-col items-center justify-between border relative overflow-hidden ${isProjecting ? 'bg-slate-900 h-screen w-screen p-8' : 'bg-slate-100'}`} style={{ minHeight: isProjecting ? '100vh' : '320px' }}>
            {!isProjecting && (
              <div className="w-full bg-white/80 border-b px-4 py-2 flex items-center space-x-2 z-10">
                <FileText size={16} className="text-red-500" />
                <span className="text-xs font-bold text-slate-700 truncate">{fileName}</span>
              </div>
            )}
            {isProjecting && <button onClick={toggleProjection} className="absolute top-6 right-6 text-white p-2 z-20 hover:bg-white/20 rounded-full transition-colors"><X size={24} /></button>}
            
            <div className="flex-1 flex items-center justify-center w-full p-2">
              <Document file={pdfFile} onLoadSuccess={({numPages}) => onLoadSuccess(numPages)}>
                <Page pageNumber={pageNumber} height={isProjecting ? window.innerHeight - 100 : 240} renderTextLayer={false} renderAnnotationLayer={false} />
              </Document>
            </div>

            <div className={`w-full p-2 flex justify-center z-10 ${isProjecting ? 'absolute bottom-6' : 'bg-white/80 border-t'}`}>
              <div className={`px-4 py-2 rounded-full text-xs font-bold flex justify-between shadow-lg border w-56 ${isProjecting ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-white text-slate-600'}`}>
                <button onClick={() => onPageChange(pageNumber - 1)} disabled={pageNumber <= 1} className="hover:text-blue-500 disabled:opacity-50"><ChevronLeft size={18} /></button>
                <span>PAGE {pageNumber} / {numPages || '--'}</span>
                <button onClick={() => onPageChange(pageNumber + 1)} disabled={pageNumber >= numPages} className="hover:text-blue-500 disabled:opacity-50"><ChevronRight size={18} /></button>
              </div>
            </div>
          </div>
        )}

        <button onClick={toggleProjection} className={`w-full py-3 rounded-lg font-bold flex justify-center items-center space-x-2 mb-3 transition-colors ${!pdfFile ? 'bg-slate-800 text-white hover:bg-slate-700' : isProjecting ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
          <MonitorUp size={18} /> <span>{!pdfFile ? 'Upload & Project' : isProjecting ? 'Stop Projecting' : 'Project to Screen'}</span>
        </button>
        <div className="flex space-x-3">
          <button className="flex-1 border border-slate-200 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">ANNOTATE</button>
          <button onClick={onEndQuiz} className="flex-1 border border-red-200 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors">END QUIZ</button>
        </div>
      </div>
    </div>
  );
};

export default QuizContent;