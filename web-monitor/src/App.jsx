import React, { useState, useEffect, useRef } from 'react';
import { Square, Play, FileBarChart } from 'lucide-react';
import * as ROSLIB from 'roslib';
import Header from './components/Header';
import QuizContent from './components/QuizContent';
import LiveMonitor from './components/LiveMonitor';
import Telemetry from './components/Telemetry';
import QuizResult from './components/QuizResult'; 

function App() {
  // ==========================================
  // STATE: KONTROL DINAMIS
  // ==========================================
  const [serverIp, setServerIp] = useState('172.20.10.2'); 
  const [activeUsers, setActiveUsers] = useState(25);
  const [totalQuestions, setTotalQuestions] = useState(5);

  // ==========================================
  // STATE: DATA & KUIS
  // ==========================================
  const [realSubmissions, setRealSubmissions] = useState([]);
  const uniqueStudentsCount = new Set(realSubmissions.map(sub => sub.nim)).size;
  
  const [testingMetrics, setTestingMetrics] = useState({ throughput: '0.0', latency: '0 ms', accuracy: '100%', packetLoss: '0%' });
  const metricsDataRef = useRef({ totalLatency: 0, count: 0, totalBytes: 0, startTime: Date.now() });

  const [showResult, setShowResult] = useState(false);
  const [isQuizActive, setIsQuizActive] = useState(false);
  const [rosConnected, setRosConnected] = useState(false);

  // ==========================================
  // STATE: PDF DOCS
  // ==========================================
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfNumPages, setPdfNumPages] = useState(null);
  const [pdfPageNumber, setPdfPageNumber] = useState(1);

  // Referensi agar Listener ROS selalu tahu halaman/soal yang sedang aktif
  const currentPageRef = useRef(pdfPageNumber);
  useEffect(() => { currentPageRef.current = pdfPageNumber; }, [pdfPageNumber]);

  // Referensi Parameter agar Listener ROS tidak re-render saat slider digeser
  const activeUsersRef = useRef(activeUsers);
  const totalQuestionsRef = useRef(totalQuestions);
  useEffect(() => { activeUsersRef.current = activeUsers; }, [activeUsers]);
  useEffect(() => { totalQuestionsRef.current = totalQuestions; }, [totalQuestions]);

  // ==========================================
  // HANDLERS START / STOP
  // ==========================================
  const handleStartQuiz = async () => {
    if (!serverIp) {
      alert("Masukkan IP Server ROS2 di panel Quiz Content terlebih dahulu!");
      return;
    }
    setIsQuizActive(true);
    setShowResult(false); 
    setRealSubmissions([]);
    
    metricsDataRef.current = { totalLatency: 0, count: 0, totalBytes: 0, startTime: Date.now() };
    setTestingMetrics({ throughput: '0.0', latency: '0 ms', accuracy: '100%', packetLoss: '0%' });

    try { 
      await fetch(`http://${serverIp}:5000/api/start-quiz`, { method: 'POST' }); 
    } catch (error) {
      console.error("Gagal start kuis API", error);
    }
  };

  const handleStopQuiz = async () => {
    setIsQuizActive(false);
    try { 
      await fetch(`http://${serverIp}:5000/api/stop-quiz`, { method: 'POST' }); 
    } catch (error) {
      console.error("Gagal stop kuis API", error);
    }
  };

  // ==========================================
  // ROS WEBSOCKET CONNECTION
  // ==========================================
  useEffect(() => {
    if (!serverIp) return; // Jangan konek kalau IP kosong

    const ros = new ROSLIB.Ros({ url: `ws://${serverIp}:9090` });

    ros.on('connection', () => setRosConnected(true));
    ros.on('error', () => setRosConnected(false));
    ros.on('close', () => setRosConnected(false));

    const answerListener = new ROSLIB.Topic({
      ros: ros,
      name: '/iot/polling_answer',
      messageType: 'std_msgs/String'
    });

    answerListener.subscribe((message) => {
      try {
        const receiveTime = Date.now();
        const payloadBytes = new Blob([message.data]).size; 
        const data = JSON.parse(message.data);

        let currentLatency = 0;
        if (data.timestamp && data.timestamp < receiveTime && (receiveTime - data.timestamp) < 5000) {
          currentLatency = receiveTime - data.timestamp;
        } else {
          console.warn(
            "Pengukuran latency tidak valid:",
            data
          );
        }

        const newSubmission = {
          id: data.timestamp || receiveTime, 
          name: data.nama || "Unknown Student",
          nim: data.nim || "000000",
          answer: data.answer || "A",
          speed: currentLatency, 
          question: currentPageRef.current, 
          rssi: data.rssi || 0, 
          slow: currentLatency > 100
        };

        setRealSubmissions(prev => [newSubmission, ...prev]);

        // Kalkulasi QoS Telemetry Real-time
        const md = metricsDataRef.current;
        md.count += 1;
        md.totalLatency += currentLatency;
        md.totalBytes += payloadBytes;
        
        const elapsedSec = Math.max(1, (receiveTime - md.startTime) / 1000);
        const currentThroughput = ((md.totalBytes / 1024) / elapsedSec).toFixed(2);
        const avgLatency = Math.round(md.totalLatency / md.count);
        
        // Kalkulasi Packet Loss
        const expectedPackages = activeUsersRef.current * totalQuestionsRef.current;
        let lossPercentage = 0;
        if (expectedPackages > 0) {
          const lost = Math.max(0, expectedPackages - md.count);
          lossPercentage = (lost / expectedPackages) * 100;
        }

        setTestingMetrics({
          throughput: currentThroughput,
          latency: `${avgLatency} ms`,
          accuracy: '100%',
          packetLoss: `${lossPercentage.toFixed(2)}%`
        });

      } catch (err) {
        console.error("Gagal memproses data masuk:", err);
      }
    });

    return () => {
      answerListener.unsubscribe();
      ros.close();
    };
  }, [serverIp]); 
  // Dependency HANYA serverIp agar koneksi tidak restart saat slider digeser

  // ==========================================
  // RENDER UI MAIN
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col">
      <Header 
        activeTab={showResult ? 'results' : 'live'} 
        onTabChange={(tab) => setShowResult(tab === 'results')} 
      />
      
      <main className="w-full px-8 py-8 flex-1">
        
        {/* PAGE HEADER & CONTROLS */}
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center space-x-3">
              <span>Quiz Control Center</span>
            </h1>
            <p className="text-slate-500 text-sm mt-1">Full-screen orchestration for real-time pedagogical telemetry.</p>
          </div>
          <div className="flex space-x-3 items-center">
            
            {!isQuizActive && realSubmissions.length > 0 && !showResult && (
              <button onClick={() => setShowResult(true)} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-bold text-sm flex items-center space-x-2 transition-colors shadow-sm">
                <FileBarChart size={18} /> <span>View Results</span>
              </button>
            )}

            <button 
              onClick={handleStopQuiz} 
              disabled={!isQuizActive} 
              className={`px-6 py-2.5 rounded-md font-bold text-sm flex items-center space-x-2 transition-colors ${isQuizActive ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              <Square size={18} fill="currentColor" /> <span>Stop Quiz</span>
            </button>
            <button 
              onClick={handleStartQuiz} 
              disabled={isQuizActive} 
              className={`px-6 py-2.5 rounded-md font-bold text-sm flex items-center space-x-2 transition-colors ${!isQuizActive ? 'bg-slate-800 hover:bg-slate-900 text-white shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              <Play size={18} fill="currentColor" /> <span>Start Quiz</span>
            </button>
          </div>
        </div>

        {/* WORKSPACE */}
        {showResult ? (
          <QuizResult submissions={realSubmissions} onBack={() => setShowResult(false)} />
        ) : (
          <>
            <div className="grid grid-cols-12 gap-6">
              <QuizContent 
                totalStudents={uniqueStudentsCount} 
                rosStatus={rosConnected} 
                pdfFile={pdfFile}
                fileName={pdfFileName}
                numPages={pdfNumPages}
                pageNumber={pdfPageNumber}
                onPdfUpload={(file, name) => { setPdfFile(file); setPdfFileName(name); setPdfPageNumber(1); }}
                onPageChange={(num) => setPdfPageNumber(num)}
                onLoadSuccess={(num) => setPdfNumPages(num)}
                onEndQuiz={() => { setPdfFile(null); setPdfFileName(''); setPdfNumPages(null); setPdfPageNumber(1); }}
                
                // Meneruskan parameter dinamis ke Panel Kiri
                activeUsers={activeUsers} setActiveUsers={setActiveUsers}
                serverIp={serverIp} setServerIp={setServerIp}
                totalQuestions={totalQuestions} setTotalQuestions={setTotalQuestions}
                isLive={isQuizActive}
              />

              <LiveMonitor 
                submissions={realSubmissions} 
                isLive={isQuizActive} 
              />
            </div>

            <Telemetry 
              testingMetrics={testingMetrics} 
              totalSubmissions={realSubmissions.length}
              currentSlide={pdfPageNumber} 
              totalSlides={pdfNumPages}
            />
          </>
        )}
      </main>
      
      <footer className="w-full px-8 pb-6 flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-auto border-t border-slate-200 pt-4">
        <div>Environment: LIVE LAB TESTING</div>
        <div className="flex space-x-6">
          <div className="flex items-center space-x-2">
            <div className={`w-1.5 h-1.5 rounded-full ${rosConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span>{rosConnected ? 'Bridge Connected' : 'Bridge Disconnected'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;