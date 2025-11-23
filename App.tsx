import { useState, useEffect } from 'react';
import { 
  Mic, Upload, Sparkles, 
  Settings2, ChevronRight, FileAudio,
  Plus, Trash2, X, Check, Command, AudioLines,
  MonitorPlay, TextQuote
} from 'lucide-react';
import { generateMinutes } from './services/geminiService';
import { MeetingMinutes, InputMode, ProcessingStatus, GenerationConfig, Template } from './types';
import { MoMView } from './components/MoMView';
import { Recorder } from './components/Recorder';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'standard',
    name: 'Standard Meeting',
    description: 'Balanced detail covering all key aspects.',
    prompt: 'Provide a balanced summary. Capture key decisions and action items clearly. Include a brief executive summary.'
  },
  {
    id: 'detailed',
    name: 'Detailed Record',
    description: 'Comprehensive logging of discussion points.',
    prompt: 'Be extremely detailed. Capture nuances of the discussion in the summary. List every single decision made. Ensure action items are exhaustive.'
  },
  {
    id: 'executive',
    name: 'Executive Brief',
    description: 'High-level overview for leadership.',
    prompt: 'Focus on brevity and impact. The summary should be high-level and strategic. Only include high-priority action items and major decisions. Avoid operational details.'
  },
  {
    id: 'technical',
    name: 'Technical Sync',
    description: 'Focus on blockers and technical tasks.',
    prompt: 'Focus on technical details, architecture decisions, and blockers. Action items should include specific technical tasks. Mood should reflect team velocity and confidence.'
  }
];

function App() {
  const [inputMode, setInputMode] = useState<InputMode>(InputMode.TEXT);
  const [textInput, setTextInput] = useState('');
  const [audioFile, setAudioFile] = useState<{ name: string; data: string; mimeType: string } | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [result, setResult] = useState<MeetingMinutes | null>(null);
  
  // Template State
  const [templates, setTemplates] = useState<Template[]>(DEFAULT_TEMPLATES);
  const [config, setConfig] = useState<GenerationConfig>({
    meetingType: 'General',
    templateId: 'standard'
  });
  
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [newTemplate, setNewTemplate] = useState<{name: string, description: string, prompt: string}>({
    name: '', description: '', prompt: ''
  });

  // Load custom templates from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('custom_mom_templates');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setTemplates([...DEFAULT_TEMPLATES, ...parsed]);
      } catch (e) {
        console.error("Failed to load templates", e);
      }
    }
  }, []);

  const saveCustomTemplate = () => {
    if (!newTemplate.name || !newTemplate.prompt) {
      alert("Name and Prompt are required");
      return;
    }
    const template: Template = {
      id: `custom_${Date.now()}`,
      name: newTemplate.name,
      description: newTemplate.description || 'Custom user template',
      prompt: newTemplate.prompt,
      isCustom: true
    };
    
    const updatedTemplates = [...templates, template];
    setTemplates(updatedTemplates);
    
    const customOnly = updatedTemplates.filter(t => t.isCustom);
    localStorage.setItem('custom_mom_templates', JSON.stringify(customOnly));
    
    setConfig(prev => ({ ...prev, templateId: template.id }));
    setShowCreateTemplate(false);
    setNewTemplate({ name: '', description: '', prompt: '' });
  };

  const deleteTemplate = (id: string, e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this template?")) {
      const updated = templates.filter(t => t.id !== id);
      setTemplates(updated);
      const customOnly = updated.filter(t => t.isCustom);
      localStorage.setItem('custom_mom_templates', JSON.stringify(customOnly));
      
      if (config.templateId === id) {
        setConfig(prev => ({ ...prev, templateId: 'standard' }));
      }
    }
  };

  const handleFileUpload = async (event: { target: { files?: FileList | null } }) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('text/')) {
        const text = await file.text();
        setTextInput(text);
        setInputMode(InputMode.TEXT);
    } else if (file.type.startsWith('audio/')) {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            setAudioFile({
                name: file.name,
                data: base64,
                mimeType: file.type
            });
            setInputMode(InputMode.AUDIO_UPLOAD);
        };
    } else {
        alert("Please upload a text file or an audio file.");
    }
  };

  const handleGenerate = async () => {
    if ((inputMode === InputMode.TEXT && !textInput.trim()) || 
        (inputMode === InputMode.AUDIO_UPLOAD && !audioFile)) {
      alert("Please provide input first.");
      return;
    }

    setStatus(ProcessingStatus.PROCESSING);
    try {
      let content: string | { data: string; mimeType: string };
      
      if (inputMode === InputMode.TEXT) {
        content = textInput;
      } else if (inputMode === InputMode.AUDIO_UPLOAD && audioFile) {
        content = { data: audioFile.data, mimeType: audioFile.mimeType };
      } else {
        throw new Error("Invalid input state");
      }

      const selectedTemplate = templates.find(t => t.id === config.templateId) || DEFAULT_TEMPLATES[0];
      const minutes = await generateMinutes(content, config.meetingType, selectedTemplate.prompt);
      setResult(minutes);
      setStatus(ProcessingStatus.COMPLETED);
    } catch (error) {
      console.error(error);
      setStatus(ProcessingStatus.ERROR);
      alert("Failed to generate minutes. Please try again.");
    }
  };

  const handleRecordingComplete = async (audioData: { data: string; mimeType: string }) => {
     setStatus(ProcessingStatus.PROCESSING);
     try {
         const selectedTemplate = templates.find(t => t.id === config.templateId) || DEFAULT_TEMPLATES[0];
         const minutes = await generateMinutes(audioData, config.meetingType, selectedTemplate.prompt);
         setResult(minutes);
         setStatus(ProcessingStatus.COMPLETED);
     } catch (e) {
         console.error(e);
         setStatus(ProcessingStatus.ERROR);
         alert("Failed to process recording.");
     }
  };

  if (result) {
      return (
          <div className="min-h-screen bg-slate-100 p-4 md:p-8 animate-fade-in">
             <MoMView data={result} onReset={() => {
                setResult(null);
                setStatus(ProcessingStatus.IDLE);
                setTextInput('');
                setAudioFile(null);
            }} />
          </div>
      );
  }

  // Define input tabs
  const tabs = [
    { id: InputMode.TEXT, label: 'Text Input', icon: TextQuote },
    { id: InputMode.AUDIO_UPLOAD, label: 'Upload Audio', icon: Upload },
    { id: 'RECORD_TRIGGER', label: 'Live Record', icon: Mic },
  ];

  return (
    <div className="min-h-screen font-sans selection:bg-blue-100 pb-20 text-slate-800 bg-mesh-gradient">
      
      {/* Modern Navbar with Glassmorphism */}
      <nav className="sticky top-0 z-50 glass-panel border-b border-white/40 shadow-lg backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-11 h-11 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                  <Sparkles size={22} strokeWidth={2.5} className="text-white animate-pulse" />
                </div>
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent block leading-tight">
                  Nexus AI
                </span>
                <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">MoM Generator</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                <span className="text-xs font-semibold">Active</span>
              </Badge>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Enhanced Hero Section */}
        <div className="text-center mb-12 sm:mb-16 space-y-6 relative">
          {/* Decorative elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-r from-blue-400/20 to-violet-400/20 rounded-full blur-3xl -z-10"></div>
          
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 backdrop-blur-sm border border-blue-100 shadow-sm mb-6">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold text-blue-600">Powered by AI</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight">
            <span className="block text-slate-900 mb-2">Transform Meetings</span>
            <span className="block gradient-text animate-float">Into Action</span>
          </h1>
          
          <p className="text-base sm:text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium">
            AI-powered minutes of meeting generator that turns conversations into 
            <span className="text-blue-600 font-semibold"> structured, actionable insights</span>
          </p>
          
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span>Real-time transcription</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span>Smart summarization</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <div className="w-2 h-2 rounded-full bg-purple-500"></div>
              <span>Action tracking</span>
            </div>
          </div>
        </div>

        {status === ProcessingStatus.RECORDING ? (
            <div className="animate-fade-in max-w-3xl mx-auto mt-12 sm:mt-20">
                <Recorder 
                    onRecordingComplete={handleRecordingComplete} 
                    onCancel={() => setStatus(ProcessingStatus.IDLE)} 
                />
            </div>
        ) : status === ProcessingStatus.PROCESSING ? (
            <div className="max-w-lg mx-auto bg-white/90 backdrop-blur-xl rounded-3xl p-10 sm:p-12 shadow-2xl border border-blue-100 text-center animate-fade-in mt-12 sm:mt-20 card-hover">
                 <div className="mb-10 flex justify-center relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-32 h-32 bg-gradient-to-r from-blue-400/30 to-indigo-400/30 rounded-full blur-2xl animate-pulse"></div>
                    </div>
                    <div className="relative w-24 h-24 border-4 border-blue-100 rounded-full animate-spin border-t-blue-600 border-r-indigo-600"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-10 h-10 text-blue-600 animate-pulse" />
                    </div>
                 </div>
                 <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3 gradient-text">Processing Magic</h3>
                 <p className="text-slate-600 mb-8 text-sm sm:text-base leading-relaxed">
                   AI is analyzing your content, extracting key insights, and structuring your professional minutes...
                 </p>
                 <div className="space-y-3 mb-8">
                   <div className="flex items-center justify-between text-xs text-slate-600">
                     <span className="flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                       Transcribing audio
                     </span>
                     <Check className="w-4 h-4 text-green-500" />
                   </div>
                   <div className="flex items-center justify-between text-xs text-slate-600">
                     <span className="flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                       Extracting insights
                     </span>
                     <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                   </div>
                   <div className="flex items-center justify-between text-xs text-slate-400">
                     <span className="flex items-center gap-2">
                       <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                       Formatting document
                     </span>
                   </div>
                 </div>
                 <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                     <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 animate-[slide_2s_ease-in-out_infinite] rounded-full" style={{width: '70%'}}></div>
                 </div>
            </div>
        ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            
            {/* Main Input Column */}
            <div className="lg:col-span-8 space-y-6">
                
                {/* Modern Segmented Control Input Tabs */}
                <Card className="p-2 shadow-lg border-border/50 bg-white/80 backdrop-blur-sm">
                  <div className="grid grid-cols-3 gap-2">
                      {tabs.map((tab) => {
                        const isActive = inputMode === tab.id && tab.id !== 'RECORD_TRIGGER';
                        return (
                          <Button
                              key={tab.id}
                              variant={isActive ? 'default' : 'ghost'}
                              onClick={() => {
                                  if (tab.id === 'RECORD_TRIGGER') setStatus(ProcessingStatus.RECORDING);
                                  else setInputMode(tab.id as InputMode);
                              }}
                              className={cn(
                                  "flex flex-col sm:flex-row items-center justify-center gap-2 py-4 sm:py-3 rounded-xl text-sm font-bold transition-all relative overflow-hidden group",
                                  isActive && "shadow-lg shadow-primary/20"
                              )}
                          >
                              {isActive && (
                                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-100"></div>
                              )}
                              <tab.icon size={20} className={cn("relative z-10", isActive && "text-white")} />
                              <span className={cn("relative z-10 hidden sm:inline", isActive && "text-white")}>{tab.label}</span>
                              <span className={cn("relative z-10 text-xs sm:hidden", isActive && "text-white")}>{tab.label.split(' ')[0]}</span>
                          </Button>
                        );
                      })}
                  </div>
                </Card>

                {/* Enhanced Input Area Card */}
                <Card className="rounded-3xl shadow-2xl border-border/50 overflow-hidden min-h-[500px] flex flex-col relative card-hover bg-white/90 backdrop-blur-sm">
                    {inputMode === InputMode.TEXT ? (
                        <div className="flex-1 flex flex-col h-full">
                            <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-blue-50/30">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center">
                                    <TextQuote className="w-5 h-5 text-blue-600" />
                                  </div>
                                  <div>
                                    <span className="text-sm font-bold text-slate-900 block">Text Input</span>
                                    <span className="text-xs text-slate-500">Paste or type your content</span>
                                  </div>
                                </div>
                                <Badge variant="secondary" className="text-xs font-mono shadow-sm">
                                  {textInput.length} chars
                                </Badge>
                            </div>
                            <textarea
                                className="flex-1 w-full p-6 sm:p-8 resize-none focus:outline-none text-slate-700 leading-relaxed text-base sm:text-lg placeholder:text-slate-400 font-normal bg-transparent"
                                placeholder="✨ Paste your meeting transcript, notes, or discussion summary here...

Start typing or paste content from your meeting. The AI will analyze and structure it into professional minutes."
                                value={textInput}
                                onChange={(e) => setTextInput(e.target.value)}
                            />
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 bg-gradient-to-br from-slate-50/50 to-blue-50/30">
                            <div className="w-full max-w-xl h-80 border-2 border-dashed border-blue-200 rounded-3xl flex flex-col items-center justify-center bg-white/70 hover:bg-white hover:border-blue-400 hover:shadow-xl transition-all group relative cursor-pointer overflow-hidden">
                                {audioFile ? (
                                    <div className="text-center p-6 sm:p-8 animate-fade-in z-10 w-full">
                                        <div className="relative inline-block mb-6">
                                          <div className="absolute inset-0 bg-gradient-to-tr from-blue-500 to-indigo-500 rounded-3xl blur-xl opacity-50 animate-pulse"></div>
                                          <div className="relative w-24 h-24 bg-gradient-to-tr from-blue-500 to-indigo-500 text-white rounded-3xl flex items-center justify-center shadow-2xl">
                                              <AudioLines size={48} className="animate-pulse" />
                                          </div>
                                        </div>
                                        <h4 className="font-bold text-slate-900 mb-3 truncate text-lg px-4 sm:px-8">{audioFile.name}</h4>
                                        <Badge className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 hover:from-blue-100 hover:to-indigo-100 border-blue-200 shadow-sm">
                                          <Check className="w-3 h-3 mr-1" />
                                          Ready for Analysis
                                        </Badge>
                                        <Button 
                                            variant="outline"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setAudioFile(null);
                                            }}
                                            className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 shadow-sm"
                                        >
                                            <X className="w-4 h-4 mr-2" />
                                            Remove File
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="relative mb-8">
                                          <div className="absolute inset-0 bg-blue-500/20 rounded-3xl blur-2xl group-hover:blur-3xl transition-all"></div>
                                          <div className="relative w-20 h-20 bg-gradient-to-br from-white to-blue-50 shadow-2xl rounded-3xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                                              <Upload size={32} className="text-blue-600" />
                                          </div>
                                        </div>
                                        <p className="text-slate-900 font-bold text-xl mb-2">Upload Audio File</p>
                                        <p className="text-slate-500 text-sm mb-4">Drag & drop or click to browse</p>
                                        <div className="flex items-center gap-2 flex-wrap justify-center">
                                          <Badge variant="outline" className="text-xs">MP3</Badge>
                                          <Badge variant="outline" className="text-xs">WAV</Badge>
                                          <Badge variant="outline" className="text-xs">M4A</Badge>
                                        </div>
                                        <input 
                                            type="file" 
                                            accept="audio/*,text/plain"
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            onChange={handleFileUpload}
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* Enhanced Config Sidebar */}
            <div className="lg:col-span-4 space-y-6">
                <Card className="rounded-3xl shadow-2xl border-border/50 p-6 md:p-8 bg-white/90 backdrop-blur-sm card-hover">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="relative">
                          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl blur-md opacity-50"></div>
                          <div className="relative p-3 bg-gradient-to-br from-indigo-500 to-purple-500 text-white rounded-2xl shadow-lg">
                              <Settings2 className="w-5 h-5" />
                          </div>
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">Configuration</h3>
                          <p className="text-xs text-slate-500">Customize your output</p>
                        </div>
                    </div>
                    
                    <div className="space-y-8">
                        {/* Meeting Type */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                              Meeting Context
                            </label>
                            <div className="relative group">
                                <select 
                                    className="w-full appearance-none bg-gradient-to-br from-slate-50 to-blue-50/30 border-2 border-slate-200 text-slate-800 py-4 px-5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all font-semibold cursor-pointer hover:border-blue-300 hover:shadow-md"
                                    value={config.meetingType}
                                    onChange={(e) => setConfig({...config, meetingType: e.target.value as any})}
                                >
                                    <option value="General">🎯 General Sync</option>
                                    <option value="Daily Standup">⚡ Daily Standup</option>
                                    <option value="Client Meeting">🤝 Client Meeting</option>
                                    <option value="Brainstorming">💡 Brainstorming</option>
                                    <option value="Board Meeting">📊 Board Meeting</option>
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-5 text-slate-400 group-hover:text-blue-600 transition-colors">
                                    <ChevronRight className="w-5 h-5 rotate-90" />
                                </div>
                            </div>
                        </div>

                        {/* Templates List */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                  Output Template
                                </label>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setShowCreateTemplate(true)}
                                    className="h-8 text-xs shadow-sm hover:shadow-md transition-shadow"
                                >
                                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                                    New
                                </Button>
                            </div>
                            
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar -mr-2">
                                {templates.map(template => (
                                    <Card
                                        key={template.id}
                                        onClick={() => setConfig({...config, templateId: template.id})}
                                        className={cn(
                                            "cursor-pointer transition-all relative group",
                                            config.templateId === template.id 
                                            ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary" 
                                            : "hover:border-primary/50 hover:shadow-lg"
                                        )}
                                    >
                                        <CardContent className="p-4 flex items-start gap-4">
                                            <div className={cn(
                                                "w-5 h-5 mt-0.5 rounded-full border-[2px] flex items-center justify-center flex-shrink-0 transition-colors",
                                                config.templateId === template.id ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"
                                            )}>
                                                {config.templateId === template.id && <Check size={12} strokeWidth={4} />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h5 className={cn(
                                                    "text-sm font-bold mb-1 truncate",
                                                    config.templateId === template.id ? "text-primary" : "text-foreground"
                                                )}>
                                                    {template.name}
                                                </h5>
                                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{template.description}</p>
                                            </div>
                                            {template.isCustom && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={(e) => deleteTemplate(template.id, e)}
                                                    className="absolute top-3 right-3 h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    </div>

                    <Separator className="my-8" />
                    
                    <Button 
                        onClick={handleGenerate}
                        disabled={status === ProcessingStatus.PROCESSING}
                        size="lg"
                        className="w-full relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:via-indigo-700 hover:to-violet-700 text-white py-6 rounded-2xl shadow-2xl shadow-blue-500/30 hover:shadow-3xl hover:shadow-blue-500/40 transform hover:-translate-y-1 active:translate-y-0 transition-all group font-bold text-base"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                        <Sparkles className="w-5 h-5 mr-3 relative z-10 group-hover:rotate-12 transition-transform" />
                        <span className="relative z-10">Generate Minutes</span>
                    </Button>
                </Card>
            </div>
            </div>
        )}
      </main>

      {/* Enhanced Create Template Modal */}
      {showCreateTemplate && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-blue-100 animate-slide-up">
                  <div className="p-6 sm:p-8 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
                      <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                            <Plus className="w-6 h-6" />
                          </div>
                          <div>
                              <h3 className="text-xl sm:text-2xl font-black text-slate-900">Create Template</h3>
                              <p className="text-sm text-slate-600">Customize AI output behavior</p>
                          </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowCreateTemplate(false)}
                        className="rounded-full hover:bg-white/50"
                      >
                          <X className="w-5 h-5" />
                      </Button>
                  </div>
                  <div className="p-6 sm:p-8 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                                Template Name
                              </label>
                              <input 
                                type="text" 
                                className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all font-semibold hover:border-blue-300"
                                placeholder="e.g., Weekly Team Sync"
                                value={newTemplate.name}
                                onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                              />
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                                Description
                              </label>
                              <input 
                                type="text" 
                                className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all font-medium hover:border-blue-300"
                                placeholder="Brief context..."
                                value={newTemplate.description}
                                onChange={(e) => setNewTemplate({...newTemplate, description: e.target.value})}
                              />
                          </div>
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                             <Command size={16} className="text-blue-600" />
                             AI Instructions
                          </label>
                          <textarea 
                            className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl h-48 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all resize-none text-sm font-medium leading-relaxed hover:border-blue-300"
                            placeholder="💡 Instruct the AI on tone, structure, and focus areas...

Example: 'Extract technical tasks and blockers. Format action items with owners and due dates. Keep summary concise and highlight key decisions.'"
                            value={newTemplate.prompt}
                            onChange={(e) => setNewTemplate({...newTemplate, prompt: e.target.value})}
                          />
                      </div>
                  </div>
                  <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setShowCreateTemplate(false)}
                        className="w-full sm:w-auto rounded-xl"
                      >
                          Cancel
                      </Button>
                      <Button
                        onClick={saveCustomTemplate}
                        disabled={!newTemplate.name || !newTemplate.prompt}
                        className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all"
                      >
                          <Check className="w-4 h-4 mr-2" />
                          Save Template
                      </Button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}

export default App;