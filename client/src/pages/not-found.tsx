import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F9F9F9] p-4">
      <div className="bento-card p-12 text-center max-w-md w-full flex flex-col items-center gap-6">
        <div className="h-20 w-20 bg-amber-100 rounded-full flex items-center justify-center">
          <AlertTriangle className="h-10 w-10 text-amber-600" />
        </div>
        
        <div>
          <h1 className="text-4xl font-display font-bold text-[#121417] mb-2">404</h1>
          <p className="text-gray-500">
            We couldn't find the page you were looking for. It might have been moved or doesn't exist.
          </p>
        </div>

        <Link href="/dashboard" className="w-full">
          <Button className="w-full h-12 rounded-xl" variant="premium">
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
