import { motion } from "framer-motion";
import { formatSlug } from "@/lib/format-utils";

interface SectionStatus {
  section: string;
  score: number;
  status: 'mastered' | 'proficient' | 'developing' | 'needs_attention' | 'green' | 'amber' | 'red';
}

interface HeatMapProps {
  data: SectionStatus[];
}

export function HeatMap({ data }: HeatMapProps) {
  const getColor = (status: string) => {
    switch(status) {
      case 'mastered':
      case 'green': 
        return 'bg-[#22C55E]'; // Mastery Green for mastered
      case 'proficient':
        return 'bg-blue-500'; // Blue for proficient
      case 'developing':
      case 'amber': 
        return 'bg-amber-500';
      case 'needs_attention':
      case 'red': 
        return 'bg-destructive';
      default: 
        return 'bg-muted';
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {data.map((item, index) => (
        <motion.div
          key={item.section}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
          className="flex flex-col gap-2 p-3 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:shadow-md transition-all cursor-default group"
        >
          <div className={`w-2 h-2 rounded-full ${getColor(item.status)}`} />
          <span className="text-xs font-semibold text-gray-900 line-clamp-2 min-h-[2.5em]">
            {formatSlug(item.section)}
          </span>
          <div className="w-full bg-gray-200 rounded-full h-1 mt-auto">
            <div 
              className={`h-1 rounded-full ${getColor(item.status)} transition-all duration-500`} 
              style={{ width: `${item.score}%` }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
