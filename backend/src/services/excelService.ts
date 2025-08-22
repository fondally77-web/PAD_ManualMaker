import * as XLSX from 'xlsx';
import { 
  CodeAnalysisRow, 
  ExcelFileInfo, 
  ProcessingResult,
  EXPECTED_SHEET_NAME,
  COLUMN_MAPPINGS 
} from '../types/codeAnalysis';

export class ExcelService {
  async readExcelFile(filePath: string): Promise<ProcessingResult> {
    try {
      const workbook = XLSX.readFile(filePath);
      
      const fileInfo = this.extractFileInfo(workbook, filePath);
      
      if (!workbook.SheetNames.includes(EXPECTED_SHEET_NAME)) {
        return {
          success: false,
          errorMessage: `必須シート「${EXPECTED_SHEET_NAME}」が見つかりません。利用可能なシート: ${workbook.SheetNames.join(', ')}`
        };
      }

      const worksheet = workbook.Sheets[EXPECTED_SHEET_NAME];
      if (!worksheet) {
        return {
          success: false,
          errorMessage: `シート「${EXPECTED_SHEET_NAME}」の読み込みに失敗しました`
        };
      }

      const rawData = XLSX.utils.sheet_to_json(worksheet, { 
        header: 1,
        defval: '',
        raw: false
      }) as unknown[][];

      if (rawData.length === 0) {
        return {
          success: false,
          errorMessage: 'シートにデータが存在しません'
        };
      }

      const headerRow = rawData[0] as string[];
      const dataRows = rawData.slice(1);

      const columnMapping = this.createColumnMapping(headerRow);
      const missingColumns = this.validateRequiredColumns(columnMapping);

      if (missingColumns.length > 0) {
        return {
          success: false,
          errorMessage: `必須列が不足しています: ${missingColumns.join(', ')}`
        };
      }

      const parsedData = this.parseDataRows(dataRows, columnMapping);

      return {
        success: true,
        fileInfo: {
          ...fileInfo,
          targetSheet: EXPECTED_SHEET_NAME,
          rowCount: dataRows.length,
          columnCount: headerRow.length
        },
        validationResult: {
          isValid: true,
          errors: [],
          warnings: [],
          data: parsedData
        }
      };

    } catch (error) {
      return {
        success: false,
        errorMessage: `ファイル読み込みエラー: ${error instanceof Error ? error.message : '不明なエラー'}`
      };
    }
  }

  private extractFileInfo(workbook: XLSX.WorkBook, filePath: string): Omit<ExcelFileInfo, 'targetSheet' | 'rowCount' | 'columnCount'> {
    const fileName = filePath.split(/[/\\]/).pop() || 'unknown';
    
    return {
      fileName,
      fileSize: 0, 
      sheetNames: workbook.SheetNames
    };
  }

  private createColumnMapping(headerRow: string[]): Record<string, number> {
    const mapping: Record<string, number> = {};
    
    headerRow.forEach((header, index) => {
      const normalizedHeader = header.trim();
      const mappedKey = COLUMN_MAPPINGS[normalizedHeader as keyof typeof COLUMN_MAPPINGS];
      
      if (mappedKey) {
        mapping[mappedKey] = index;
      }
    });

    return mapping;
  }

  private validateRequiredColumns(columnMapping: Record<string, number>): string[] {
    const requiredColumns = ['level', 'processName', 'step', 'description', 'code'];
    const missingColumns: string[] = [];

    requiredColumns.forEach(column => {
      if (!(column in columnMapping)) {
        missingColumns.push(column);
      }
    });

    return missingColumns;
  }

  private parseDataRows(dataRows: unknown[][], columnMapping: Record<string, number>): CodeAnalysisRow[] {
    return dataRows
      .filter(row => row && row.length > 0 && row.some(cell => cell !== ''))
      .map((row, index) => {
        const rowData = row as string[];
        
        return {
          level: this.parseNumberValue(rowData[columnMapping.level!], index + 2, 'level'),
          processName: this.parseStringValue(rowData[columnMapping.processName!], index + 2, 'processName'),
          step: this.parseNumberValue(rowData[columnMapping.step!], index + 2, 'step'),
          description: this.parseStringValue(rowData[columnMapping.description!], index + 2, 'description'),
          code: this.parseStringValue(rowData[columnMapping.code!], index + 2, 'code'),
          note: columnMapping.note !== undefined ? this.parseOptionalStringValue(rowData[columnMapping.note!]) : undefined,
          analysisMethod: columnMapping.analysisMethod !== undefined ? this.parseOptionalStringValue(rowData[columnMapping.analysisMethod!]) : undefined
        };
      });
  }

  private parseNumberValue(value: unknown, row: number, column: string): number {
    if (value === undefined || value === null || value === '') {
      throw new Error(`行${row}の${column}が空です`);
    }

    const numValue = Number(value);
    if (isNaN(numValue)) {
      throw new Error(`行${row}の${column}は数値である必要があります: ${value}`);
    }

    return numValue;
  }

  private parseStringValue(value: unknown, row: number, column: string): string {
    if (value === undefined || value === null || value === '') {
      throw new Error(`行${row}の${column}が空です`);
    }

    return String(value).trim();
  }

  private parseOptionalStringValue(value: unknown): string | undefined {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }

    return String(value).trim();
  }

  isValidExcelFile(filePath: string): boolean {
    const validExtensions = ['.xlsx', '.xls'];
    return validExtensions.some(ext => filePath.toLowerCase().endsWith(ext));
  }
}