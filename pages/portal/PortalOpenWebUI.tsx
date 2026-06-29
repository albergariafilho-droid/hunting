import React, { useState } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { ExternalLink, AlertTriangle, Globe } from 'lucide-react';
import Button from '../../components/Button';
import { Link } from 'react-router-dom';

const PortalOpenWebUI: React.FC = () => {
  const { openWebuiUrl } = useSettings();
  const [loadError, setLoadError] = useState(false);

  // Fallback URL or configured URL
  const targetUrl = openWebuiUrl || 'http://localhost:3000'; 

  if (!openWebuiUrl) {
      return (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
              <div className="bg-blue-50 p-6 rounded-full mb-6">
                  <Globe className="w-12 h-12 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Integração Open WebUI</h2>
              <p className="text-gray-500 max-w-md mb-8">
                  Para acessar a interface avançada de chat, configure a URL do seu servidor Open WebUI nas configurações.
              </p>
              <Link to="/portal/settings">
                  <Button variant="primary">
                      Configurar Agora
                  </Button>
              </Link>
          </div>
      );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden relative">
      {/* Header */}
      <div className="bg-gray-50 border-b border-gray-200 p-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700">Open WebUI Conectado</span>
              <span className="text-xs text-gray-400">({targetUrl})</span>
          </div>
          <a 
            href={targetUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-gray-500 hover:text-itaca-light transition-colors"
            title="Abrir em nova aba"
          >
              <ExternalLink className="w-4 h-4" />
          </a>
      </div>

      {/* Iframe Container */}
      <div className="flex-1 relative bg-gray-100">
          {!loadError ? (
            <iframe 
                src={targetUrl}
                className="w-full h-full border-none"
                title="Open WebUI Interface"
                onError={() => setLoadError(true)}
                allow="microphone; camera; clipboard-read; clipboard-write"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                <AlertTriangle className="w-12 h-12 text-yellow-500 mb-4" />
                <h3 className="text-lg font-bold text-gray-900">Não foi possível carregar</h3>
                <p className="text-gray-500 mb-4 max-w-sm">
                    O servidor em <strong>{targetUrl}</strong> recusou a conexão ou não permite ser exibido aqui.
                </p>
                <div className="flex gap-3">
                    <Button variant="white" onClick={() => setLoadError(false)}>Tentar Novamente</Button>
                    <a href={targetUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="primary">Abrir em Nova Aba</Button>
                    </a>
                </div>
            </div>
          )}
          
          {/* Overlay info for security restrictions */}
          <div className="absolute bottom-4 right-4 max-w-xs bg-black/70 text-white text-xs p-3 rounded-lg backdrop-blur-sm pointer-events-none opacity-50 hover:opacity-100 transition-opacity">
              Nota: Se a tela ficar branca, seu navegador pode estar bloqueando conteúdo misto (HTTP em HTTPS) ou o servidor do Open WebUI bloqueia iframes.
          </div>
      </div>
    </div>
  );
};

export default PortalOpenWebUI;