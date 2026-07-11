import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPoll } from '../firebase';
import { ArrowRight, PlusCircle, CheckCircle, Vote } from 'lucide-react';

export default function Home() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setError('');
    setLoading(true);
    try {
      const poll = await getPoll(code.trim());
      if (poll) {
        if (poll._status === 'archived') {
          setError('Diese Abstimmung wurde archiviert.');
        } else {
          navigate(`/vote/${code.trim()}`);
        }
      } else {
        setError('Ungültiger Abstimmungs-Code. Bitte überprüfe die Eingabe.');
      }
    } catch (err) {
      setError('Fehler beim Laden der Abstimmung. Bitte erneut versuchen.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClick = () => {
    navigate('/dot-votes'); // Navigating to react-admin's resource list path which forces auth
  };

  return (
    <div id="home_container" className="min-h-screen bg-[#f8f9fa] flex flex-col font-sans text-slate-900">
      {/* Header Navigation */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full"></div>
          </div>
          <h1 className="text-xl font-bold tracking-tight">DotVote</h1>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col lg:flex-row items-stretch justify-center max-w-7xl mx-auto w-full p-6 lg:p-12 gap-8">
        
        {/* Left Side: Join Vote */}
        <div id="join_section" className="flex-1 bg-white rounded-2xl border border-slate-200 p-8 lg:p-12 flex flex-col justify-between shadow-sm">
          <div>
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-6">
              <Vote size={24} />
            </div>
            <h2 className="text-2xl lg:text-3xl font-extrabold text-slate-900 mb-4">An einer Abstimmung teilnehmen</h2>
            <p className="text-slate-500 mb-8 leading-relaxed">
              Gib den sechsstelligen Abstimmungs-Code ein, den du vom Veranstalter erhalten hast, um direkt an der Abstimmung teilzunehmen.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label htmlFor="vote-code" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Abstimmungs-Code</label>
              <input
                id="vote-code"
                type="text"
                placeholder="z.B. 123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                maxLength={10}
                className="w-full px-4 py-4 border-2 border-slate-200 rounded-xl font-mono text-2xl tracking-widest text-center focus:border-indigo-600 focus:outline-none transition-all"
                disabled={loading}
              />
            </div>
            
            {error && (
              <p className="text-red-600 text-sm font-medium bg-red-50 p-3 rounded-lg border border-red-100">{error}</p>
            )}

            <button
              id="submit-code-btn"
              type="submit"
              disabled={loading || !code.trim()}
              className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
            >
              {loading ? 'Laden...' : 'Teilnehmen'}
              <ArrowRight size={20} />
            </button>
          </form>
        </div>

        {/* Right Side: Create Vote */}
        <div id="create_section" className="flex-1 bg-gradient-to-br from-indigo-900 to-indigo-950 text-white rounded-2xl p-8 lg:p-12 flex flex-col justify-between shadow-xl relative overflow-hidden">
          {/* Subtle design element */}
          <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-indigo-800 rounded-full opacity-10"></div>
          
          <div>
            <div className="w-12 h-12 bg-indigo-850 text-indigo-400 rounded-xl flex items-center justify-center mb-6 border border-indigo-850">
              <PlusCircle size={24} />
            </div>
            <h2 className="text-2xl lg:text-3xl font-extrabold mb-4">Eine Abstimmung erstellen</h2>
            <p className="text-indigo-200 mb-8 leading-relaxed">
              Erstelle in wenigen Sekunden eine eigene interaktive Dot-Voting Kampagne. Lass dein Team Ideen sammeln, gewichten und in Echtzeit die beliebtesten Optionen küren.
            </p>

            <ul className="space-y-3 mb-8 text-indigo-100 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="text-indigo-400 shrink-0" />
                <span>Interaktive Punktevergabe in Echtzeit</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="text-indigo-400 shrink-0" />
                <span>Einfache Erstellung per Drag & Drop</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="text-indigo-400 shrink-0" />
                <span>Präsentations-Modus mit QR-Code</span>
              </li>
            </ul>
          </div>

          <button
            id="start-create-btn"
            onClick={handleCreateClick}
            className="w-full py-4 bg-white text-indigo-950 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-50 transition-all shadow-lg"
          >
            Los geht's ...
            <ArrowRight size={20} />
          </button>
        </div>

      </main>
    </div>
  );
}
