
import React, { useState } from 'react';
import { TranscriptionRecord, InterviewResearchData } from '../types';
import { jsPDF } from 'jspdf';
import { generateInterviewResearchFormat } from '../services/geminiService';

interface TranscriptionResultProps {
  record: TranscriptionRecord;
  onTranslate?: (recordId: string) => Promise<void>;
  onDelete?: (recordId: string) => void;
  onRemoveAudio?: (recordId: string) => void;
  onUpdateRecord?: (id: string, updates: Partial<TranscriptionRecord>) => void;
}

const TranscriptionResult: React.FC<TranscriptionResultProps> = ({ 
  record, 
  onTranslate, 
  onDelete, 
  onRemoveAudio,
  onUpdateRecord
}) => {
  const [copied, setCopied] = useState<'original' | 'translated' | 'research' | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [view, setView] = useState<'standard' | 'research'>('standard');

  const copyToClipboard = (text: string, type: 'original' | 'translated' | 'research') => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleTranslate = async () => {
    if (!onTranslate) return;
    setIsTranslating(true);
    try {
      await onTranslate(record.id);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleAnalyzeResearch = async () => {
    if (record.researchData) {
      setView('research');
      return;
    }
    setIsAnalyzing(true);
    try {
      const researchData = await generateInterviewResearchFormat(record.translatedText || record.originalText, record.language);
      if (onUpdateRecord) {
        onUpdateRecord(record.id, { researchData });
      }
      setView('research');
    } catch (err) {
      console.error(err);
      alert("Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const renderFormattedText = (text: string) => {
    if (!text) return null;
    return text.split('\n').filter(line => line.trim() !== '').map((line, index) => {
      const speakerMatch = line.match(/^(Speaker \d+:|Interviewer \(I\):|Respondent \(R\):)(.*)$/i);
      if (speakerMatch) {
        return (
          <div key={index} className="mb-8 last:mb-0 group/line">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block mb-2 group-hover/line:text-slate-900 transition-colors">
              {speakerMatch[1]}
            </span>
            <p className="text-justify leading-relaxed text-slate-700 whitespace-pre-wrap">
              {speakerMatch[2].trim()}
            </p>
          </div>
        );
      }
      return (
        <p key={index} className="mb-6 last:mb-0 text-justify leading-relaxed text-slate-700 whitespace-pre-wrap">
          {line}
        </p>
      );
    });
  };

  const downloadPDF = async () => {
    setIsExporting(true);
    try {
      const doc = new jsPDF();
      const margin = 20;
      let y = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const contentWidth = pageWidth - (margin * 2);

      const checkNewPage = (needed: number) => {
        if (y + needed > 280) {
          doc.addPage();
          y = 20;
          return true;
        }
        return false;
      };

      doc.setFontSize(22);
      doc.setTextColor(15, 23, 42);
      doc.text("Anuvaad Transcription", margin, y);
      y += 12;

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Language: ${record.language}`, margin, y);
      y += 6;
      doc.text(`Date: ${new Date(record.timestamp).toLocaleString()}`, margin, y);
      y += 15;

      const addSection = (title: string, content: string | string[]) => {
        checkNewPage(15);
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text(title, margin, y);
        y += 8;

        doc.setFontSize(11);
        doc.setTextColor(60);
        
        const contents = Array.isArray(content) ? content : [content];
        contents.forEach((text) => {
          if (!text) return;
          const paragraphs = text.split('\n').filter(p => p.trim() !== '');
          paragraphs.forEach((para) => {
            const lines = doc.splitTextToSize(para, contentWidth);
            checkNewPage(lines.length * 6);
            doc.text(lines, margin, y);
            y += (lines.length * 6) + 4;
          });
        });
        y += 6;
      };

      if (view === 'standard') {
        addSection("Original Transcription", record.originalText);
        if (record.translatedText) {
          addSection("English Translation", record.translatedText);
        }
      } else if (record.researchData) {
        const d = record.researchData;
        doc.setFontSize(16);
        doc.text("Interview Research Analysis", margin, y);
        y += 10;
        
        // Fix: Use a dedicated object name and type assertion to avoid property errors and shadowing
        const detailsObj = (d.details || {}) as any;
        const detailsList = [
          `Interview ID: ${detailsObj.interviewId || 'N/A'}`,
          `Date: ${detailsObj.date || 'N/A'}`,
          `Interviewer: ${detailsObj.interviewer || 'N/A'}`,
          `Interviewee: ${detailsObj.interviewee || 'N/A'}`,
          `Organization: ${detailsObj.organization || 'N/A'}`,
          `Sector: ${detailsObj.sector || 'N/A'}`,
          `Languages: ${detailsObj.languages || 'N/A'}`
        ];
        addSection("Interview Details", detailsList.join('\n'));
        
        if (d.fullFormattedTranscript) {
          addSection("Research Transcript", d.fullFormattedTranscript);
        }

        // Fix: Use type assertion to avoid property access errors on empty object fallback
        const highlightsObj = (d.highlights || {}) as any;
        if (highlightsObj.mainPoints) {
          addSection("Key Highlights", highlightsObj.mainPoints.join('\n'));
        }
        if (highlightsObj.strongQuotes) {
          addSection("Strong Quotes", highlightsObj.strongQuotes.join('\n'));
        }
      }

      doc.save(`Anuvaad_${record.language}_${record.id}.pdf`);
    } catch (err) {
      console.error("PDF Export failed:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const renderResearchView = (data: InterviewResearchData) => {
    // Robust access to data with default values to prevent "Cannot read properties of undefined" errors
    // Fix: Use type assertions on fallback objects to allow property access
    const details = (data?.details || {}) as any;
    const highlights = (data?.highlights || { mainPoints: [], uniqueInsights: [], strongQuotes: [] }) as any;
    const notes = (data?.notes || { tone: '', emotions: '', context: '' }) as any;
    const codingTable = data?.codingTable || [];
    const formattedTranscript = data?.fullFormattedTranscript || '';

    return (
      <div className="flex flex-col gap-10 animate-in fade-in zoom-in-95 duration-500">
        {/* Header Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-50 p-8 rounded-[2rem] border border-slate-100 shadow-inner">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Interview ID</span>
            <span className="text-sm font-bold text-slate-800">{details.interviewId || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Interviewer</span>
            <span className="text-sm font-bold text-slate-800">{details.interviewer || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Interviewee</span>
            <span className="text-sm font-bold text-slate-800">{details.interviewee || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Role / Designation</span>
            <span className="text-sm font-bold text-slate-800">{details.role || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Sector</span>
            <span className="text-sm font-bold text-slate-800">{details.sector || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Languages</span>
            <span className="text-sm font-bold text-slate-800">{details.languages || 'N/A'}</span>
          </div>
        </div>

        {/* Formatted Transcript */}
        <div className="flex flex-col gap-4">
          <h4 className="font-bold text-slate-800 border-l-4 border-slate-900 pl-4">Transcript</h4>
          <div className="text-slate-600 bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm min-h-[200px]">
            {renderFormattedText(formattedTranscript) || <p className="text-slate-400 italic">Formatting transcript...</p>}
          </div>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="flex flex-col gap-4">
            <h4 className="font-bold text-slate-800 border-l-4 border-blue-500 pl-4">Key Highlights</h4>
            <ul className="list-disc list-inside space-y-2 text-sm text-slate-600">
              {(highlights.mainPoints || []).map((pt: string, i: number) => <li key={i}>{pt}</li>)}
              {(highlights.mainPoints || []).length === 0 && <p className="text-slate-400 italic">No highlights identified.</p>}
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <h4 className="font-bold text-slate-800 border-l-4 border-orange-500 pl-4">Strong Quotes</h4>
            <div className="space-y-4">
              {(highlights.strongQuotes || []).map((q: string, i: number) => (
                <p key={i} className="text-sm italic text-slate-700 bg-orange-50/50 p-4 rounded-2xl border-l-2 border-orange-200">
                  "{q}"
                </p>
              ))}
              {(highlights.strongQuotes || []).length === 0 && <p className="text-slate-400 italic">No quotes identified.</p>}
            </div>
          </div>
        </div>

        {/* Observation Notes */}
        <div className="bg-slate-900 text-slate-300 p-8 rounded-[2rem] shadow-xl">
           <h4 className="text-white font-bold mb-4 uppercase text-xs tracking-widest">Analytic Observations</h4>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
             <div>
               <p className="text-slate-500 font-bold uppercase text-[9px] mb-1">Tone</p>
               <p>{notes.tone || 'N/A'}</p>
             </div>
             <div>
               <p className="text-slate-500 font-bold uppercase text-[9px] mb-1">Emotions</p>
               <p>{notes.emotions || 'N/A'}</p>
             </div>
             <div>
               <p className="text-slate-500 font-bold uppercase text-[9px] mb-1">Context</p>
               <p>{notes.context || 'N/A'}</p>
             </div>
           </div>
        </div>

        {/* Coding Table */}
        <div className="flex flex-col gap-4">
          <h4 className="font-bold text-slate-800">Qualitative Coding Matrix</h4>
          <div className="overflow-x-auto rounded-3xl border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400">#</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400">Spk</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400">Transcript</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400">Code</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400">Theme</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-600">
                {(codingTable || []).map((row: any, i: number) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs">{row.lineNo}</td>
                    <td className="px-6 py-4 font-bold text-slate-900">{row.speaker}</td>
                    <td className="px-6 py-4 max-w-xs truncate">{row.transcript}</td>
                    <td className="px-6 py-4"><span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-lg text-xs font-bold">{row.initialCode}</span></td>
                    <td className="px-6 py-4"><span className="bg-green-100 text-green-700 px-2 py-1 rounded-lg text-xs font-bold">{row.theme}</span></td>
                  </tr>
                ))}
                {(codingTable || []).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 italic">No coding data available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="glass rounded-[2.5rem] p-10 shadow-2xl hover:shadow-slate-300/50 hover:-translate-y-1 transition-all duration-500 border border-white/40 group/card">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-8 mb-8">
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 text-white px-5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-slate-900/20">
            {record.language}
          </div>
          <span className="text-slate-400 text-sm font-bold bg-slate-50 px-3 py-1 rounded-lg">
            {new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button 
              onClick={() => setView('standard')}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${view === 'standard' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
            >
              Standard
            </button>
            <button 
              onClick={handleAnalyzeResearch}
              disabled={isAnalyzing}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 ${view === 'research' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
            >
              {isAnalyzing && <div className="w-2 h-2 border border-slate-900 border-t-transparent rounded-full animate-spin"></div>}
              Research
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {record.audioBlobUrl && (
            <div className="flex items-center gap-2 p-1.5 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner group/audio">
              <audio controls src={record.audioBlobUrl} className="h-8 w-40 md:w-48 filter saturate-0 hover:saturate-100 transition-all opacity-70 hover:opacity-100" />
              {onRemoveAudio && (
                <button 
                  onClick={() => onRemoveAudio(record.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  title="Remove Audio"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={downloadPDF}
              disabled={isExporting}
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 rounded-2xl text-xs font-bold transition-all shadow-sm active:scale-95 disabled:opacity-50"
              title="Export PDF"
            >
              {isExporting ? (
                <div className="w-3 h-3 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
              PDF
            </button>
            {onDelete && (
              <button
                onClick={() => onDelete(record.id)}
                className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-2xl transition-all active:scale-90"
                title="Clear Transcript"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {view === 'standard' ? (
        <div className={`grid grid-cols-1 ${record.translatedText ? 'lg:grid-cols-2' : 'lg:grid-cols-1'} gap-10`}>
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 flex items-center gap-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                Transcription
              </h3>
              <button 
                onClick={() => copyToClipboard(record.originalText, 'original')}
                className="text-[10px] text-blue-600 font-black uppercase tracking-widest hover:text-blue-700 transition-colors"
              >
                {copied === 'original' ? '✓ Copied' : 'Copy'}
              </button>
            </div>
            <div className="relative">
              <div className="text-slate-600 bg-slate-50/80 p-8 rounded-[2rem] min-h-[160px] font-medium shadow-inner border border-slate-200/50 group-hover/card:bg-white transition-colors duration-500">
                {renderFormattedText(record.originalText)}
              </div>
              {!record.translatedText && onTranslate && (
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity bg-slate-50/40 backdrop-blur-[2px] rounded-[2rem]">
                  <button
                    onClick={handleTranslate}
                    disabled={isTranslating}
                    className="bg-slate-900 hover:bg-black text-white px-8 py-3.5 rounded-2xl font-bold shadow-xl flex items-center gap-3 transition-all active:scale-95 disabled:opacity-50 hover:scale-105"
                  >
                    {isTranslating ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                      </svg>
                    )}
                    Translate English
                  </button>
                </div>
              )}
            </div>
          </div>

          {record.translatedText && (
            <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-right-8 duration-700">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800 flex items-center gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  English Rendering
                </h3>
                <button 
                  onClick={() => copyToClipboard(record.translatedText!, 'translated')}
                  className="text-[10px] text-orange-600 font-black uppercase tracking-widest hover:text-orange-700 transition-colors"
                >
                  {copied === 'translated' ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <div className="text-slate-600 bg-blue-50/20 p-8 rounded-[2rem] italic min-h-[160px] font-medium border border-blue-100/30 shadow-inner group-hover/card:bg-white transition-colors duration-500">
                {renderFormattedText(record.translatedText)}
              </div>
            </div>
          )}
        </div>
      ) : record.researchData ? (
        renderResearchView(record.researchData)
      ) : (
        <div className="flex flex-col items-center justify-center p-20 text-slate-400 gap-4">
           <div className="w-12 h-12 border-4 border-slate-100 border-t-slate-900 rounded-full animate-spin"></div>
           <p className="font-bold text-sm uppercase tracking-widest">Generating Research Framework...</p>
        </div>
      )}
    </div>
  );
};

export default TranscriptionResult;
