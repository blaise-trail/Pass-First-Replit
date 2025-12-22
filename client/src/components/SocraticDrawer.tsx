import { useState, useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useSocraticChat } from "@/hooks/use-chat";
import { useUser } from "@/hooks/use-users";
import { motion, AnimatePresence } from "framer-motion";

interface SocraticDrawerProps {
  userId?: number;
  questionContext?: string; // Current question text + options
  studyTrack?: string; // 'full_exam' | 'national_only' | 'state_only'
  userProfile?: Record<string, any>; // UserBehaviorProfile for orchestrator
  fullQuestionContext?: Record<string, any>; // QuestionContext for orchestrator
}

export function SocraticDrawer({ 
  userId, 
  questionContext,
  studyTrack,
  userProfile,
  fullQuestionContext 
}: SocraticDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([
    { role: 'ai', text: "Hello. I'm your Socratic mentor. I won't just give you answers; I'll help you find them. I can see the question you're working on—let's think through it together. What would you like help with?" }
  ]);
  
  const { mutate: sendMessage, isPending } = useSocraticChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || !userId) return;
    
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput("");

    sendMessage(
      { 
        userId, 
        message: userMsg, 
        context: questionContext,
        studyTrack, // Pass study track so mentor knows which content student is taking
        userProfile, // Send behavioral profile to orchestrator
        questionContext: fullQuestionContext, // Send question details to orchestrator
      },
      {
        onSuccess: (data) => {
          setMessages(prev => [...prev, { role: 'ai', text: data.response }]);
        },
        onError: () => {
          setMessages(prev => [...prev, { role: 'ai', text: "I apologize, but I'm having trouble connecting to my knowledge base right now. Please try again." }]);
        }
      }
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="premium" 
          size="icon" 
          className="fixed bottom-8 right-8 h-14 w-14 rounded-full shadow-2xl z-50 hover:scale-105 transition-transform"
        >
          <Sparkles className="h-6 w-6 text-[#00D084]" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:w-[400px] border-l border-border/40 bg-white/95 backdrop-blur-xl p-0 flex flex-col shadow-2xl">
        <SheetHeader className="p-6 border-b border-border/40 bg-[#121417] text-white">
          <SheetTitle className="flex items-center gap-2 text-white font-display text-xl">
            <Sparkles className="h-5 w-5 text-[#00D084]" />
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
              >
                <div 
                  className={`
                    max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm
                    ${msg.role === 'user' 
                      ? 'bg-[#121417] text-white rounded-tr-none' 
                      : 'bg-[#F9F9F9] text-gray-800 border border-gray-100 rounded-tl-none'}
                  `}
                >
                  {msg.text}
                </div>
              </motion.div>
            ))}
            {isPending && (
              <div className="flex justify-start">
                <div className="bg-[#F9F9F9] p-4 rounded-2xl rounded-tl-none border border-gray-100 flex gap-1">
                  <span className="animate-bounce">.</span>
                  <span className="animate-bounce delay-75">.</span>
                  <span className="animate-bounce delay-150">.</span>
                </div>
              </div>
            )}
            <div className="h-4" /> {/* Spacer */}
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border/40 bg-white">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex gap-2 relative"
          >
            <Input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="pr-12 h-12 rounded-xl border-gray-200 bg-gray-50 focus:bg-white transition-all"
              disabled={isPending || !userId}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-1 top-1 h-10 w-10 rounded-lg bg-[#121417] hover:bg-[#2c3138]"
              disabled={isPending || !input.trim() || !userId}
            >
              <Send className="h-4 w-4 text-white" />
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
