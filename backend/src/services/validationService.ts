import { 
  CodeAnalysisRow, 
  ValidationError, 
  ValidationResult,
  REQUIRED_COLUMNS
} from '../types/codeAnalysis';

export class ValidationService {
  validateCodeAnalysisData(data: CodeAnalysisRow[]): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    if (data.length === 0) {
      errors.push({
        row: 0,
        column: 'data',
        value: data,
        message: 'データが存在しません',
        severity: 'error'
      });

      return {
        isValid: false,
        errors,
        warnings,
        data: []
      };
    }

    data.forEach((row, index) => {
      const rowNumber = index + 2; 
      
      this.validateLevel(row.level, rowNumber, errors, warnings);
      this.validateProcessName(row.processName, rowNumber, errors, warnings);
      this.validateStep(row.step, rowNumber, errors, warnings);
      this.validateDescription(row.description, rowNumber, errors, warnings);
      this.validateCode(row.code, rowNumber, errors, warnings);
      this.validateOptionalNote(row.note, rowNumber, warnings);
      this.validateOptionalAnalysisMethod(row.analysisMethod, rowNumber, warnings);
    });

    this.validateDataConsistency(data, errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      data: errors.length === 0 ? data : []
    };
  }

  private validateLevel(level: number, row: number, errors: ValidationError[], warnings: ValidationError[]): void {
    if (!Number.isInteger(level)) {
      errors.push({
        row,
        column: 'level',
        value: level,
        message: 'レベルは整数である必要があります',
        severity: 'error'
      });
      return;
    }

    if (level < 1) {
      errors.push({
        row,
        column: 'level',
        value: level,
        message: 'レベルは1以上である必要があります',
        severity: 'error'
      });
      return;
    }

    if (level > 10) {
      warnings.push({
        row,
        column: 'level',
        value: level,
        message: 'レベルが10を超えています。通常は1-10の範囲で設定されます',
        severity: 'warning'
      });
    }
  }

  private validateProcessName(processName: string, row: number, errors: ValidationError[], warnings: ValidationError[]): void {
    if (!processName || processName.trim().length === 0) {
      errors.push({
        row,
        column: 'processName',
        value: processName,
        message: '処理名は必須項目です',
        severity: 'error'
      });
      return;
    }

    if (processName.length > 100) {
      warnings.push({
        row,
        column: 'processName',
        value: processName,
        message: '処理名が100文字を超えています',
        severity: 'warning'
      });
    }

    if (!/^[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF\w\s\-_.()（）]+$/.test(processName)) {
      warnings.push({
        row,
        column: 'processName',
        value: processName,
        message: '処理名に使用できない文字が含まれています',
        severity: 'warning'
      });
    }
  }

  private validateStep(step: number, row: number, errors: ValidationError[], warnings: ValidationError[]): void {
    if (!Number.isInteger(step)) {
      errors.push({
        row,
        column: 'step',
        value: step,
        message: 'ステップは整数である必要があります',
        severity: 'error'
      });
      return;
    }

    if (step < 1) {
      errors.push({
        row,
        column: 'step',
        value: step,
        message: 'ステップは1以上である必要があります',
        severity: 'error'
      });
      return;
    }

    if (step > 1000) {
      warnings.push({
        row,
        column: 'step',
        value: step,
        message: 'ステップ番号が1000を超えています',
        severity: 'warning'
      });
    }
  }

  private validateDescription(description: string, row: number, errors: ValidationError[], warnings: ValidationError[]): void {
    if (!description || description.trim().length === 0) {
      errors.push({
        row,
        column: 'description',
        value: description,
        message: '説明は必須項目です',
        severity: 'error'
      });
      return;
    }

    if (description.length < 5) {
      errors.push({
        row,
        column: 'description',
        value: description,
        message: '説明は5文字以上である必要があります',
        severity: 'error'
      });
      return;
    }

    if (description.length > 25) {
      errors.push({
        row,
        column: 'description',
        value: description,
        message: '説明は25文字以内である必要があります（AI補完機能を利用してください）',
        severity: 'error'
      });
      return;
    }

    if (description.length < 10) {
      warnings.push({
        row,
        column: 'description',
        value: description,
        message: '説明は10文字以上が推奨されます（理想: 10-20文字）',
        severity: 'warning'
      });
    }

    if (description.length > 20) {
      warnings.push({
        row,
        column: 'description',
        value: description,
        message: '説明は20文字以内が推奨されます（理想: 10-20文字）',
        severity: 'warning'
      });
    }
  }

  private validateCode(code: string, row: number, errors: ValidationError[], warnings: ValidationError[]): void {
    if (!code || code.trim().length === 0) {
      errors.push({
        row,
        column: 'code',
        value: code,
        message: 'コードは必須項目です',
        severity: 'error'
      });
      return;
    }

    if (code.length > 10000) {
      warnings.push({
        row,
        column: 'code',
        value: code,
        message: 'コードが10,000文字を超えています',
        severity: 'warning'
      });
    }

    const suspiciousPatterns = [
      /password\s*=\s*['"]/i,
      /api[_-]?key\s*=\s*['"]/i,
      /secret\s*=\s*['"]/i,
      /token\s*=\s*['"]/i
    ];

    suspiciousPatterns.forEach(pattern => {
      if (pattern.test(code)) {
        warnings.push({
          row,
          column: 'code',
          value: code,
          message: 'コードに機密情報が含まれている可能性があります',
          severity: 'warning'
        });
      }
    });
  }

  private validateOptionalNote(note: string | undefined, row: number, warnings: ValidationError[]): void {
    if (note && note.length > 1000) {
      warnings.push({
        row,
        column: 'note',
        value: note,
        message: '備考が1,000文字を超えています',
        severity: 'warning'
      });
    }
  }

  private validateOptionalAnalysisMethod(analysisMethod: string | undefined, row: number, warnings: ValidationError[]): void {
    if (analysisMethod && analysisMethod.length > 200) {
      warnings.push({
        row,
        column: 'analysisMethod',
        value: analysisMethod,
        message: '分析方法が200文字を超えています',
        severity: 'warning'
      });
    }

    if (analysisMethod) {
      const validMethods = [
        'manual', 'automated', 'static', 'dynamic', 
        'manual_review', 'code_review', 'testing',
        '手動', '自動', '静的解析', '動的解析', 'レビュー', 'テスト'
      ];

      const isValidMethod = validMethods.some(method => 
        analysisMethod.toLowerCase().includes(method.toLowerCase())
      );

      if (!isValidMethod) {
        warnings.push({
          row,
          column: 'analysisMethod',
          value: analysisMethod,
          message: '分析方法が標準的な値ではありません',
          severity: 'warning'
        });
      }
    }
  }

  private validateDataConsistency(data: CodeAnalysisRow[], errors: ValidationError[], warnings: ValidationError[]): void {
    const levelGroups = new Map<number, CodeAnalysisRow[]>();
    const processSteps = new Map<string, Set<number>>();

    data.forEach((row, index) => {
      if (!levelGroups.has(row.level)) {
        levelGroups.set(row.level, []);
      }
      levelGroups.get(row.level)!.push(row);

      const processKey = `${row.level}-${row.processName}`;
      if (!processSteps.has(processKey)) {
        processSteps.set(processKey, new Set());
      }
      
      if (processSteps.get(processKey)?.has(row.step)) {
        errors.push({
          row: index + 2,
          column: 'step',
          value: row.step,
          message: `レベル${row.level}の処理「${row.processName}」でステップ${row.step}が重複しています`,
          severity: 'error'
        });
      } else {
        processSteps.get(processKey)?.add(row.step);
      }
    });

    processSteps.forEach((steps, processKey) => {
      const stepArray = Array.from(steps).sort((a, b) => a - b);
      for (let i = 0; i < stepArray.length - 1; i++) {
        if (stepArray[i + 1]! - stepArray[i]! > 1) {
          warnings.push({
            row: 0,
            column: 'step',
            value: processKey,
            message: `処理「${processKey}」でステップ番号に欠番があります（${stepArray[i]!} → ${stepArray[i + 1]!}）`,
            severity: 'warning'
          });
        }
      }
    });

    const emptyDescriptions = data.filter(row => !row.description || row.description.trim().length === 0);
    if (emptyDescriptions.length > data.length * 0.1) {
      warnings.push({
        row: 0,
        column: 'description',
        value: emptyDescriptions.length,
        message: `説明が空の行が全体の10%を超えています（${emptyDescriptions.length}/${data.length}行）`,
        severity: 'warning'
      });
    }
  }
}