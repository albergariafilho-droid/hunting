import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Send, Bot, User, Sparkles, Loader2, Copy, Check, AlertTriangle, Settings } from 'lucide-react';
import { ChatMessage } from '../../types';
import { useSettings } from '../../context/SettingsContext';
import { Link } from 'react-router-dom';

const PortalAIScript: React.FC = () => {
  const { aiProvider, apiKey, openaiApiKey } = useSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Olá! Sou seu assistente de vendas ItacaTech (${aiProvider === 'openai' ? 'OpenAI' : 'Gemini'}). Posso ajudar a criar scripts de abordagem, quebrar objeções ou analisar respostas de leads. O que você precisa hoje?`,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    // Validate Keys based on provider
    if (aiProvider === 'gemini' && (!apiKey && !process.env.API_KEY)) {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'model',
            text: 'Erro: API Key do Gemini não configurada. Verifique as configurações.',
            timestamp: new Date()
        }]);
        return;
    }
    if (aiProvider === 'openai' && !openaiApiKey) {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'model',
            text: 'Erro: API Key da OpenAI não configurada. Verifique as configurações.',
            timestamp: new Date()
        }]);
        return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      let responseText = '';

      const systemInstruction = `
        Você é um especialista sênior em SDR (Sales Development Representative) e Vendas B2B da empresa ItacaTech.
        Seu objetivo é ajudar a equipe de vendas a:
        1. Criar scripts de abordagem (Cold Call, Email, LinkedIn, WhatsApp).
        2. Criar respostas para quebra de objeções comuns.
        3. Analisar respostas de leads.
        Tom de voz: Profissional, assertivo, empático e focado em resultados.
        Use formatação Markdown.
      `;

      if (aiProvider === 'openai') {
        // OpenAI Fetch Call
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${openaiApiKey}`
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo", // Switched to 3.5-turbo as it's cheaper/more likely to be within free tier limits
                messages: [
                    { role: "system", content: systemInstruction },
                    ...messages.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text })),
                    { role: "user", content: userMessage.text }
                ]
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            if (data.error.code === 'insufficient_quota' || data.error.message.includes('quota') || data.error.type === 'insufficient_quota') {
                throw new Error("COTA_EXCEDIDA");
            }
            throw new Error(data.error.message);
        }
        
        responseText = data.choices[0].message.content;

      } else {
        // Gemini Call
        const keyToUse = apiKey || process.env.API_KEY;
        const ai = new GoogleGenAI({ apiKey: keyToUse });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                { role: 'user', parts: [{ text: systemInstruction }] },
                ...messages.map(m => ({
                    role: m.role,
                    parts: [{ text: m.text }]
                })),
                { role: 'user', parts: [{ text: userMessage.text }] }
            ]
        });
        responseText = response.text || "Sem resposta.";
      }

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);

    } catch (error: any) {
      console.error("Erro na API:", error);
      
      let errorMsg = `Erro ao processar solicitação: ${error.message || 'Tente novamente.'}`;
      let isQuotaError = false;

      if (error.message === "COTA_EXCEDIDA" || error.message.includes('quota')) {
          errorMsg = "⚠️ **Limite de Cota Atingido (OpenAI)**\n\nSeu plano na OpenAI atingiu o limite de uso ou expirou. \n\n**Sugestão:** Mude para o provedor 'Google Gemini' nas configurações (é gratuito e mais rápido).";
          isQuotaError = true;
      }

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: errorMsg,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="bg-itaca-dark text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <Sparkles className="w-5 h-5 text-itaca-light" />
          </div>
          <div>
            <h1 className="font-bold text-lg">ItacaTech Sales AI</h1>
            <p className="text-xs text-gray-300">
                Assistente Inteligente ({aiProvider === 'openai' ? 'OpenAI' : 'Google Gemini'})
            </p>
          </div>
        </div>
        <Link to="/portal/settings" className="text-xs flex items-center gap-1 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors">
            <Settings className="w-3 h-3" /> Configurações
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'user' ? 'bg-gray-200' : (msg.text.includes('Erro') || msg.text.includes('Limite') ? 'bg-red-100' : 'bg-itaca-light')
            }`}>
              {msg.role === 'user' ? <User className="w-5 h-5 text-gray-600" /> : (msg.text.includes('Erro') || msg.text.includes('Limite') ? <AlertTriangle className="w-5 h-5 text-red-500" /> : <Bot className="w-5 h-5 text-white" />)}
            </div>
            
            <div className={`relative group max-w-[80%] p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
              msg.role === 'user' 
                ? 'bg-white text-gray-800 rounded-tr-none' 
                : (msg.text.includes('Erro') || msg.text.includes('Limite') ? 'bg-red-50 text-red-800 border border-red-200 rounded-tl-none' : 'bg-white text-gray-800 rounded-tl-none border border-gray-100')
            }`}>
              <div className="whitespace-pre-wrap">{msg.text}</div>
              
              {msg.text.includes('Limite') && (
                  <Link to="/portal/settings" className="mt-2 inline-block text-xs font-bold text-red-600 hover:underline">
                      Ir para Configurações &rarr;
                  </Link>
              )}
              
              <span className="text-[10px] text-gray-400 mt-2 block text-right">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>

              {msg.role === 'model' && !msg.text.includes('Erro') && (
                <button
                  onClick={() => copyToClipboard(msg.text, msg.id)}
                  className="absolute top-2 right-2 p-1.5 text-gray-400 hover:text-itaca-light hover:bg-gray-100 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Copiar Script"
                >
                  {copiedId === msg.id ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-itaca-light flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-white animate-spin" />
             </div>
             <div className="text-sm text-gray-500 italic">Gerando resposta...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-gray-200">
        <form onSubmit={handleSendMessage} className="flex gap-2 relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Pergunte ao ${aiProvider === 'openai' ? 'GPT' : 'Gemini'}...`}
            className="flex-1 p-4 pr-12 rounded-xl border border-gray-300 focus:ring-2 focus:ring-itaca-light focus:border-transparent outline-none shadow-sm"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={!inputText.trim() || isLoading}
            className="absolute right-2 top-2 bottom-2 aspect-square bg-itaca-dark text-white rounded-lg flex items-center justify-center hover:bg-blue-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default PortalAIScript;