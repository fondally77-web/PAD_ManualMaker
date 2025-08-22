import { Request, Response, NextFunction } from 'express';
import { ExcelService } from '../services/excelService';
import { ValidationService } from '../services/validationService';
import { AIEnhancementService } from '../services/aiEnhancementService';
import { 
  handleAsync, 
  FileUploadError, 
  ExcelFormatError,
  FileProcessingError 
} from '../utils/errorHandler';
import { ProcessingResult, CodeAnalysisRow } from '../types/codeAnalysis';

export class AnalysisController {
  private excelService: ExcelService;
  private validationService: ValidationService;
  private aiEnhancementService: AIEnhancementService;

  constructor() {
    this.excelService = new ExcelService();
    this.validationService = new ValidationService();
    this.aiEnhancementService = new AIEnhancementService();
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

      // AI Enhancement (optional, based on query parameter)
      let aiEnhancements = undefined;
      const enableAI = req.query.enableAI === 'true';
      
      if (enableAI && validationResult.data.length > 0) {
        try {
          const enhancementResult = await this.aiEnhancementService.batchEnhanceWithQualityControl(
            validationResult.data
          );
          aiEnhancements = enhancementResult.enhancements;
          
          console.log(`AI Enhancement Stats: Enhanced ${enhancementResult.statistics.enhanced}/${enhancementResult.statistics.total}, Applied ${enhancementResult.statistics.applied}, Avg Confidence: ${enhancementResult.statistics.averageConfidence.toFixed(2)}`);
        } catch (error) {
          console.warn('AI enhancement failed, continuing without AI features:', error);
        }
      }

      const finalResult: ProcessingResult = {
        success: validationResult.isValid,
        fileInfo: processingResult.fileInfo,
        validationResult: validationResult,
        aiEnhancements: aiEnhancements,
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
    const aiStatus = this.aiEnhancementService.getServiceStatus();
    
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
        expectedSheetName: 'Code Analysis',
        aiFeatures: {
          available: aiStatus.aiService.ai,
          patternAnalysis: aiStatus.aiService.patterns,
          targetLength: aiStatus.targetLength,
          absoluteMaxLength: aiStatus.absoluteMaxLength
        }
      }
    });
  });

  enhanceDescriptions = handleAsync(async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    const { data } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_REQUEST',
          message: 'データが提供されていません。data配列が必要です。'
        }
      });
    }

    try {
      const validatedData: CodeAnalysisRow[] = data.map((row: any, index: number) => {
        if (!row.code || !row.description) {
          throw new Error(`Row ${index + 1}: code and description are required`);
        }
        return {
          level: row.level || 1,
          processName: row.processName || 'Unknown',
          step: row.step || 1,
          description: row.description,
          code: row.code,
          note: row.note,
          analysisMethod: row.analysisMethod
        };
      });

      const enhancementResult = await this.aiEnhancementService.batchEnhanceWithQualityControl(validatedData);
      
      return res.status(200).json({
        success: true,
        message: `${enhancementResult.statistics.enhanced}件中${enhancementResult.statistics.applied}件の説明を改善しました`,
        data: {
          enhancements: enhancementResult.enhancements,
          statistics: enhancementResult.statistics
        }
      });
    } catch (error) {
      throw new FileProcessingError(`AI enhancement error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

  getAIStatus = handleAsync(async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    const status = this.aiEnhancementService.getServiceStatus();
    
    return res.status(200).json({
      success: true,
      message: 'AI service status',
      data: status
    });
  });
}