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

export interface AIEnhancementRequest {
  row: number;
  originalDescription: string;
  code: string;
  context: {
    level: number;
    processName: string;
    step: number;
    analysisMethod?: string;
  };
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

export const REQUIRED_COLUMNS = [
  'level',
  'processName', 
  'step',
  'description',
  'code'
] as const;

export const OPTIONAL_COLUMNS = [
  'note',
  'analysisMethod'
] as const;

export const EXPECTED_SHEET_NAME = 'Code Analysis';

export const COLUMN_MAPPINGS = {
  'レベル': 'level',
  'level': 'level',
  '処理名': 'processName',
  'processName': 'processName',
  'ステップ': 'step', 
  'step': 'step',
  '説明': 'description',
  'description': 'description',
  'コード': 'code',
  'code': 'code',
  '備考': 'note',
  'note': 'note',
  '分析方法': 'analysisMethod',
  'analysisMethod': 'analysisMethod'
} as const;