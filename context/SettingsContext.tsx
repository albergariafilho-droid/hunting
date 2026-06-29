import React, { createContext, useContext, useState, useEffect } from 'react';

interface SalesGoals {
  monthlyLeads: number;
  conversionRate: number;
  revenueTarget: number;
}

export type AIProvider = 'gemini' | 'openai';

interface SettingsContextType {
  aiProvider: AIProvider;
  setAiProvider: (provider: AIProvider) => void;
  apiKey: string; // Gemini Key
  setApiKey: (key: string) => void;
  openaiApiKey: string;
  setOpenaiApiKey: (key: string) => void;
  riskProfile: number;
  setRiskProfile: (value: number) => void;
  salesGoals: SalesGoals;
  setSalesGoals: (goals: SalesGoals) => void;
  openWebuiUrl: string; // New: Open WebUI URL
  setOpenWebuiUrl: (url: string) => void; // New: Setter
}

const SettingsContext = createContext<SettingsContextType>({
  aiProvider: 'gemini',
  setAiProvider: () => {},
  apiKey: '',
  setApiKey: () => {},
  openaiApiKey: '',
  setOpenaiApiKey: () => {},
  riskProfile: 50,
  setRiskProfile: () => {},
  salesGoals: { monthlyLeads: 150, conversionRate: 15, revenueTarget: 50000 },
  setSalesGoals: () => {},
  openWebuiUrl: '',
  setOpenWebuiUrl: () => {},
});

export const useSettings = () => useContext(SettingsContext);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [aiProvider, setAiProviderState] = useState<AIProvider>('gemini');
  const [apiKey, setApiKeyState] = useState(''); // Gemini
  const [openaiApiKey, setOpenaiApiKeyState] = useState('');
  const [openWebuiUrl, setOpenWebuiUrlState] = useState('');
  
  const [riskProfile, setRiskProfileState] = useState(50);
  const [salesGoals, setSalesGoalsState] = useState<SalesGoals>({
    monthlyLeads: 150,
    conversionRate: 15,
    revenueTarget: 50000
  });

  useEffect(() => {
    const savedProvider = localStorage.getItem('itaca_ai_provider');
    if (savedProvider) setAiProviderState(savedProvider as AIProvider);

    const savedGeminiKey = localStorage.getItem('itaca_gemini_api_key');
    if (savedGeminiKey) setApiKeyState(savedGeminiKey);

    const savedOpenaiKey = localStorage.getItem('itaca_openai_api_key');
    if (savedOpenaiKey) setOpenaiApiKeyState(savedOpenaiKey);

    const savedRisk = localStorage.getItem('itaca_risk_profile');
    if (savedRisk) setRiskProfileState(Number(savedRisk));

    const savedGoals = localStorage.getItem('itaca_sales_goals');
    if (savedGoals) setSalesGoalsState(JSON.parse(savedGoals));

    const savedWebuiUrl = localStorage.getItem('itaca_openwebui_url');
    if (savedWebuiUrl) setOpenWebuiUrlState(savedWebuiUrl);
  }, []);

  const setAiProvider = (provider: AIProvider) => {
    setAiProviderState(provider);
    localStorage.setItem('itaca_ai_provider', provider);
  };

  const setApiKey = (key: string) => {
    setApiKeyState(key);
    localStorage.setItem('itaca_gemini_api_key', key);
  };

  const setOpenaiApiKey = (key: string) => {
    setOpenaiApiKeyState(key);
    localStorage.setItem('itaca_openai_api_key', key);
  };

  const setRiskProfile = (value: number) => {
    setRiskProfileState(value);
    localStorage.setItem('itaca_risk_profile', String(value));
  };

  const setSalesGoals = (goals: SalesGoals) => {
    setSalesGoalsState(goals);
    localStorage.setItem('itaca_sales_goals', JSON.stringify(goals));
  };

  const setOpenWebuiUrl = (url: string) => {
    setOpenWebuiUrlState(url);
    localStorage.setItem('itaca_openwebui_url', url);
  };

  return (
    <SettingsContext.Provider value={{ 
        aiProvider, setAiProvider,
        apiKey, setApiKey, 
        openaiApiKey, setOpenaiApiKey,
        riskProfile, setRiskProfile, 
        salesGoals, setSalesGoals,
        openWebuiUrl, setOpenWebuiUrl
    }}>
      {children}
    </SettingsContext.Provider>
  );
};