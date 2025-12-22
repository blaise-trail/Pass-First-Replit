import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Check, AlertCircle, Loader2, Database } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  data: any;
}

interface ImportRow {
  rowIndex: number;
  id: string;
  question_text: string;
  correct_answer: string;
  explanation: string;
  topic: string;
  isValid: boolean;
  errors: string[];
}

export default function AdminImport() {
  const [, setLocation] = useLocation();
  const [dragActive, setDragActive] = useState(false);
  const [jsonData, setJsonData] = useState<any[] | null>(null);
  const [validationResults, setValidationResults] = useState<ImportRow[]>([]);
  const [stage, setStage] = useState<"upload" | "preview" | "importing">("upload");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch database statistics
  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["/api/admin/stats"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/stats");
      return response.json();
    },
  });

  const validateMutation = useMutation({
    mutationFn: async (data: any[]) => {
      try {
        const response = await apiRequest("POST", "/api/admin/validate", { questions: data });
        return response.json();
      } catch (err: any) {
        console.error("Validation error:", err);
        throw err;
      }
    },
    onSuccess: (result) => {
      setError(null);
      const rows = result.validatedRows.map((row: any, idx: number) => ({
        rowIndex: idx,
        id: row.id || "",
        question_text: row.question_text || "",
        correct_answer: row.correct_answer || "",
        explanation: row.explanation || "",
        topic: row.topic || "",
        isValid: row.isValid,
        errors: row.errors || [],
      }));
      setValidationResults(rows);
      setStage("preview");
    },
    onError: (error: any) => {
      const errorMsg = error?.message || "Validation failed";
      setError(errorMsg);
      console.error("Mutation error:", error);
      alert(`❌ Validation error: ${errorMsg}`);
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      try {
        const validRows = validationResults.filter((r) => r.isValid);
        const questionsToImport = validRows.map((r) => jsonData![r.rowIndex]);
        const response = await apiRequest("POST", "/api/admin/import", { questions: questionsToImport });
        return response.json();
      } catch (err: any) {
        console.error("Import error:", err);
        throw err;
      }
    },
    onSuccess: () => {
      // Invalidate stats cache to trigger real-time refresh
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setStage("upload");
      setJsonData(null);
      setValidationResults([]);
      setError(null);
      alert("✅ Import successful! Heat map updated.");
    },
    onError: (error: any) => {
      const errorMsg = error?.message || "Import failed";
      setError(errorMsg);
      console.error("Import mutation error:", error);
      alert(`❌ Import failed: ${errorMsg}`);
    },
  });

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleMultipleFiles(Array.from(files));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleMultipleFiles(Array.from(e.target.files));
    }
  };

  const handleMultipleFiles = async (files: File[]) => {
    const jsonFiles = files.filter(f => f.name.endsWith(".json"));
    
    if (jsonFiles.length === 0) {
      alert("Please select JSON file(s)");
      return;
    }

    try {
      let allQuestions: any[] = [];
      
      // Read all files and combine questions
      for (const file of jsonFiles) {
        const text = await file.text();
        const data = JSON.parse(text);
        const questions = Array.isArray(data) ? data : data.questions || [];
        allQuestions = allQuestions.concat(questions);
      }

      if (allQuestions.length === 0) {
        alert("No questions found in selected JSON files");
        return;
      }

      setJsonData(allQuestions);
      setError(null);
      validateMutation.mutate(allQuestions);
    } catch (err: any) {
      const errorMsg = err?.message || "Error reading files";
      setError(errorMsg);
      alert(`❌ ${errorMsg}`);
    }
  };

  const handleFile = (file: File) => {
    if (!file.name.endsWith(".json")) {
      alert("Please upload a JSON file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        const questions = Array.isArray(data) ? data : data.questions || [];
        
        if (questions.length === 0) {
          alert("No questions found in JSON file");
          return;
        }

        setJsonData(questions);
        setError(null);
        validateMutation.mutate(questions);
      } catch (err: any) {
        const errorMsg = err?.message || "Invalid JSON file";
        setError(errorMsg);
        alert(`❌ ${errorMsg}`);
      }
    };
    reader.readAsText(file);
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-[#121417] mb-2">Admin Question Manager</h1>
          <p className="text-gray-500">
            Batch import and validate questions before syncing to the database
          </p>
        </div>

        {/* Current Database Statistics */}
        {!isLoadingStats && stats && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-5 h-5 text-[#121417]" />
              <h2 className="text-xl font-bold text-[#121417]">Current Database Statistics</h2>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {/* Total Questions Card */}
              <Card className="p-4 rounded-2xl bg-white hover:shadow-sm transition" data-testid="stat-card-total">
                <p className="text-gray-500 text-sm mb-2">Total Questions</p>
                <p className="text-3xl font-bold text-[#121417]">{stats.total}</p>
                <p className="text-xs text-gray-400 mt-2">Goal: 2,015</p>
              </Card>

              {/* Progress Toward Goal Card */}
              <Card className="p-4 rounded-2xl bg-blue-50 border border-blue-100 hover:shadow-sm transition" data-testid="stat-card-progress">
                <p className="text-gray-500 text-sm mb-2">Progress</p>
                <p className="text-3xl font-bold text-blue-600">
                  {Math.round((stats.total / 2015) * 100)}%
                </p>
                <p className="text-xs text-blue-600 mt-2">{2015 - stats.total} remaining</p>
              </Card>

              {/* National Questions Card */}
              <Card className="p-4 rounded-2xl bg-green-50 border border-green-100 hover:shadow-sm transition" data-testid="stat-card-national">
                <p className="text-gray-500 text-sm mb-2">National</p>
                <p className="text-3xl font-bold text-green-600">{stats.byCourseType.national || 0}</p>
                <p className="text-xs text-gray-400 mt-2">questions</p>
              </Card>

              {/* State Questions Card */}
              <Card className="p-4 rounded-2xl bg-purple-50 border border-purple-100 hover:shadow-sm transition" data-testid="stat-card-state">
                <p className="text-gray-500 text-sm mb-2">State</p>
                <p className="text-3xl font-bold text-purple-600">{stats.byCourseType.state || 0}</p>
                <p className="text-xs text-gray-400 mt-2">questions</p>
              </Card>

              {/* Case Studies Card */}
              <Card className="p-4 rounded-2xl bg-orange-50 border border-orange-100 hover:shadow-sm transition" data-testid="stat-card-case-studies">
                <p className="text-gray-500 text-sm mb-2">Case Studies</p>
                <p className="text-3xl font-bold text-orange-600">{stats.caseStudyCount || 0}</p>
                <p className="text-xs text-gray-400 mt-2">flagged</p>
              </Card>
            </div>

            {/* Section Breakdown */}
            {Object.keys(stats.bySection).length > 0 && (
              <div className="mt-4 space-y-4">
                {/* National Sections */}
                <div className="p-4 bg-green-50 rounded-2xl border border-green-100">
                  <p className="text-sm font-semibold text-green-900 mb-3">National Sections (I-VIII)</p>
                  <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
                    {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map((section) => {
                      const count = stats.bySectionAndCourseType?.[section]?.national || 0;
                      return (
                        <div
                          key={section}
                          className="p-2 bg-white rounded-lg border border-green-200 text-center"
                          data-testid={`section-badge-national-${section}`}
                        >
                          <p className="text-xs font-semibold text-gray-700">Section {section}</p>
                          <p className="text-lg font-bold text-green-600">{count}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Texas Sections */}
                <div className="p-4 bg-purple-50 rounded-2xl border border-purple-100">
                  <p className="text-sm font-semibold text-purple-900 mb-3">Texas Sections (I-VII)</p>
                  <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
                    {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map((section) => {
                      const count = stats.bySectionAndCourseType?.[section]?.state || 0;
                      return (
                        <div
                          key={`tx-${section}`}
                          className="p-2 bg-white rounded-lg border border-purple-200 text-center"
                          data-testid={`section-badge-texas-${section}`}
                        >
                          <p className="text-xs font-semibold text-gray-700">TX {section}</p>
                          <p className="text-lg font-bold text-purple-600">{count}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <Card className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl">
            <p className="text-red-900 font-semibold">{error}</p>
          </Card>
        )}

        {/* Stage Indicator */}
        <div className="flex gap-4 mb-8">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              stage === "upload"
                ? "bg-[#00D084] text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            <Upload className="w-4 h-4" />
            <span className="font-semibold">Upload</span>
          </div>
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              stage === "preview"
                ? "bg-[#00D084] text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            <AlertCircle className="w-4 h-4" />
            <span className="font-semibold">Preview</span>
          </div>
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              stage === "importing"
                ? "bg-[#00D084] text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            <Check className="w-4 h-4" />
            <span className="font-semibold">Importing</span>
          </div>
        </div>

        {/* Upload Stage */}
        {stage === "upload" && (
          <div
            className={`p-12 rounded-3xl border-2 border-dashed transition cursor-pointer ${
              dragActive
                ? "border-[#00D084] bg-green-50"
                : "border-gray-300 hover:border-[#00D084]"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            data-testid="drop-zone"
          >
            <div className="flex flex-col items-center gap-4">
              <Upload className="w-12 h-12 text-gray-400" />
              <div className="text-center">
                <p className="text-lg font-semibold text-[#121417] mb-1">
                  Drag and drop your JSON file(s)
                </p>
                <p className="text-gray-500 mb-4">or click to browse</p>
              </div>
              <Button
                variant="default"
                className="rounded-full px-8"
                onClick={handleBrowseClick}
                data-testid="button-browse-files"
              >
                Select File(s)
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileInput}
                multiple
                className="hidden"
                data-testid="input-json-file"
              />
              <p className="text-xs text-gray-400 mt-4">
                Supports JSON arrays with fields: id, question_text, correct_answer, explanation, topic, option_a, option_b, option_c, option_d
              </p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {validateMutation.isPending && (
          <div className="flex flex-col items-center justify-center gap-4 p-12">
            <Loader2 className="w-12 h-12 text-[#00D084] animate-spin" />
            <p className="text-gray-600 font-semibold">Validating questions...</p>
          </div>
        )}

        {/* Preview Stage */}
        {stage === "preview" && jsonData && !validateMutation.isPending && (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="p-4 rounded-2xl">
                <p className="text-gray-500 text-sm mb-1">Total Questions</p>
                <p className="text-3xl font-bold text-[#121417]">{jsonData.length}</p>
              </Card>
              <Card className="p-4 rounded-2xl">
                <p className="text-gray-500 text-sm mb-1">Valid</p>
                <p className="text-3xl font-bold text-green-600">
                  {validationResults.filter((r) => r.isValid).length}
                </p>
              </Card>
              <Card className="p-4 rounded-2xl">
                <p className="text-gray-500 text-sm mb-1">Issues</p>
                <p className="text-3xl font-bold text-red-600">
                  {validationResults.filter((r) => !r.isValid).length}
                </p>
              </Card>
            </div>

            {/* Validation Table */}
            <Card className="rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Row</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">ID</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Question</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Topic</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validationResults.map((row) => (
                      <tr
                        key={row.rowIndex}
                        className="border-b hover:bg-gray-50"
                        data-testid={`row-validation-${row.rowIndex}`}
                      >
                        <td className="px-4 py-3 text-gray-700">{row.rowIndex + 1}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-600">
                          {row.id}
                        </td>
                        <td className="px-4 py-3 text-gray-700 max-w-xs truncate">
                          {row.question_text.substring(0, 50)}...
                        </td>
                        <td className="px-4 py-3 text-gray-700">{row.topic}</td>
                        <td className="px-4 py-3">
                          {row.isValid ? (
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-green-600" />
                              <span className="text-green-600">Valid</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-red-600" />
                              <span className="text-red-600 text-xs">
                                {row.errors.length} issue{row.errors.length > 1 ? "s" : ""}
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Error Details */}
            {validationResults.some((r) => !r.isValid) && (
              <Card className="p-4 rounded-2xl bg-red-50 border border-red-200">
                <h3 className="font-semibold text-red-900 mb-3">Validation Issues</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {validationResults
                    .filter((r) => !r.isValid)
                    .map((row) => (
                      <div key={row.rowIndex} className="text-sm text-red-800">
                        <strong>Row {row.rowIndex + 1}:</strong> {row.errors.map((e: any) => e.message || e).join(", ")}
                      </div>
                    ))}
                </div>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button
                variant="outline"
                onClick={() => {
                  setStage("upload");
                  setJsonData(null);
                  setValidationResults([]);
                  setError(null);
                }}
                data-testid="button-upload-another"
              >
                Upload Another
              </Button>
              <Button
                onClick={() => importMutation.mutate()}
                disabled={
                  validationResults.filter((r) => r.isValid).length === 0 ||
                  importMutation.isPending
                }
                data-testid="button-sync-database"
              >
                {importMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Sync {validationResults.filter((r) => r.isValid).length} Valid Questions
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
