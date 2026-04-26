/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  CheckCircle2, 
  XCircle, 
  RefreshCcw, 
  FileText, 
  BrainCircuit,
  AlertCircle,
  Loader2,
  Info,
  LayoutDashboard,
  Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ANSWER_KEYS, POINTS_PER_QUESTION } from './constants';
import { GradingResult, QuestionResult } from './types';
import { extractAnswersFromImage } from './services/geminiService';

export default function App() {
  const [selectedTest, setSelectedTest] = useState<string>('601');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.src = reader.result as string;
        img.onload = () => {
          // Resize image for faster AI processing (max 1200px)
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const optimizedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          setImage(optimizedBase64);
          setResult(null);
          setError(null);
          performGrading(optimizedBase64, selectedTest);
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const performGrading = async (imgData: string, testCode: string) => {
    setLoading(true);
    setError(null);
    try {
      const extracted = await extractAnswersFromImage(imgData, testCode);
      const key = ANSWER_KEYS[testCode];
      
      const questionResults: QuestionResult[] = extracted.map(item => {
        const student = typeof item.choice === 'string' ? item.choice.toUpperCase() : null;
        const correct = key[item.question];
        return {
          questionNumber: item.question,
          studentAnswer: student,
          correctAnswer: correct,
          isCorrect: student === correct
        };
      });

      const correctCount = questionResults.filter(r => r.isCorrect).length;
      
      setResult({
        testCode,
        totalQuestions: 16,
        correctCount,
        totalScore: correctCount * POINTS_PER_QUESTION,
        results: questionResults
      });
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Lỗi AI: Không thể nhận diện bài làm. Vui lòng chụp ảnh rõ hơn.');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="h-screen bg-[#f8fafc] text-slate-900 font-sans flex flex-col overflow-hidden">
      {/* Header */}
      <nav className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <BrainCircuit className="text-white w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-800 uppercase">AI STUDIO <span className="font-light text-slate-400 text-sm">| TỰ ĐỘNG CHẤM ĐIỂM</span></h1>
        </div>
        <div className="flex gap-4 items-center">
          <div className="hidden sm:flex gap-2">
            <span className="px-3 py-1 bg-green-100 text-green-700 text-[10px] font-bold rounded-full uppercase">Sẵn sàng</span>
            <span className="px-3 py-1 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-full uppercase tracking-tighter">Fast Mode On</span>
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col flex-shrink-0">
          <div className="p-5 flex-1 overflow-y-auto">
            <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Database className="w-3 h-3" />
              Chọn đáp án chuẩn
            </h2>
            <div className="space-y-3">
              {['601', '602'].map((code) => (
                <div 
                  key={code}
                  onClick={() => {
                    setSelectedTest(code);
                    if (image) performGrading(image, code);
                  }}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${selectedTest === code ? 'border-indigo-500 bg-indigo-50/50 shadow-md' : 'border-slate-100 bg-white hover:border-slate-300'}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`font-bold text-sm ${selectedTest === code ? 'text-indigo-900' : 'text-slate-700'}`}>Mã đề: {code}</span>
                    {selectedTest === code && (
                      <span className="text-[9px] text-indigo-600 font-extrabold uppercase bg-white px-1.5 py-0.5 rounded shadow-sm">Đang chọn</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium">16 câu hỏi trắc nghiệm</p>
                </div>
              ))}
            </div>
          </div>
          <div className="p-5 border-t border-slate-100 bg-slate-50/50">
             <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">Trạng thái xử lý</div>
             <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
               <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
               AI Flash Connection Active
             </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 bg-[#f1f5f9] p-4 lg:p-8 flex flex-col gap-6 overflow-y-auto">
          <div className="max-w-5xl mx-auto w-full flex flex-col gap-6">
            
            {/* Mobile Test Selector */}
            <div className="lg:hidden flex flex-col gap-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Chọn mã đề thi</span>
              <div className="grid grid-cols-2 gap-2">
                {['601', '602'].map((code) => (
                  <button
                    key={code}
                    onClick={() => {
                      setSelectedTest(code);
                      if (image) performGrading(image, code);
                    }}
                    className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                      selectedTest === code 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' 
                        : 'bg-white border-white text-slate-600 shadow-sm'
                    }`}
                  >
                    Mã đề {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-end gap-4">
              <div className="flex-1">
                <h3 className="text-xl lg:text-2xl font-bold text-slate-800 tracking-tight">Cửa sổ chấm điểm</h3>
                <p className="text-slate-500 text-xs lg:text-sm">Chụp ảnh bài thi, AI sẽ tự động tính điểm ngay</p>
              </div>
              <button 
                onClick={reset}
                className="px-4 lg:px-6 py-2.5 bg-white text-slate-600 border border-slate-200 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2"
              >
                <RefreshCcw className="w-4 h-4" /> <span className="hidden sm:inline">Làm mới</span>
              </button>
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="image/*" 
              className="hidden" 
            />

            <AnimatePresence mode="wait">
              {!image && (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-indigo-600 rounded-[2rem] h-[400px] flex flex-col items-center justify-center p-12 text-center cursor-pointer hover:bg-indigo-700 transition-all group shadow-2xl shadow-indigo-200"
                >
                  <div className="w-24 h-24 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform">
                    <Camera className="w-12 h-12" />
                  </div>
                  <h4 className="text-2xl font-black text-white mb-2 uppercase italic tracking-wider"> CHỤP ẢNH BÀI LÀM</h4>
                  <p className="text-indigo-100 max-w-xs mx-auto text-sm font-medium opacity-80">Hệ thống AI Flash sẽ tự động nhận diện và trả kết quả sau 3-5 giây.</p>
                </motion.div>
              )}

              {image && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {/* Photo Preview / Result List */}
                  <div className="xl:col-span-2 space-y-6">
                    {loading ? (
                      <div className="bg-white rounded-[2rem] h-[400px] flex flex-col items-center justify-center shadow-lg border border-slate-200">
                        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
                        <h4 className="text-lg font-bold text-slate-800 uppercase italic animate-pulse">Đang chấm điểm tự động...</h4>
                        <p className="text-slate-500 text-sm italic">AI đang quét các ô đánh dấu</p>
                      </div>
                    ) : error ? (
                      <div className="bg-red-50 border border-red-200 rounded-[2rem] p-12 flex flex-col items-center text-center">
                        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
                        <h4 className="text-xl font-bold text-red-800 mb-2">Đã xảy ra lỗi</h4>
                        <p className="text-red-600 mb-6">{error}</p>
                        <button onClick={() => fileInputRef.current?.click()} className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold shadow-lg">Thử chụp lại</button>
                      </div>
                    ) : result ? (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden"
                      >
                        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
                          <h3 className="font-bold text-slate-800 flex items-center gap-2 italic uppercase tracking-tighter">
                            <LayoutDashboard className="w-5 h-5 text-indigo-600 not-italic" />
                            Kết quả trích xuất AI
                          </h3>
                          <div className="flex gap-2">
                             <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-black rounded-lg">MÃ ĐỀ: {result.testCode}</span>
                             <span className="px-3 py-1 bg-slate-100 text-slate-600 text-[10px] font-black rounded-lg">ACCURACY: HIGH</span>
                          </div>
                        </div>
                        <div className="p-4 overflow-y-auto max-h-[600px]">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {result.results.map((r, i) => (
                              <div 
                                key={r.questionNumber}
                                className={`p-4 rounded-2xl border flex flex-col gap-1 ${r.isCorrect ? 'bg-green-50/50 border-green-100' : 'bg-red-50/50 border-red-100'}`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Câu {r.questionNumber}</span>
                                  {r.isCorrect ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                </div>
                                <div className="flex items-end justify-between mt-1">
                                  <span className={`text-xl font-bold italic ${r.isCorrect ? 'text-green-700' : 'text-red-700'}`}>{r.studentAnswer || '?'}</span>
                                  {!r.isCorrect && <span className="text-[10px] text-slate-400 font-bold">Key: {r.correctAnswer}</span>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </div>

                  {/* Result Panel */}
                  <div className="space-y-6">
                    <motion.div 
                      initial={{ scale: 0.95 }}
                      animate={{ scale: 1 }}
                      className="bg-white rounded-[2rem] p-8 text-center border border-slate-200 shadow-xl"
                    >
                      <h4 className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-4">Tổng điểm bài làm</h4>
                      <div className="text-8xl font-black text-indigo-600 italic tracking-tighter leading-none mb-4">
                        {loading ? '...' : (result ? result.totalScore.toFixed(2) : '0.0')}
                      </div>
                      <div className="flex justify-center gap-3 mb-8">
                         <div className="px-4 py-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                            <span className="text-[10px] font-black text-slate-400 uppercase block">Đúng</span>
                            <span className="font-bold text-slate-800 italic">{result?.correctCount || 0}/16</span>
                         </div>
                         <div className={`px-4 py-1.5 border rounded-xl ${result && result.totalScore >= 3.5 ? 'bg-green-50 border-green-100 text-green-700' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                            <span className="text-[10px] font-black uppercase block">Xếp loại</span>
                            <span className="font-bold italic uppercase">{result && result.totalScore >= 3.5 ? 'GIỎI' : (result ? 'TRUNG BÌNH' : '-')}</span>
                         </div>
                      </div>

                      <div className="space-y-3 mb-8">
                        <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                           <div className="flex items-center gap-3">
                             <FileText className="w-4 h-4 text-indigo-600" />
                             <span className="text-xs font-bold text-indigo-900 uppercase italic">Tổng số câu</span>
                           </div>
                           <span className="text-sm font-black text-indigo-900">16 Câu</span>
                        </div>
                      </div>

                      <button 
                        onClick={reset}
                        disabled={!result}
                        className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 disabled:bg-slate-200 transition-all shadow-xl active:scale-95"
                      >
                        TIẾP TỤC CHẤM MỚI
                      </button>
                    </motion.div>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
