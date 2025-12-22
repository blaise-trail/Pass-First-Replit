import { motion } from "framer-motion";
import { formatSlug } from "@/lib/format-utils";

interface SectionStatus {
  section: string;
  score: number;
  status: 'green' | 'amber' | 'red';
}

interface HeatMapProps {
  data: SectionStatus[];
}

export function HeatMap({ data }: HeatMapProps) {
  const getColor = (status: string) => {
    switch(status) {
      case 'green': return 'bg-[#00D084]';
      case 'amber': return 'bg-amber-400';
      case 'red': return 'bg-red-400';
      default: return 'bg-gray-200';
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
