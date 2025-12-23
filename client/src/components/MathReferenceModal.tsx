import { useState } from "react";
import { Calculator, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import mathFormulas from "@/data/mathFormulas.json";

interface TChartProps {
  name: string;
  top: string;
  left: string;
  right: string;
}

function TChart({ name, top, left, right }: TChartProps) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-xs font-medium text-muted-foreground mb-1">{name}</span>
      <div className="relative w-32 h-20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 text-center">
          <span className="text-xs font-semibold text-[#1E3A5F] dark:text-[#4A90D9]">{top}</span>
        </div>
        <div className="absolute top-8 left-0 right-0 h-[2px] bg-[#1E3A5F] dark:bg-[#4A90D9]" />
        <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[2px] h-12 bg-[#1E3A5F] dark:bg-[#4A90D9]" />
        <div className="absolute bottom-0 left-2 text-center">
          <span className="text-[10px] font-medium text-muted-foreground">{left}</span>
        </div>
        <div className="absolute bottom-0 right-2 text-center">
          <span className="text-[10px] font-medium text-muted-foreground">{right}</span>
        </div>
      </div>
    </div>
  );
}

export function MathReferenceModal() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 px-2"
          data-testid="button-math-reference"
        >
          <Calculator className="w-4 h-4" />
          <span>Math Cheat Sheet</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F] dark:text-[#4A90D9]">
            <Calculator className="w-5 h-5" />
            Real Estate Math Reference
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <section>
            <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
              {mathFormulas.universal_rule.title}
            </h3>
            <div className="bg-muted/50 rounded-md p-4 mb-4">
              <div className="flex flex-col items-center mb-4">
                <div className="relative w-48 h-28 mb-2">
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 text-center px-2 py-1 bg-[#DB8B0D]/20 rounded">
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
                {mathFormulas.universal_rule.instructions}
              </p>
              <p className="text-center text-xs text-muted-foreground mt-1">
                Total × Rate = Part | Part ÷ Total = Rate | Part ÷ Rate = Total
              </p>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-sm mb-3 text-[#1E3A5F] dark:text-[#4A90D9]">
              Formula Applications
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {mathFormulas.formulas.map((formula) => (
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

          <section>
            <h3 className="font-semibold text-sm mb-2 text-[#1E3A5F] dark:text-[#4A90D9]">
              Texas-Specific Math
            </h3>
            <div className="bg-[#DB8B0D]/10 border border-[#DB8B0D]/30 rounded-md p-4">
              <ul className="space-y-3">
                {mathFormulas.texas_specific.map((item, idx) => (
                  <li key={idx} className="text-sm">
                    <span className="font-semibold text-foreground">{item.name}:</span>{" "}
                    {"formula" in item ? (
                      <code className="bg-background px-1.5 py-0.5 rounded text-xs font-mono">
                        {item.formula}
                      </code>
                    ) : (
                      <span className="text-muted-foreground italic">{item.note}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="bg-muted/30 rounded-md p-3">
            <p className="text-xs text-muted-foreground text-center">
              Quick tip: When you see a word problem, identify which value you need to find, 
              then use the T-Chart to figure out whether to multiply or divide.
            </p>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default MathReferenceModal;
