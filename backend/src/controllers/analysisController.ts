import { Request, Response, NextFunction } from 'express';
import { ExcelService } from '../services/excelService';
import { ValidationService } from '../services/validationService';
import { 
  handleAsync, 
  FileUploadError, 
  ExcelFormatError,
  FileProcessingError 
} from '../utils/errorHandler';
import { ProcessingResult } from '../types/codeAnalysis';

export class AnalysisController {
  private excelService: ExcelService;
  private validationService: ValidationService;

  constructor() {
    this.excelService = new ExcelService();
    this.validationService = new ValidationService();
  }

  uploadAndAnalyze = handleAsync(async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    if (!req.file) {
      throw new FileUploadError('ファイルがアップロードされていません');
    }

    const file = req.file;
    
    if (!this.excelService.isValidExcelFile(file.originalname)) {
      throw new ExcelFormatError('サポートされていないファイル形式です。.xlsx または .xls ファイルをアップロードしてください');
    }

    const maxFileSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxFileSize) {
      throw new FileUploadError('ファイルサイズが10MBを超えています');
    }

    try {
      const processingResult: ProcessingResult = await this.excelService.readExcelFile(file.path);

      if (!processingResult.success) {
        throw new FileProcessingError(processingResult.errorMessage || 'ファイル処理中にエラーが発生しました');
      }

      if (!processingResult.validationResult || !processingResult.validationResult.data) {
        throw new FileProcessingError('データの読み込みに失敗しました');
      }

      const validationResult = this.validationService.validateCodeAnalysisData(
        processingResult.validationResult.data
      );

      const finalResult: ProcessingResult = {
        success: validationResult.isValid,
        fileInfo: processingResult.fileInfo,
        validationResult: validationResult,
        errorMessage: validationResult.isValid ? undefined : 'データ検証でエラーが発見されました'
      };

      return res.status(200).json({
        success: true,
        message: validationResult.isValid 
          ? 'ファイルの解析が正常に完了しました'
          : 'ファイルの解析は完了しましたが、検証エラーがあります',
        data: finalResult
      });

    } catch (error) {
      if (error instanceof Error) {
        throw new FileProcessingError(`ファイル解析エラー: ${error.message}`);
      }
      throw new FileProcessingError('不明なエラーが発生しました');
    }
  });

  getAnalysisStatus = handleAsync(async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    return res.status(200).json({
      success: true,
      message: 'Analysis service is running',
      data: {
        service: 'PAD Manual Maker Analysis Service',
        version: '1.0.0',
        supportedFormats: ['.xlsx', '.xls'],
        maxFileSize: '10MB',
        requiredColumns: ['level', 'processName', 'step', 'description', 'code'],
        optionalColumns: ['note', 'analysisMethod'],
        expectedSheetName: 'Code Analysis'
      }
    });
  });
}