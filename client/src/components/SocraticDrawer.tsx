import { useState, useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Sparkles } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { motion } from "framer-motion";

interface SocraticDrawerProps {
  userId?: number;
  questionId?: number;
  questionText?: string;
  selectedAnswer?: string;
  isCorrect?: boolean;
  studyTrack?: string;
  userProfile?: Record<string, unknown>;
  onClose?: () => void;
}

export interface SocraticDrawerHandle {
  open: (initialPrompt?: string) => void;
  close: () => void;
}

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export const SocraticDrawer = forwardRef<SocraticDrawerHandle, SocraticDrawerProps>(({ 
  userId, 
  questionId,
  questionText,
  selectedAnswer,
  isCorrect,
  studyTrack,
  userProfile,
  onClose,
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationHistory, setConversationHistory] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    open: (initialPrompt?: string) => {
      if (initialPrompt) {
        setMessages([{ role: 'ai', text: initialPrompt }]);
        setConversationHistory([{ role: 'model', text: initialPrompt }]);
      } else {
        setMessages([{ 
          role: 'ai', 
          text: "I see you've made a choice here. Walk me through your reasoning—what made you lean toward that particular answer?" 
        }]);
        setConversationHistory([]);
      }
      setIsOpen(true);
    },
    close: () => {
      setIsOpen(false);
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
        isCorrect,
        studyTrack,
        userProfile,
        conversationHistory,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: 'ai', text: data.response }]);
      setConversationHistory(prev => [...prev, { role: 'model', text: data.response }]);
    },
    onError: () => {
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: "I apologize, but I'm having trouble connecting right now. Let's think about this logically—what key principle applies here?" 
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
        className="w-full sm:w-[420px] border-l border-border/40 bg-background p-0 flex flex-col shadow-2xl"
        data-testid="socratic-drawer"
      >
        <SheetHeader className="p-4 border-b border-border/40 bg-[#1E3A5F]">
          <SheetTitle className="flex items-center gap-2 font-display text-lg text-white">
            <Sparkles className="h-5 w-5 text-[#DB8B0D]" />
            Socratic Mentor
          </SheetTitle>
        </SheetHeader>
        
        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          <div className="space-y-6">
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                data-testid={`chat-message-${msg.role}-${i}`}
              >
                <div 
                  className={`
                    max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm
                    ${msg.role === 'user' 
                      ? 'bg-[#1E3A5F] text-white rounded-br-md' 
                      : 'bg-[#DB8B0D]/15 text-foreground rounded-bl-md border border-[#DB8B0D]/30'}
                  `}
                >
                  {msg.text}
                </div>
              </motion.div>
            ))}
            {sendMessage.isPending && (
              <div className="flex justify-start">
                <div className="bg-[#DB8B0D]/15 border border-[#DB8B0D]/30 p-4 rounded-2xl rounded-bl-md flex gap-1">
                  <span className="animate-bounce text-[#DB8B0D]">.</span>
                  <span className="animate-bounce text-[#DB8B0D]" style={{ animationDelay: '75ms' }}>.</span>
                  <span className="animate-bounce text-[#DB8B0D]" style={{ animationDelay: '150ms' }}>.</span>
                </div>
              </div>
            )}
            <div className="h-4" />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border/40 bg-background">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex gap-2 relative"
          >
            <Input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="pr-12 h-12 rounded-xl"
              disabled={sendMessage.isPending || !userId}
              data-testid="input-socratic-message"
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-1 top-1 h-10 w-10 rounded-lg"
              disabled={sendMessage.isPending || !input.trim() || !userId}
              data-testid="button-send-socratic"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
});

SocraticDrawer.displayName = 'SocraticDrawer';
