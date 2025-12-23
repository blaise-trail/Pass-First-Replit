import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LearningStyleQuiz, type LearningStyleResults } from "./LearningStyleQuiz";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface LearningStyleModalProps {
  isOpen: boolean;
  userId: number;
  onComplete: () => void;
}

export function LearningStyleModal({ isOpen, userId, onComplete }: LearningStyleModalProps) {
  const { toast } = useToast();

  const updateUserMutation = useMutation({
    mutationFn: async (results: LearningStyleResults) => {
      return apiRequest("PATCH", `/api/users/${userId}`, {
        learnerType: results.learnerType,
        learnerHurdle: results.learnerHurdle,
        learnerMethod: results.learnerMethod,
        onboardingComplete: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Profile Updated",
        description: "Your learning preferences have been saved.",
      });
      onComplete();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save preferences. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleComplete = (results: LearningStyleResults) => {
    updateUserMutation.mutate(results);
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-xl p-6 rounded-2xl [&>button]:hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <LearningStyleQuiz 
          onComplete={handleComplete} 
          isSubmitting={updateUserMutation.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
