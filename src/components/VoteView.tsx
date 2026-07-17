import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  getPoll, 
  signInAnonymously, 
  submitVotes, 
  subscribeToAuth, 
  Poll, 
  isMockMode 
} from '../firebase';
import { CheckCircle, AlertCircle, RefreshCw, Vote, HelpCircle, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

export default function VoteView() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  
  const [poll, setPoll] = useState<Poll | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Voting state
  const [assignedDots, setAssignedDots] = useState<Record<string, number>>({});
  const [clickHistory, setClickHistory] = useState<string[]>([]);
  const [votedSuccessfully, setVotedSuccessfully] = useState(false);

  // 1. Authenticate voter anonymously and load Poll
  useEffect(() => {
    if (!code) return;

    const initializeVoterAndPoll = async () => {
      try {
        // Authenticate anonymously
        const user = await signInAnonymously();
        setUserId(user.uid);

        // Fetch Poll data
        const data = await getPoll(code);
        if (data) {
          if (data._status === 'archived') {
            setError('Diese Abstimmung wurde archiviert.');
            setLoading(false);
            return;
          }
          setPoll(data);

          // Check if this voter already voted successfully in the past
          const localSuccessKey = `vote_success_${code}_${user.uid}`;
          const localVotesKey = `vote_data_${code}_${user.uid}`;
          
          if (localStorage.getItem(localSuccessKey) === 'true') {
            setVotedSuccessfully(true);
            const savedVotes = localStorage.getItem(localVotesKey);
            if (savedVotes) {
              setAssignedDots(JSON.parse(savedVotes));
            }
          } else {
            // Restore any draft vote allocation from localStorage if page reloaded
            const localDraftKey = `vote_draft_${code}_${user.uid}`;
            const localHistoryKey = `vote_history_${code}_${user.uid}`;
            const savedDraft = localStorage.getItem(localDraftKey);
            const savedHistory = localStorage.getItem(localHistoryKey);
            
            if (savedDraft) {
              setAssignedDots(JSON.parse(savedDraft));
            }
            if (savedHistory) {
              setClickHistory(JSON.parse(savedHistory));
            }
          }
        } else {
          setError('Diese Abstimmung existiert nicht.');
        }
      } catch (err) {
        console.error(err);
        setError('Verbindung zu den Abstimmungs-Servern fehlgeschlagen.');
      } finally {
        setLoading(false);
      }
    };

    initializeVoterAndPoll();
  }, [code]);

  // Save drafts to localStorage on state changes
  useEffect(() => {
    if (!poll || !userId || votedSuccessfully) return;

    localStorage.setItem(`vote_draft_${code}_${userId}`, JSON.stringify(assignedDots));
    localStorage.setItem(`vote_history_${code}_${userId}`, JSON.stringify(clickHistory));
  }, [assignedDots, clickHistory, poll, userId, votedSuccessfully, code]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center font-sans">
        <p className="text-lg font-semibold text-slate-500 animate-pulse">Abstimmungskampagne wird geladen...</p>
      </div>
    );
  }

  if (error || !poll || !code) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center font-sans px-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md shadow-sm">
          <p className="text-red-600 font-bold text-lg mb-4">{error || 'Fehler beim Laden.'}</p>
          <button 
            onClick={() => navigate('/')} 
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all cursor-pointer"
          >
            Zurück zur Startseite
          </button>
        </div>
      </div>
    );
  }

  // Calculate total spent dots
  const totalDotsSpent = Object.values(assignedDots).reduce((sum, val) => sum + val, 0);
  const remainingDots = poll.dotsPerVoter - totalDotsSpent;

  // Handle clicking on an option card
  const handleAddDot = (optionTitle: string) => {
    if (poll._status !== 'active') return; // Can only vote if active
    if (votedSuccessfully) return; // Can't change submitted votes
    if (remainingDots <= 0) return; // No dots left

    setAssignedDots(prev => ({
      ...prev,
      [optionTitle]: (prev[optionTitle] || 0) + 1
    }));
    setClickHistory(prev => [...prev, optionTitle]);
  };

  // Undo / Take back the last dot clicked
  const handleTakeBackDot = () => {
    if (clickHistory.length === 0) return;
    if (votedSuccessfully) return;

    const newHistory = [...clickHistory];
    const lastClickedOption = newHistory.pop()!;
    setClickHistory(newHistory);

    setAssignedDots(prev => {
      const updated = { ...prev };
      if (updated[lastClickedOption] > 1) {
        updated[lastClickedOption]--;
      } else {
        delete updated[lastClickedOption];
      }
      return updated;
    });
  };

  // Finalize voting (Fertig)
  const handleFinalize = async () => {
    if (totalDotsSpent === 0) {
      alert('Bitte verteile mindestens einen Dot, bevor du abstimmst!');
      return;
    }
    if (!userId) return;

    setSubmitting(true);
    try {
      // Submits dot values to subcollection /dot-votes/<code>/dots/<userId>
      await submitVotes(
        code, 
        userId, 
        assignedDots, 
        navigator.userAgent
      );

      // Save success state locally to prevent re-voting
      localStorage.setItem(`vote_success_${code}_${userId}`, 'true');
      localStorage.setItem(`vote_data_${code}_${userId}`, JSON.stringify(assignedDots));
      
      // Clean drafts
      localStorage.removeItem(`vote_draft_${code}_${userId}`);
      localStorage.removeItem(`vote_history_${code}_${userId}`);
      
      setVotedSuccessfully(true);
    } catch (err) {
      alert('Stimmenabgabe fehlgeschlagen. Bitte versuche es erneut.');
    } finally {
      setSubmitting(false);
    }
  };

  // Success screen rendered when user voted
  if (votedSuccessfully) {
    return (
      <div id="vote-success-screen" className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center font-sans px-4">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white p-8 lg:p-12 rounded-3xl border border-slate-200 text-center max-w-xl shadow-xl flex flex-col items-center"
        >
          <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mb-6 border border-green-100">
            <CheckCircle size={32} />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-2">Vielen Dank!</h2>
          <p className="text-lg text-slate-500 mb-8 font-medium">Deine Dots wurden erfolgreich übertragen.</p>

          <div className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-6 text-left mb-8">
            <h3 className="text-sm text-slate-400 font-bold uppercase tracking-wider mb-4">Deine Stimmenabgabe:</h3>
            <div className="space-y-3">
              {poll.options.map((opt, idx) => {
                const count = assignedDots[opt.title] || 0;
                if (count === 0) return null;
                return (
                  <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100">
                    <span className="font-bold text-slate-800">{opt.title}</span>
                    <span className="bg-indigo-600 text-white font-black text-sm px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm shadow-indigo-100">
                      {count} {count === 1 ? 'Dot' : 'Dots'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button 
            id="back-home-success-btn"
            onClick={() => navigate('/')} 
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 cursor-pointer"
          >
            Zurück zur Startseite
          </button>
        </motion.div>
      </div>
    );
  }

  // Active voting state screen
  const isAllDotsSpent = remainingDots === 0;

  return (
    <div id="vote_view_container" className="min-h-screen bg-[#f8f9fa] flex flex-col font-sans text-slate-900 overflow-x-hidden">
      
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full"></div>
          </div>
          <h1 className="text-xl font-bold tracking-tight">dot-votes <span className="text-slate-400 font-medium">| Abstimmung</span></h1>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          {poll._status === 'active' ? (
            <span id="vote-badge-active" className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold uppercase tracking-wide">
              Aktiv
            </span>
          ) : (
            <span id="vote-badge-closed" className="px-3 py-1 bg-slate-100 text-slate-500 border border-slate-200 rounded-full text-xs font-bold uppercase tracking-wide">
              Geschlossen
            </span>
          )}
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">Code: #{code}</span>
        </div>
      </header>

      {/* Title & Instructions */}
      <main className="flex-1 p-6 lg:p-10 max-w-5xl mx-auto w-full flex flex-col pb-36">
        <div className="mb-8">
          <h2 id="vote-poll-title" className="text-2xl lg:text-3.5xl font-extrabold text-slate-900 mb-3 tracking-tight">
            {poll.title}
          </h2>
          <p id="instruction-text" className="text-slate-600 italic text-base lg:text-lg leading-relaxed bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            {isAllDotsSpent ? (
              <span>Du hast alle Dots vergeben, klicke unten auf den Button <span className="text-indigo-600 font-bold">(Fertig)</span> um deine Dots abzugeben.</span>
            ) : (
              <span>
                Du hast noch <span className="text-indigo-600 font-black not-italic bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{remainingDots}</span> Dots. Klicke auf eine Karte, um dieser einen Dot zu geben. Klicke die Karte mehrmals an, um ihr mehrere Dots zu geben. Wenn Du Dich vertan hast, klicke einfach unten auf den Button (Dot zurücknehmen).
              </span>
            )}
          </p>
        </div>

        {/* Voting Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {poll.options.map((opt, idx) => {
            const score = assignedDots[opt.title] || 0;
            const hasDots = score > 0;

            return (
              <div
                key={idx}
                id={`vote-option-card-${idx}`}
                onClick={() => handleAddDot(opt.title)}
                className={`bg-white rounded-2xl p-6 relative flex flex-col justify-between transition-all select-none cursor-pointer group ${
                  hasDots 
                    ? 'border-2 border-indigo-600 shadow-md scale-[1.02]' 
                    : 'border border-slate-200 shadow-sm hover:border-indigo-300 hover:scale-[1.01]'
                } ${poll._status !== 'active' ? 'opacity-70 pointer-events-none' : ''}`}
              >
                {/* Score badge at top-right */}
                <div 
                  id={`vote-option-badge-${idx}`}
                  className={`absolute -top-3 -right-3 w-10 h-10 rounded-full flex items-center justify-center font-extrabold border-4 border-white transition-all ${
                    hasDots 
                      ? 'bg-indigo-600 text-white shadow-md scale-110' 
                      : 'bg-slate-50 text-slate-300 group-hover:bg-indigo-50 group-hover:text-indigo-400'
                  }`}
                >
                  {score}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-2 group-hover:text-indigo-900 transition-colors break-words pr-6">
                    {opt.title}
                  </h3>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6 break-words">
                    {opt.description || 'Keine Beschreibung vorhanden.'}
                  </p>
                </div>

                {/* Bottom colored dots indicator */}
                <div className="flex gap-1.5 min-h-[16px]">
                  {Array.from({ length: score }).map((_, dotIdx) => (
                    <div 
                      key={dotIdx} 
                      className="w-4 h-4 bg-indigo-600 rounded-full shadow-sm"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 h-24 bg-white border-t border-slate-200 flex items-center justify-between px-8 z-40 shadow-xl">
        <div className="flex gap-4 items-center">
          <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
            <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Vergeben</p>
            <p id="footer-dots-counter" className="text-base font-black text-slate-800">
              {totalDotsSpent} / {poll.dotsPerVoter} Dots
            </p>
          </div>
          <div className="w-[1px] bg-slate-200 h-10 rounded-full hidden sm:block"></div>
          <p className="text-xs text-slate-400 max-w-[200px] hidden sm:block">
            Deine Auswahl wird lokal zwischengespeichert.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            id="take-back-dot-btn"
            onClick={handleTakeBackDot}
            disabled={clickHistory.length === 0 || votedSuccessfully}
            className="px-5 py-3 border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Dot zurücknehmen
          </button>
          <button
            id="finalize-vote-btn"
            onClick={handleFinalize}
            disabled={totalDotsSpent === 0 || submitting}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
          >
            {submitting ? 'Wird gespeichert...' : 'Abstimmung abschließen (Fertig)'}
          </button>
        </div>
      </footer>
    </div>
  );
}
