import { useState, useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Send, Sparkles, X, MessageCircleQuestion, BookOpen, Calculator, Scale, Building2, AlertTriangle, ZoomIn } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { motion } from "framer-motion";
import { MathReferenceModal } from "@/components/MathReferenceModal";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import tChartSvg from "@/assets/t-chart.svg";
import trecHierarchySvg from "@/assets/trec-hierarchy.svg";
import seesawEffectPng from "@assets/seesaw_effect_v3_1766705592458.png";
import bundleOfRightsPng from "@assets/bundle-of-rights-2_1766705592458.png";
import acreageLogicPng from "@assets/acreage-logic_1766705592457.png";
import texasShieldPng from "@assets/texas-shield_1766705592458.png";

type SignalType = 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy' | 'amortization' | 'rights' | 'fiduciary' | 'none';

const SIGNAL_CONFIG: Record<SignalType, { 
  label: string; 
  icon: typeof Calculator;
  color: string;
  svg: string | null;
  handbookPage?: number;
}> = {
  math: { 
    label: 'Math Signal', 
    icon: Calculator,
    color: 'bg-blue-500/10 text-blue-600 border-blue-200 dark:text-blue-400',
    svg: tChartSvg,
    handbookPage: 0,
  },
  acreage: { 
    label: 'Acreage Signal', 
    icon: Building2,
    color: 'bg-green-500/10 text-green-600 border-green-200 dark:text-green-400',
    svg: acreageLogicPng,
  },
  legal: { 
    label: 'Legal Signal', 
    icon: Scale,
    color: 'bg-purple-500/10 text-purple-600 border-purple-200 dark:text-purple-400',
    svg: texasShieldPng,
  },
  hierarchy: { 
    label: 'TREC Signal', 
    icon: Building2,
    color: 'bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400',
    svg: trecHierarchySvg,
  },
  keyword: { 
    label: 'Definition Signal', 
    icon: BookOpen,
    color: 'bg-gray-500/10 text-gray-600 border-gray-200 dark:text-gray-400',
    svg: null,
  },
  amortization: {
    label: 'Amortization Signal',
    icon: Calculator,
    color: 'bg-cyan-500/10 text-cyan-600 border-cyan-200 dark:text-cyan-400',
    svg: seesawEffectPng,
    handbookPage: 2, // Mortgage Payment Calculations page
  },
  rights: {
    label: 'Property Rights',
    icon: Building2,
    color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:text-emerald-400',
    svg: bundleOfRightsPng,
  },
  fiduciary: {
    label: 'Agency Signal',
    icon: Scale,
    color: 'bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:text-indigo-400',
    svg: texasShieldPng, // Reuse Texas Shield for agency/fiduciary
  },
  none: {
    label: '',
    icon: Sparkles,
    color: '',
    svg: null,
  },
};

interface CognitiveDetection {
  type: 'anchoring_bias' | 'rushing' | 'repeated_error' | 'none';
  anchoredNumber?: string;
  repeatedConcept?: string;
  timeSpent?: number;
}

function renderMessageWithFormatting(text: string) {
  // First split by **bold** (Socratic questions)
  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  
  return boldParts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      // Bold question - styled block
      const boldText = part.slice(2, -2);
      return (
        <span key={i} className="block mt-3 font-semibold text-[#1E3A5F] dark:text-[#DB8B0D]">
          {boldText}
        </span>
      );
    }
    // Now handle *italics* within non-bold parts (student's wrong answer - red to indicate error)
    const italicParts = part.split(/(\*[^*]+\*)/g);
    return italicParts.map((subPart, j) => {
      if (subPart.startsWith('*') && subPart.endsWith('*') && subPart.length > 2) {
        const italicText = subPart.slice(1, -1);
        return (
          <span key={`${i}-${j}`} className="font-medium italic text-destructive dark:text-red-400">
            {italicText}
          </span>
        );
      }
      return <span key={`${i}-${j}`}>{subPart}</span>;
    });
  });
}

interface SocraticDrawerProps {
  userId?: number;
  questionId?: number;
  questionText?: string;
  selectedAnswer?: string;
  displayedLabel?: string; // The displayed letter (A/B/C/D) after shuffle
  isCorrect?: boolean;
  studyTrack?: string;
  userProfile?: Record<string, unknown>;
  onClose?: () => void;
  cognitiveDetection?: CognitiveDetection; // For amber border visual feedback
}

interface OrchestratedData {
  response: string;
  signal: SignalType;
  anchoringBiasNudge?: string | null;
  handbookPage?: number;
}

// Warm welcome data for section-specific introductions
export interface WarmWelcomeData {
  section: string;
  subsection?: string;
  title: string;
  metaphor: string;
  signal: SignalType;
}

export interface SocraticDrawerHandle {
  open: (initialPrompt?: string, isNewSession?: boolean, cognitiveAlert?: CognitiveDetection) => void;
  openOrchestrated: (data: OrchestratedData) => void;
  openWarmWelcome: (data: WarmWelcomeData) => void; // Universal "Warm Welcome" for 0% topics
  close: () => void;
  resetSession: () => void; // Clears conversation history for new challenge sessions
}

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
  signal?: SignalType;
  anchoringBiasNudge?: string | null;
  handbookPage?: number;
}

export const SocraticDrawer = forwardRef<SocraticDrawerHandle, SocraticDrawerProps>(({ 
  userId, 
  questionId,
  questionText,
  selectedAnswer,
  displayedLabel,
  isCorrect,
  studyTrack,
  userProfile,
  onClose,
  cognitiveDetection,
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationHistory, setConversationHistory] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [isNewSessionFlag, setIsNewSessionFlag] = useState(false);
  const [hasCognitiveAlert, setHasCognitiveAlert] = useState(false);
  const [isGlobalMode, setIsGlobalMode] = useState(false);
  const [expandedImage, setExpandedImage] = useState<{ src: string; alt: string } | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    open: (initialPrompt?: string, isNewSession?: boolean, cognitiveAlert?: CognitiveDetection) => {
      // If new session, clear conversation history first
      if (isNewSession) {
        setMessages([]);
        setConversationHistory([]);
        setIsNewSessionFlag(true);
      }
      
      // Set cognitive alert for amber border
      if (cognitiveAlert && cognitiveAlert.type !== 'none') {
        setHasCognitiveAlert(true);
      } else {
        setHasCognitiveAlert(false);
      }
      
      if (initialPrompt) {
        setMessages([{ role: 'ai', text: initialPrompt }]);
        setConversationHistory([{ role: 'model', text: initialPrompt }]);
      } else {
        setMessages([{ 
          role: 'ai', 
          text: "Walk me through your reasoning—what made you lean toward that particular answer?" 
        }]);
        setConversationHistory([]);
      }
      setIsOpen(true);
    },
    openOrchestrated: (data: OrchestratedData) => {
      // KISS: Unified entry point for orchestrated AI responses (math, legal, etc.)
      setMessages([]);
      setConversationHistory([]);
      setIsNewSessionFlag(true);
      
      // Set cognitive alert if anchoring bias detected
      if (data.anchoringBiasNudge) {
        setHasCognitiveAlert(true);
      } else {
        setHasCognitiveAlert(false);
      }
      
      // Add the AI message with signal metadata for inline SVG rendering
      setMessages([{ 
        role: 'ai', 
        text: data.response,
        signal: data.signal,
        anchoringBiasNudge: data.anchoringBiasNudge,
        handbookPage: data.handbookPage,
      }]);
      setConversationHistory([{ role: 'model', text: data.response }]);
      setIsGlobalMode(false); // Ensure we're in question mode
      setIsOpen(true);
    },
    openWarmWelcome: (data: WarmWelcomeData) => {
      // Universal "Warm Welcome" for 0% topics - shows section-appropriate metaphor & visual
      setMessages([]);
      setConversationHistory([]);
      setIsNewSessionFlag(true);
      setHasCognitiveAlert(false);
      setIsGlobalMode(false);
      
      const displayName = data.subsection ? `${data.title}: ${data.subsection}` : data.title;
      const welcomeMessage = `Welcome to ${displayName}!\n\n${data.metaphor}`;
      
      // Determine handbook page based on signal (only math-related signals have handbook pages)
      const handbookPage = data.signal === 'amortization' ? 2 : 
                           data.signal === 'math' ? 0 : undefined;
      
      setMessages([{ 
        role: 'ai', 
        text: welcomeMessage,
        signal: data.signal, // Show the appropriate SVG inline based on section
        handbookPage,
      }]);
      setConversationHistory([{ role: 'model', text: welcomeMessage }]);
      setIsOpen(true);
    },
    close: () => {
      setIsOpen(false);
      setHasCognitiveAlert(false);
    },
    resetSession: () => {
      // Called at start of new challenge/practice sessions
      setMessages([]);
      setConversationHistory([]);
      setIsNewSessionFlag(true);
      setHasCognitiveAlert(false);
    },
  }));

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('POST', '/api/chat/socratic', {
        userId,
        message,
        context: questionText,
        questionId,
        selectedAnswer,
        displayedLabel, // Pass displayed letter for correct reference in follow-ups
        isCorrect,
        studyTrack,
        userProfile,
        conversationHistory,
        isNewSession: isNewSessionFlag,
        isGlobalMode, // Pass Global Mode flag to API
      });
      return response.json();
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'ai', text: data.response }]);
      setConversationHistory(prev => [...prev, { role: 'model', text: data.response }]);
      setIsNewSessionFlag(false); // Reset flag after first message in session
      
      // Log testLog if available (for verification)
      if (data.testLog) {
        console.log('=== MENTOR TEST LOG (from API) ===');
        console.log(data.testLog);
      }
    },
    onError: () => {
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: "Connection issue. What key principle were you applying when you made that selection?" 
      }]);
    },
  });

  const handleSend = () => {
    if (!input.trim() || !userId) return;
    
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setConversationHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput("");

    sendMessage.mutate(userMsg);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open && onClose) {
      onClose();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent 
        className={`w-full sm:w-[480px] border-0 bg-background p-0 flex flex-col shadow-2xl rounded-l-[40px] ${
          hasCognitiveAlert ? 'ring-4 ring-[#FFBF00] ring-inset' : ''
        }`}
        data-testid="socratic-drawer"
        hideDefaultClose
      >
        <SheetHeader className="px-10 py-6 bg-[#1E3A5F] flex flex-row items-center justify-between rounded-tl-[40px]">
          <SheetTitle className="flex items-center gap-3 font-sans text-base font-medium text-white tracking-tight">
            <Sparkles className="h-4 w-4 text-[#DB8B0D]" />
            Socratic Mentor
          </SheetTitle>
          <SheetClose asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-white/70 hover:text-white hover:bg-white/10 -mr-2"
              data-testid="button-close-drawer"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          </SheetClose>
        </SheetHeader>
        
        <ScrollArea className="flex-1 px-10 py-8" ref={scrollRef}>
          <div className="space-y-6">
            {messages.map((msg, i) => {
              const signalConfig = msg.signal ? SIGNAL_CONFIG[msg.signal] : null;
              const SignalIcon = signalConfig?.icon || Sparkles;
              
              return (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  data-testid={`chat-message-${msg.role}-${i}`}
                >
                  {msg.role === 'ai' && signalConfig && signalConfig.label && (
                    <Badge variant="outline" className={`mb-2 gap-1 ${signalConfig.color}`}>
                      <SignalIcon className="w-3 h-3" />
                      {signalConfig.label}
                    </Badge>
                  )}
                  
                  {msg.role === 'ai' && signalConfig?.svg && (
                    <Card 
                      className="mb-3 p-3 bg-muted/30 w-full max-w-[88%] cursor-pointer group relative"
                      onClick={() => setExpandedImage({ 
                        src: signalConfig.svg!, 
                        alt: `${signalConfig.label} Visual Aid` 
                      })}
                      data-testid="card-visual-anchor"
                    >
                      <img 
                        src={signalConfig.svg} 
                        alt={`${signalConfig.label} Visual Aid`}
                        className="w-full max-w-xs mx-auto"
                        data-testid="img-visual-anchor"
                      />
                      <div className="absolute bottom-2 right-2 bg-background/80 rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <p className="text-xs text-center text-muted-foreground mt-2">Click to enlarge</p>
                    </Card>
                  )}
                  
                  {msg.role === 'ai' && msg.anchoringBiasNudge && (
                    <Card className="mb-3 p-3 bg-amber-500/10 border-amber-300 dark:border-amber-600 w-full max-w-[88%]">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-1">
                            Pattern Detected
                          </p>
                          <p className="text-xs text-amber-600 dark:text-amber-400" data-testid="text-bias-nudge">
                            {msg.anchoringBiasNudge}
                          </p>
                        </div>
                      </div>
                    </Card>
                  )}
                  
                  <div 
                    className={`
                      max-w-[88%] px-4 py-3 text-[15px] font-sans
                      ${msg.role === 'user' 
                        ? 'bg-[#1E3A5F] text-white rounded-2xl rounded-br-md shadow-sm' 
                        : 'bg-stone-100 dark:bg-zinc-800 text-foreground rounded-2xl rounded-bl-md border border-stone-200 dark:border-zinc-700'}
                    `}
                    style={{ lineHeight: '1.6' }}
                  >
                    {msg.role === 'ai' ? renderMessageWithFormatting(msg.text) : msg.text}
                  </div>
                  
                  {msg.role === 'ai' && (msg.signal === 'math' || msg.signal === 'acreage' || msg.signal === 'amortization') && (
                    <div className="mt-3">
                      <MathReferenceModal
                        initialPage={msg.handbookPage || 0}
                        trigger={
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="gap-2 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300" 
                            data-testid="button-open-math-handbook"
                          >
                            <BookOpen className="w-4 h-4" />
                            Open Math Handbook
                          </Button>
                        }
                      />
                    </div>
                  )}
                  
                  {msg.role === 'ai' && (msg.signal === 'legal' || msg.signal === 'hierarchy') && (
                    <div className="mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="gap-2 bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300" 
                        data-testid="button-view-legal-cheat"
                      >
                        <Scale className="w-4 h-4" />
                        View Legal Cheat Sheet
                      </Button>
                    </div>
                  )}
                </motion.div>
              );
            })}
            {sendMessage.isPending && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="bg-stone-100 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 px-5 py-3 rounded-2xl rounded-bl-md flex gap-1.5 items-center">
                  <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '100ms' }} />
                  <span className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                </div>
              </motion.div>
            )}
            <div className="h-2" />
          </div>
        </ScrollArea>

        <div className="px-10 py-6 bg-background rounded-bl-[40px] space-y-3">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex gap-4 items-center"
          >
            <Input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isGlobalMode ? "Ask any real estate question..." : "Ask a question..."}
              className="flex-1 h-12 rounded-2xl border-border/30 bg-muted/30 text-[15px] font-sans placeholder:text-muted-foreground/50 focus-visible:ring-[#DB8B0D]/30"
              disabled={sendMessage.isPending || !userId}
              data-testid="input-socratic-message"
            />
            <Button 
              type="submit" 
              size="icon" 
              className="h-12 w-12 rounded-2xl bg-[#DB8B0D] hover:bg-[#c47d0c] text-white shadow-md"
              disabled={sendMessage.isPending || !input.trim() || !userId}
              data-testid="button-send-socratic"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
          
          {/* Global Mode Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsGlobalMode(!isGlobalMode);
              if (!isGlobalMode) {
                // Switching to Global Mode - add welcome message
                setMessages(prev => [...prev, { 
                  role: 'ai', 
                  text: "I'm now in General Question mode. Ask me anything about Texas real estate - licensing, contracts, property law, or exam topics. I'll explain it using stories and metaphors to help you understand." 
                }]);
              }
            }}
            className={`w-full h-10 rounded-xl text-sm font-medium transition-colors ${
              isGlobalMode 
                ? 'bg-[#DB8B0D]/10 text-[#DB8B0D] border border-[#DB8B0D]/30' 
                : 'text-muted-foreground'
            }`}
            data-testid="button-toggle-global-mode"
          >
            {isGlobalMode ? (
              <>
                <BookOpen className="w-4 h-4 mr-2" />
                Back to Question Mode
              </>
            ) : (
              <>
                <MessageCircleQuestion className="w-4 h-4 mr-2" />
                Ask a General Question
              </>
            )}
          </Button>
        </div>
      </SheetContent>
      
      {/* Image Expand Modal */}
      <Dialog open={!!expandedImage} onOpenChange={(open) => !open && setExpandedImage(null)}>
        <DialogContent className="max-w-3xl p-2 bg-background">
          <VisuallyHidden>
            <DialogTitle>{expandedImage?.alt || 'Visual Aid'}</DialogTitle>
          </VisuallyHidden>
          {expandedImage && (
            <img 
              src={expandedImage.src} 
              alt={expandedImage.alt}
              className="w-full h-auto max-h-[80vh] object-contain"
              data-testid="img-expanded-visual"
            />
          )}
        </DialogContent>
      </Dialog>
    </Sheet>
  );
});

SocraticDrawer.displayName = 'SocraticDrawer';
