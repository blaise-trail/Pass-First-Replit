import { useState, useRef, useEffect } from "react";
import { Calculator, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import mathFormulasData from "@/data/mathFormulas.json";

interface Page1Content {
  tChart: { description: string; relationships: string[] };
  formulas: { name: string; top: string; left: string; right: string }[];
  texasSpecific: { label: string; formula: string }[];
}

interface Page2Content {
  operationKeywords: { keyword: string; operation: string; meaning: string; example: string }[];
  measures: { unit: string; equals: string }[];
  ruSquared: { title: string; rule: string; examples: { conversion: string; factor: string }[] };
  practicalMath: { title: string; rule: string; example: string };
}

interface Page3Content {
  mnemonic: { acronym: string; letters: string[]; words: string[]; description: string };
  steps: { step: number; letter: string; action: string; purpose: string; example: string }[];
  keyRules: string[];
}

interface MathPage {
  id: number;
  title: string;
  subtitle: string;
  content: Page1Content | Page2Content | Page3Content;
}

const mathFormulas = mathFormulasData as { pages: MathPage[] };

interface TChartProps {
  name: string;
  top: string;
  left: string;
  right: string;
}

function TChart({ name, top, left, right }: TChartProps) {
  return (
    <div className="flex flex-col items-center bg-muted/30 rounded-md p-3">
      <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#4A90D9] mb-2">{name}</span>
      <div className="flex flex-col items-center w-full">
        <span className="text-xs font-medium text-foreground mb-1 text-center">{top}</span>
        <div className="w-full h-[2px] bg-[#1E3A5F] dark:bg-[#4A90D9]" />
        <div className="flex w-full justify-between mt-2 gap-2">
          <span className="text-[10px] text-muted-foreground text-left flex-1">{left}</span>
          <div className="w-[2px] bg-[#1E3A5F] dark:bg-[#4A90D9] self-stretch min-h-[16px]" />
          <span className="text-[10px] text-muted-foreground text-right flex-1">{right}</span>
        </div>
      </div>
    </div>
  );
}

function PageIndicator({ currentPage, totalPages, onPageChange }: { 
  currentPage: number; 
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2 mt-4">
      {Array.from({ length: totalPages }).map((_, idx) => (
        <button
          key={idx}
          onClick={() => onPageChange(idx)}
          className={`w-2.5 h-2.5 rounded-full transition-all ${
            currentPage === idx 
              ? "bg-[#1E3A5F] dark:bg-[#4A90D9] scale-110" 
              : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
          }`}
          aria-label={`Go to page ${idx + 1}`}
          data-testid={`button-page-indicator-${idx + 1}`}
        />
      ))}
    </div>
  );
}

function Page1ContentComponent() {
  const page = mathFormulas.pages[0];
  const content = page.content as Page1Content;

  return (
    <div className="space-y-5">
      {/* VISUAL ANCHOR 1: Universal T-Chart */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#1E3A5F] dark:bg-[#4A90D9] flex items-center justify-center">
            <span className="text-white font-bold text-sm">1</span>
          </div>
          <h3 className="font-bold text-base text-[#1E3A5F] dark:text-[#4A90D9]">
            The Universal T-Chart
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mb-3 ml-10">
          Use this for Commission, Interest, and Value calculations. Find the PART on top, TOTAL and RATE on bottom.
        </p>
        <div className="bg-muted/50 rounded-md p-4">
          <div className="flex flex-col items-center mb-4">
            <div className="relative w-48 h-28 mb-2">
              <div className="absolute top-2 left-1/2 -translate-x-1/2 text-center px-3 py-1 bg-[#DB8B0D]/20 rounded">
                <span className="text-sm font-bold text-[#DB8B0D]">PART</span>
              </div>
              <div className="absolute top-12 left-0 right-0 h-[3px] bg-[#1E3A5F] dark:bg-[#4A90D9]" />
              <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[3px] h-16 bg-[#1E3A5F] dark:bg-[#4A90D9]" />
              <div className="absolute bottom-0 left-4 px-2 py-1 bg-[#1E3A5F]/10 dark:bg-[#4A90D9]/20 rounded">
                <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#4A90D9]">TOTAL</span>
              </div>
              <div className="absolute bottom-0 right-4 px-2 py-1 bg-[#1E3A5F]/10 dark:bg-[#4A90D9]/20 rounded">
                <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#4A90D9]">RATE</span>
              </div>
            </div>
          </div>
          <p className="text-center text-sm font-medium text-foreground">
            {content.tChart.description}
          </p>
          <p className="text-center text-xs text-muted-foreground mt-1">
            {content.tChart.relationships.join(" | ")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          {content.formulas.map((formula) => (
            <TChart
              key={formula.name}
              name={formula.name}
              top={formula.top}
              left={formula.left}
              right={formula.right}
            />
          ))}
        </div>
      </section>

      {/* VISUAL ANCHOR 2: Acreage Logic */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#22C55E] flex items-center justify-center">
            <span className="text-white font-bold text-sm">2</span>
          </div>
          <h3 className="font-bold text-base text-[#22C55E]">
            The Acreage Logic
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mb-3 ml-10">
          Use this for Legal Descriptions and Square Footage conversions. Multiply denominators, then divide into 640.
        </p>
        <div className="bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-md p-4">
          <div className="text-center mb-4">
            <p className="text-sm font-semibold text-foreground mb-2">The Rule:</p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <code className="bg-background px-2 py-1 rounded text-sm font-mono">NW 1/4</code>
              <span className="text-muted-foreground">of the</span>
              <code className="bg-background px-2 py-1 rounded text-sm font-mono">SE 1/4</code>
              <span className="text-muted-foreground">=</span>
              <code className="bg-[#22C55E]/20 px-2 py-1 rounded text-sm font-mono font-bold">4 x 4 = 16</code>
            </div>
            <p className="text-sm font-semibold text-foreground mt-3">
              640 acres / 16 = <span className="text-[#22C55E]">40 acres</span>
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <span className="text-[#22C55E] font-bold">Step 1:</span>
              <span className="text-muted-foreground">Multiply all denominators together (4 x 4 = 16)</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-[#22C55E] font-bold">Step 2:</span>
              <span className="text-muted-foreground">Divide 640 by that number (640 / 16 = 40)</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-[#22C55E] font-bold">Step 3:</span>
              <span className="text-muted-foreground">For sq ft, multiply acres x 43,560</span>
            </div>
          </div>
        </div>
        <div className="mt-3 bg-muted/30 rounded-md p-3">
          <p className="text-xs font-semibold text-foreground mb-2">Quick Reference:</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between"><span>1 Section</span><span className="font-mono">640 acres</span></div>
            <div className="flex justify-between"><span>1 Acre</span><span className="font-mono">43,560 sq ft</span></div>
            <div className="flex justify-between"><span>1/4 Section</span><span className="font-mono">160 acres</span></div>
            <div className="flex justify-between"><span>1 Mile</span><span className="font-mono">5,280 ft</span></div>
          </div>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
          Texas-Specific Math
        </h3>
        <div className="bg-[#DB8B0D]/10 border border-[#DB8B0D]/30 rounded-md p-3">
          <ul className="space-y-2">
            {content.texasSpecific.map((item, idx) => (
              <li key={idx} className="text-sm">
                <span className="font-semibold text-foreground">{item.label}:</span>{" "}
                <code className="bg-background px-1.5 py-0.5 rounded text-xs font-mono">
                  {item.formula}
                </code>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Page2ContentComponent() {
  const page = mathFormulas.pages[1];
  const content = page.content as Page2Content;

  return (
    <div className="space-y-5">
      <section>
        <h3 className="font-semibold text-sm mb-3 text-[#1E3A5F] dark:text-[#4A90D9]">
          Operation Keywords
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {content.operationKeywords.map((item) => (
            <div key={item.keyword} className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-lg font-bold text-[#DB8B0D] mb-1">{item.keyword}</div>
              <div className="text-2xl font-bold text-[#1E3A5F] dark:text-[#4A90D9]">{item.operation}</div>
              <div className="text-xs text-muted-foreground mt-1">{item.meaning}</div>
              <div className="text-[10px] text-muted-foreground/70 mt-1 italic">{item.example}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-3 text-[#1E3A5F] dark:text-[#4A90D9]">
          Key Measures
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {content.measures.map((item) => (
            <div key={item.unit} className="bg-muted/30 rounded-md p-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-foreground">{item.unit}</span>
              <span className="text-sm text-muted-foreground">=</span>
              <span className="text-sm font-medium text-[#1E3A5F] dark:text-[#4A90D9]">{item.equals}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
          {content.ruSquared.title}
        </h3>
        <div className="bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-md p-3">
          <p className="text-sm text-foreground mb-2">{content.ruSquared.rule}</p>
          <div className="space-y-1">
            {content.ruSquared.examples.map((ex, idx) => (
              <div key={idx} className="text-xs text-muted-foreground flex items-center gap-2">
                <span>{ex.conversion}:</span>
                <code className="bg-background px-1.5 py-0.5 rounded font-mono">{ex.factor}</code>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
          {content.practicalMath.title}
        </h3>
        <div className="bg-[#DB8B0D]/10 border border-[#DB8B0D]/30 rounded-md p-3">
          <p className="text-sm font-medium text-foreground mb-2">{content.practicalMath.rule}</p>
          <p className="text-xs text-muted-foreground italic">{content.practicalMath.example}</p>
        </div>
      </section>
    </div>
  );
}

function Page3ContentComponent() {
  const page = mathFormulas.pages[2];
  const content = page.content as Page3Content;

  return (
    <div className="space-y-5">
      <section>
        <div className="bg-[#1E3A5F]/10 dark:bg-[#4A90D9]/10 rounded-md p-4 mb-4">
          <div className="flex items-center justify-center gap-4 mb-3">
            {content.mnemonic.letters.map((letter, idx) => (
              <div key={letter} className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-[#DB8B0D] flex items-center justify-center">
                  <span className="text-xl font-bold text-white">{letter}</span>
                </div>
                <span className="text-xs font-medium text-foreground mt-1">{content.mnemonic.words[idx]}</span>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {content.mnemonic.description}
          </p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-3 text-[#1E3A5F] dark:text-[#4A90D9]">
          The 3 Steps
        </h3>
        <div className="space-y-3">
          {content.steps.map((step) => (
            <div key={step.step} className="bg-muted/30 rounded-md p-3">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-[#DB8B0D] flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-white">{step.letter}</span>
                </div>
                <div>
                  <span className="font-semibold text-sm text-foreground">{step.action}</span>
                  <span className="text-xs text-muted-foreground ml-2">({step.purpose})</span>
                </div>
              </div>
              <div className="ml-11 text-xs text-muted-foreground bg-background/50 rounded p-2">
                {step.example}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
          Key Rules
        </h3>
        <div className="bg-[#22C55E]/10 border border-[#22C55E]/30 rounded-md p-3">
          <ul className="space-y-1.5">
            {content.keyRules.map((rule, idx) => (
              <li key={idx} className="text-sm text-foreground flex items-start gap-2">
                <span className="text-[#22C55E] font-bold">•</span>
                {rule}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

interface MathReferenceModalProps {
  initialPage?: number;
  trigger?: React.ReactNode;
}

export function MathReferenceModal({ initialPage = 0, trigger }: MathReferenceModalProps) {
  const [open, setOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const totalPages = mathFormulas.pages.length;

  const goToPage = (page: number) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    
    if (Math.abs(diff) > 50) {
      if (diff > 0 && currentPage < totalPages - 1) {
        setCurrentPage(currentPage + 1);
      } else if (diff < 0 && currentPage > 0) {
        setCurrentPage(currentPage - 1);
      }
    }
    touchStartX.current = null;
  };

  useEffect(() => {
    if (open) {
      setCurrentPage(initialPage);
    }
  }, [open, initialPage]);

  const currentPageData = mathFormulas.pages[currentPage];

  const defaultTrigger = (
    <Button
      variant="ghost"
      className="w-full justify-start gap-2 px-2"
      data-testid="button-math-reference"
    >
      <Calculator className="w-4 h-4" />
      <span>Math Handbook</span>
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F] dark:text-[#4A90D9]">
            <Calculator className="w-5 h-5" />
            <span>{currentPageData.title}</span>
            <span className="text-sm font-normal text-muted-foreground ml-1">
              - {currentPageData.subtitle}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="relative flex-1 min-h-0">
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 opacity-70 hover:opacity-100 disabled:opacity-30"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
            data-testid="button-page-prev"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 opacity-70 hover:opacity-100 disabled:opacity-30"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages - 1}
            data-testid="button-page-next"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>

          <div 
            ref={containerRef}
            className="h-full overflow-y-auto px-8 py-4"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {currentPage === 0 && <Page1ContentComponent />}
            {currentPage === 1 && <Page2ContentComponent />}
            {currentPage === 2 && <Page3ContentComponent />}
          </div>
        </div>

        <PageIndicator 
          currentPage={currentPage} 
          totalPages={totalPages} 
          onPageChange={goToPage}
        />
      </DialogContent>
    </Dialog>
  );
}

export default MathReferenceModal;
