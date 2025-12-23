import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export interface MilestoneData {
  id: string;
  title: string;
  message: string;
  icon: React.ReactNode;
  buttonText?: string;
}

interface MasteryModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestone: MilestoneData | null;
}

export function MasteryModal({ isOpen, onClose, milestone }: MasteryModalProps) {
  if (!milestone) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3A5F]/90 backdrop-blur-sm p-4"
          onClick={onClose}
          data-testid="modal-milestone-overlay"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", damping: 20 }}
            className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 max-w-sm w-full text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            data-testid={`modal-milestone-${milestone.id}`}
          >
            <div className="flex justify-center mb-6">
              {milestone.icon}
            </div>
            
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-6 h-6 text-[#DB8B0D]" />
              <h2 className="text-2xl font-bold text-[#1E3A5F] dark:text-slate-100">
                {milestone.title}
              </h2>
              <Sparkles className="w-6 h-6 text-[#DB8B0D]" />
            </div>
            
            <p className="text-muted-foreground mb-8 font-medium">
              {milestone.message}
            </p>
            
            <Button
              onClick={onClose}
              className="w-full bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white py-5 rounded-2xl font-bold text-lg"
              data-testid="button-milestone-close"
            >
              {milestone.buttonText || "KEEP CRUSHING IT"}
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default MasteryModal;
