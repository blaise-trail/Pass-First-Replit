import { useState, useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Sparkles, X } from "lucide-react";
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
          text: "Walk me through your reasoning—what made you lean toward that particular answer?" 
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
        className="w-full sm:w-[440px] border-l border-border/20 bg-background p-0 flex flex-col shadow-2xl rounded-l-3xl"
        data-testid="socratic-drawer"
        hideDefaultClose
      >
        <SheetHeader className="px-6 py-4 border-b border-border/30 bg-[#1E3A5F] flex flex-row items-center justify-between rounded-tl-3xl">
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
        
        <ScrollArea className="flex-1 px-6 py-6" ref={scrollRef}>
          <div className="space-y-5">
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                data-testid={`chat-message-${msg.role}-${i}`}
              >
                <div 
                  className={`
                    max-w-[88%] px-4 py-3 text-[15px] font-sans
                    ${msg.role === 'user' 
                      ? 'bg-[#1E3A5F] text-white rounded-2xl rounded-br-md shadow-sm' 
                      : 'bg-stone-100 dark:bg-zinc-800 text-foreground rounded-2xl rounded-bl-md border border-stone-200 dark:border-zinc-700'}
                  `}
                  style={{ lineHeight: '1.6' }}
                >
                  {msg.text}
                </div>
              </motion.div>
            ))}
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

        <div className="px-5 py-4 border-t border-border/30 bg-background">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex gap-3 items-center"
          >
            <Input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 h-11 rounded-xl border-border/50 bg-muted/50 text-[15px] font-sans placeholder:text-muted-foreground/60 focus-visible:ring-[#DB8B0D]/30"
              disabled={sendMessage.isPending || !userId}
              data-testid="input-socratic-message"
            />
            <Button 
              type="submit" 
              size="icon" 
              className="h-11 w-11 rounded-xl bg-[#DB8B0D] hover:bg-[#c47d0c] text-white shadow-sm"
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
