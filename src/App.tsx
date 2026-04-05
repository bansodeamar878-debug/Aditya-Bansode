/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, 
  Zap, 
  Infinity, 
  CheckCircle2, 
  ChevronDown, 
  Globe, 
  ShieldCheck, 
  Cpu,
  Sparkles,
  MessageSquareCode,
  Send,
  Loader2,
  Coins,
  ArrowLeft,
  History,
  User,
  Plus,
  Image as ImageIcon,
  Copy,
  FileDown,
  Trash2,
  LogOut,
  LogIn,
  X
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import Markdown from 'react-markdown';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const FAQ_ITEMS = [
  {
    question: "What is 'Doed'?",
    answer: "Doed is our proprietary credit system. One Doed credit allows you to solve one highly complex problem using our advanced AI engine. Unlike standard AI models, Doed uses deep-reasoning architectures to tackle exhaustive questions that require multi-step logic."
  },
  {
    question: "How does the Unlimited Yearly plan work?",
    answer: "The Yearly Premium Membership removes all credit restrictions. You can submit as many questions as you need, 24 hours a day, 365 days a year. This is ideal for researchers, engineers, and students facing high-volume, complex workloads."
  },
  {
    question: "Can I use Doed on both Android and iOS?",
    answer: "Yes! Your membership is tied to your account. You can seamlessly switch between your iPhone, iPad, and Android devices while maintaining your credit balance and history."
  },
  {
    question: "What makes Doed different from other AI tools?",
    answer: "Most AI tools struggle with 'exhaustive' problems—those requiring massive context or specialized logic. Doed is specifically tuned for these edge cases, utilizing a hybrid model approach that prioritizes accuracy over speed for the toughest questions."
  }
];

const QUICK_REPLIES = [
  "Can you break this down into simpler steps?",
  "What are the real-world implications of this?",
  "Help me visualize this with a concrete example.",
  "What are the potential edge cases I should consider?",
  "Explain this like I'm a fellow expert in the field."
];

type View = 'landing' | 'solver';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: string; // base64
  isImageGeneration?: boolean;
  timestamp: number;
};

export default function App() {
  const [view, setView] = useState<View>('landing');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [credits, setCredits] = useState(10); // Initial demo credits
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  
  // Solver State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<{id: string, title: string, timestamp: number}[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSolve = async (isImageGen: boolean = false) => {
    if (!input.trim() && !selectedImage) return;
    if (credits <= 0 && !isUnlimited) {
      setError("You have run out of Doed credits. Please upgrade to continue solving.");
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      image: selectedImage || undefined,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setSelectedImage(null);
    setIsLoading(true);
    setError(null);

    try {
      if (isImageGen) {
        const response = await genAI.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              { text: `Generate a high-quality, detailed image based on this prompt: ${input}` },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: "1:1",
            },
          },
        });

        let imageUrl = "";
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "Here is the image I generated for you:",
          image: imageUrl,
          isImageGeneration: true,
          timestamp: Date.now()
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        const model = "gemini-3.1-pro-preview";
        const contents: any[] = [];
        
        // Add history context (last 5 messages)
        messages.slice(-5).forEach(msg => {
          contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.content }] });
        });

        // Add current message
        const currentParts: any[] = [{ text: input }];
        if (userMessage.image) {
          currentParts.push({
            inlineData: {
              data: userMessage.image.split(',')[1],
              mimeType: "image/jpeg"
            }
          });
        }
        contents.push({ role: 'user', parts: currentParts });

        const result = await genAI.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: "You are Doed AI, a friendly, humanoid, and highly intelligent problem-solving assistant. Speak naturally, like a brilliant human expert, not a robotic script. You specialize in exhaustive and highly complex questions. Provide deep-reasoning, multi-step, and verified solutions. Use markdown for clarity. If a question is simple, still provide an exhaustive and detailed breakdown to justify the use of a 'Doed' credit. Be empathetic and encouraging.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
          }
        });

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: result.text || "I'm sorry, I couldn't process that. Could you try rephrasing?",
          timestamp: Date.now()
        };
        setMessages(prev => [...prev, assistantMessage]);
      }

      if (!isUnlimited) {
        setCredits(prev => prev - 1);
      }

      // Update chat history if it's a new chat
      if (messages.length === 0) {
        setChatHistory(prev => [{
          id: userMessage.id,
          title: input.slice(0, 30) + (input.length > 30 ? "..." : ""),
          timestamp: Date.now()
        }, ...prev]);
      }

    } catch (err) {
      console.error(err);
      setError("An error occurred while solving your problem. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput("");
    setSelectedImage(null);
    setError(null);
  };

  const handleQuickReply = (reply: string) => {
    setInput(reply);
    // Optionally trigger solve immediately
    // setTimeout(() => handleSolve(), 100);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add a toast here
  };

  const downloadPDF = (content: string) => {
    // Mock PDF download - in a real app, use jspdf
    const blob = new Blob([content], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'solution.pdf';
    a.click();
  };

  const pricing = {
    monthly: currency === 'INR' ? { price: '₹800', label: '/month', credits: '200 Doed Credits' } : { price: '$50', label: '/month', credits: '200 Doed Credits' },
    yearly: currency === 'INR' ? { price: '₹2000', label: '/year', credits: 'Unlimited Credits' } : { price: '$600', label: '/year', credits: 'Unlimited Credits' }
  };

  if (view === 'solver') {
    return (
      <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-purple-500/30 flex flex-col">
        {/* Solver Header */}
        <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/50 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setView('landing')}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <Brain className="w-6 h-6 text-purple-500" />
                <span className="text-lg font-bold tracking-tighter hidden sm:inline">DOED SOLVER</span>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20">
                <Coins className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-bold text-purple-400">
                  {isUnlimited ? '∞' : credits} Doed
                </span>
              </div>
              <button 
                onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <History className="w-5 h-5 text-gray-400" />
              </button>
              <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
                <User className="w-5 h-5 text-gray-400" />
              </button>
              <button 
                onClick={handleNewChat}
                className="p-2 hover:bg-white/5 rounded-full transition-colors text-purple-400"
                title="New Chat"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        </nav>

        {/* History Sidebar */}
        <AnimatePresence>
          {isHistoryOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsHistoryOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
              />
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                className="fixed right-0 top-0 h-full w-80 bg-[#0a0a0a] border-l border-white/10 z-[70] p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-bold">Chat History</h3>
                  <button onClick={() => setIsHistoryOpen(false)} className="p-2 hover:bg-white/5 rounded-full">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
                  {chatHistory.length === 0 ? (
                    <p className="text-gray-500 text-center py-8 italic">No history yet.</p>
                  ) : (
                    chatHistory.map(chat => (
                      <button 
                        key={chat.id}
                        className="w-full text-left p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group"
                      >
                        <p className="text-sm font-medium truncate group-hover:text-purple-400">{chat.title}</p>
                        <p className="text-[10px] text-gray-500 mt-1">{new Date(chat.timestamp).toLocaleString()}</p>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Chat Messages */}
        <main className="flex-grow pt-24 pb-40 px-6 max-w-4xl mx-auto w-full overflow-y-auto">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-50">
              <div className="w-20 h-20 bg-purple-500/10 rounded-3xl flex items-center justify-center">
                <Brain className="w-10 h-10 text-purple-500" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold">What are we solving today?</h2>
                <p className="text-gray-400">Enter your most complex, exhaustive question below.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-12">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex flex-col",
                    msg.role === 'user' ? "items-end" : "items-start"
                  )}
                >
                  <div className={cn(
                    "max-w-[85%] rounded-3xl p-6",
                    msg.role === 'user' 
                      ? "bg-purple-600/20 border border-purple-500/30" 
                      : "bg-white/[0.02] border border-white/5"
                  )}>
                    {msg.image && (
                      <img 
                        src={msg.image} 
                        alt="User upload" 
                        className="rounded-2xl mb-4 max-h-80 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="prose prose-invert max-w-none">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-2 mt-6 pt-4 border-t border-white/5">
                        <button 
                          onClick={() => copyToClipboard(msg.content)}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-500 hover:text-purple-400"
                          title="Copy Solution"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => downloadPDF(msg.content)}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-500 hover:text-purple-400"
                          title="Download PDF"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </main>

        {/* Input Area */}
        <div className="fixed bottom-0 w-full bg-gradient-to-t from-[#050505] via-[#050505] to-transparent pb-10 pt-20 px-6">
          <div className="max-w-4xl mx-auto relative group">
            {/* Quick Replies */}
            <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
              {QUICK_REPLIES.map((reply, i) => (
                <button
                  key={i}
                  onClick={() => handleQuickReply(reply)}
                  className="whitespace-nowrap px-4 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-purple-500/50 transition-all text-xs font-medium text-gray-400 hover:text-purple-400"
                >
                  {reply}
                </button>
              ))}
            </div>

            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-blue-600 rounded-[2rem] blur opacity-20 group-focus-within:opacity-40 transition-opacity" />
            <div className="relative bg-[#0a0a0a] border border-white/10 rounded-[2rem] p-4 shadow-2xl">
              {selectedImage && (
                <div className="relative inline-block mb-4 ml-2">
                  <img src={selectedImage} alt="Preview" className="w-20 h-20 object-cover rounded-xl border border-white/10" />
                  <button 
                    onClick={() => setSelectedImage(null)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
              <div className="flex items-end gap-2">
                <div className="flex flex-col gap-2 pb-2">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 hover:bg-white/5 rounded-xl text-gray-500 transition-colors"
                    title="Upload Photo/File"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    className="hidden" 
                    accept="image/*"
                  />
                  <button 
                    onClick={() => handleSolve(true)}
                    disabled={isLoading || !input.trim()}
                    className="p-3 hover:bg-white/5 rounded-xl text-gray-500 transition-colors"
                    title="Generate Image"
                  >
                    <Sparkles className="w-5 h-5" />
                  </button>
                </div>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSolve();
                    }
                  }}
                  placeholder="Ask anything..."
                  className="w-full bg-transparent border-none focus:ring-0 text-lg resize-none placeholder:text-gray-600 py-3 min-h-[60px] max-h-[200px]"
                />
                <button 
                  onClick={() => handleSolve()}
                  disabled={isLoading || (!input.trim() && !selectedImage)}
                  className={cn(
                    "p-4 rounded-2xl font-bold transition-all mb-1",
                    isLoading || (!input.trim() && !selectedImage)
                      ? "bg-white/5 text-gray-500 cursor-not-allowed" 
                      : "bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/20 active:scale-95"
                  )}
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <Send className="w-6 h-6" />
                  )}
                </button>
              </div>
            </div>
            {error && (
              <p className="absolute -top-12 left-0 w-full text-center text-red-400 text-sm font-medium">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-purple-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-black/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tighter">DOED AI</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setCurrency(currency === 'INR' ? 'USD' : 'INR')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-sm"
            >
              <Globe className="w-4 h-4" />
              {currency}
            </button>
            {isLoggedIn ? (
              <div className="flex items-center gap-4">
                <span className="hidden sm:inline text-sm text-gray-400">{userEmail}</span>
                <button 
                  onClick={() => setIsLoggedIn(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-400"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => {
                  setIsLoggedIn(true);
                  setUserEmail("user@example.com");
                }}
                className="flex items-center gap-2 text-sm font-medium hover:text-purple-400 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Login
              </button>
            )}
            <button 
              onClick={() => setView('solver')}
              className="bg-white text-black px-4 py-2 rounded-full text-sm font-bold hover:bg-purple-50 transition-colors"
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-purple-600/20 blur-[120px] rounded-full -z-10 opacity-50" />
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold tracking-widest uppercase mb-6">
              The Impossible, Solved.
            </span>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
              Solve the Unsolvable with Advanced AI.
            </h1>
            <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              The first AI problem-solver built for exhaustive complexity. From deep engineering logic to intricate research queries, Doed handles what others can't.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={() => setView('solver')}
                className="w-full sm:w-auto px-8 py-4 bg-purple-600 hover:bg-purple-500 rounded-2xl font-bold text-lg transition-all hover:scale-105 shadow-lg shadow-purple-600/20"
              >
                Start Solving Now
              </button>
              <button className="w-full sm:w-auto px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl font-bold text-lg transition-all">
                View Demo
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: <Cpu className="w-6 h-6" />,
              title: "Deep Reasoning",
              desc: "Multi-step logical processing for exhaustive questions that stump standard LLMs."
            },
            {
              icon: <ShieldCheck className="w-6 h-6" />,
              title: "High Accuracy",
              desc: "Verified outputs with a focus on technical precision and exhaustive detail."
            },
            {
              icon: <MessageSquareCode className="w-6 h-6" />,
              title: "Cross-Platform",
              desc: "Native experience on Android and iOS with real-time cloud synchronization."
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-purple-500/30 transition-all group"
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-6 group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-gray-400 leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto" id="pricing">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">Choose Your Power</h2>
          <p className="text-gray-400">Unlock the full potential of Doed AI with our premium tiers.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Monthly Plan */}
          <motion.div
            whileHover={{ y: -10 }}
            className="relative p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/10 flex flex-col"
          >
            <div className="mb-8">
              <span className="text-purple-400 font-bold text-sm uppercase tracking-widest">Standard Power</span>
              <h3 className="text-3xl font-bold mt-2">Monthly Premium</h3>
            </div>
            <div className="mb-8">
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-bold">{pricing.monthly.price}</span>
                <span className="text-gray-400">{pricing.monthly.label}</span>
              </div>
            </div>
            <ul className="space-y-4 mb-10 flex-grow">
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>{pricing.monthly.credits}</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>Advanced Reasoning Engine</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>Priority Support</span>
              </li>
            </ul>
            <button 
              onClick={() => {
                setCredits(200);
                setIsUnlimited(false);
                setView('solver');
              }}
              className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 font-bold hover:bg-white/10 transition-all"
            >
              Subscribe Monthly
            </button>
          </motion.div>

          {/* Yearly Plan */}
          <motion.div
            whileHover={{ y: -10 }}
            className="relative p-8 rounded-[2.5rem] bg-gradient-to-b from-purple-600/20 to-transparent border border-purple-500/50 flex flex-col overflow-hidden"
          >
            <div className="absolute top-0 right-0 bg-purple-500 text-white text-[10px] font-black px-4 py-1 rounded-bl-xl uppercase tracking-tighter">
              Best Value
            </div>
            <div className="mb-8">
              <span className="text-purple-400 font-bold text-sm uppercase tracking-widest">Ultimate Power</span>
              <h3 className="text-3xl font-bold mt-2">Yearly Premium</h3>
            </div>
            <div className="mb-8">
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-bold">{pricing.yearly.price}</span>
                <span className="text-gray-400">{pricing.yearly.label}</span>
              </div>
            </div>
            <ul className="space-y-4 mb-10 flex-grow">
              <li className="flex items-center gap-3 text-gray-300">
                <Infinity className="w-5 h-5 text-purple-500" />
                <span className="font-bold text-white">{pricing.yearly.credits}</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>24/7 Unrestricted Access</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>Early Access to New Models</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle2 className="w-5 h-5 text-purple-500" />
                <span>Dedicated Success Manager</span>
              </li>
            </ul>
            <button 
              onClick={() => {
                setIsUnlimited(true);
                setView('solver');
              }}
              className="w-full py-4 rounded-2xl bg-purple-600 font-bold hover:bg-purple-500 transition-all shadow-lg shadow-purple-600/25"
            >
              Get Unlimited Access
            </button>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-6 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold mb-12 text-center">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {FAQ_ITEMS.map((faq, i) => (
            <div key={i} className="border-b border-white/10">
              <button
                onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                className="w-full py-6 flex items-center justify-between text-left hover:text-purple-400 transition-colors"
              >
                <span className="text-lg font-medium">{faq.question}</span>
                <ChevronDown className={cn("w-5 h-5 transition-transform", expandedFaq === i && "rotate-180")} />
              </button>
              <AnimatePresence>
                {expandedFaq === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <p className="pb-6 text-gray-400 leading-relaxed">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 text-gray-500 text-sm">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            <span className="font-bold text-white">DOED AI</span>
          </div>
          <div className="flex gap-8">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Contact Support</a>
          </div>
          <p>© 2026 Doed AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
