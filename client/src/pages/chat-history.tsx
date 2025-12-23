import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Bot, User as UserIcon, Clock, ArrowRight, BookOpen } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import type { ChatMessage, User } from "@shared/schema";
import { format, formatDistanceToNow } from "date-fns";

interface ChatSession {
  id: string;
  questionContext: string;
  messages: ChatMessage[];
  lastActive: Date;
  topic?: string;
}

export default function ChatHistoryPage() {
  const { data: user } = useQuery<User>({
    queryKey: ["/api/users/me"],
  });

  const { data: chatHistory, isLoading } = useQuery<ChatMessage[]>({
    queryKey: [`/api/chat/history/${user?.id}`],
    enabled: !!user?.id,
  });

  const groupedSessions = groupChatsBySession(chatHistory || []);

  if (isLoading) {
    return (
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6 rounded-2xl animate-pulse">
              <div className="h-4 bg-muted rounded w-1/3 mb-3" />
              <div className="h-3 bg-muted rounded w-2/3" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-[#1E3A5F]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1E3A5F] dark:text-slate-100">
                Socratic Chat History
              </h1>
              <p className="text-sm text-muted-foreground">
                Review your personalized learning conversations
              </p>
            </div>
          </div>
        </div>

        {groupedSessions.length === 0 ? (
          <Card className="p-12 rounded-2xl text-center">
            <div className="w-16 h-16 bg-[#1E3A5F]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-[#1E3A5F]" />
            </div>
            <h3 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100 mb-2">
              No Conversations Yet
            </h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Start practicing and your Socratic mentor conversations will appear here.
            </p>
            <Link href="/practice">
              <Button className="rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90">
                Start Practice <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </Card>
        ) : (
          <ScrollArea className="h-[calc(100vh-200px)]">
            <div className="space-y-4 pr-4">
              {groupedSessions.map((session, idx) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="p-5 rounded-2xl hover-elevate">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex-1">
                        {session.topic && (
                          <Badge variant="secondary" className="mb-2">
                            {session.topic}
                          </Badge>
                        )}
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {session.questionContext || "Question discussion"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDistanceToNow(new Date(session.lastActive), { addSuffix: true })}
                      </div>
                    </div>

                    <div className="space-y-3 border-t pt-4">
                      {session.messages.slice(0, 4).map((msg, msgIdx) => (
                        <div
                          key={msg.id}
                          className={`flex gap-3 ${
                            msg.role === "assistant" ? "" : "flex-row-reverse"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              msg.role === "assistant"
                                ? "bg-[#1E3A5F]/10"
                                : "bg-[#DB8B0D]/10"
                            }`}
                          >
                            {msg.role === "assistant" ? (
                              <Bot className="w-4 h-4 text-[#1E3A5F]" />
                            ) : (
                              <UserIcon className="w-4 h-4 text-[#DB8B0D]" />
                            )}
                          </div>
                          <div
                            className={`flex-1 text-sm ${
                              msg.role === "assistant"
                                ? "text-foreground"
                                : "text-muted-foreground text-right"
                            }`}
                          >
                            <p className="line-clamp-2">{msg.content}</p>
                          </div>
                        </div>
                      ))}
                      {session.messages.length > 4 && (
                        <p className="text-xs text-muted-foreground text-center pt-2">
                          +{session.messages.length - 4} more messages
                        </p>
                      )}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}

function groupChatsBySession(messages: ChatMessage[]): ChatSession[] {
  const sessionMap = new Map<string, ChatSession>();

  for (const msg of messages) {
    const contextKey = msg.context || `session-${Math.floor(new Date(msg.timestamp || Date.now()).getTime() / (1000 * 60 * 30))}`;

    if (!sessionMap.has(contextKey)) {
      sessionMap.set(contextKey, {
        id: contextKey,
        questionContext: msg.context || "",
        messages: [],
        lastActive: new Date(msg.timestamp || Date.now()),
        topic: extractTopicFromContext(msg.context),
      });
    }

    const session = sessionMap.get(contextKey)!;
    session.messages.push(msg);
    const msgTime = new Date(msg.timestamp || Date.now());
    if (msgTime > session.lastActive) {
      session.lastActive = msgTime;
    }
  }

  return Array.from(sessionMap.values())
    .sort((a, b) => b.lastActive.getTime() - a.lastActive.getTime());
}

function extractTopicFromContext(context?: string | null): string | undefined {
  if (!context) return undefined;
  const topicMatch = context.match(/topic:([^,]+)/i);
  return topicMatch ? topicMatch[1].trim() : undefined;
}
