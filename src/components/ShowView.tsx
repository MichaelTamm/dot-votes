import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPoll, subscribeToVotes, updatePollStatus, Poll, isMockMode } from '../firebase';
import { QrCode, Users, Trophy, Play, CheckCircle, RefreshCw, LogOut, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

export default function ShowView() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [votes, setVotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) return;

    const loadPoll = async () => {
      try {
        const data = await getPoll(code);
        if (data) {
          setPoll(data);
        } else {
          setError('Diese Abstimmung existiert nicht.');
        }
      } catch (err) {
        setError('Fehler beim Laden der Abstimmung.');
      } finally {
        setLoading(false);
      }
    };

    loadPoll();

    // Subscribe to live vote updates!
    const unsubscribe = subscribeToVotes(code, (updatedVotes) => {
      setVotes(updatedVotes);
    });

    return () => unsubscribe();
  }, [code]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-sans">
        <p className="text-lg font-semibold text-slate-500 animate-pulse">Abstimmung wird geladen...</p>
      </div>
    );
  }

  if (error || !poll || !code) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center font-sans px-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md shadow-sm">
          <p className="text-red-600 font-bold text-lg mb-4">{error || 'Fehler beim Laden.'}</p>
          <button 
            onClick={() => navigate('/dot-votes')} 
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Zurück zum Dashboard
          </button>
        </div>
      </div>
    );
  }

  const voteUrl = `${window.location.origin}/abstimmung/${code}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(voteUrl)}`;

  // Calculate results mapping option index/title to dots count
  const results: Record<string, number> = {};
  poll.options.forEach(opt => {
    results[opt.title] = 0;
  });

  votes.forEach((voteDoc) => {
    const userVotes = voteDoc.votes || {};
    Object.entries(userVotes).forEach(([optionTitle, dots]) => {
      if (typeof dots === 'number') {
        results[optionTitle] = (results[optionTitle] || 0) + dots;
      }
    });
  });

  const participantCount = votes.length;
  const totalDotsAllocated = Object.values(results).reduce((sum, d) => sum + d, 0);
  
  // Calculate max possible dots if we expect e.g. participantCount * dotsPerVoter
  const maxPossibleDots = participantCount * poll.dotsPerVoter;
  const votingProgressPercent = maxPossibleDots > 0 ? Math.round((totalDotsAllocated / maxPossibleDots) * 100) : 0;

  // Option ranking helper for a "winner highlight" effect
  const maxVotesReceived = Math.max(...Object.values(results), 0);

  const handleToggleStatus = async () => {
    const nextStatus = poll._status === 'active' ? 'closed' : 'active';
    try {
      await updatePollStatus(code, nextStatus);
      setPoll(prev => prev ? { ...prev, _status: nextStatus } : null);
    } catch (err) {
      alert('Fehler beim Ändern des Status.');
    }
  };

  return (
    <div id="show_view_container" className="min-h-screen bg-[#f8f9fa] flex flex-col font-sans text-slate-900 overflow-x-hidden">
      
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-3">
          <button 
            id="back-to-dashboard-header"
            onClick={() => navigate('/dot-votes')}
            className="text-slate-400 hover:text-slate-600 transition-colors mr-2 cursor-pointer"
            title="Zurück zum Dashboard"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full"></div>
          </div>
          <h1 className="text-xl font-bold tracking-tight">dot-votes <span className="text-slate-400 font-medium">| Präsentation</span></h1>
        </div>
        <div className="flex items-center gap-4">
          <button
            id="toggle-poll-status-btn"
            onClick={handleToggleStatus}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              poll._status === 'active'
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 border border-amber-200'
                : 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-200'
            }`}
          >
            {poll._status === 'active' ? (
              <>
                <CheckCircle size={16} />
                Abstimmung beenden
              </>
            ) : (
              <>
                <Play size={16} />
                Wieder eröffnen
              </>
            )}
          </button>
        </div>
      </header>

      {/* Grid Content Layout */}
      <div className="flex-1 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8 pb-32">
        
        {/* Left Side: QR Code & Code Badge (1/3 width) */}
        <div id="show-sidebar" className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center shadow-sm h-fit gap-6 lg:sticky lg:top-6">
          <div className="w-full">
            <span className="text-xs text-slate-400 uppercase font-extrabold tracking-widest">Scannen zum Abstimmen</span>
            <div className="mt-4 p-4 border-2 border-slate-100 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto w-fit">
              <img 
                id="qr-code-img"
                src={qrCodeUrl} 
                alt="QR Code zum Abstimmen" 
                referrerPolicy="no-referrer"
                className="w-48 h-48 lg:w-56 lg:h-56 object-contain"
              />
            </div>
            <p className="text-xs text-slate-400 mt-3 break-all font-mono select-all bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
              {voteUrl}
            </p>
          </div>

          <div className="w-full border-t border-slate-100 pt-6">
            <span className="text-xs text-slate-400 uppercase font-extrabold tracking-widest">Abstimmungs-Code</span>
            <p id="present-voting-code" className="text-5xl font-black font-mono tracking-wider text-indigo-600 mt-2 select-all bg-indigo-50 py-3 rounded-2xl border-2 border-indigo-100">
              {code}
            </p>
          </div>
        </div>

        {/* Right Side: Title, Status, Options Cards (2/3 width) */}
        <div id="show-main-content" className="lg:col-span-2 flex flex-col gap-6">
          {/* Header Banner */}
          <div className="flex justify-between items-start gap-4">
            <div>
              <h2 id="present-poll-title" className="text-3xl lg:text-4xl font-black tracking-tight text-slate-900 mb-2 leading-tight">
                {poll.title}
              </h2>
              <p className="text-slate-500 font-medium">
                Satzung: <span className="font-bold text-slate-700">{poll.dotsPerVoter} Dots</span> pro Teilnehmer
              </p>
            </div>
            <div className="shrink-0">
              {poll._status === 'active' ? (
                <span id="badge-status-active" className="px-4 py-2 bg-green-100 text-green-700 border border-green-200 rounded-full text-xs font-black uppercase tracking-wider">
                  Aktiv
                </span>
              ) : (
                <span id="badge-status-closed" className="px-4 py-2 bg-slate-100 text-slate-500 border border-slate-200 rounded-full text-xs font-black uppercase tracking-wider">
                  Beendet
                </span>
              )}
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
            {poll.options.map((opt, idx) => {
              const score = results[opt.title] || 0;
              const isWinner = maxVotesReceived > 0 && score === maxVotesReceived;
              
              return (
                <motion.div
                  key={idx}
                  id={`present-option-card-${idx}`}
                  layout
                  className={`p-6 rounded-2xl border-2 flex flex-col justify-between transition-all relative ${
                    isWinner && poll._status === 'closed'
                      ? 'bg-amber-50/50 border-amber-400 shadow-lg shadow-amber-50'
                      : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  {/* Floating Score Badge */}
                  <div 
                    id={`present-option-badge-${idx}`}
                    className={`absolute -top-3 -right-3 w-10 h-10 rounded-full flex items-center justify-center font-black shadow-md border-4 border-white text-base ${
                      isWinner && poll._status === 'closed'
                        ? 'bg-amber-500 text-white animate-bounce'
                        : score > 0
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {score}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2 pr-6">
                      {isWinner && poll._status === 'closed' && (
                        <Trophy size={18} className="text-amber-500 shrink-0" />
                      )}
                      <h3 className="text-lg font-extrabold text-slate-900 leading-snug break-words">
                        {opt.title}
                      </h3>
                    </div>
                    <p className="text-slate-500 text-sm leading-relaxed mb-6 break-words">
                      {opt.description || 'Keine Beschreibung vorhanden.'}
                    </p>
                  </div>

                  {/* Render Visual Dot Icons */}
                  <div className="flex flex-wrap gap-1.5 min-h-[24px] border-t border-slate-50 pt-4">
                    {Array.from({ length: score }).map((_, dotIdx) => (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        key={dotIdx}
                        className={`w-4 h-4 rounded-full shadow-sm ${
                          isWinner && poll._status === 'closed'
                            ? 'bg-amber-400'
                            : 'bg-indigo-500'
                        }`}
                      />
                    ))}
                    {score === 0 && (
                      <span className="text-xs text-slate-300 italic">Noch keine Dots</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Live Stats Bar (Geometric Balance footer style) */}
      <footer className="fixed bottom-0 left-0 right-0 h-24 bg-white border-t border-slate-200 flex items-center justify-between px-8 z-40 shadow-xl">
        <div className="flex gap-6 items-center">
          <div className="bg-slate-50 px-5 py-2.5 rounded-xl border border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
              <Users size={20} />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase font-black tracking-wider">Teilnehmer</p>
              <p id="present-participants" className="text-lg font-extrabold text-slate-900">{participantCount}</p>
            </div>
          </div>
          <div className="w-[1px] bg-slate-200 h-12 rounded-full hidden md:block"></div>
          <div className="hidden md:block">
            <p className="text-xs text-slate-400 uppercase font-black tracking-wider">Vergebene Punkte</p>
            <p id="present-total-dots" className="text-lg font-extrabold text-slate-900">{totalDotsAllocated} Dots</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="flex-1 max-w-md mx-8 hidden lg:flex flex-col gap-1.5">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            <span>Abstimmungsfortschritt</span>
            <span id="present-progress-percent">{votingProgressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${votingProgressPercent}%` }}
              className="bg-indigo-600 h-full rounded-full"
            />
          </div>
        </div>

        <div>
          <button 
            id="back-to-dashboard-footer"
            onClick={() => navigate('/dot-votes')} 
            className="px-6 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold transition-all text-sm flex items-center gap-2 cursor-pointer"
          >
            <LogOut size={16} />
            Präsentation beenden
          </button>
        </div>
      </footer>
    </div>
  );
}
