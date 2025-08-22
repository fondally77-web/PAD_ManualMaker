export interface CodeAnalysisRow {
  level: number;
  processName: string;
  step: number;
  description: string;
  code: string;
  note?: string;
  analysisMethod?: string;
}

export interface ValidationError {
  row: number;
  column: string;
  value: unknown;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  data: CodeAnalysisRow[];
}

export interface ExcelFileInfo {
  fileName: string;
  fileSize: number;
  sheetNames: string[];
  targetSheet: string;
  rowCount: number;
  columnCount: number;
}

export interface ProcessingResult {
  success: boolean;
  fileInfo?: ExcelFileInfo;
  validationResult?: ValidationResult;
  aiEnhancements?: AIEnhancementResult[];
  errorMessage?: string;
}

export interface AIEnhancementResult {
  row: number;
  originalDescription: string;
  suggestedDescription: string;
  confidence: number;
  alternatives: string[];
  reasoning: string;
  applied: boolean;
}

export interface AIServiceStatus {
  ai: boolean;
  patterns: boolean;
}

export interface ApiResponse {
  success: boolean;
  message: string;
  data?: ProcessingResult | ServiceStatusData;
}

export interface ServiceStatusData {
  service: string;
  version: string;
  supportedFormats: string[];
  maxFileSize: string;
  requiredColumns: string[];
  optionalColumns: string[];
  expectedSheetName: string;
  aiFeatures?: {
    available: boolean;
    patternAnalysis: boolean;
    targetLength: { min: number; max: number };
    absoluteMaxLength: number;
  };
}

export interface UploadState {
  isLoading: boolean;
  progress: number;
  result?: ProcessingResult;
  error?: string;
}