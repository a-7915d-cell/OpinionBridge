
import React, { useState, useCallback, useEffect } from 'react';
import { 
  PlusIcon, 
  ChatBubbleBottomCenterTextIcon, 
  PhotoIcon, 
  SparklesIcon,
  TrashIcon,
  AcademicCapIcon,
  ArrowPathIcon,
  DocumentArrowDownIcon,
  PresentationChartBarIcon,
  XMarkIcon,
  FaceSmileIcon
} from '@heroicons/react/24/outline';
import { Opinion, Group, SessionState, SessionSummary } from './types';
import { analyzeOpinions, transcribeImage } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#FF9AA2', '#FFB7B2', '#FFDAC1', '#E2F0CB', '#B5EAD7', '#C7CEEA'];
const BRIGHT_COLORS = ['#FF6B6B', '#FF8E72', '#FFD93D', '#6BCB77', '#4D96FF', '#9B59B6'];

const App: React.FC = () => {
  const [session, setSession] = useState<SessionState>({
    id: Date.now().toString(),
    topic: '',
    groups: [
      { id: '1', name: '１はん' },
      { id: '2', name: '２はん' },
      { id: '3', name: '３はん' },
      { id: '4', name: '４はん' },
      { id: '5', name: '５はん' },
      { id: '6', name: '６はん' },
    ],
    opinions: [],
    isAnalyzing: false,
  });

  const [inputContent, setInputContent] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('1');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isDisplayMode, setIsDisplayMode] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('opinion_bridge_session');
    if (saved) {
      try {
        setSession(JSON.parse(saved));
      } catch (e) {
        console.error("セッションの読み込みに失敗しました", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('opinion_bridge_session', JSON.stringify(session));
  }, [session]);

  const addOpinion = useCallback(() => {
    if (!inputContent.trim()) return;
    const newOpinion: Opinion = {
      id: Date.now().toString(),
      groupId: selectedGroup,
      content: inputContent,
      timestamp: Date.now(),
    };
    setSession(prev => ({ ...prev, opinions: [...prev.opinions, newOpinion] }));
    setInputContent('');
  }, [inputContent, selectedGroup]);

  const removeOpinion = (id: string) => {
    if (window.confirm("本当に消してもいいかな？")) {
      setSession(prev => ({ ...prev, opinions: prev.opinions.filter(o => o.id !== id) }));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsTranscribing(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      try {
        const text = await transcribeImage(base64);
        setInputContent(prev => prev ? `${prev}\n${text}` : text);
      } catch (err) {
        alert("画像の読み込みに失敗しちゃった。もう一度試してね。");
      } finally {
        setIsTranscribing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (session.opinions.length === 0) {
      alert("まだ意見がないよ。");
      return;
    }
    setSession(prev => ({ ...prev, isAnalyzing: true }));
    try {
      const summary = await analyzeOpinions(session.topic || "みんなの意見", session.opinions);
      setSession(prev => ({ ...prev, summary, isAnalyzing: false }));
      setIsDisplayMode(true); // 分析後は自動で掲示モードへ
    } catch (err) {
      alert("ごめんね、AIが考え中にエラーになっちゃった。もう一度試してみてね。");
      setSession(prev => ({ ...prev, isAnalyzing: false }));
    }
  };

  const resetSession = () => {
    if (window.confirm("ぜんぶ消して、はじめからやる？（今のデータは消えちゃうよ）")) {
      setSession({
        id: Date.now().toString(),
        topic: '',
        groups: [
          { id: '1', name: '１はん' },
          { id: '2', name: '２はん' },
          { id: '3', name: '３はん' },
          { id: '4', name: '４はん' },
          { id: '5', name: '５はん' },
          { id: '6', name: '６はん' },
        ],
        opinions: [],
        isAnalyzing: false,
      });
      setSelectedGroup('1');
      setIsDisplayMode(false);
    }
  };

  const chartData = session.groups.map(g => ({
    name: g.name,
    件数: session.opinions.filter(o => o.groupId === g.id).length
  }));

  // 掲示モード用のコンポーネント
  const DisplayModeView = () => (
    <div className="fixed inset-0 z-50 bg-[#F0F9FF] overflow-y-auto p-4 md:p-12 animate-in fade-in duration-500">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex justify-between items-center bg-white p-6 rounded-[2rem] shadow-xl border-4 border-blue-200">
          <div>
            <span className="text-blue-500 font-bold text-xl mb-1 block">★ みんなのまとめ ★</span>
            <h1 className="text-4xl md:text-5xl font-black text-gray-800 leading-tight">
              {session.topic || "今日のテーマ"}
            </h1>
          </div>
          <button 
            onClick={() => setIsDisplayMode(false)}
            className="p-4 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-all shadow-inner"
          >
            <XMarkIcon className="w-10 h-10" />
          </button>
        </div>

        {session.summary ? (
          <div className="grid grid-cols-1 gap-8">
            <div className="bg-white rounded-[3rem] p-10 shadow-2xl border-4 border-yellow-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <SparklesIcon className="w-48 h-48 text-yellow-500" />
              </div>
              <h3 className="text-2xl font-bold text-yellow-600 mb-6 flex items-center gap-3">
                <FaceSmileIcon className="w-8 h-8" /> ぜんたいのようす
              </h3>
              <p className="text-3xl font-medium text-gray-700 leading-relaxed text-center">
                {session.summary.overview}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {session.summary.categories.map((cat, idx) => (
                <div key={idx} className="bg-white rounded-[2.5rem] p-8 shadow-xl border-4 border-blue-100 relative">
                  <span className="absolute -top-4 -left-2 bg-blue-500 text-white px-6 py-2 rounded-full font-bold text-xl shadow-lg">
                    {cat.title}
                  </span>
                  <p className="text-xl text-blue-400 mt-4 mb-6 font-bold">{cat.description}</p>
                  <ul className="space-y-4">
                    {cat.opinions.map((op, i) => (
                      <li key={i} className="text-2xl text-gray-700 flex gap-4 bg-blue-50/50 p-4 rounded-2xl">
                        <span className="text-blue-400 font-black">・</span>
                        {op}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="bg-[#EEF2FF] rounded-[3rem] p-10 border-4 border-indigo-200">
              <h3 className="text-3xl font-black text-indigo-600 mb-8 text-center flex items-center justify-center gap-4">
                <SparklesIcon className="w-10 h-10" />
                すごい！発見
                <SparklesIcon className="w-10 h-10" />
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {session.summary.keyTakeaways.map((take, i) => (
                  <div key={i} className="bg-white p-8 rounded-[2rem] shadow-md flex flex-col items-center text-center space-y-4 border-b-8 border-indigo-300">
                    <span className="w-12 h-12 bg-indigo-500 text-white rounded-full flex items-center justify-center text-2xl font-black">
                      {i + 1}
                    </span>
                    <p className="text-2xl font-bold text-gray-800">{take}</p>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex justify-center gap-4 pt-10">
               <button 
                  onClick={() => window.print()}
                  className="px-10 py-5 bg-green-500 hover:bg-green-600 text-white text-2xl font-black rounded-full shadow-xl transition-transform hover:scale-105 flex items-center gap-3"
                >
                  <DocumentArrowDownIcon className="w-8 h-8" />
                  みんなにくばる（印刷）
                </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-4xl font-bold text-gray-400">まだ分析結果がないよ</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pb-20 bg-[#FDFCF0]">
      {isDisplayMode && <DisplayModeView />}
      
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .max-w-7xl { width: 100% !important; margin: 0 !important; padding: 0 !important; }
          .shadow-xl, .shadow-2xl { box-shadow: none !important; border: 2px solid #ddd !important; }
        }
      `}</style>

      {/* ヘッダー */}
      <header className="bg-white border-b-4 border-yellow-100 sticky top-0 z-10 no-print">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-400 p-2.5 rounded-2xl shadow-sm rotate-3">
              <AcademicCapIcon className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-black text-gray-800 tracking-tight">OpinionBridge</h1>
          </div>
          <div className="flex gap-2">
            {session.summary && (
              <button 
                onClick={() => setIsDisplayMode(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-full font-bold shadow-lg flex items-center gap-2 transition-all hover:scale-105"
              >
                <PresentationChartBarIcon className="w-5 h-5" />
                教室にうつす
              </button>
            )}
            <button 
              onClick={resetSession}
              className="text-gray-300 hover:text-red-400 transition-colors p-2"
              title="はじめから"
            >
              <ArrowPathIcon className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-10 no-print">
        {/* テーマ入力 */}
        <section className="bg-white rounded-[2.5rem] p-8 shadow-sm border-b-8 border-yellow-200">
          <label className="block text-sm font-black text-yellow-500 mb-3 uppercase tracking-widest">
            ★ 今日のテーマ
          </label>
          <input 
            type="text" 
            value={session.topic}
            onChange={(e) => setSession(prev => ({ ...prev, topic: e.target.value }))}
            placeholder="ここにテーマを入力してね！"
            className="w-full text-3xl font-black text-gray-800 border-none focus:ring-0 placeholder-gray-200 p-0"
          />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* 左カラム */}
          <div className="lg:col-span-1 space-y-8">
            <div className="bg-white rounded-[2rem] p-8 shadow-md border-b-8 border-blue-200 space-y-6">
              <h2 className="text-xl font-black text-gray-800 flex items-center gap-2">
                <PlusIcon className="w-6 h-6 text-blue-500 font-black" />
                意見をいれる
              </h2>
              
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {session.groups.map((g, i) => (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGroup(g.id)}
                      style={{ 
                        backgroundColor: selectedGroup === g.id ? COLORS[i] : '#F3F4F6',
                        color: selectedGroup === g.id ? '#1F2937' : '#9CA3AF'
                      }}
                      className={`px-4 py-2 rounded-2xl text-sm font-black transition-all shadow-sm ${
                        selectedGroup === g.id ? 'ring-4 ring-white shadow-md scale-105' : 'hover:bg-gray-200'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative group">
                <textarea
                  value={inputContent}
                  onChange={(e) => setInputContent(e.target.value)}
                  placeholder="ここに意見をかいてね..."
                  className="w-full h-40 p-5 bg-gray-50 border-2 border-transparent rounded-[1.5rem] focus:bg-white focus:border-blue-400 transition-all resize-none text-gray-700 font-medium"
                />
                <div className="absolute bottom-4 right-4 flex gap-2">
                  <label className="cursor-pointer p-3 bg-white text-gray-400 border-2 border-gray-100 rounded-2xl hover:text-blue-500 hover:border-blue-100 transition-all shadow-sm" title="写真からよみこむ">
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                    {isTranscribing ? <ArrowPathIcon className="w-6 h-6 animate-spin" /> : <PhotoIcon className="w-6 h-6" />}
                  </label>
                </div>
              </div>

              <button 
                onClick={addOpinion}
                disabled={!inputContent.trim()}
                className="w-full py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white text-lg font-black rounded-[1.5rem] transition-all shadow-lg flex items-center justify-center gap-2 active:scale-95"
              >
                <PlusIcon className="w-6 h-6" />
                いれる！
              </button>
            </div>

            {/* グラフ */}
            <div className="bg-white rounded-[2rem] p-8 shadow-md border-b-8 border-green-200">
              <h2 className="text-sm font-black text-green-500 uppercase mb-6 tracking-widest">★ 意見のかず</h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: '#64748b' }} />
                    <YAxis hide />
                    <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', fontWeight: 700 }} />
                    <Bar dataKey="件数" radius={[10, 10, 0, 0]} barSize={30}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={BRIGHT_COLORS[index % BRIGHT_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 右カラム */}
          <div className="lg:col-span-2 space-y-8">
            {session.isAnalyzing ? (
              <div className="bg-white rounded-[3rem] p-20 shadow-xl border-4 border-dashed border-blue-200 flex flex-col items-center justify-center text-center space-y-6">
                <div className="relative">
                  <SparklesIcon className="w-20 h-20 text-yellow-400 animate-spin-slow" />
                  <div className="absolute inset-0 bg-yellow-400 blur-3xl opacity-20"></div>
                </div>
                <h3 className="text-3xl font-black text-gray-800">AIがまとめをつくっているよ...</h3>
                <p className="text-xl text-gray-400 font-bold">すこしだけ待っててね！</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-black text-gray-800 flex items-center gap-3">
                    <span className="w-3 h-8 bg-yellow-400 rounded-full"></span>
                    みんなの意見 ({session.opinions.length})
                  </h2>
                  {session.opinions.length > 0 && (
                    <button 
                      onClick={handleAnalyze}
                      className="px-8 py-4 bg-indigo-500 hover:bg-indigo-600 text-white rounded-full shadow-xl transition-all flex items-center gap-3 font-black text-lg hover:scale-105 active:scale-95"
                    >
                      <SparklesIcon className="w-6 h-6" />
                      まとめをつくる！
                    </button>
                  )}
                </div>

                {session.opinions.length === 0 ? (
                  <div className="bg-white rounded-[3rem] p-32 border-4 border-dashed border-gray-100 text-center flex flex-col items-center justify-center space-y-6">
                    <div className="bg-gray-50 p-6 rounded-full">
                      <ChatBubbleBottomCenterTextIcon className="w-16 h-16 text-gray-200" />
                    </div>
                    <p className="text-2xl text-gray-300 font-black tracking-tight">
                      まだ意見がないよ<br/>
                      <span className="text-lg opacity-60">左のフォームから入力してね！</span>
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {session.opinions.slice().reverse().map(op => {
                      const groupIndex = session.groups.findIndex(g => g.id === op.groupId);
                      const color = COLORS[groupIndex % COLORS.length];
                      const brightColor = BRIGHT_COLORS[groupIndex % BRIGHT_COLORS.length];
                      return (
                        <div key={op.id} className="group bg-white rounded-[2rem] p-6 shadow-sm border-2 border-transparent hover:border-blue-100 transition-all flex justify-between items-start gap-4">
                          <div className="flex gap-6 items-start">
                            <div 
                              className="w-3 h-16 rounded-full flex-shrink-0 shadow-inner" 
                              style={{ backgroundColor: brightColor }}
                            />
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <span className="text-sm font-black px-4 py-1.5 rounded-full" style={{ backgroundColor: color }}>
                                  {session.groups.find(g => g.id === op.groupId)?.name}
                                </span>
                                <span className="text-xs text-gray-300 font-bold">
                                  {new Date(op.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-xl font-bold text-gray-700 whitespace-pre-wrap leading-relaxed">{op.content}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => removeOpinion(op.id)}
                            className="opacity-0 group-hover:opacity-100 p-3 text-gray-200 hover:text-red-400 transition-all"
                          >
                            <TrashIcon className="w-6 h-6" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* モバイルボタン */}
      <footer className="fixed bottom-6 left-6 right-6 z-20 md:hidden no-print">
        <button 
          onClick={handleAnalyze}
          disabled={session.opinions.length === 0 || session.isAnalyzing}
          className="w-full py-5 bg-indigo-500 text-white text-xl font-black rounded-full shadow-2xl flex items-center justify-center gap-3 active:scale-95"
        >
          <SparklesIcon className="w-7 h-7" />
          まとめをつくる！
        </button>
      </footer>
    </div>
  );
};

export default App;
