import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useCreateUser } from "@/hooks/use-users";
import { Briefcase, Building, Calendar, Brain, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const steps = [
  { id: 1, title: "Choose Your Path" },
  { id: 2, title: "Study Track" },
  { id: 3, title: "Set Your Goal" },
  { id: 4, title: "Self Assessment" },
  { id: 5, title: "Learning Style" },
  { id: 6, title: "Finalize Profile" },
];

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    username: "",
    track: "salesperson",
    studyTrack: "full_exam",
    examDate: undefined as Date | undefined,
    confidence: { law: 5, ethics: 5, finance: 5 },
    learningStyle: "visionary",
  });
  
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createUser = useCreateUser();

  const handleNext = () => setStep(s => Math.min(s + 1, 6));
  const handleBack = () => setStep(s => Math.max(s - 1, 1));

  const handleSubmit = () => {
    if (!formData.username) {
      toast({ title: "Username required", description: "Please choose a unique username.", variant: "destructive" });
      return;
    }

    createUser.mutate({
      username: formData.username,
      track: formData.track as "salesperson" | "broker",
      studyTrack: formData.studyTrack as "full_exam" | "national_only" | "state_only",
      learningStyle: formData.learningStyle,
      baselineConfidence: formData.confidence,
      examDate: formData.examDate?.toISOString(),
    }, {
      onSuccess: (user) => {
        // Store full user profile in local storage for learner style preferences
        localStorage.setItem("passfirst_user", JSON.stringify(user));
        toast({ title: "Welcome aboard!", description: "Your journey to mastery begins now." });
        setLocation("/dashboard");
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] flex flex-col items-center justify-center p-4">
      {/* Progress Bar */}
      <div className="w-full max-w-md mb-8">
        <div className="flex justify-between mb-2">
          {steps.map((s) => (
            <div 
              key={s.id}
              className={`text-xs font-semibold uppercase tracking-wider transition-colors duration-300 ${s.id === step ? 'text-[#121417]' : 'text-gray-300'}`}
            >
              Step 0{s.id}
            </div>
          ))}
        </div>
        <div className="h-1 bg-gray-200 rounded-full w-full overflow-hidden">
          <motion.div 
            className="h-full bg-[#121417]"
            initial={{ width: "0%" }}
            animate={{ width: `${(step / 6) * 100}%` }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          />
        </div>
      </div>

      <motion.div 
        className="w-full max-w-lg bg-white rounded-[24px] shadow-xl border border-gray-100 p-8 md:p-12 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl md:text-4xl font-display text-[#121417]">Select Your Track</h1>
                <p className="text-gray-500">Are you starting your journey or leveling up?</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setFormData({...formData, track: 'salesperson'})}
                  className={`p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-4 hover:shadow-lg ${formData.track === 'salesperson' ? 'border-[#121417] bg-gray-50' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <Briefcase className={`w-8 h-8 ${formData.track === 'salesperson' ? 'text-[#121417]' : 'text-gray-400'}`} />
                  <span className="font-semibold">Salesperson</span>
                </button>
                
                <button
                  onClick={() => setFormData({...formData, track: 'broker'})}
                  className={`p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-4 hover:shadow-lg ${formData.track === 'broker' ? 'border-[#121417] bg-gray-50' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <Building className={`w-8 h-8 ${formData.track === 'broker' ? 'text-[#121417]' : 'text-gray-400'}`} />
                  <span className="font-semibold">Broker</span>
                </button>
              </div>
              
              <Button onClick={handleNext} className="w-full h-12 text-lg" variant="premium">Continue</Button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-display text-[#121417]">Which Exam Version?</h1>
                <p className="text-gray-500">Choose what you're studying for</p>
              </div>
              
              <div className="grid grid-cols-1 gap-3 space-y-3">
                <button
                  onClick={() => setFormData({...formData, studyTrack: 'full_exam'})}
                  className={`p-5 rounded-xl border-2 transition-all text-left ${formData.studyTrack === 'full_exam' ? 'border-[#121417] bg-gray-50' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <div className="font-semibold">Full Exam</div>
                  <div className="text-sm text-gray-500">All national + state sections</div>
                </button>
                
                <button
                  onClick={() => setFormData({...formData, studyTrack: 'national_only'})}
                  className={`p-5 rounded-xl border-2 transition-all text-left ${formData.studyTrack === 'national_only' ? 'border-[#121417] bg-gray-50' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <div className="font-semibold">National Only</div>
                  <div className="text-sm text-gray-500">Sections I-VIII only</div>
                </button>
                
                <button
                  onClick={() => setFormData({...formData, studyTrack: 'state_only'})}
                  className={`p-5 rounded-xl border-2 transition-all text-left ${formData.studyTrack === 'state_only' ? 'border-[#121417] bg-gray-50' : 'border-gray-100 hover:border-gray-200'}`}
                >
                  <div className="font-semibold">Texas State Only</div>
                  <div className="text-sm text-gray-500">Texas-specific content</div>
                </button>
              </div>

              <div className="flex gap-4">
                <Button onClick={handleBack} variant="outline" className="flex-1 h-12">Back</Button>
                <Button onClick={handleNext} variant="premium" className="flex-1 h-12">Continue</Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-display text-[#121417]">Set Your Exam Date</h1>
                <p className="text-gray-500">We'll build a study plan backward from this date.</p>
              </div>

              <div className="flex justify-center py-8">
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <Input 
                    type="date" 
                    className="h-12 text-lg bg-white border-gray-200"
                    onChange={(e) => setFormData({...formData, examDate: new Date(e.target.value)})}
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button onClick={handleBack} variant="outline" className="flex-1 h-12">Back</Button>
                <Button onClick={handleNext} variant="premium" className="flex-1 h-12">Continue</Button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-display text-[#121417]">Baseline Confidence</h1>
                <p className="text-gray-500">How do you feel about these core topics?</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Property Law</span>
                    <span>{formData.confidence.law}/10</span>
                  </div>
                  <Slider 
                    value={[formData.confidence.law]} 
                    max={10} 
                    step={1}
                    onValueChange={([val]) => setFormData({...formData, confidence: {...formData.confidence, law: val}})}
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Ethics & Standards</span>
                    <span>{formData.confidence.ethics}/10</span>
                  </div>
                  <Slider 
                    value={[formData.confidence.ethics]} 
                    max={10} 
                    step={1}
                    onValueChange={([val]) => setFormData({...formData, confidence: {...formData.confidence, ethics: val}})}
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Finance & Math</span>
                    <span>{formData.confidence.finance}/10</span>
                  </div>
                  <Slider 
                    value={[formData.confidence.finance]} 
                    max={10} 
                    step={1}
                    onValueChange={([val]) => setFormData({...formData, confidence: {...formData.confidence, finance: val}})}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button onClick={handleBack} variant="outline" className="flex-1 h-12">Back</Button>
                <Button onClick={handleNext} variant="premium" className="flex-1 h-12">Continue</Button>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-display text-[#121417]">Learning Style</h1>
                <p className="text-gray-500">How does your brain work best?</p>
              </div>

              <div className="space-y-4">
                {[
                  { id: 'analyst', label: 'Analyst', desc: 'Data-driven, loves details and charts', icon: TrendingUp },
                  { id: 'visionary', label: 'Visionary', desc: 'Big picture, conceptual learner', icon: Brain },
                  { id: 'rapid-fire', label: 'Rapid Fire', desc: 'Fast-paced, quiz-focused', icon: Calendar },
                ].map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setFormData({...formData, learningStyle: style.id})}
                    className={`w-full p-4 rounded-xl border transition-all text-left flex items-center gap-4 group ${
                      formData.learningStyle === style.id 
                      ? 'border-[#121417] bg-[#121417] text-white shadow-lg' 
                      : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${formData.learningStyle === style.id ? 'bg-white/10' : 'bg-gray-100'}`}>
                      <style.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold">{style.label}</div>
                      <div className={`text-sm ${formData.learningStyle === style.id ? 'text-gray-300' : 'text-gray-500'}`}>{style.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <Button onClick={handleBack} variant="outline" className="flex-1 h-12">Back</Button>
                <Button onClick={handleNext} variant="premium" className="flex-1 h-12">Continue</Button>
              </div>
            </motion.div>
          )}

          {step === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h1 className="text-3xl font-display text-[#121417]">One Last Thing</h1>
                <p className="text-gray-500">Choose a username to save your progress.</p>
              </div>

              <div className="py-8 space-y-4">
                <Input 
                  placeholder="Username" 
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  className="h-14 text-lg border-gray-200 bg-gray-50 text-center"
                />
              </div>

              <div className="flex gap-4">
                <Button onClick={handleBack} variant="outline" className="flex-1 h-12">Back</Button>
                <Button 
                  onClick={handleSubmit} 
                  variant="premium" 
                  className="flex-1 h-12 bg-[#00D084] hover:bg-[#00b070] text-white border-transparent"
                  disabled={createUser.isPending}
                >
                  {createUser.isPending ? "Creating Profile..." : "Start Learning"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
