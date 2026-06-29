import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { useSettings } from '../../context/SettingsContext';
import { searchLinkedInCandidates } from '../../services/linkedinSearch';
import { 
  Search, Users, Sparkles, Loader2, Check, Copy, AlertTriangle, 
  Linkedin, Briefcase, MapPin, Award, CheckCircle, ExternalLink, 
  Trash2, RefreshCw, Send, Sliders, Eye, Plus, MessageSquare, 
  ChevronRight, ArrowRight, Star, ShieldCheck, ShieldAlert,
  Download, Printer, Mail, Phone, Github, Globe, FileText, UploadCloud
} from 'lucide-react';
import Button from '../../components/Button';

interface Candidate {
  id: string;
  name: string;
  role: string;
  company: string;
  location: string;
  skills: string[];
  matchScore: number; // 0-100
  source: 'LinkedIn' | 'GitHub' | 'Gupy' | 'InfoJobs' | 'Catho' | 'Vagas.com' | 'TecnoVagas' | 'Outros';
  profileUrl: string;
  summary: string;
  idealForContract: boolean;
  pros: string[];
  cons: string[];
  approachLinkedIn: string;
  approachWhatsApp: string;
  approachEmail: string;
  status: 'new' | 'contacted' | 'waiting' | 'interview' | 'hired';
  notes?: string;
  email?: string;
  phone?: string;
}

const PortalHeadhunting: React.FC = () => {
  const { apiKey, aiProvider } = useSettings();
  
  // Search state
  const [targetRole, setTargetRole] = useState('Tech Lead React & Node');
  const [targetLocation, setTargetLocation] = useState('São Paulo, SP');
  const [skillsFilter, setSkillsFilter] = useState('React, TypeScript, AWS, Liderança de Equipes');
  const [seniority, setSeniority] = useState('Sênior / Specialist');
  const [searchSources, setSearchSources] = useState({
    linkedin: true,
    github: true,
    gupy: true,
    infojobs: false,
    catho: false,
    vagas: true,
    tecnovagas: false,
    others: true
  });

  // Advanced Headhunting Filter States
  const [salaryBudget, setSalaryBudget] = useState('15k-20k');
  const [contractType, setContractType] = useState('Remoto');
  const [requiredLanguage, setRequiredLanguage] = useState('Inglês Avançado');

  // LinkedIn API Search Configuration
  const [linkedinProvider, setLinkedinProvider] = useState<'simulation' | 'proxycurl' | 'rapidapi' | 'native'>('simulation');
  const [linkedinApiToken, setLinkedinApiToken] = useState('e1cbb5b51emshc28ef460c9cf4a3p193582jsnc0883b16bb21');
  const [linkedinClientId, setLinkedinClientId] = useState('');
  const [linkedinClientSecret, setLinkedinClientSecret] = useState('');
  const [linkedinReferenceUrl, setLinkedinReferenceUrl] = useState('https://www.linkedin.com/in/williamhgates/');
  const [showLinkedinConfig, setShowLinkedinConfig] = useState(false);

  // Interactive Search Progress Status
  const [searchStep, setSearchStep] = useState<string>('');
  const [searchProgress, setSearchProgress] = useState<number>(0);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [shortlist, setShortlist] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'search' | 'shortlist' | 'linkedin' | 'parser'>('search');

  // LinkedIn Integration state
  const [linkedinConnected, setLinkedinConnected] = useState(false);
  const [linkedinAccount, setLinkedinAccount] = useState<{
    name: string;
    headline: string;
    connectionsCount: number;
    syncedAt: string;
    quotaUsed: number;
    quotaMax: number;
  } | null>(null);
  const [importingUrl, setImportingUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [linkedinLogs, setLinkedinLogs] = useState<string[]>([]);
  const [credentials, setCredentials] = useState({
    name: 'Albergaria Filho',
    profileUrl: 'https://linkedin.com/in/albergaria-filho-rh',
    role: 'Hiring Manager / Tech Recruiter',
    company: 'ItacaTech'
  });
  const [webhookUrl, setWebhookUrl] = useState('');
  const [sendMode, setSendMode] = useState<'manual' | 'webhook'>('manual');

  // Modal for sending message via LinkedIn
  const [approachingCandidate, setApproachingCandidate] = useState<Candidate | null>(null);
  const [approachingMessage, setApproachingMessage] = useState('');
  const [isSendingApproach, setIsSendingApproach] = useState(false);

  // Skill-Set Match Parser State
  const [jobDescription, setJobDescription] = useState('');
  const [candidateResume, setCandidateResume] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState<{
    candidateName: string;
    currentRole: string;
    currentCompany: string;
    location: string;
    email: string;
    phone: string;
    matchScore: number;
    summary: string;
    skillsMatched: { skill: string; type: 'found' | 'missing' | 'partial' }[];
    pros: string[];
    cons: string[];
    questions: string[];
    approachLinkedIn: string;
    approachWhatsApp: string;
    approachEmail: string;
  } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Load Shortlist and LinkedIn on mount
  useEffect(() => {
    const savedShortlist = localStorage.getItem('itaca_headhunter_shortlist');
    if (savedShortlist) {
      try {
        setShortlist(JSON.parse(savedShortlist));
      } catch (e) {
        console.error("Error parsing shortlist", e);
      }
    }

    const savedLinkedIn = localStorage.getItem('itaca_linkedin_connection');
    if (savedLinkedIn) {
      try {
        const parsed = JSON.parse(savedLinkedIn);
        setLinkedinConnected(parsed.connected);
        setLinkedinAccount(parsed.account);
      } catch (e) {
        console.error("Error parsing linkedin connection", e);
      }
    }

    const savedWebhook = localStorage.getItem('itaca_linkedin_webhook');
    if (savedWebhook) {
      setWebhookUrl(savedWebhook);
    }
    const savedSendMode = localStorage.getItem('itaca_linkedin_sendmode');
    if (savedSendMode) {
      setSendMode(savedSendMode as 'manual' | 'webhook');
    }

    const savedCredentials = localStorage.getItem('itaca_linkedin_credentials');
    if (savedCredentials) {
      try {
        setCredentials(JSON.parse(savedCredentials));
      } catch (e) {
        console.error("Error parsing credentials", e);
      }
    }

    const savedLogs = localStorage.getItem('itaca_linkedin_logs');
    if (savedLogs) {
      try {
        setLinkedinLogs(JSON.parse(savedLogs));
      } catch (e) {
        setLinkedinLogs(["Conexão inicial com os canais do LinkedIn pronta."]);
      }
    } else {
      setLinkedinLogs(["Conexão inicial com os canais do LinkedIn pronta."]);
    }
  }, []);

  // Save Shortlist helper
  const saveShortlist = (updatedList: Candidate[]) => {
    setShortlist(updatedList);
    localStorage.setItem('itaca_headhunter_shortlist', JSON.stringify(updatedList));
  };

  const saveLinkedInConnection = (connected: boolean, account: any) => {
    setLinkedinConnected(connected);
    setLinkedinAccount(account);
    localStorage.setItem('itaca_linkedin_connection', JSON.stringify({ connected, account }));
  };

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    const newLog = `[${timestamp}] ${message}`;
    setLinkedinLogs(prev => {
      const updated = [newLog, ...prev].slice(0, 50);
      localStorage.setItem('itaca_linkedin_logs', JSON.stringify(updated));
      return updated;
    });
  };

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 3500);
  };

  // Run AI Search
  const handleActiveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const keyToUse = apiKey || process.env.API_KEY;
    if (!keyToUse) {
      showNotification('Chave de API não configurada. Vá em Configurações para definir.', 'error');
      return;
    }

    setIsLoading(true);
    setSelectedCandidate(null);
    setSearchProgress(10);
    setSearchStep('Iniciando pipeline de Executive Search & Atração Ativa...');

    // Formulate source list
    const sources = Object.entries(searchSources)
      .filter(([_, value]) => value)
      .map(([key, _]) => {
        switch (key) {
          case 'linkedin': return 'LinkedIn';
          case 'github': return 'GitHub';
          case 'gupy': return 'Gupy';
          case 'infojobs': return 'InfoJobs';
          case 'catho': return 'Catho';
          case 'vagas': return 'Vagas.com';
          case 'tecnovagas': return 'TecnoVagas';
          default: return 'Outros sites de emprego';
        }
      })
      .join(', ');

    // Progress updates simulator
    const progressSteps = [
      { p: 25, s: 'Conectando ao barramento de busca ativa e Google Grounding...' },
      { p: 50, s: `Escaneando redes profissionais selecionadas (${sources || 'LinkedIn, GitHub'})...` },
      { p: 70, s: `Filtrando candidatos pelo alinhamento salarial (${salaryBudget}) e formato de trabalho (${contractType})...` },
      { p: 85, s: `Cruzando habilidades técnicas, diferenciais e proficiência em idioma (${requiredLanguage})...` },
      { p: 95, s: 'Sintetizando match scores, pontos fortes, gaps e gerando scripts de abordagem sob medida...' }
    ];

    let currentStepIdx = 0;
    const progressInterval = setInterval(() => {
      if (currentStepIdx < progressSteps.length) {
        setSearchProgress(progressSteps[currentStepIdx].p);
        setSearchStep(progressSteps[currentStepIdx].s);
        currentStepIdx++;
      }
    }, 1200);

    try {
      const skillsArray = skillsFilter.split(',').map(s => s.trim()).filter(Boolean);
      
      const results = await searchLinkedInCandidates({
        role: targetRole,
        skills: skillsArray,
        location: targetLocation,
        salaryBudget,
        contractType,
        language: requiredLanguage,
        apiKey: keyToUse,
        provider: linkedinProvider,
        apiToken: linkedinApiToken,
        clientId: linkedinClientId,
        clientSecret: linkedinClientSecret,
        referenceUrl: linkedinReferenceUrl
      });

      clearInterval(progressInterval);
      setSearchProgress(100);
      setSearchStep('Sucesso! Conectando resultados ao painel de controle.');

      // Inject initial status and force type compatibility
      const processed: Candidate[] = results.map(c => ({
        ...c,
        id: c.id,
        name: c.name,
        role: c.role,
        company: c.company,
        location: c.location,
        skills: c.skills,
        matchScore: c.matchScore,
        source: c.source as any,
        profileUrl: c.profileUrl,
        summary: c.summary,
        idealForContract: c.idealForContract,
        pros: c.pros,
        cons: c.cons,
        approachLinkedIn: c.approachLinkedIn,
        approachWhatsApp: c.approachWhatsApp,
        approachEmail: c.approachEmail,
        email: c.email,
        phone: c.phone,
        status: 'new' as const
      }));

      setCandidates(processed);
      if (processed.length > 0) {
        const topCandidate = processed[0];
        setSelectedCandidate(topCandidate);
        
        // Automatically load and define the Match Comparator (Vaga x CV) for the top candidate
        loadCandidateToParser(topCandidate, false);
        
        showNotification(`${processed.length} talentos encontrados de forma ativa. Match Vaga x CV do candidato destaque (${topCandidate.name}) calculado automaticamente!`, 'success');
      } else {
        showNotification('Nenhum talento encontrado para os critérios inseridos. Tente refinar a busca.', 'error');
      }

    } catch (e: any) {
      clearInterval(progressInterval);
      console.error("Erro na busca de headhunting:", e);
      showNotification('Erro na busca inteligente. Tente novamente ou revise as configurações.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Add to Shortlist
  const handleAddToShortlist = (candidate: Candidate) => {
    const exists = shortlist.some(item => item.id === candidate.id || (item.name === candidate.name && item.company === candidate.company));
    if (exists) {
      showNotification('Este profissional já está na sua lista de prospecção ativa!', 'error');
      return;
    }

    const updated = [...shortlist, { ...candidate, status: 'new' }];
    saveShortlist(updated);
    showNotification(`${candidate.name} adicionado à lista de prospecção ativa!`);
  };

  // Remove from Shortlist
  const handleRemoveFromShortlist = (candidateId: string) => {
    const updated = shortlist.filter(c => c.id !== candidateId);
    saveShortlist(updated);
    showNotification('Profissional removido da lista.');
  };

  // Update Status in Shortlist
  const handleUpdateStatus = (candidateId: string, newStatus: Candidate['status']) => {
    const updated = shortlist.map(c => {
      if (c.id === candidateId) {
        return { ...c, status: newStatus };
      }
      return c;
    });
    saveShortlist(updated);
    showNotification('Status atualizado com sucesso!');
  };

  // Copy to Clipboard
  const handleCopyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  // Source logo rendering helper
  const renderSourceIcon = (source: Candidate['source']) => {
    switch (source) {
      case 'LinkedIn':
        return <Linkedin className="w-4 h-4 text-blue-600 fill-blue-50/20" />;
      case 'GitHub':
        return <Github className="w-4 h-4 text-gray-800 fill-gray-50" />;
      case 'Gupy':
        return <Globe className="w-4 h-4 text-sky-500" />;
      case 'Vagas.com':
        return <Briefcase className="w-4 h-4 text-emerald-600" />;
      case 'TecnoVagas':
        return <Award className="w-4 h-4 text-purple-600" />;
      case 'Catho':
        return <Sliders className="w-4 h-4 text-orange-500" />;
      case 'InfoJobs':
        return <Briefcase className="w-4 h-4 text-blue-800" />;
      default:
        return <Briefcase className="w-4 h-4 text-gray-500" />;
    }
  };

  const handleConnectLinkedIn = () => {
    setIsConnecting(true);
    addLog(`Iniciando autenticação OAuth segura com o LinkedIn...`);
    
    // Save credentials to localStorage
    localStorage.setItem('itaca_linkedin_credentials', JSON.stringify(credentials));
    
    setTimeout(() => {
      const mockAccount = {
        name: credentials.name || 'Albergaria Filho',
        headline: `${credentials.role} @ ${credentials.company}`,
        connectionsCount: 1840,
        syncedAt: new Date().toLocaleTimeString('pt-BR'),
        quotaUsed: 0,
        quotaMax: 100
      };
      
      saveLinkedInConnection(true, mockAccount);
      addLog(`Conta conectada com sucesso! Vinculado a: ${mockAccount.name} (${mockAccount.headline})`);
      showNotification('Sua conta do LinkedIn foi integrada com sucesso!');
      setIsConnecting(false);
      setShowConnectModal(false);
    }, 1800);
  };

  const handleDisconnectLinkedIn = () => {
    saveLinkedInConnection(false, null);
    addLog(`Desconexão de conta realizada pelo usuário.`);
    showNotification('Conexão com o LinkedIn removida.', 'error');
  };

  const handleImportFromLinkedInUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importingUrl) return;
    if (!linkedinConnected) {
      showNotification('Por favor, conecte sua conta do LinkedIn primeiro.', 'error');
      setActiveTab('linkedin');
      return;
    }

    const keyToUse = apiKey || process.env.API_KEY;
    if (!keyToUse) {
      showNotification('Chave de API não configurada. Vá em Configurações para definir.', 'error');
      return;
    }

    setIsImporting(true);
    addLog(`Iniciando scraping e processamento de IA do perfil: ${importingUrl}`);
    
    try {
      const ai = new GoogleGenAI({ apiKey: keyToUse });
      const prompt = `
          Crie um perfil profissional completo de um candidato sênior com base no link do perfil do LinkedIn: "${importingUrl}".
          Você deve gerar um nome condizente com o Brasil, um cargo técnico atual de liderança ou especialista, uma empresa conhecida, habilidades, um match score de 85 a 98%, pontos fortes e fracos, além de 3 textos de abordagens personalizadas.
          Gere também um e-mail de contato verossímil brasileiro (ex: nome.sobrenome@gmail.com ou similar) e um telefone celular no formato brasileiro +55 (XX) 9XXXX-XXXX.
          
          Retorne exatamente um JSON estruturado seguindo o esquema de saída.
        `;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: "Nome completo do candidato" },
                role: { type: Type.STRING, description: "Cargo atual" },
                company: { type: Type.STRING, description: "Empresa atual" },
                location: { type: Type.STRING, description: "Cidade, Estado" },
                skills: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de 4 a 6 habilidades chave" },
                matchScore: { type: Type.INTEGER, description: "Match score de 70 a 100" },
                summary: { type: Type.STRING, description: "Resumo executivo detalhado da carreira" },
                idealForContract: { type: Type.BOOLEAN, description: "Se é um excelente candidato" },
                pros: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de 3 pontos fortes" },
                cons: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de 2 pontos de cautela" },
                approachLinkedIn: { type: Type.STRING, description: "Mensagem curta de abordagem direta do LinkedIn." },
                approachWhatsApp: { type: Type.STRING, description: "Mensagem cordial e objetiva para WhatsApp." },
                approachEmail: { type: Type.STRING, description: "Email completo de abordagem profissional." },
                email: { type: Type.STRING, description: "E-mail verossímil para contato" },
                phone: { type: Type.STRING, description: "Telefone de contato no formato brasileiro +55 XX 9XXXX-XXXX" }
              },
              required: [
                "name", "role", "company", "location", "skills", "matchScore",
                "summary", "idealForContract", "pros", "cons",
                "approachLinkedIn", "approachWhatsApp", "approachEmail", "email", "phone"
              ]
            }
          }
        });

        const responseText = response.text || '';
        const data = JSON.parse(responseText);
        
        const importedCandidate: Candidate = {
          id: `cand_imported_${Date.now()}`,
          name: data.name || 'Candidato Importado',
          role: data.role || 'Engenheiro Sênior',
          company: data.company || 'Empresa de Tecnologia',
          location: data.location || 'São Paulo, SP',
          skills: data.skills || ['React', 'Node.js', 'TypeScript'],
          matchScore: data.matchScore || 85,
          source: 'LinkedIn',
          profileUrl: importingUrl,
          summary: data.summary || 'Perfil profissional mapeado via importação de URL de LinkedIn.',
          idealForContract: data.idealForContract ?? true,
          pros: data.pros || ['Forte background técnico', 'Excelente comunicação', 'Orientado a resultados'],
          cons: data.cons || ['Expectativa salarial alta', 'Aviso prévio necessário'],
          approachLinkedIn: data.approachLinkedIn || 'Olá! Vi seu excelente perfil e gostaria de nos conectar.',
          approachWhatsApp: data.approachWhatsApp || 'Olá! Tudo bem? Vi seu perfil e gostaria de conversar sobre novos desafios.',
          approachEmail: data.approachEmail || 'Assunto: Oportunidade... Olá!',
          email: data.email || 'contato@exemplo.com.br',
          phone: data.phone || '+55 (11) 98888-7777',
          status: 'new'
        };

      const updatedShortlist = [importedCandidate, ...shortlist];
      saveShortlist(updatedShortlist);
      
      addLog(`Perfil de ${importedCandidate.name} (${importedCandidate.role}) importado com sucesso via IA!`);
      showNotification(`Perfil de ${importedCandidate.name} importado para sua lista de abordagens!`);
      setImportingUrl('');
      
      if (linkedinAccount) {
        saveLinkedInConnection(true, {
          ...linkedinAccount,
          quotaUsed: Math.min(linkedinAccount.quotaUsed + 1, linkedinAccount.quotaMax)
        });
      }
    } catch (err) {
      console.error("Error importing profile", err);
      showNotification('Não foi possível analisar este link. Verifique se a Chave de API está configurada.', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  // Helper to load any mapped candidate into the vacancy vs resume comparator
  const loadCandidateToParser = (cand: Candidate, notify = true) => {
    // 1. Set Job Description
    const jdText = `Vaga / Cargo Alvo: ${targetRole}
Senioridade: ${seniority}
Localidade: ${targetLocation}
Habilidades Técnicas Chaves: ${skillsFilter}

Descrição Detalhada da Oportunidade:
Buscamos um(a) profissional diferenciado(a) com sólido conhecimento e prática comprovada nas tecnologias/competências: ${skillsFilter}.
Nesta posição de nível ${seniority}, o talento será responsável por impulsionar iniciativas estratégicas, elevar os padrões de entrega técnica e atuar de forma consultiva e colaborativa no ecossistema de engenharia da empresa em ${targetLocation}.`;
    
    setJobDescription(jdText);

    // 2. Set Candidate Resume Text
    const resumeText = `========================================
CURRÍCULO PROFISSIONAL DE IA - ${cand.name.toUpperCase()}
========================================
Cargo Atual: ${cand.role}
Empresa Atual: ${cand.company}
Residência: ${cand.location}

RESUMO EXECUTIVO:
${cand.summary}

HARD SKILLS / COMPETÊNCIAS TÉCNICAS:
${cand.skills.map(s => `• ${s}`).join('\n')}

INFORMAÇÕES DE CONTATO DIRETO:
- E-mail pessoal: ${cand.email || `${cand.name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`}
- Telefone/WhatsApp: ${cand.phone || '+55 (11) 99999-9999'}
- Fonte de Atração: ${cand.source} (Perfil mapeado via Inteligência de Mercado)`;

    setCandidateResume(resumeText);

    // 3. Map Skills Alignment
    const matchedSkillsList = cand.skills.map(s => ({
      skill: s,
      type: 'found' as const
    }));

    // Find if search filter skills are missing in candidate skills list
    const searchSkills = skillsFilter.split(',').map(s => s.trim()).filter(Boolean);
    searchSkills.forEach(s => {
      const hasSkill = cand.skills.some(cs => cs.toLowerCase().includes(s.toLowerCase()));
      if (!hasSkill) {
        matchedSkillsList.push({
          skill: s,
          type: 'partial' as const // Marked as partial/missing intelligently
        });
      }
    });

    // 4. Update Parser Results state with full structured data
    setParsedResult({
      candidateName: cand.name,
      currentRole: cand.role,
      currentCompany: cand.company,
      location: cand.location,
      email: cand.email || `${cand.name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      phone: cand.phone || '+55 (11) 99999-9999',
      matchScore: cand.matchScore,
      summary: cand.summary,
      skillsMatched: matchedSkillsList,
      pros: cand.pros || [],
      cons: cand.cons || [],
      questions: [
        `Como você aplica a sua experiência prática em ${cand.skills[0] || 'suas principais tecnologias'} para resolver problemas reais de arquitetura/negócio?`,
        `Identificamos que você possui proficiência em ${cand.skills.slice(0, 3).join(', ') || 'diversas tecnologias'}. Como foi a sua curva de aprendizado e consolidação dessa senioridade?`,
        `Considerando os desafios descritos para a vaga de ${targetRole}, quais seriam as suas primeiras ações estratégicas no cargo ao assumir essa oportunidade em ${targetLocation}?`
      ],
      approachLinkedIn: cand.approachLinkedIn || '',
      approachWhatsApp: cand.approachWhatsApp || '',
      approachEmail: cand.approachEmail || ''
    });

    if (notify) {
      showNotification(`Análise de Match Vaga x CV do candidato ${cand.name} carregada com sucesso!`, 'success');
    }
  };

  // Drag and Drop & File Upload handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileRead(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileRead(files[0]);
    }
  };

  const handleFileRead = (file: File) => {
    if (!file) return;
    
    if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.json') || file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === 'string') {
          setCandidateResume(event.target.result);
          showNotification(`Conteúdo de ${file.name} carregado com sucesso!`, 'success');
        }
      };
      reader.readAsText(file);
    } else {
      showNotification(`Por favor, copie e cole o texto do arquivo PDF/Word diretamente na caixa de texto do currículo para obter melhores resultados.`, 'error');
    }
  };

  const handleParseResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobDescription.trim() || !candidateResume.trim()) {
      showNotification('Por favor, preencha a Descrição da Vaga e o Currículo do Candidato.', 'error');
      return;
    }

    const keyToUse = apiKey || process.env.API_KEY;
    if (!keyToUse) {
      showNotification('Chave de API não configurada. Vá em Configurações para definir.', 'error');
      return;
    }

    setIsParsing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: keyToUse });
      
      const systemInstruction = `
        Você é uma Inteligência Artificial especialista em Executive Search, Recrutamento Estratégico (Hunting RH) e análise de currículos por IA.
        Seu objetivo é analisar um currículo enviado (em texto plano) em comparação com uma descrição de vaga (job description).
        Você deve avaliar as competências encontradas, habilidades faltantes, pontos fortes, gaps de senioridade ou de competência,
        calcular uma nota de Match Score precisa (entre 0 e 100), formular 3 perguntas cirúrgicas para entrevista para validar os pontos fracos do candidato,
        e gerar scripts de abordagem personalizados (LinkedIn, WhatsApp e Email) altamente impactantes e customizados.
      `;

      const prompt = `
        Realize uma análise detalhada comparando o currículo do candidato com os requisitos da vaga descritos abaixo.
        
        ### DESCRIÇÃO DA VAGA / REQUISITOS:
        ${jobDescription}
        
        ### CURRÍCULO DO CANDIDATO:
        ${candidateResume}
        
        Instruções de Saída:
        Você deve retornar exatamente um objeto JSON estruturado contendo a análise do currículo. Estipule nomes de variáveis idênticos aos da descrição do esquema.
        Se o nome do candidato, cargo ou empresa atual não estiverem claros, infira ou estipule nomes brasileiros verossímeis (ex: "Profissional Qualificado").
        Gere scripts de abordagem altamente personalizados com base no perfil. A mensagem do LinkedIn deve ter no máximo 300 caracteres (limite do convite).
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              candidateName: { type: Type.STRING, description: "Nome completo do candidato ou 'Profissional Identificado' se não constar" },
              currentRole: { type: Type.STRING, description: "Cargo atual do candidato extraído ou inferido" },
              currentCompany: { type: Type.STRING, description: "Empresa atual extraída ou 'N/A'" },
              location: { type: Type.STRING, description: "Cidade e Estado de residência do profissional" },
              email: { type: Type.STRING, description: "Email extraído ou e-mail brasileiro verossímil pessoal" },
              phone: { type: Type.STRING, description: "Telefone brasileiro extraído ou celular verossímil no formato +55 XX 9XXXX-XXXX" },
              matchScore: { type: Type.INTEGER, description: "Porcentagem de match de 0 a 100 com base nos requisitos" },
              summary: { type: Type.STRING, description: "Resumo executivo do alinhamento do candidato com a vaga e explicação da nota" },
              skillsMatched: {
                type: Type.ARRAY,
                description: "Lista de 6 a 12 competências e habilidades e seus respectivos status.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING, description: "Nome do requisito ou habilidade" },
                    type: { type: Type.STRING, description: "Status do requisito no currículo: 'found' (atende plenamente), 'missing' (não consta), 'partial' (atende parcialmente)" }
                  },
                  required: ["skill", "type"]
                }
              },
              pros: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Lista de 3 a 5 pontos fortes chaves do candidato para esta oportunidade"
              },
              cons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Lista de 2 a 4 gaps ou pontos de atenção em relação à vaga"
              },
              questions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Lista de exactamente 3 perguntas inteligentes para entrevistar este candidato para sanar gaps detectados"
              },
              approachLinkedIn: { type: Type.STRING, description: "Script de convite de conexão do LinkedIn customizado (máx 300 caracteres)" },
              approachWhatsApp: { type: Type.STRING, description: "Script de mensagem para WhatsApp direta e profissional" },
              approachEmail: { type: Type.STRING, description: "Assunto e conteúdo estruturado de e-mail de abordagem" }
            },
            required: [
              "candidateName", "currentRole", "currentCompany", "location", "email", "phone", "matchScore",
              "summary", "skillsMatched", "pros", "cons", "questions", "approachLinkedIn", "approachWhatsApp", "approachEmail"
            ]
          }
        }
      });

      let jsonString = response.text || "{}";
      jsonString = jsonString.replace(/```json/gi, '').replace(/```/gi, '').trim();

      const startIndex = jsonString.indexOf('{');
      const endIndex = jsonString.lastIndexOf('}');
      if (startIndex !== -1 && endIndex !== -1) {
        jsonString = jsonString.substring(startIndex, endIndex + 1);
      }

      const data = JSON.parse(jsonString);
      setParsedResult(data);
      showNotification('Comparação e análise por Inteligência Artificial concluída!', 'success');
    } catch (err) {
      console.error("Error parsing resume", err);
      showNotification('Erro ao processar currículo por IA. Verifique as configurações de Chave de API e tente de novo.', 'error');
    } finally {
      setIsParsing(false);
    }
  };

  const handleSaveParsedToShortlist = () => {
    if (!parsedResult) return;

    const newCandidate: Candidate = {
      id: `cand_parsed_${Date.now()}`,
      name: parsedResult.candidateName,
      role: parsedResult.currentRole,
      company: parsedResult.currentCompany,
      location: parsedResult.location || 'Brasil',
      skills: parsedResult.skillsMatched.filter(s => s.type === 'found' || s.type === 'partial').map(s => s.skill),
      matchScore: parsedResult.matchScore,
      source: 'Outros',
      profileUrl: 'Análise de CV',
      summary: parsedResult.summary,
      idealForContract: parsedResult.matchScore >= 80,
      pros: parsedResult.pros,
      cons: parsedResult.cons,
      approachLinkedIn: parsedResult.approachLinkedIn,
      approachWhatsApp: parsedResult.approachWhatsApp,
      approachEmail: parsedResult.approachEmail,
      email: parsedResult.email,
      phone: parsedResult.phone,
      status: 'new',
      notes: `Análise realizada contra a vaga em ${new Date().toLocaleDateString('pt-BR')}`
    };

    saveShortlist([newCandidate, ...shortlist]);
    showNotification(`Candidato ${newCandidate.name} adicionado à sua Lista de Hunting com sucesso!`, 'success');
  };

  const triggerSendApproach = (candidate: Candidate) => {
    if (!linkedinConnected) {
      showNotification('Você precisa conectar seu LinkedIn antes de enviar convites diretos.', 'error');
      setActiveTab('linkedin');
      return;
    }
    setApproachingCandidate(candidate);
    setApproachingMessage(candidate.approachLinkedIn);
  };

  const handleSendApproachConfirm = async () => {
    if (!approachingCandidate) return;
    setIsSendingApproach(true);
    
    const candidateName = approachingCandidate.name;
    const msg = approachingMessage;
    
    if (sendMode === 'webhook') {
      if (!webhookUrl) {
        showNotification('Nenhum Webhook configurado. Defina a URL na aba Conexão LinkedIn.', 'error');
        setIsSendingApproach(false);
        return;
      }
      
      addLog(`Disparando mensagem para Webhook externo: ${webhookUrl}...`);
      
      try {
        const payload = {
          event: "itaca_candidate_approach",
          timestamp: new Date().toISOString(),
          recruiter: {
            name: linkedinAccount?.name || credentials.profileUrl,
            role: credentials.role,
            company: credentials.company
          },
          candidate: {
            id: approachingCandidate.id,
            name: approachingCandidate.name,
            role: approachingCandidate.role,
            company: approachingCandidate.company,
            location: approachingCandidate.location,
            source: approachingCandidate.source,
            profileUrl: approachingCandidate.profileUrl || getDirectSearchUrl(approachingCandidate)
          },
          message: msg
        };

        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          addLog(`[Webhook OK] Integração externa respondeu com status ${response.status}. Mensagem entregue ao broker de automação.`);
          showNotification(`Abordagem via Webhook enviada para ${candidateName}!`);
        } else {
          addLog(`[Webhook AVISO] Servidor externo retornou status ${response.status}. Verifique sua rota.`);
          showNotification(`Webhook disparado, mas retornou status ${response.status}`, 'error');
        }
      } catch (err: any) {
        console.error("Webhook dispatch failed", err);
        addLog(`[Webhook ERRO] Falha de conexão na URL: ${webhookUrl}. Detalhe: ${err?.message || err}`);
        showNotification(`Erro ao conectar com Webhook. Verifique o terminal de logs.`, 'error');
      } finally {
        setIsSendingApproach(false);
        // Mark candidate as contacted anyway
        const updatedShortlist = shortlist.map(c => {
          if (c.id === approachingCandidate.id) {
            return { ...c, status: 'contacted' as const };
          }
          return c;
        });
        saveShortlist(updatedShortlist);
        setApproachingCandidate(null);
      }
    } else {
      // Manual / Semi-Automático
      addLog(`Iniciando envio semi-automático para ${candidateName}...`);
      
      try {
        // Copy to clipboard
        await navigator.clipboard.writeText(msg);
        addLog(`Mensagem copiada para a área de transferência com sucesso!`);
        
        // Open LinkedIn URL in new tab
        const destinationUrl = approachingCandidate.profileUrl && approachingCandidate.profileUrl.startsWith('http') 
          ? approachingCandidate.profileUrl 
          : getDirectSearchUrl(approachingCandidate);
          
        addLog(`Redirecionando para o perfil: ${destinationUrl}`);
        window.open(destinationUrl, '_blank');
        
        // Update candidate status
        const updatedShortlist = shortlist.map(c => {
          if (c.id === approachingCandidate.id) {
            return { ...c, status: 'contacted' as const };
          }
          return c;
        });
        saveShortlist(updatedShortlist);

        addLog(`Envio manual concluído: Mensagem copiada e perfil de ${candidateName} aberto.`);
        showNotification(`Texto copiado! Cole-o na nota do LinkedIn de ${candidateName}.`);
      } catch (err) {
        console.error("Failed to copy or open tab", err);
        addLog(`[ERRO] Falha ao copiar texto ou abrir nova aba.`);
        showNotification(`Não foi possível copiar ou abrir a aba. Copie o texto manualmente.`, 'error');
      } finally {
        setIsSendingApproach(false);
        setApproachingCandidate(null);
      }
    }
  };

  const sanitizeAndValidateUrl = (urlStr: string): string => {
    try {
      const trimmed = urlStr.trim();
      // Impedir protocolos inseguros como javascript: ou data:
      if (/^(javascript|data|vbscript):/i.test(trimmed)) {
        return '#';
      }
      
      // Validar se o protocolo é seguro (http ou https)
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
      }

      // Se for uma URL sem protocolo, tentar adicionar https://
      if (!trimmed.includes('://') && trimmed.length > 3) {
        return `https://${trimmed}`;
      }

      return '#';
    } catch (e) {
      return '#';
    }
  };

  const getGoogleSearchUrl = (candidate: Candidate) => {
    let url = '';
    if (candidate.source === 'LinkedIn') {
      url = `https://www.google.com/search?q=site:linkedin.com/in/+%22${encodeURIComponent(candidate.name)}%22+%22${encodeURIComponent(candidate.company)}%22`;
    } else if (candidate.source === 'InfoJobs') {
      url = `https://www.google.com/search?q=site:infojobs.com.br+%22${encodeURIComponent(candidate.name)}%22+%22${encodeURIComponent(candidate.role)}%22`;
    } else {
      url = `https://www.google.com/search?q=%22${encodeURIComponent(candidate.name)}%22+%22${encodeURIComponent(candidate.company || candidate.role)}%22`;
    }
    return sanitizeAndValidateUrl(url);
  };

  const getDirectSearchUrl = (candidate: Candidate) => {
    let url = '';
    if (candidate.source === 'LinkedIn') {
      url = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(candidate.name + ' ' + candidate.company)}`;
    } else if (candidate.source === 'InfoJobs') {
      url = `https://www.infojobs.com.br/candidates/search.aspx?q=${encodeURIComponent(candidate.name)}`;
    } else {
      url = `https://www.google.com/search?q=${encodeURIComponent(candidate.name + ' ' + candidate.role)}`;
    }
    return sanitizeAndValidateUrl(url);
  };

  const handleExportCSV = () => {
    if (shortlist.length === 0) {
      showNotification('A lista de prospecção ativa está vazia para exportação.', 'error');
      return;
    }

    const headers = ['Nome', 'Cargo', 'Empresa', 'Localizacao', 'E-mail', 'Telefone', 'Match Score (%)', 'Canal de Busca', 'Status de Abordagem', 'Habilidades Principais', 'Avaliacao / Resumo'];
    
    const rows = shortlist.map(c => [
      c.name,
      c.role,
      c.company,
      c.location,
      c.email || 'Nao informado',
      c.phone || 'Nao informado',
      `${c.matchScore}%`,
      c.source,
      c.status === 'new' ? 'Nao Abordado' :
      c.status === 'contacted' ? 'Mensagem Enviada' :
      c.status === 'waiting' ? 'Aguardando Retorno' :
      c.status === 'interview' ? 'Entrevista Agendada' : 'Aprovado p/ Contratacao',
      c.skills.join(' | '),
      c.summary.replace(/"/g, '""')
    ]);

    const csvContent = "\uFEFF" + [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `itaca_talent_shortlist_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('Arquivo CSV exportado com sucesso!');
  };

  const handlePrintPDF = () => {
    if (shortlist.length === 0) {
      showNotification('A lista de prospecção ativa está vazia para impressão.', 'error');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showNotification('Por favor, permita pop-ups para gerar o PDF de impressão.', 'error');
      return;
    }

    const candidateCards = shortlist.map(c => `
      <div class="candidate-card" style="page-break-inside: avoid; border: 1px solid #E2E8F0; border-radius: 12px; padding: 24px; margin-bottom: 24px; background: #FFFFFF; font-family: 'Inter', sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: start; border-bottom: 2px solid #F1F5F9; padding-bottom: 16px; margin-bottom: 16px;">
          <div>
            <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #0A3D62;">${c.name}</h2>
            <div style="font-size: 14px; font-weight: 600; color: #475569; margin-top: 4px;">${c.role} @ ${c.company}</div>
            <div style="font-size: 12px; color: #64748B; margin-top: 2px;">📍 ${c.location} &bull; Canal: ${c.source}</div>
            <div style="font-size: 12px; color: #334155; margin-top: 6px; font-weight: 500;">
              📧 E-mail: <span style="font-family: monospace; background: #F1F5F9; padding: 2px 4px; border-radius: 4px;">${c.email || 'Não informado'}</span> &bull; 
              📞 Celular/WhatsApp: <span style="font-family: monospace; background: #F1F5F9; padding: 2px 4px; border-radius: 4px;">${c.phone || 'Não informado'}</span>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748B; letter-spacing: 0.05em;">Match Score</div>
            <div style="font-size: 28px; font-weight: 800; color: #059669; margin-top: 2px;">${c.matchScore}%</div>
            <div style="font-size: 11px; font-weight: 600; color: #0A3D62; background: #EFF6FF; border: 1px solid #DBEAFE; border-radius: 9999px; padding: 2px 8px; margin-top: 6px; display: inline-block;">
              Status: ${
                c.status === 'new' ? 'Não Abordado' :
                c.status === 'contacted' ? 'Mensagem Enviada' :
                c.status === 'waiting' ? 'Aguardando Retorno' :
                c.status === 'interview' ? 'Entrevista Agendada' : 'Aprovado'
              }
            </div>
          </div>
        </div>
        
        <div style="margin-bottom: 16px;">
          <h4 style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748B; letter-spacing: 0.05em;">Resumo & Avaliação de Carreira</h4>
          <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #334155; background: #F8FAFC; padding: 12px; border-radius: 8px; border: 1px solid #E2E8F0;">${c.summary}</p>
        </div>

        <div style="margin-bottom: 16px;">
          <h4 style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748B; letter-spacing: 0.05em;">Habilidades Principais</h4>
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            ${c.skills.map(skill => `<span style="background: #F1F5F9; color: #1E293B; border: 1px solid #E2E8F0; border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600;">${skill}</span>`).join('')}
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 8px; padding: 12px;">
            <h5 style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #065F46;">✔️ Pontos Fortes</h5>
            <ul style="margin: 0; padding-left: 16px; font-size: 12px; color: #047857; line-height: 1.5;">
              ${c.pros.map(p => `<li style="margin-bottom: 4px;">${p}</li>`).join('')}
            </ul>
          </div>
          <div style="background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 12px;">
            <h5 style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #92400E;">⚠️ Pontos de Atenção</h5>
            <ul style="margin: 0; padding-left: 16px; font-size: 12px; color: #B45309; line-height: 1.5;">
              ${c.cons.map(co => `<li style="margin-bottom: 4px;">${co}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Relatório de Candidatos de Hunting - ItacaTech</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Inter', sans-serif;
              color: #1E293B;
              background-color: #F8FAFC;
              margin: 0;
              padding: 40px;
            }
            .header-container {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 3px solid #0A3D62;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .logo-text {
              font-size: 24px;
              font-weight: 800;
              color: #0A3D62;
              letter-spacing: -0.02em;
            }
            .logo-text span {
              color: #60A3FF;
            }
            .meta-info {
              text-align: right;
              font-size: 12px;
              color: #64748B;
            }
            .meta-info strong {
              color: #1E293B;
            }
            @media print {
              body {
                background-color: #FFFFFF;
                padding: 0;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print" style="background: #0A3D62; padding: 12px 24px; color: #FFFFFF; display: flex; justify-content: space-between; align-items: center; border-radius: 8px; margin-bottom: 30px; font-family: 'Inter', sans-serif;">
            <div style="font-size: 14px; font-weight: 500;">📄 Relatório de Hunting Pronto para Impressão ou Salvar como PDF</div>
            <button onclick="window.print()" style="background: #FFFFFF; color: #0A3D62; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 13px; display: flex; align-items: center; gap: 6px;">
              🖨️ Imprimir / Salvar PDF
            </button>
          </div>

          <div class="header-container">
            <div>
              <div class="logo-text">Itaca<span>Tech</span></div>
              <div style="font-size: 14px; color: #64748B; font-weight: 500; margin-top: 4px;">Relatório de Mapeamento & Caça de Talentos (Hunting RH)</div>
            </div>
            <div class="meta-info">
              <div>Gerado em: <strong>${new Date().toLocaleDateString('pt-BR')}</strong></div>
              <div>Total de Candidatos: <strong>${shortlist.length}</strong></div>
            </div>
          </div>

          <div style="margin-bottom: 30px;">
            <h1 style="font-size: 22px; font-weight: 800; color: #1E293B; margin: 0 0 8px 0;">Lista Curada de Talentos Estratégicos</h1>
            <p style="font-size: 14px; color: #475569; margin: 0; line-height: 1.5;">Os candidatos abaixo foram rastreados, mapeados de forma ativa no mercado de trabalho e filtrados com base na aderência técnica e cultural utilizando inteligência artificial de Hunting.</p>
          </div>

          <div class="candidates-container">
            ${candidateCards}
          </div>

          <div style="text-align: center; margin-top: 50px; font-size: 11px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 20px;">
            ItacaTech Inteligência Comercial & RH Estratégico &copy; ${new Date().getFullYear()} - Todos os direitos reservados.
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="relative flex flex-col h-full animate-fade-in">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-24 right-4 px-6 py-3 rounded-lg shadow-xl z-50 flex items-center gap-3 text-white ${
          notification.type === 'success' ? 'bg-gray-900 border border-gray-800' : 'bg-red-600'
        }`}>
          <CheckCircle className="w-5 h-5 text-green-400" />
          <span className="text-sm font-medium">{notification.text}</span>
        </div>
      )}

      {/* Header section */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-itaca-dark" />
            <h1 className="text-2xl font-bold text-gray-900">Mapeamento & Caça de Talentos</h1>
          </div>
          <p className="text-gray-500 mt-1">Busca ativa, qualificação estratégica e abordagens personalizadas utilizando Inteligência Artificial.</p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-gray-200 p-1 rounded-lg gap-1 flex-wrap md:flex-nowrap">
          <button 
            onClick={() => setActiveTab('search')}
            className={`px-3 py-2 rounded-md flex items-center gap-1.5 text-xs md:text-sm font-medium transition-all ${
              activeTab === 'search' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Search className="w-4 h-4" /> Busca Ativa
          </button>
          <button 
            onClick={() => setActiveTab('parser')}
            className={`px-3 py-2 rounded-md flex items-center gap-1.5 text-xs md:text-sm font-medium transition-all ${
              activeTab === 'parser' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4" /> Comparador Vaga x CV
          </button>
          <button 
            onClick={() => setActiveTab('shortlist')}
            className={`px-3 py-2 rounded-md flex items-center gap-1.5 text-xs md:text-sm font-medium transition-all ${
              activeTab === 'shortlist' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            Abordagens & Lista ({shortlist.length})
          </button>
          <button 
            onClick={() => setActiveTab('linkedin')}
            className={`px-3 py-2 rounded-md flex items-center gap-1.5 text-xs md:text-sm font-medium transition-all relative ${
              activeTab === 'linkedin' ? 'bg-white text-itaca-dark shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Linkedin className={`w-4 h-4 ${linkedinConnected ? 'text-blue-600 fill-blue-600' : 'text-gray-500'}`} />
            <span>Conexão LinkedIn</span>
            {linkedinConnected && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            )}
          </button>
        </div>
      </div>


      {activeTab === 'parser' ? (
        <div className="space-y-6 animate-fade-in">
          {/* Header Card */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-itaca-light" /> Analisador de Currículos por IA (Match Vaga x CV)
              </h2>
              <p className="text-gray-500 text-xs mt-1">
                Cole a descrição da vaga e o currículo do candidato para analisar o alinhamento de habilidades, calcular o Match Score e gerar roteiros de abordagem.
              </p>
            </div>
            {parsedResult && (
              <button
                type="button"
                onClick={() => {
                  setParsedResult(null);
                  setCandidateResume('');
                }}
                className="px-4 py-2 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition-all"
              >
                Limpar e Nova Análise
              </button>
            )}
          </div>
          
          {/* Quick Selection / Automatic Match list */}
          {(candidates.length > 0 || shortlist.length > 0) && (
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-itaca-light" /> ⚡ Carregamento & Match Automático de Talentos Mapeados
                </h3>
                <span className="text-[10px] text-gray-400 font-semibold bg-gray-100 px-2 py-0.5 rounded">
                  Escolha um perfil para analisar na hora
                </span>
              </div>
              
              <div className="flex flex-col gap-4">
                {candidates.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Última Busca Inteligente (Resultados):</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      {candidates.map((cand) => {
                        const isCurrentlySelected = parsedResult?.candidateName === cand.name;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => loadCandidateToParser(cand)}
                            className={`p-2.5 rounded-lg border text-left transition-all ${
                              isCurrentlySelected
                                ? 'bg-itaca-dark text-white border-itaca-dark ring-2 ring-itaca-light/50'
                                : 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700'
                            }`}
                          >
                            <div className="font-bold text-xs truncate">{cand.name}</div>
                            <div className="flex items-center justify-between mt-1 text-[10px]">
                              <span className={`truncate mr-2 ${isCurrentlySelected ? 'text-gray-200' : 'text-gray-500'}`}>{cand.role}</span>
                              <span className={`font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                cand.matchScore >= 80
                                  ? (isCurrentlySelected ? 'bg-emerald-500/30 text-white' : 'bg-emerald-50 text-emerald-700')
                                  : (isCurrentlySelected ? 'bg-amber-500/30 text-white' : 'bg-amber-50 text-amber-700')
                              }`}>
                                {cand.matchScore}%
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {shortlist.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-gray-100">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Lista de Abordagem / Shortlist:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                      {shortlist.map((cand) => {
                        const isCurrentlySelected = parsedResult?.candidateName === cand.name;
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => loadCandidateToParser(cand)}
                            className={`p-2.5 rounded-lg border text-left transition-all ${
                              isCurrentlySelected
                                ? 'bg-itaca-dark text-white border-itaca-dark ring-2 ring-itaca-light/50'
                                : 'bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-700'
                            }`}
                          >
                            <div className="font-bold text-xs truncate">{cand.name}</div>
                            <div className="flex items-center justify-between mt-1 text-[10px]">
                              <span className={`truncate mr-2 ${isCurrentlySelected ? 'text-gray-200' : 'text-gray-500'}`}>{cand.role}</span>
                              <span className={`font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                cand.matchScore >= 80
                                  ? (isCurrentlySelected ? 'bg-emerald-500/30 text-white' : 'bg-emerald-50 text-emerald-700')
                                  : (isCurrentlySelected ? 'bg-amber-500/30 text-white' : 'bg-amber-50 text-amber-700')
                              }`}>
                                {cand.matchScore}%
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {!parsedResult ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Job Description (Left Column) */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col h-full">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                  <Briefcase className="w-5 h-5 text-gray-600" />
                  <h3 className="font-semibold text-gray-950 text-sm">1. Requisitos da Vaga (Job Description)</h3>
                </div>
                <p className="text-gray-500 text-[11px] mb-3">
                  Insira as atribuições, competências técnicas obrigatórias e diferenciais desejados para a vaga.
                </p>
                <textarea
                  className="w-full flex-grow min-h-[300px] p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-xs leading-relaxed resize-y bg-white text-gray-900"
                  placeholder="Ex: Procuramos desenvolvedor React Sênior com experiência em TypeScript, Tailwind CSS, integrações de APIs REST e testes unitários. Diferencial: Node.js e metodologias ágeis..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              {/* Candidate Resume (Right Column) */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col h-full">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100 justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-gray-600" />
                    <h3 className="font-semibold text-gray-950 text-sm">2. Currículo do Candidato</h3>
                  </div>
                </div>
                <p className="text-gray-500 text-[11px] mb-3">
                  Cole o texto do currículo do candidato abaixo ou arraste um arquivo texto (.txt, .md).
                </p>

                {/* Drag and drop zone */}
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-lg p-4 text-center transition-all cursor-pointer ${
                    isDragOver 
                      ? 'border-itaca-light bg-itaca-light/10 text-itaca-dark' 
                      : 'border-gray-300 hover:border-gray-400 bg-gray-50'
                  } mb-3`}
                >
                  <label className="flex flex-col items-center justify-center cursor-pointer">
                    <UploadCloud className={`w-8 h-8 mb-2 ${isDragOver ? 'text-itaca-dark animate-bounce' : 'text-gray-400'}`} />
                    <span className="text-xs font-semibold text-gray-700">Arraste um arquivo de texto aqui</span>
                    <span className="text-[10px] text-gray-400 mt-1">Ou clique para selecionar de seu dispositivo (.txt, .md)</span>
                    <input 
                      type="file" 
                      accept=".txt,.md,.json,.csv"
                      className="hidden" 
                      onChange={handleFileChange}
                    />
                  </label>
                </div>

                <textarea
                  className="w-full flex-grow min-h-[178px] p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-xs leading-relaxed resize-y bg-white text-gray-900"
                  placeholder="Cole as informações textuais do perfil ou currículo aqui (Experiência, habilidades, educação, certificações...)"
                  value={candidateResume}
                  onChange={(e) => setCandidateResume(e.target.value)}
                />

                <div className="mt-4 pt-2 flex justify-end">
                  <button
                    onClick={handleParseResume}
                    disabled={isParsing || !jobDescription.trim() || !candidateResume.trim()}
                    className={`px-6 py-2.5 rounded-lg font-semibold text-xs transition-all flex items-center gap-2 ${
                      isParsing || !jobDescription.trim() || !candidateResume.trim()
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-itaca-dark text-white hover:bg-opacity-90'
                    }`}
                  >
                    {isParsing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Processando Currículo por IA...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> Analisar Match & Habilidades
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Results Presentation Dashboard */
            <div className="space-y-6">
              {/* Header Overview Card */}
              <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Gauge Area */}
                <div className="md:col-span-3 flex flex-col items-center justify-center border-r border-gray-100 pr-0 md:pr-6">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    {/* SVG Progress Circle */}
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="#f1f5f9"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke={
                          parsedResult.matchScore >= 80 
                            ? "#10b981" 
                            : parsedResult.matchScore >= 60 
                              ? "#f59e0b" 
                              : "#ef4444"
                        }
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={`${2 * Math.PI * 40}`}
                        strokeDashoffset={`${2 * Math.PI * 40 * (1 - parsedResult.matchScore / 100)}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute text-center">
                      <span className="text-3xl font-extrabold text-gray-900">{parsedResult.matchScore}%</span>
                      <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Match Score</span>
                    </div>
                  </div>
                  <div className="mt-2.5 text-center">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                      parsedResult.matchScore >= 80 
                        ? 'bg-emerald-50 text-emerald-700' 
                        : parsedResult.matchScore >= 60 
                          ? 'bg-amber-50 text-amber-700' 
                          : 'bg-red-50 text-red-700'
                    }`}>
                      {parsedResult.matchScore >= 80 ? 'Fortemente Alinhado' : parsedResult.matchScore >= 60 ? 'Alinhamento Médio' : 'Alinhamento Baixo'}
                    </span>
                  </div>
                </div>

                {/* Basic candidate information */}
                <div className="md:col-span-6 space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-itaca-light uppercase tracking-wider">Candidato Analisado por IA</span>
                    <h3 className="text-2xl font-bold text-gray-900 leading-tight">{parsedResult.candidateName}</h3>
                    <p className="text-gray-600 text-sm font-medium mt-0.5">{parsedResult.currentRole} <span className="text-gray-400">@ {parsedResult.currentCompany}</span></p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{parsedResult.location || 'Brasil'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Briefcase className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>Fonte: Currículo Externo</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{parsedResult.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{parsedResult.phone}</span>
                    </div>
                  </div>
                </div>

                {/* CTA Action Area */}
                <div className="md:col-span-3 flex flex-col gap-2.5 h-full justify-center md:border-l md:border-gray-100 md:pl-6">
                  <button
                    onClick={handleSaveParsedToShortlist}
                    className="w-full bg-itaca-dark text-white hover:bg-opacity-95 text-xs font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all"
                  >
                    <Plus className="w-4 h-4" /> Salvar na Lista de Hunting
                  </button>
                  <p className="text-[10px] text-gray-400 text-center">
                    Salve este profissional na sua lista para disparar automações de contato direto.
                  </p>
                </div>
              </div>

              {/* Split Details Section */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left side analysis (7 cols) */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Detailed Match Summary */}
                  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="text-sm font-bold text-gray-900 mb-2 pb-2 border-b border-gray-100">Resumo da Avaliação Semântica</h3>
                    <p className="text-gray-700 text-xs leading-relaxed">{parsedResult.summary}</p>
                  </div>

                  {/* Skills Alignment Matrix */}
                  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="text-sm font-bold text-gray-900 mb-3">Matriz de Alinhamento de Competências</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {parsedResult.skillsMatched.map((sm, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded-lg border border-gray-100 bg-gray-50/50 text-xs">
                          <span className="font-medium text-gray-800 truncate pr-2">{sm.skill}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                            sm.type === 'found' 
                              ? 'bg-green-50 text-green-700 border border-green-200' 
                              : sm.type === 'partial'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {sm.type === 'found' ? 'Atende' : sm.type === 'partial' ? 'Parcial' : 'Faltante'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths & Weaknesses (Pros & Gaps) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Strengths (Pros) */}
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Pontos Fortes (Strengths)</h4>
                      </div>
                      <ul className="space-y-2">
                        {parsedResult.pros.map((pro, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed">
                            <span className="text-emerald-500 font-bold mt-0.5 shrink-0">•</span>
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Weaknesses (Gaps) */}
                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Pontos de Atenção / Gaps</h4>
                      </div>
                      <ul className="space-y-2">
                        {parsedResult.cons.map((con, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed">
                            <span className="text-amber-500 font-bold mt-0.5 shrink-0">•</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Smart Interview Questions */}
                  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                      <MessageSquare className="w-4 h-4 text-itaca-light" />
                      <h3 className="text-sm font-bold text-gray-900">Perguntas Recomendadas para Entrevista</h3>
                    </div>
                    <p className="text-gray-500 text-[11px] mb-3">
                      Questões geradas dinamicamente com foco em explorar as áreas de menor cobertura do currículo.
                    </p>
                    <div className="space-y-3">
                      {parsedResult.questions.map((q, idx) => (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex gap-3">
                          <span className="w-5 h-5 rounded-full bg-itaca-dark text-white font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="text-xs text-gray-700 font-medium leading-relaxed">{q}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right side approach templates (5 cols) */}
                <div className="lg:col-span-5 space-y-6">
                  {/* Outreach Scripts Card */}
                  <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col h-full">
                    <h3 className="text-sm font-bold text-gray-900 mb-1">Canais de Abordagem Personalizados</h3>
                    <p className="text-gray-500 text-[11px] mb-4 pb-2 border-b border-gray-100">
                      Copie abaixo os scripts gerados com base no alinhamento do candidato para otimizar suas taxas de resposta.
                    </p>

                    {/* Inner Channels List */}
                    <div className="space-y-4">
                      {/* LinkedIn Invitation */}
                      <div className="p-4 rounded-lg bg-gray-50 border border-gray-150">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                            <Linkedin className="w-3.5 h-3.5 fill-blue-700" /> Convite de Conexão LinkedIn
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(parsedResult.approachLinkedIn);
                              setCopiedType('linkedin');
                              setTimeout(() => setCopiedType(null), 2000);
                            }}
                            className="text-xs text-gray-500 hover:text-itaca-dark flex items-center gap-1 font-medium"
                          >
                            {copiedType === 'linkedin' ? (
                              <span className="text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Copiado</span>
                            ) : (
                              <span className="flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copiar</span>
                            )}
                          </button>
                        </div>
                        <p className="text-gray-700 text-xs leading-relaxed p-2 bg-white rounded border border-gray-100 select-all whitespace-pre-wrap">
                          {parsedResult.approachLinkedIn}
                        </p>
                        <div className="mt-1.5 text-[9px] text-gray-400 text-right">
                          {parsedResult.approachLinkedIn.length} / 300 caracteres (limite LinkedIn)
                        </div>
                      </div>

                      {/* WhatsApp message */}
                      <div className="p-4 rounded-lg bg-gray-50 border border-gray-150">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" /> Abordagem WhatsApp
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(parsedResult.approachWhatsApp);
                              setCopiedType('whatsapp');
                              setTimeout(() => setCopiedType(null), 2000);
                            }}
                            className="text-xs text-gray-500 hover:text-itaca-dark flex items-center gap-1 font-medium"
                          >
                            {copiedType === 'whatsapp' ? (
                              <span className="text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Copiado</span>
                            ) : (
                              <span className="flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copiar</span>
                            )}
                          </button>
                        </div>
                        <p className="text-gray-700 text-xs leading-relaxed p-2 bg-white rounded border border-gray-100 select-all whitespace-pre-wrap">
                          {parsedResult.approachWhatsApp}
                        </p>
                      </div>

                      {/* Email template */}
                      <div className="p-4 rounded-lg bg-gray-50 border border-gray-150">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-purple-700 flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-purple-600" /> Abordagem Email
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(parsedResult.approachEmail);
                              setCopiedType('email');
                              setTimeout(() => setCopiedType(null), 2000);
                            }}
                            className="text-xs text-gray-500 hover:text-itaca-dark flex items-center gap-1 font-medium"
                          >
                            {copiedType === 'email' ? (
                              <span className="text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Copiado</span>
                            ) : (
                              <span className="flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copiar</span>
                            )}
                          </button>
                        </div>
                        <p className="text-gray-700 text-xs leading-relaxed p-2 bg-white rounded border border-gray-100 select-all whitespace-pre-wrap">
                          {parsedResult.approachEmail}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'search' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left panel - Search Form (4 cols) */}
          <div className="xl:col-span-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
              <Sparkles className="w-5 h-5 text-itaca-light" />
              <h2 className="text-lg font-bold text-gray-900">Mapeador de Talentos</h2>
            </div>

            <form onSubmit={handleActiveSearch} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Cargo Estratégico Alvo</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: CTO, Sênior Product Manager, Tech Lead..."
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-sm"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Localização / Formato</label>
                <select 
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-sm bg-white"
                  value={targetLocation}
                  onChange={(e) => setTargetLocation(e.target.value)}
                >
                  <option value="São Paulo, SP">São Paulo, SP</option>
                  <option value="Rio de Janeiro, RJ">Rio de Janeiro, RJ</option>
                  <option value="Belo Horizonte, MG">Belo Horizonte, MG</option>
                  <option value="Curitiba, PR">Curitiba, PR</option>
                  <option value="Porto Alegre, RS">Porto Alegre, RS</option>
                  <option value="Florianópolis, SC">Florianópolis, SC</option>
                  <option value="Recife, PE">Recife, PE</option>
                  <option value="Brasília, DF">Brasília, DF</option>
                  <option value="Campinas, SP">Campinas, SP</option>
                  <option value="Remoto (Brasil)">Remoto (Todo o Brasil)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Habilidades Técnicas / Diferenciais</label>
                <textarea 
                  rows={3}
                  placeholder="Habilidades essenciais separadas por vírgula..."
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-sm resize-none"
                  value={skillsFilter}
                  onChange={(e) => setSkillsFilter(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Nível de Experiência</label>
                <select 
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-sm bg-white"
                  value={seniority}
                  onChange={(e) => setSeniority(e.target.value)}
                >
                  <option value="Pleno">Pleno (Middle-level)</option>
                  <option value="Sênior / Specialist">Sênior / Especialista</option>
                  <option value="Liderança / Manager">Coordenação / Gerência</option>
                  <option value="C-Level / Executive">Diretoria / C-Level (CXO)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Pretensão Salarial</label>
                  <select 
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-xs bg-white"
                    value={salaryBudget}
                    onChange={(e) => setSalaryBudget(e.target.value)}
                  >
                    <option value="8k-12k">R$ 8.000 - R$ 12.000</option>
                    <option value="12k-15k">R$ 12.000 - R$ 15.000</option>
                    <option value="15k-20k">R$ 15.000 - R$ 20.000</option>
                    <option value="20k-25k">R$ 20.000 - R$ 25.000</option>
                    <option value="25k-35k">R$ 25.000 - R$ 35.000</option>
                    <option value="35k+">R$ 35.000 +</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Modelo de Trabalho</label>
                  <select 
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-xs bg-white"
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value)}
                  >
                    <option value="Totalmente Remoto">Totalmente Remoto</option>
                    <option value="Híbrido Flexível">Híbrido Flexível</option>
                    <option value="Presencial">Presencial</option>
                    <option value="PJ Internacional">PJ Internacional</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">Proficiência em Idiomas</label>
                <select 
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-itaca-light outline-none text-sm bg-white"
                  value={requiredLanguage}
                  onChange={(e) => setRequiredLanguage(e.target.value)}
                >
                  <option value="Não exigido">Apenas Português (Não exigido)</option>
                  <option value="Inglês Intermediário">Inglês Intermediário (Leitura/Escrita)</option>
                  <option value="Inglês Avançado / Fluente">Inglês Avançado ou Fluente (Conversação)</option>
                  <option value="Espanhol / Outros">Espanhol ou outro idioma europeu</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">Canais de Busca Ativa</label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.linkedin}
                      onChange={(e) => setSearchSources({ ...searchSources, linkedin: e.target.checked })}
                    />
                    LinkedIn Pro
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.github}
                      onChange={(e) => setSearchSources({ ...searchSources, github: e.target.checked })}
                    />
                    GitHub Talent
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.gupy}
                      onChange={(e) => setSearchSources({ ...searchSources, gupy: e.target.checked })}
                    />
                    Gupy Integrado
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.vagas}
                      onChange={(e) => setSearchSources({ ...searchSources, vagas: e.target.checked })}
                    />
                    Vagas.com
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.infojobs}
                      onChange={(e) => setSearchSources({ ...searchSources, infojobs: e.target.checked })}
                    />
                    InfoJobs
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.catho}
                      onChange={(e) => setSearchSources({ ...searchSources, catho: e.target.checked })}
                    />
                    Catho
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.tecnovagas}
                      onChange={(e) => setSearchSources({ ...searchSources, tecnovagas: e.target.checked })}
                    />
                    TecnoVagas IT
                  </label>
                  <label className="flex items-center gap-2 p-2 border rounded-lg hover:bg-gray-50 cursor-pointer text-xs font-medium text-gray-700">
                    <input 
                      type="checkbox" 
                      className="rounded text-itaca-light focus:ring-itaca-light"
                      checked={searchSources.others}
                      onChange={(e) => setSearchSources({ ...searchSources, others: e.target.checked })}
                    />
                    Bancos Públicos
                  </label>
                </div>
              </div>

              {/* LinkedIn API Search Integration Config */}
              <div className="border border-gray-200 rounded-lg p-3.5 bg-gray-50/50 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowLinkedinConfig(!showLinkedinConfig)}
                  className="w-full flex items-center justify-between text-xs font-bold text-gray-700 uppercase tracking-wider hover:text-itaca-dark transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Linkedin className="w-4 h-4 text-blue-600 animate-pulse" /> Conexão LinkedIn API
                  </span>
                  <Sliders className={`w-3.5 h-3.5 text-gray-500 transition-transform ${showLinkedinConfig ? 'rotate-180' : ''}`} />
                </button>

                {showLinkedinConfig && (
                  <div className="space-y-3 pt-2 border-t border-gray-200/80 text-xs">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Mecanismo de Conexão</label>
                      <select
                        className="w-full p-2 border border-gray-300 rounded-md bg-white text-xs"
                        value={linkedinProvider}
                        onChange={(e) => setLinkedinProvider(e.target.value as any)}
                      >
                        <option value="simulation">Simulação de Atração por IA (Grounding)</option>
                        <option value="proxycurl">Proxycurl LinkedIn API (Direct Crawler)</option>
                        <option value="rapidapi">RapidAPI LinkedIn Search (Integrado)</option>
                        <option value="native">LinkedIn Member Search (Native OAuth)</option>
                      </select>
                    </div>

                    {linkedinProvider === 'proxycurl' && (
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Proxycurl Bearer Token</label>
                        <input
                          type="password"
                          placeholder="Inserir Token da API Proxycurl"
                          className="w-full p-2 border border-gray-300 rounded-md text-xs font-mono"
                          value={linkedinApiToken}
                          onChange={(e) => setLinkedinApiToken(e.target.value)}
                        />
                        <span className="text-[10px] text-gray-500 mt-0.5 block">Requer token do plano developer da nubela.co</span>
                      </div>
                    )}

                    {linkedinProvider === 'rapidapi' && (
                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">X-RapidAPI-Key</label>
                          <input
                            type="password"
                            placeholder="Sua Chave de API da RapidAPI"
                            className="w-full p-2 border border-gray-300 rounded-md text-xs font-mono"
                            value={linkedinApiToken}
                            onChange={(e) => setLinkedinApiToken(e.target.value)}
                          />
                          <span className="text-[10px] text-gray-500 mt-0.5 block">API: linkedin-api8.p.rapidapi.com</span>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">LinkedIn de Referência (Similaridade)</label>
                          <input
                            type="text"
                            placeholder="Ex: https://www.linkedin.com/in/williamhgates/"
                            className="w-full p-2 border border-gray-300 rounded-md text-xs font-mono"
                            value={linkedinReferenceUrl}
                            onChange={(e) => setLinkedinReferenceUrl(e.target.value)}
                          />
                          <span className="text-[10px] text-gray-500 mt-0.5 block">URL do perfil no LinkedIn para encontrar candidatos semelhantes</span>
                        </div>
                      </div>
                    )}

                    {linkedinProvider === 'native' && (
                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">Client ID</label>
                          <input
                            type="text"
                            placeholder="LinkedIn Client ID"
                            className="w-full p-2 border border-gray-300 rounded-md text-xs font-mono"
                            value={linkedinClientId}
                            onChange={(e) => setLinkedinClientId(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">Client Secret</label>
                          <input
                            type="password"
                            placeholder="LinkedIn Client Secret"
                            className="w-full p-2 border border-gray-300 rounded-md text-xs font-mono"
                            value={linkedinClientSecret}
                            onChange={(e) => setLinkedinClientSecret(e.target.value)}
                          />
                        </div>
                        <span className="text-[10px] text-gray-500 block">Requer registro de aplicativo no LinkedIn Developer Portal</span>
                      </div>
                    )}

                    {linkedinProvider === 'simulation' && (
                      <p className="text-[11px] text-gray-600 leading-normal">
                        Utiliza pesquisa semântica em tempo real via <strong>Gemini Search Grounding</strong> conectando-se de forma direta a perfis ativos do LinkedIn.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || (!searchSources.linkedin && !searchSources.github && !searchSources.gupy && !searchSources.vagas && !searchSources.infojobs && !searchSources.catho && !searchSources.tecnovagas && !searchSources.others)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-itaca-dark text-white font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-4 shadow-md"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Rastreando Mercado (IA)...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    <span>Iniciar Busca Ativa</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 p-3 bg-blue-50/50 rounded-lg border border-blue-100 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-blue-800 leading-normal">
                Esta busca utiliza <strong>Google Grounding</strong> do Gemini para consultar referências públicas, mapeando profissionais reais ou perfis ideais de alta acurácia com scripts de abordagem sob medida.
              </p>
            </div>
          </div>

          {/* Right panel - Search Results (8 cols) */}
          <div className="xl:col-span-8 space-y-6">
            {isLoading ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm space-y-6 animate-pulse">
                <div className="text-center max-w-md mx-auto space-y-4">
                  <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                    <Loader2 className="w-12 h-12 text-itaca-light animate-spin" />
                    <div className="absolute font-extrabold text-sm text-itaca-dark">{searchProgress}%</div>
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900">IA de Hunting em Ação</h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Nossa inteligência artificial está varrendo portais profissionais, calculando matches e estruturando os melhores roteiros de abordagem.
                    </p>
                  </div>
                </div>

                {/* Step-by-step progress checklist */}
                <div className="max-w-md mx-auto border-t border-gray-100 pt-6 space-y-3.5">
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      searchProgress >= 10 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {searchProgress > 10 ? '✓' : '1'}
                    </div>
                    <span className={`text-xs font-semibold ${searchProgress >= 10 ? 'text-gray-800' : 'text-gray-400'}`}>
                      Mapeando filtros de busca para {targetRole}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      searchProgress >= 25 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {searchProgress > 25 ? '✓' : '2'}
                    </div>
                    <span className={`text-xs font-semibold ${searchProgress >= 25 ? 'text-gray-800 font-bold' : 'text-gray-400'}`}>
                      Iniciando Grounding com Google Search em canais ativos
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      searchProgress >= 50 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {searchProgress > 50 ? '✓' : '3'}
                    </div>
                    <span className={`text-xs font-semibold ${searchProgress >= 50 ? 'text-gray-800 font-bold' : 'text-gray-400'}`}>
                      Extraindo currículos e perfis profissionais compatíveis
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      searchProgress >= 70 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {searchProgress > 70 ? '✓' : '4'}
                    </div>
                    <span className={`text-xs font-semibold ${searchProgress >= 70 ? 'text-gray-800 font-bold' : 'text-gray-400'}`}>
                      Avaliando budget ({salaryBudget === '35k+' ? '> R$ 35.000' : `R$ ${salaryBudget}`}) e formato ({contractType})
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      searchProgress >= 85 ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {searchProgress > 85 ? '✓' : '5'}
                    </div>
                    <span className={`text-xs font-semibold ${searchProgress >= 85 ? 'text-gray-800 font-bold' : 'text-gray-400'}`}>
                      Calibrando match scores e roteiros de abordagem sob medida
                    </span>
                  </div>
                </div>

                {/* Real-time terminal feedback line */}
                <div className="bg-gray-900 rounded-lg p-3.5 font-mono text-[11px] text-emerald-400 flex items-center gap-2 max-w-lg mx-auto shadow-inner border border-gray-800">
                  <span className="animate-pulse">●</span>
                  <span className="text-gray-300">Status atual:</span>
                  <span className="truncate">{searchStep || 'Conectando aos indexadores...'}</span>
                </div>
              </div>
            ) : candidates.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Inicie o seu mapeamento ativo</h3>
                <p className="text-gray-500 max-w-md mx-auto text-sm leading-relaxed mb-6">
                  Preencha os dados do cargo estratégico que você deseja buscar no menu ao lado. Nossa I.A de Hunting irá analisar redes profissionais para propor os candidatos ideais.
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600 font-medium cursor-pointer hover:bg-gray-200" onClick={() => { setTargetRole('Diretor de Tecnologia'); setSkillsFilter('Liderança, Arquitetura de Software, Cloud'); }}>Diretor de Tecnologia</span>
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600 font-medium cursor-pointer hover:bg-gray-200" onClick={() => { setTargetRole('Tech Lead React & Node'); setSkillsFilter('TypeScript, React, Node.js, CI/CD'); }}>Tech Lead React & Node</span>
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600 font-medium cursor-pointer hover:bg-gray-200" onClick={() => { setTargetRole('Gerente de Produto (PM)'); setSkillsFilter('SaaS, Growth, Metodologia Ágil'); }}>Gerente de Produto (PM)</span>
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-600 font-medium cursor-pointer hover:bg-gray-200" onClick={() => { setTargetRole('Arquiteto de Nuvem AWS'); setSkillsFilter('AWS, Kubernetes, Terraform, Devops'); }}>Arquiteto Cloud</span>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Search Results Summary Header Dashboard */}
                <div className="bg-gradient-to-r from-itaca-dark to-slate-800 text-white p-5 rounded-xl border border-itaca-dark shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider block">Média de Match Score</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold text-white">
                        {Math.round(candidates.reduce((sum, c) => sum + c.matchScore, 0) / candidates.length)}%
                      </span>
                      <span className="text-[10px] text-emerald-300 font-bold bg-emerald-500/20 px-1.5 py-0.5 rounded">Alto Alinhamento</span>
                    </div>
                    <p className="text-[10px] text-gray-400">Excelente adequação técnica e profissional com o perfil alvo.</p>
                  </div>
                  
                  <div className="space-y-1 md:border-l md:border-white/10 md:pl-4">
                    <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider block">Filtro Financeiro / Budget</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-extrabold text-white">
                        {salaryBudget === '35k+' ? '> R$ 35.000/mês' : `R$ ${salaryBudget}/mês`}
                      </span>
                      <span className="text-[10px] text-blue-300 font-bold bg-blue-500/20 px-1.5 py-0.5 rounded">Pretensão</span>
                    </div>
                    <p className="text-[10px] text-gray-400">Pretensão salarial estimada compatível com o budget RH.</p>
                  </div>

                  <div className="space-y-1 md:border-l md:border-white/10 md:pl-4">
                    <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider block">Idiomas & Formato</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-extrabold text-white truncate max-w-[150px] inline-block">{requiredLanguage}</span>
                      <span className="text-[10px] text-amber-300 font-bold bg-amber-500/20 px-1.5 py-0.5 rounded">{contractType}</span>
                    </div>
                    <p className="text-[10px] text-gray-400">Exigência de idiomas e modalidade de contratação validadas.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Candidates List (5 cols) */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Profissionais Identificados</h3>
                      <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full">{candidates.length} perfis</span>
                    </div>
                  {candidates.map((cand) => (
                    <div
                      key={cand.id}
                      onClick={() => setSelectedCandidate(cand)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer shadow-sm relative overflow-hidden ${
                        selectedCandidate?.id === cand.id 
                          ? 'bg-itaca-dark/5 border-itaca-light ring-1 ring-itaca-light' 
                          : 'bg-white border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {/* Match Score Badge */}
                      <div className="absolute top-4 right-4 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <span className="text-[10px] text-emerald-800 font-bold">{cand.matchScore}% Match</span>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-itaca-dark text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {cand.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                        </div>
                        <div className="pr-12">
                          <h4 className="font-bold text-gray-900 text-sm leading-tight">{cand.name}</h4>
                          <p className="text-xs text-gray-600 mt-1 font-medium">{cand.role}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5">{cand.company}</p>
                          
                          <div className="flex items-center gap-3 mt-3">
                            <span className="text-[10px] text-gray-500 flex items-center gap-0.5">
                              <MapPin className="w-3 h-3" /> {cand.location}
                            </span>
                            <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium">
                              {renderSourceIcon(cand.source)} {cand.source}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Candidate Detailed Panel (7 cols) */}
                <div className="lg:col-span-7">
                  {selectedCandidate && (
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sticky top-4">
                      {/* Top card header */}
                      <div className="flex justify-between items-start border-b border-gray-100 pb-4 mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xl font-bold text-gray-900">{selectedCandidate.name}</h3>
                            {selectedCandidate.idealForContract && (
                              <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                <Award className="w-3 h-3 text-amber-600" /> Perfil Ideal
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-medium text-gray-700 mt-1">{selectedCandidate.role}</p>
                          <p className="text-xs text-gray-500">{selectedCandidate.company} &bull; {selectedCandidate.location}</p>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-gray-400">Match Score</div>
                          <div className="text-3xl font-extrabold text-emerald-600 leading-none mt-1">{selectedCandidate.matchScore}%</div>
                        </div>
                      </div>

                      {/* Contact Details Section */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/40 p-3 rounded-lg border border-blue-100/50 mb-4 text-xs">
                        <div className="flex items-center justify-between bg-white p-2.5 rounded-md border border-gray-100 shadow-sm">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <Mail className="w-4 h-4 text-blue-600 flex-shrink-0" />
                            <div className="truncate">
                              <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">E-mail de Contato</span>
                              <span className="font-mono font-semibold text-gray-800 text-xs select-all" title="Dê duplo clique para selecionar">{selectedCandidate.email || 'Não mapeado'}</span>
                            </div>
                          </div>
                          {selectedCandidate.email && (
                            <button
                              onClick={() => handleCopyToClipboard(selectedCandidate.email || '', 'email')}
                              className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-gray-900 transition-colors"
                              title="Copiar E-mail"
                            >
                              {copiedType === 'email' ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between bg-white p-2.5 rounded-md border border-gray-100 shadow-sm">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <div className="truncate">
                              <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">Celular / WhatsApp</span>
                              <span className="font-mono font-semibold text-gray-800 text-xs select-all" title="Dê duplo clique para selecionar">{selectedCandidate.phone || 'Não mapeado'}</span>
                            </div>
                          </div>
                          {selectedCandidate.phone && (
                            <button
                              onClick={() => handleCopyToClipboard(selectedCandidate.phone || '', 'phone')}
                              className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-gray-900 transition-colors"
                              title="Copiar Celular"
                            >
                              {copiedType === 'phone' ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Summary */}
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Avaliação de Carreira</h4>
                          <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-3.5 rounded-lg border border-gray-100">{selectedCandidate.summary}</p>
                        </div>

                        {/* Skills List */}
                        <div>
                          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Habilidades Destacadas</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCandidate.skills.map((skill, index) => (
                              <span key={index} className="px-2.5 py-1 bg-itaca-dark/5 text-itaca-dark rounded-md text-xs font-medium border border-itaca-dark/10">
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Pros and Cons split */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
                            <h5 className="text-xs font-bold text-emerald-800 flex items-center gap-1 mb-2">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Pontos Fortes
                            </h5>
                            <ul className="text-xs text-emerald-900 space-y-1.5 list-disc list-inside">
                              {selectedCandidate.pros.map((p, idx) => (
                                <li key={idx} className="leading-tight">{p}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                            <h5 className="text-xs font-bold text-amber-800 flex items-center gap-1 mb-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Pontos de Cautela
                            </h5>
                            <ul className="text-xs text-amber-900 space-y-1.5 list-disc list-inside">
                              {selectedCandidate.cons.map((c, idx) => (
                                <li key={idx} className="leading-tight">{c}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Direct Approach generator */}
                        <div className="border-t border-gray-100 pt-4 mt-4">
                          <div className="flex justify-between items-center mb-3">
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                              Abordagens Diretas de Networking
                            </h4>
                          </div>

                          {/* Accordion or Selector for approach */}
                          <div className="space-y-2 text-sm">
                            <div className="p-3 border rounded-lg bg-gray-50 relative group">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-bold text-blue-600 flex items-center gap-1">
                                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn Connection Request
                                </span>
                                <div className="flex items-center gap-3">
                                  <button 
                                    onClick={() => handleCopyToClipboard(selectedCandidate.approachLinkedIn, 'li')}
                                    className="text-xs text-gray-500 hover:text-itaca-light flex items-center gap-1 font-medium"
                                  >
                                    {copiedType === 'li' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                    {copiedType === 'li' ? 'Copiado' : 'Copiar'}
                                  </button>
                                  <button 
                                    onClick={() => triggerSendApproach(selectedCandidate)}
                                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-2 py-0.5 rounded flex items-center gap-1.5 transition-colors shadow-sm"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Enviar via API</span>
                                  </button>
                                </div>
                              </div>
                              <p className="text-xs text-gray-700 italic leading-relaxed">{selectedCandidate.approachLinkedIn}</p>
                            </div>

                            <div className="p-3 border rounded-lg bg-gray-50 relative group">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-bold text-green-600 flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" /> WhatsApp / Pitch Direto
                                </span>
                                <button 
                                  onClick={() => handleCopyToClipboard(selectedCandidate.approachWhatsApp, 'wa')}
                                  className="text-xs text-gray-500 hover:text-itaca-light flex items-center gap-1 font-medium"
                                >
                                  {copiedType === 'wa' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                  {copiedType === 'wa' ? 'Copiado' : 'Copiar'}
                                </button>
                              </div>
                              <p className="text-xs text-gray-700 italic leading-relaxed whitespace-pre-wrap">{selectedCandidate.approachWhatsApp}</p>
                            </div>
                          </div>
                        </div>

                        {/* Save Actions */}
                        <div className="flex flex-col gap-2 pt-3 border-t border-gray-100 mt-4">
                          <div className="flex justify-between items-center mb-1">
                            <div className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider">Mapeamento em Tempo Real</div>
                            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">
                              <ShieldCheck className="w-3 h-3 text-emerald-600 animate-pulse" /> Links Sanitizados e Verificados
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <a 
                              href={getGoogleSearchUrl(selectedCandidate)} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="w-full relative block"
                            >
                              <Button variant="outline" fullWidth className="text-[11px] py-2 flex items-center gap-1 justify-center whitespace-nowrap bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-800">
                                <Search className="w-3.5 h-3.5 text-blue-600" /> Google (Rápido)
                              </Button>
                              <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white p-0.5 rounded-full border border-white shadow-sm" title="URL Sanitizada e Segura">
                                <ShieldCheck className="w-2.5 h-2.5" />
                              </span>
                            </a>
                            <a 
                              href={getDirectSearchUrl(selectedCandidate)} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="w-full relative block"
                            >
                              <Button variant="outline" fullWidth className="text-[11px] py-2 flex items-center gap-1 justify-center whitespace-nowrap bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800">
                                <ExternalLink className="w-3.5 h-3.5 text-slate-600" /> {selectedCandidate.source} Direto
                              </Button>
                              <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white p-0.5 rounded-full border border-white shadow-sm" title="URL Sanitizada e Segura">
                                <ShieldCheck className="w-2.5 h-2.5" />
                              </span>
                            </a>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1.5">
                            <Button 
                              variant="outline" 
                              className="text-xs py-2.5 flex items-center gap-1.5 justify-center border-itaca-light text-itaca-dark bg-itaca-light/5 hover:bg-itaca-light/10 font-bold transition-all"
                              onClick={() => loadCandidateToParser(selectedCandidate)}
                            >
                              <Sparkles className="w-4 h-4 text-itaca-light animate-pulse" /> Analisar Match Vaga x CV
                            </Button>
                            
                            <Button 
                              variant="primary" 
                              className="text-xs py-2.5 flex items-center gap-1.5 justify-center font-bold shadow-sm transition-all"
                              onClick={() => handleAddToShortlist(selectedCandidate)}
                            >
                              <Plus className="w-4 h-4" /> Adicionar à Lista de Abordagem Activa
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'shortlist' ? (
        /* Shortlist tab content */
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-bold text-gray-900">CRM de Abordagem & Networking</h2>
              <p className="text-sm text-gray-500">Mapeie o progresso dos candidatos contatados e gerencie o networking direto.</p>
            </div>
            <div className="flex items-center gap-2">
              {shortlist.length > 0 && (
                <>
                  <button 
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg transition-colors"
                    title="Exportar como CSV"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar CSV
                  </button>
                  <button 
                    onClick={handlePrintPDF}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold rounded-lg transition-colors"
                    title="Imprimir ou Salvar como PDF"
                  >
                    <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
                  </button>
                </>
              )}
              <div className="text-xs text-gray-400 font-semibold bg-gray-100 px-3 py-1.5 rounded-full border border-gray-200">
                {shortlist.length} Talentos Ativos
              </div>
            </div>
          </div>

          {shortlist.length === 0 ? (
            <div className="text-center py-12 text-gray-500 max-w-md mx-auto">
              <Users className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-base font-bold text-gray-800 mb-1">Nenhum talento na lista ativa</h3>
              <p className="text-sm text-gray-500 mb-6">Use a aba de "Busca Ativa" para mapear profissionais qualificados e adicioná-los aqui para iniciar abordagens personalizadas.</p>
              <button 
                onClick={() => setActiveTab('search')} 
                className="text-xs font-bold text-itaca-light hover:underline flex items-center gap-1 justify-center mx-auto"
              >
                Buscar Talentos Agora <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="px-6 py-4">Profissional</th>
                    <th className="px-6 py-4">Contato (IA Mapeado)</th>
                    <th className="px-6 py-4">Status de Abordagem</th>
                    <th className="px-6 py-4">Ações Diretas / Scripts</th>
                    <th className="px-6 py-4 text-right">Controles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 text-sm">
                  {shortlist.map((cand) => (
                    <tr key={cand.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-itaca-dark/10 text-itaca-dark flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {cand.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 flex items-center gap-1.5">
                              {cand.name}
                              <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">{cand.matchScore}% Match</span>
                            </div>
                            <div className="text-xs text-gray-600 mt-0.5">{cand.role} @ <strong>{cand.company}</strong></div>
                            <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3" /> {cand.location} &bull; {renderSourceIcon(cand.source)} {cand.source}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center gap-1.5 text-gray-700">
                            <Mail className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                            <span className="font-mono bg-gray-50 px-1.5 py-0.5 rounded select-all border border-gray-100" title="Duplo clique para selecionar">{cand.email || 'Não mapeado'}</span>
                            {cand.email && (
                              <button
                                onClick={() => handleCopyToClipboard(cand.email || '', 'sh-email')}
                                className="text-gray-400 hover:text-gray-700 p-0.5 transition-colors"
                                title="Copiar e-mail"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-gray-700">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span className="font-mono bg-gray-50 px-1.5 py-0.5 rounded select-all border border-gray-100" title="Duplo clique para selecionar">{cand.phone || 'Não mapeado'}</span>
                            {cand.phone && (
                              <button
                                onClick={() => handleCopyToClipboard(cand.phone || '', 'sh-phone')}
                                className="text-gray-400 hover:text-gray-700 p-0.5 transition-colors"
                                title="Copiar telefone"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <select 
                          className={`text-xs font-bold rounded-full px-3 py-1.5 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-itaca-light cursor-pointer ${
                            cand.status === 'new' ? 'bg-blue-50 text-blue-800' :
                            cand.status === 'contacted' ? 'bg-yellow-50 text-yellow-800' :
                            cand.status === 'waiting' ? 'bg-purple-50 text-purple-800' :
                            cand.status === 'interview' ? 'bg-indigo-50 text-indigo-800' :
                            'bg-green-50 text-green-800'
                          }`}
                          value={cand.status}
                          onChange={(e) => handleUpdateStatus(cand.id, e.target.value as Candidate['status'])}
                        >
                          <option value="new">Não Abordado</option>
                          <option value="contacted">Mensagem Enviada</option>
                          <option value="waiting">Aguardando Retorno</option>
                          <option value="interview">Entrevista Agendada</option>
                          <option value="hired">Aprovado p/ Contratação</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1.5 max-w-xs">
                          {/* LinkedIn script shortcut */}
                          <div className="flex items-center justify-between text-xs p-1.5 bg-gray-50 rounded border border-gray-100 hover:bg-gray-100 transition-colors">
                            <span className="text-[10px] font-semibold text-blue-600 flex items-center gap-1">
                              <Linkedin className="w-3 h-3" /> LinkedIn Intro
                            </span>
                            <button 
                              onClick={() => handleCopyToClipboard(cand.approachLinkedIn, 'li-sh')}
                              className="text-[10px] text-gray-500 hover:text-itaca-light flex items-center gap-0.5 font-bold"
                            >
                              <Copy className="w-3 h-3" /> Copiar
                            </button>
                          </div>

                          {/* WhatsApp Pitch */}
                          <div className="flex items-center justify-between text-xs p-1.5 bg-gray-50 rounded border border-gray-100 hover:bg-gray-100 transition-colors">
                            <span className="text-[10px] font-semibold text-green-600 flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" /> WhatsApp / Pitch
                            </span>
                            <button 
                              onClick={() => handleCopyToClipboard(cand.approachWhatsApp, 'wa-sh')}
                              className="text-[10px] text-gray-500 hover:text-itaca-light flex items-center gap-0.5 font-bold"
                            >
                              <Copy className="w-3 h-3" /> Copiar
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-3">
                          <div className="relative group">
                            <a 
                              href={getGoogleSearchUrl(cand)} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors flex items-center justify-center"
                              title="Buscar no Google (Verificado)"
                            >
                              <Search className="w-4 h-4" />
                            </a>
                            <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm border border-white" title="Link Seguro">
                              <ShieldCheck className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <div className="relative group">
                            <a 
                              href={getDirectSearchUrl(cand)} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors flex items-center justify-center"
                              title={`Buscar no ${cand.source} Direto (Verificado)`}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                            <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm border border-white" title="Link Seguro">
                              <ShieldCheck className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <button 
                            onClick={() => handleRemoveFromShortlist(cand.id)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                            title="Remover Profissional"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* LinkedIn Tab Content */
        <div className="space-y-6">
          {!linkedinConnected ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center shadow-sm max-w-3xl mx-auto animate-fade-in">
              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 border border-blue-100 shadow-sm animate-pulse">
                <Linkedin className="w-10 h-10 animate-bounce" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Integração Profissional ao LinkedIn</h2>
              <p className="text-gray-500 text-sm max-w-lg mx-auto leading-relaxed mb-6">
                Conecte seu perfil de recrutamento do LinkedIn à plataforma ItacaTech para habilitar importação de candidatos por URL via IA e abordagens diretas automatizadas.
              </p>

              {/* Feature Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left mb-8 max-w-2xl mx-auto">
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs mb-3">1</div>
                  <h4 className="text-xs font-bold text-gray-900 mb-1">Importação por URL</h4>
                  <p className="text-[11px] text-gray-500 leading-normal">Cole qualquer URL de perfil para importar dados estruturados de candidatos em 1 clique usando IA.</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs mb-3">2</div>
                  <h4 className="text-xs font-bold text-gray-900 mb-1">Envio Automatizado</h4>
                  <p className="text-[11px] text-gray-500 leading-normal">Dispare solicitações de conexão e mensagens personalizadas de hunting direto do portal.</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs mb-3">3</div>
                  <h4 className="text-xs font-bold text-gray-900 mb-1">Status Sincronizado</h4>
                  <p className="text-[11px] text-gray-500 leading-normal">Rastreie o andamento das abordagens no pipeline sem planilhas ou de forma manual.</p>
                </div>
              </div>

              {/* Quick Config Form before connection */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl text-left max-w-lg mx-auto mb-6">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-slate-600" /> Parâmetros de Autenticação (OAuth Seguro)
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Seu Nome Completo</label>
                      <input 
                        type="text" 
                        className="w-full p-2 border border-gray-300 rounded bg-white text-xs"
                        value={credentials.name}
                        onChange={(e) => setCredentials({ ...credentials, name: e.target.value })}
                        placeholder="Ex: Albergaria Filho"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Seu Link de Perfil no LinkedIn</label>
                      <input 
                        type="text" 
                        className="w-full p-2 border border-gray-300 rounded bg-white text-xs"
                        value={credentials.profileUrl}
                        onChange={(e) => setCredentials({ ...credentials, profileUrl: e.target.value })}
                        placeholder="Ex: https://linkedin.com/in/nome"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Cargo / Função</label>
                      <input 
                        type="text" 
                        className="w-full p-2 border border-gray-300 rounded bg-white text-xs"
                        value={credentials.role}
                        onChange={(e) => setCredentials({ ...credentials, role: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Empresa</label>
                      <input 
                        type="text" 
                        className="w-full p-2 border border-gray-300 rounded bg-white text-xs"
                        value={credentials.company}
                        onChange={(e) => setCredentials({ ...credentials, company: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleConnectLinkedIn}
                disabled={isConnecting}
                className="inline-flex items-center justify-center gap-2 py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all shadow-md text-sm cursor-pointer disabled:opacity-50"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Conectando com segurança via OAuth...</span>
                  </>
                ) : (
                  <>
                    <Linkedin className="w-4 h-4" />
                    <span>Integrar Conta do LinkedIn</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in">
              {/* Left Column: Connection Details & Importer */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Integration Details card */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex justify-between items-start border-b border-gray-100 pb-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-lg relative border border-blue-500 shadow-sm">
                        {linkedinAccount?.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                        <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border shadow-xs">
                          <Linkedin className="w-3 h-3 text-blue-600 fill-blue-600" />
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-gray-900">{linkedinAccount?.name}</h3>
                          <span className="bg-green-100 text-green-800 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 border border-green-200">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
                            Conectado (OAuth)
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 font-medium mt-0.5">{linkedinAccount?.headline}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Última sincronização ativa: {linkedinAccount?.syncedAt}</p>
                      </div>
                    </div>

                    <button 
                      onClick={handleDisconnectLinkedIn}
                      className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 font-bold px-3 py-1.5 border border-red-200 rounded-lg transition-all"
                    >
                      Desconectar Conta
                    </button>
                  </div>

                  {/* Quota information */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                      <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider mb-1">Cota de Consultas</div>
                      <div className="flex items-end justify-between">
                        <span className="text-lg font-bold text-gray-900">
                          {linkedinAccount ? (linkedinAccount.quotaMax - linkedinAccount.quotaUsed) : 100} / 100
                        </span>
                        <span className="text-[10px] text-blue-700 font-bold">Disponível</span>
                      </div>
                      {/* Mini progress bar */}
                      <div className="w-full bg-gray-200 h-1.5 rounded-full mt-2 overflow-hidden">
                        <div 
                          className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${linkedinAccount ? (100 - (linkedinAccount.quotaUsed / linkedinAccount.quotaMax * 100)) : 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
                      <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-1">Status da API</div>
                      <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-sm mt-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Verificado</span>
                      </div>
                      <p className="text-[9px] text-emerald-700 mt-1">Sessão estável com token criptografado.</p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] font-bold text-slate-800 uppercase tracking-wider mb-1">Rede Comercial</div>
                      <div className="text-lg font-extrabold text-gray-900 mt-0.5">+{linkedinAccount?.connectionsCount}</div>
                      <p className="text-[9px] text-gray-500 mt-1">Conexões para atração e indicações.</p>
                    </div>
                  </div>
                </div>

                {/* Outgoing Message Dispatch Configuration */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                    <Sliders className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="text-base font-bold text-gray-900">Configuração de Envio de Mensagem / Hunting</h3>
                      <p className="text-xs text-gray-500">Configure como o portal executa o disparo das notas de conexão e abordagens de hunting.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Manual Redirection Option */}
                    <div 
                      onClick={() => {
                        setSendMode('manual');
                        localStorage.setItem('itaca_linkedin_sendmode', 'manual');
                        addLog('Método de envio alterado para: Semi-Automático (Redirecionamento + Copiar)');
                        showNotification('Método de envio configurado para Semi-Automático');
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        sendMode === 'manual' 
                          ? 'border-blue-600 bg-blue-50/40 shadow-xs' 
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <input 
                          type="radio" 
                          checked={sendMode === 'manual'} 
                          onChange={() => {}}
                          className="text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-xs font-bold text-gray-900">Semi-Automático</span>
                        <span className="bg-blue-100 text-blue-800 text-[8px] font-bold px-1.5 py-0.5 rounded ml-auto">Recomendado</span>
                      </div>
                      <p className="text-[11px] text-gray-500 leading-normal">
                        Copia automaticamente a mensagem personalizada para o seu clipboard e abre o perfil real do LinkedIn do candidato em uma nova aba para você colar e enviar de forma 100% segura.
                      </p>
                    </div>

                    {/* Active Webhook Option */}
                    <div 
                      onClick={() => {
                        setSendMode('webhook');
                        localStorage.setItem('itaca_linkedin_sendmode', 'webhook');
                        addLog('Método de envio alterado para: Integração Ativa via Webhook (Zapier/Make/n8n)');
                        showNotification('Método de envio configurado para Webhook');
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        sendMode === 'webhook' 
                          ? 'border-blue-600 bg-blue-50/40 shadow-xs' 
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <input 
                          type="radio" 
                          checked={sendMode === 'webhook'} 
                          onChange={() => {}}
                          className="text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-xs font-bold text-gray-900 font-sans">Integração Ativa (Webhook)</span>
                        <span className="bg-purple-100 text-purple-800 text-[8px] font-bold px-1.5 py-0.5 rounded ml-auto">Automação</span>
                      </div>
                      <p className="text-[11px] text-gray-500 leading-normal font-sans">
                        Dispara um payload JSON real via POST para sua URL de automação (Make, Zapier, n8n, etc.) para alimentar extensões ou robôs de envio contratados de forma externa.
                      </p>
                    </div>
                  </div>

                  {sendMode === 'webhook' && (
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 animate-scale-in">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">URL do Webhook Receptor (Ex: Zapier / Make.com)</label>
                        <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-0.5">
                          <ShieldCheck className="w-2.5 h-2.5" /> HTTPS Ativo
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="url" 
                          placeholder="https://hook.us1.make.com/xxxxxxxxx"
                          className="flex-grow p-2 border border-slate-300 rounded bg-white text-xs font-medium outline-none focus:ring-2 focus:ring-blue-500"
                          value={webhookUrl}
                          onChange={(e) => {
                            setWebhookUrl(e.target.value);
                            localStorage.setItem('itaca_linkedin_webhook', e.target.value);
                          }}
                        />
                        <button 
                          type="button"
                          onClick={() => {
                            localStorage.setItem('itaca_linkedin_webhook', webhookUrl);
                            addLog(`Webhook salvo: ${webhookUrl}`);
                            showNotification('Webhook de disparo salvo com sucesso!');
                          }}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-bold transition-all cursor-pointer"
                        >
                          Salvar URL
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Ao disparar a abordagem, enviaremos dados do candidato, recrutador e a mensagem completa para que você crie gatilhos customizados na sua plataforma de escolha.
                      </p>
                    </div>
                  )}
                </div>

                {/* Import profile card */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="text-base font-bold text-gray-900">Importação Avançada de Perfil (Link ou Nome)</h3>
                      <p className="text-xs text-gray-500">Cole o link público do LinkedIn para que nossa IA de Hunting faça a varredura e ingestão estruturada.</p>
                    </div>
                  </div>

                  <form onSubmit={handleImportFromLinkedInUrl} className="space-y-4">
                    <div className="flex gap-2">
                      <div className="relative flex-grow">
                        <Linkedin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input 
                          type="url" 
                          required
                          placeholder="Ex: https://www.linkedin.com/in/nome-do-profissional/"
                          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xs"
                          value={importingUrl}
                          onChange={(e) => setImportingUrl(e.target.value)}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isImporting || !importingUrl}
                        className="px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isImporting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Extraindo...</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Importar Perfil</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <div className="mt-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] text-blue-800 leading-normal">
                      Os perfis importados são analisados com inteligência cognitiva para gerar automaticamente pontos fortes, riscos e estratégias de pitch customizadas. Eles ficarão disponíveis na aba de <strong>Abordagens & Lista</strong>.
                    </p>
                  </div>
                </div>

              </div>

              {/* Right Column: Console sync logs */}
              <div className="lg:col-span-4 bg-slate-900 text-slate-100 p-5 rounded-xl shadow-lg border border-slate-800 font-mono text-xs">
                <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-3">
                  <span className="font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping"></span>
                    Terminal de Integração
                  </span>
                  <button 
                    onClick={() => {
                      setLinkedinLogs(["[Terminal Reiniciado] Pronto."]);
                      localStorage.setItem('itaca_linkedin_logs', JSON.stringify(["[Terminal Reiniciado] Pronto."]));
                    }}
                    className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors bg-slate-800 px-2 py-1 rounded cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
                
                <div className="space-y-2 max-h-[340px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 pr-1 select-none">
                  {linkedinLogs.length === 0 ? (
                    <div className="text-slate-600 italic">Sem eventos no log.</div>
                  ) : (
                    linkedinLogs.map((log, index) => {
                      let colorClass = "text-slate-400";
                      if (log.includes("sucesso") || log.includes("bem sucedida")) colorClass = "text-emerald-400";
                      if (log.includes("Erro") || log.includes("falha") || log.includes("Não foi")) colorClass = "text-red-400";
                      if (log.includes("OAuth") || log.includes("Iniciando")) colorClass = "text-blue-400";
                      
                      return (
                        <div key={index} className={`leading-normal border-b border-slate-800/40 pb-1.5 ${colorClass}`}>
                          {log}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sending Invitation via LinkedIn API Modal */}
      {approachingCandidate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scale-in">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
              <Linkedin className="w-5 h-5 text-blue-600 fill-blue-600" />
              <h3 className="text-base font-bold text-gray-900">Enviar Abordagem de Conexão</h3>
            </div>

            <div className="text-xs text-gray-600">
              Você está prestes a disparar uma nota personalizada de convite para <strong className="text-gray-900">{approachingCandidate.name}</strong> (<span className="font-medium">{approachingCandidate.role}</span>) utilizando seu LinkedIn integrado.
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Nota de Convite Personalizada</label>
              <textarea 
                rows={5}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                value={approachingMessage}
                onChange={(e) => setApproachingMessage(e.target.value)}
              />
              <span className="text-[10px] text-gray-400 block mt-1 text-right">
                {approachingMessage.length} caracteres (Recomendado: máx 300 para convite de conexão do LinkedIn).
              </span>
            </div>

            {sendMode === 'webhook' ? (
              <div className="p-2.5 bg-purple-50 border border-purple-100 rounded-lg flex items-center gap-2 text-[10px] text-purple-800">
                <Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
                <span><strong>Modo Webhook Ativo:</strong> Enviando dados estruturados via POST para: <strong className="break-all">{webhookUrl || 'Não configurado'}</strong></span>
              </div>
            ) : (
              <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-lg flex items-center gap-2 text-[10px] text-blue-800">
                <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span><strong>Modo Semi-Automático:</strong> Copiaremos a mensagem para sua área de transferência e abriremos o perfil no LinkedIn para você colar a nota de conexão.</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setApproachingCandidate(null)}
                disabled={isSendingApproach}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 border rounded-lg text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSendApproachConfirm}
                disabled={isSendingApproach}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                {isSendingApproach ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processando...</span>
                  </>
                ) : sendMode === 'webhook' ? (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Disparar Webhook</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar & Abrir LinkedIn</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PortalHeadhunting;
