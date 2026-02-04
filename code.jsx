import React, { useState, useEffect } from 'react';
import { Star, Rocket, Timer, Trophy, RefreshCcw, Play, Zap, MessageSquare } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState('menu'); // menu, playing, gameover
  const [selectedSifir, setSelectedSifir] = useState(null);
  const [question, setQuestion] = useState({ a: 1, b: 1, answer: 1, options: [] });
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState(null); // 'correct', 'wrong', null
  const [highScore, setHighScore] = useState(0);
  
  // AI States
  const [aiThinking, setAiThinking] = useState(false);
  const [aiHint, setAiHint] = useState("");
  const [aiEndMessage, setAiEndMessage] = useState("");

  const apiKey = ""; // System provides the key at runtime

  // Timer Logic
  useEffect(() => {
    let timer;
    if (gameState === 'playing' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && gameState === 'playing') {
      endGame();
    }
    return () => clearInterval(timer);
  }, [gameState, timeLeft]);

  const callGemini = async (prompt) => {
    setAiThinking(true);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      const data = await response.json();
      setAiThinking(false);
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "Maaf, isyarat terganggu!";
    } catch (error) {
      console.error("AI Error:", error);
      setAiThinking(false);
      return "Sistem komunikasi offline.";
    }
  };

  const getAiHint = async () => {
    if (aiHint) return; // Don't fetch if already have one for this Q
    
    const prompt = `Explain how to solve ${question.a} x ${question.b} for a 9-year-old Malaysian student in Malay. Use a fun, short analogy involving space, aliens, or rockets. Keep it under 25 words. Don't give the answer directly if possible, just the method.`;
    
    const hint = await callGemini(prompt);
    setAiHint(hint);
  };

  const getAiEndMessage = async (finalScore) => {
    const prompt = `Write a short, encouraging message in Malay for a Year 3 student who scored ${finalScore} in a multiplication game. Use space theme (Captain, Mission, Stars). If score is low (<40), be very encouraging. If high (>80), congratulate them as a space hero. Max 20 words.`;
    const msg = await callGemini(prompt);
    setAiEndMessage(msg);
  };

  const startGame = (sifir) => {
    setSelectedSifir(sifir);
    setScore(0);
    setTimeLeft(60);
    setGameState('playing');
    setAiEndMessage(""); // Reset end message
    generateQuestion(sifir);
  };

  const generateQuestion = (sifir) => {
    let numA, numB;
    
    if (sifir === 'all') {
      numA = Math.floor(Math.random() * 9) + 1;
    } else {
      numA = sifir;
    }
    
    numB = Math.floor(Math.random() * 9) + 1; // 1 to 9
    const ans = numA * numB;

    let opts = new Set();
    opts.add(ans);

    while (opts.size < 4) {
      let offset = Math.floor(Math.random() * 10) - 5; 
      let wrongAns = ans + offset;
      if (wrongAns > 0 && wrongAns !== ans) {
        opts.add(wrongAns);
      } else {
        opts.add(Math.floor(Math.random() * 81) + 1);
      }
    }

    const shuffledOptions = Array.from(opts).sort(() => Math.random() - 0.5);

    setQuestion({
      a: numA,
      b: numB,
      answer: ans,
      options: shuffledOptions
    });
    setFeedback(null);
    setAiHint(""); // Reset hint for new question
  };

  const handleAnswer = (selectedOption) => {
    if (feedback) return; 

    if (selectedOption === question.answer) {
      setFeedback('correct');
      setScore(s => s + 10);
      setTimeout(() => {
        generateQuestion(selectedSifir);
      }, 800);
    } else {
      setFeedback('wrong');
      setTimeout(() => {
        generateQuestion(selectedSifir);
      }, 1000);
    }
  };

  const endGame = () => {
    setGameState('gameover');
    if (score > highScore) {
      setHighScore(score);
    }
    getAiEndMessage(score);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans text-white selection:bg-purple-500">
      <div className="max-w-md w-full bg-slate-800 rounded-3xl shadow-2xl border-4 border-slate-700 overflow-hidden relative">
        
        {/* Background Elements */}
        <div className="absolute top-10 left-10 text-yellow-400 opacity-20 animate-pulse">
          <Star size={40} />
        </div>
        <div className="absolute bottom-20 right-10 text-purple-400 opacity-20 animate-bounce">
          <Rocket size={50} />
        </div>

        {/* --- MENU SCREEN --- */}
        {gameState === 'menu' && (
          <div className="p-8 text-center space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-purple-500">
                Misi Sifir
              </h1>
              <p className="text-slate-400 text-sm">Pilih misi kamu, Kadet!</p>
            </div>

            <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Trophy className="text-yellow-400" size={20} />
                <span className="text-slate-300 font-bold">Markah Tertinggi: {highScore}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => startGame(num)}
                  className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all py-3 rounded-xl font-bold text-xl shadow-[0_4px_0_rgb(55,48,163)]"
                >
                  {num}
                </button>
              ))}
            </div>

            <button
              onClick={() => startGame('all')}
              className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 active:scale-95 transition-all py-4 rounded-xl font-bold text-lg shadow-[0_4px_0_rgb(147,51,234)] flex items-center justify-center gap-2"
            >
              <Rocket size={24} />
              Cabaran Semua Sifir!
            </button>
          </div>
        )}

        {/* --- PLAYING SCREEN --- */}
        {gameState === 'playing' && (
          <div className="p-6 flex flex-col h-full min-h-[500px]">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2 bg-slate-700 px-4 py-2 rounded-full border border-slate-600">
                <Timer className={timeLeft < 10 ? "text-red-400 animate-pulse" : "text-blue-400"} size={20} />
                <span className={`font-mono text-xl font-bold ${timeLeft < 10 ? "text-red-400" : "text-white"}`}>
                  {timeLeft}s
                </span>
              </div>
              <div className="flex items-center gap-2 bg-slate-700 px-4 py-2 rounded-full border border-slate-600">
                <Star className="text-yellow-400 fill-yellow-400" size={20} />
                <span className="font-mono text-xl font-bold text-white">
                  {score}
                </span>
              </div>
            </div>

            {/* Question Card */}
            <div className="flex-1 flex flex-col items-center justify-center mb-6">
              <div className="text-slate-400 text-lg mb-2 font-medium">Berapakah nilai:</div>
              <div className="text-6xl font-black text-white drop-shadow-lg tracking-wider mb-2">
                {question.a} × {question.b}
              </div>
              
              {/* Feedback Text */}
              <div className={`text-2xl font-bold h-8 transition-opacity mb-4 ${feedback ? 'opacity-100' : 'opacity-0'}`}>
                {feedback === 'correct' && <span className="text-green-400">Hebat! 🎉</span>}
                {feedback === 'wrong' && <span className="text-red-400">Cuba lagi... 😅</span>}
              </div>

              {/* Gemini AI Hint Section */}
              <div className="w-full max-w-xs min-h-[80px]">
                {!aiHint && !feedback ? (
                  <button 
                    onClick={getAiHint}
                    disabled={aiThinking}
                    className="w-full py-2 px-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/50 rounded-lg text-blue-200 text-sm hover:bg-blue-500/30 transition-colors flex items-center justify-center gap-2"
                  >
                    {aiThinking ? (
                      <>
                        <Zap className="animate-pulse w-4 h-4" />
                        Kapten AI sedang berfikir...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-yellow-300" />
                        ✨ Bantuan Kapten AI
                      </>
                    )}
                  </button>
                ) : aiHint ? (
                   <div className="bg-slate-700/80 p-3 rounded-lg border border-indigo-500/50 animate-in fade-in slide-in-from-bottom-2">
                     <p className="text-indigo-200 text-sm leading-tight text-center italic">
                       "{aiHint}"
                     </p>
                   </div>
                ) : null}
              </div>
            </div>

            {/* Answers Grid */}
            <div className="grid grid-cols-2 gap-4">
              {question.options.map((opt, idx) => {
                let btnColor = "bg-slate-700 hover:bg-slate-600 border-slate-600";
                if (feedback === 'correct' && opt === question.answer) {
                  btnColor = "bg-green-500 border-green-600 ring-4 ring-green-500/30";
                } else if (feedback === 'wrong' && opt === question.answer) {
                  btnColor = "bg-green-500/50 border-green-600/50";
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(opt)}
                    disabled={feedback !== null}
                    className={`${btnColor} py-5 rounded-2xl text-3xl font-bold shadow-lg transition-all active:scale-95 border-b-4`}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* --- GAME OVER SCREEN --- */}
        {gameState === 'gameover' && (
          <div className="p-8 text-center flex flex-col items-center justify-center h-full min-h-[500px] space-y-6">
            <Trophy className="text-yellow-400 w-24 h-24 drop-shadow-lg animate-bounce" />
            
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-white">Masa Tamat!</h2>
              <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                {score}
              </div>
            </div>

            {/* Gemini AI Feedback Section */}
            <div className="bg-slate-700/50 p-6 rounded-2xl w-full border border-slate-600 min-h-[100px] flex items-center justify-center">
              {aiEndMessage ? (
                <div className="space-y-2 animate-in zoom-in-95 duration-500">
                   <div className="flex justify-center mb-1">
                     <MessageSquare className="text-indigo-400 w-6 h-6" />
                   </div>
                   <p className="text-lg text-indigo-100 font-medium italic">
                    "{aiEndMessage}"
                   </p>
                   <p className="text-xs text-indigo-400 uppercase tracking-widest">- Kapten AI</p>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-slate-400 animate-pulse">
                  <Zap className="w-5 h-5" />
                  <span>Menunggu laporan Kapten AI...</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setGameState('menu')}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-[0_4px_0_rgb(37,99,235)] transition-all flex items-center justify-center gap-2 text-lg active:scale-95"
            >
              <RefreshCcw size={24} />
              Main Lagi
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
