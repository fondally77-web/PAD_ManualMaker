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
    errorMessage?: string;
}
export declare const REQUIRED_COLUMNS: readonly ["level", "processName", "step", "description", "code"];
export declare const OPTIONAL_COLUMNS: readonly ["note", "analysisMethod"];
export declare const EXPECTED_SHEET_NAME = "Code Analysis";
export declare const COLUMN_MAPPINGS: {
    readonly レベル: "level";
    readonly level: "level";
    readonly 処理名: "processName";
    readonly processName: "processName";
    readonly ステップ: "step";
    readonly step: "step";
    readonly 説明: "description";
    readonly description: "description";
    readonly コード: "code";
    readonly code: "code";
    readonly 備考: "note";
    readonly note: "note";
    readonly 分析方法: "analysisMethod";
    readonly analysisMethod: "analysisMethod";
};
//# sourceMappingURL=codeAnalysis.d.ts.map