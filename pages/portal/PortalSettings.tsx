import React, { useState, useEffect } from 'react';
import Button from '../../components/Button';
import { Target, ShieldAlert, Save, Key, Eye, EyeOff, Bot, Globe, ExternalLink } from 'lucide-react';
import { useSettings, AIProvider } from '../../context/SettingsContext';

const PortalSettings: React.FC = () => {
  const { 
    aiProvider, setAiProvider,
    apiKey, setApiKey, 
    openaiApiKey, setOpenaiApiKey,
    riskProfile, setRiskProfile, 
    salesGoals, setSalesGoals,
    openWebuiUrl, setOpenWebuiUrl
  } = useSettings();
  
  // Local state for inputs
  const [localProvider, setLocalProvider] = useState<AIProvider>('gemini');
  const [localGeminiKey, setLocalGeminiKey] = useState('');
  const [localOpenaiKey, setLocalOpenaiKey] = useState('');
  const [localWebuiUrl, setLocalWebuiUrl] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenaiKey, setShowOpenaiKey] = useState(false);
  
  const [localRisk, setLocalRisk] = useState(50);
  const [localGoals, setLocalGoals] = useState({
    monthlyLeads: 150,
    conversionRate: 15,
    revenueTarget: 50000
  });

  const [activeTab, setActiveTab] = useState<'general' | 'integrations'>('general');

  // Sync local state with context on load
  useEffect(() => {
    setLocalProvider(aiProvider);
    setLocalGeminiKey(apiKey);
    setLocalOpenaiKey(openaiApiKey);
    setLocalRisk(riskProfile);
    setLocalGoals(salesGoals);
    setLocalWebuiUrl(openWebuiUrl);
  }, [aiProvider, apiKey, openaiApiKey, riskProfile, salesGoals, openWebuiUrl]);

  const handleSave = () => {
    setAiProvider(localProvider);
    setApiKey(localGeminiKey);
    setOpenaiApiKey(localOpenaiKey);
    setRiskProfile(localRisk);
    setSalesGoals(localGoals);
    setOpenWebuiUrl(localWebuiUrl);
    alert('Configurações salvas com sucesso!');
  };

  const getRiskLabel = (val: number) => {
    if (val < 30) return 'Conservador (Qualidade > Quantidade)';
    if (val < 70) return 'Moderado (Equilíbrio)';
    return 'Agressivo (Volume Máximo)';
  };

  return (
    <div className="max-w-4xl animate-fade-in">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
            <p className="text-gray-500">Gerencie preferências e integrações do sistema.</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg self-start">
            <button
                onClick={() => setActiveTab('general')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                    activeTab === 'general' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
                Geral & Metas
            </button>
            <button
                onClick={() => setActiveTab('integrations')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                    activeTab === 'integrations' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
            >
                Integrações
            </button>
        </div>
      </div>

      <div className="space-y-8">
        
        {/* GENERAL TAB */}
        {activeTab === 'general' && (
            <>
                {/* AI Configuration */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-purple-50 rounded-lg">
                    <Bot className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                    <h2 className="text-lg font-bold text-gray-900">Provedor de IA (Interno)</h2>
                    <p className="text-sm text-gray-500">Escolha o motor para o assistente de vendas nativo.</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Motor Principal</label>
                        <div className="flex gap-4">
                            <button 
                                onClick={() => setLocalProvider('gemini')}
                                className={`flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all ${
                                    localProvider === 'gemini' 
                                    ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' 
                                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                Google Gemini
                            </button>
                            <button 
                                onClick={() => setLocalProvider('openai')}
                                className={`flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all ${
                                    localProvider === 'openai' 
                                    ? 'bg-green-50 border-green-500 text-green-700 ring-1 ring-green-500' 
                                    : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                OpenAI (GPT-4)
                            </button>
                        </div>
                    </div>

                    {localProvider === 'gemini' && (
                        <div className="animate-fade-in">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Google Gemini API Key</label>
                        <div className="relative">
                            <input
                            type={showGeminiKey ? "text" : "password"}
                            value={localGeminiKey}
                            onChange={(e) => setLocalGeminiKey(e.target.value)}
                            placeholder="Cole sua chave AIza... aqui"
                            className="w-full p-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none font-mono text-sm"
                            />
                            <button 
                            type="button"
                            onClick={() => setShowGeminiKey(!showGeminiKey)}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                            {showGeminiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                        </div>
                    )}

                    {localProvider === 'openai' && (
                        <div className="animate-fade-in">
                        <label className="block text-sm font-medium text-gray-700 mb-1">OpenAI API Key</label>
                        <div className="relative">
                            <input
                            type={showOpenaiKey ? "text" : "password"}
                            value={localOpenaiKey}
                            onChange={(e) => setLocalOpenaiKey(e.target.value)}
                            placeholder="Cole sua chave sk-... aqui"
                            className="w-full p-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-mono text-sm"
                            />
                            <button 
                            type="button"
                            onClick={() => setShowOpenaiKey(!showOpenaiKey)}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                            {showOpenaiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                        </div>
                        </div>
                    )}
                </div>
                </div>

                {/* Risk/Strategy Profile */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-orange-50 rounded-lg">
                    <ShieldAlert className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                    <h2 className="text-lg font-bold text-gray-900">Perfil de Estratégia (Risco)</h2>
                    <p className="text-sm text-gray-500">Defina a agressividade da sua prospecção.</p>
                    </div>
                </div>

                <div className="px-4 py-6 bg-gray-50 rounded-lg">
                    <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600">Conservador</span>
                    <span className="text-sm font-bold text-itaca-dark">{getRiskLabel(localRisk)}</span>
                    <span className="text-sm font-medium text-gray-600">Agressivo</span>
                    </div>
                    <input
                    type="range"
                    min="0"
                    max="100"
                    value={localRisk}
                    onChange={(e) => setLocalRisk(Number(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-itaca-light"
                    />
                </div>
                </div>

                {/* Sales Goals */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-green-50 rounded-lg">
                    <Target className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                    <h2 className="text-lg font-bold text-gray-900">Metas de Vendas</h2>
                    <p className="text-sm text-gray-500">Objetivos mensais para o dashboard.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Leads / Mês</label>
                    <input
                        type="number"
                        value={localGoals.monthlyLeads}
                        onChange={(e) => setLocalGoals({...localGoals, monthlyLeads: Number(e.target.value)})}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none"
                    />
                    </div>
                    <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Taxa de Conversão (%)</label>
                    <input
                        type="number"
                        value={localGoals.conversionRate}
                        onChange={(e) => setLocalGoals({...localGoals, conversionRate: Number(e.target.value)})}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none"
                    />
                    </div>
                    <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Meta de Receita (R$)</label>
                    <input
                        type="number"
                        value={localGoals.revenueTarget}
                        onChange={(e) => setLocalGoals({...localGoals, revenueTarget: Number(e.target.value)})}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none"
                    />
                    </div>
                </div>
                </div>
            </>
        )}

        {/* INTEGRATIONS TAB */}
        {activeTab === 'integrations' && (
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-fade-in">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-50 rounded-lg">
                        <Globe className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Open WebUI</h2>
                        <p className="text-sm text-gray-500">Conecte sua instância do Open WebUI para usar modelos avançados.</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <p className="text-sm text-gray-600 mb-2">
                            O Open WebUI é uma interface de chat extensível e amigável. Conecte-se aqui para acessar seus modelos privados ou locais.
                        </p>
                        <a 
                            href="https://openwebui.com/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-itaca-light hover:underline flex items-center gap-1"
                        >
                            Saiba mais sobre Open WebUI <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">URL do Servidor Open WebUI</label>
                        <input
                            type="text"
                            value={localWebuiUrl}
                            onChange={(e) => setLocalWebuiUrl(e.target.value)}
                            placeholder="Ex: http://localhost:3000 ou https://chat.suaempresa.com"
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                            Certifique-se de que o servidor está acessível a partir deste navegador.
                        </p>
                    </div>

                    {localWebuiUrl && (
                        <div className="pt-2">
                            <a 
                                href={localWebuiUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-itaca-light"
                            >
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Abrir Open WebUI
                            </a>
                        </div>
                    )}
                </div>
            </div>
        )}

        <div className="flex justify-end sticky bottom-0 bg-gray-50/80 backdrop-blur p-4 rounded-t-lg border-t border-gray-200">
          <Button variant="primary" onClick={handleSave} className="flex items-center gap-2 shadow-lg">
            <Save className="w-4 h-4" /> Salvar Configurações
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PortalSettings;