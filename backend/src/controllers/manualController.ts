import { Request, Response, NextFunction } from 'express';
import { manualGenerationService } from '../services/manualGenerationService';
import { analysisService } from '../services/analysisService';
import { CustomError } from '../middleware/errorHandler';

interface GenerateManualRequest extends Request {
  body: {
    analysisId?: string;
    padData?: any;
  };
}

class ManualController {
  async generateManual(req: GenerateManualRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { analysisId, padData } = req.body;

      if (!analysisId && !padData) {
        throw new CustomError('分析IDまたはPADデータが必要です', 400);
      }

      let analysisData;
      
      if (analysisId) {
        // 既存の分析結果を使用
        analysisData = await this.getStoredAnalysisData(analysisId);
        if (!analysisData) {
          throw new CustomError('指定された分析IDのデータが見つかりません', 404);
        }
      } else {
        // 直接提供されたPADデータを使用
        analysisData = padData;
      }

      // マニュアル生成実行
      const manualBuffer = await manualGenerationService.generateManual(analysisData);

      // ファイル名生成
      const fileName = this.generateFileName(analysisData);

      // レスポンス設定
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', manualBuffer.length);

      // バイナリデータ送信
      res.send(manualBuffer);
      
    } catch (error) {
      console.error('Manual generation error:', error);
      next(error);
    }
  }

  private async getStoredAnalysisData(analysisId: string): Promise<any> {
    // TODO: 実際の実装では、データベースやキャッシュから分析結果を取得
    // 現在は簡易実装として、メモリキャッシュやファイルシステムから取得することを想定
    try {
      // 簡易実装: 分析結果をJSONファイルとして保存されていると仮定
      const fs = require('fs').promises;
      const path = require('path');
      const dataPath = path.join(process.cwd(), 'temp', `analysis_${analysisId}.json`);
      
      const data = await fs.readFile(dataPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.warn(`Analysis data not found for ID: ${analysisId}`);
      return null;
    }
  }

  private generateFileName(analysisData: any): string {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
    
    const projectName = analysisData.fileName 
      ? analysisData.fileName.replace(/\.xlsx?$/i, '') 
      : 'PAD_Manual';
      
    return `${projectName}_運用マニュアル_${dateStr}_${timeStr}.xlsx`;
  }

  async getManualTemplate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // テンプレートExcelファイルの提供
      const templateBuffer = await this.createEmptyTemplate();
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="PAD運用マニュアルテンプレート.xlsx"');
      res.setHeader('Content-Length', templateBuffer.length);
      
      res.send(templateBuffer);
      
    } catch (error) {
      console.error('Template generation error:', error);
      next(error);
    }
  }

  private async createEmptyTemplate(): Promise<Buffer> {
    const XLSX = require('xlsx');
    const workbook = XLSX.utils.book_new();
    
    // 空のテンプレートシートを作成
    const overviewData = [
      ['PAD運用マニュアル - フロー概要'],
      [''],
      ['プロジェクト名', ''],
      ['プロジェクト概要', ''],
      ['対象システム', ''],
      ['実行頻度', ''],
      ['総ステップ数', ''],
      [''],
      ['主要フロー一覧'],
      ['フロー名', '説明', 'ステップ数']
    ];
    
    const settingsData = [
      ['PAD設定'],
      [''],
      ['グローバル設定'],
      ['カテゴリ', '設定項目', '値', '説明'],
      [''],
      ['環境設定'],
      ['環境', 'URL', '認証情報', '備考'],
      [''],
      ['変数定義'],
      ['変数名', 'タイプ', 'デフォルト値', '説明']
    ];
    
    const flowData = [
      ['処理フロー詳細'],
      [''],
      ['ステップ', 'ステップ名', 'アクション', 'ターゲット', '値', '説明', 'エラーハンドリング', '備考']
    ];
    
    const operationsData = [
      ['運用手順'],
      [''],
      ['実行前準備'],
      ['手順', '内容', '担当者'],
      [''],
      ['監視ポイント'],
      ['チェックポイント', '判定基準', '対応アクション'],
      [''],
      ['トラブルシューティング'],
      ['問題', '原因', '対処方法', '予防策'],
      [''],
      ['実行後処理'],
      ['手順', '内容', '成果物']
    ];
    
    const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
    const settingsSheet = XLSX.utils.aoa_to_sheet(settingsData);
    const flowSheet = XLSX.utils.aoa_to_sheet(flowData);
    const operationsSheet = XLSX.utils.aoa_to_sheet(operationsData);
    
    XLSX.utils.book_append_sheet(workbook, overviewSheet, 'フロー概要');
    XLSX.utils.book_append_sheet(workbook, settingsSheet, 'PAD設定');
    XLSX.utils.book_append_sheet(workbook, flowSheet, '処理フロー詳細');
    XLSX.utils.book_append_sheet(workbook, operationsSheet, '運用手順');
    
    return XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx',
      cellStyles: true 
    });
  }

  async getManualStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { analysisId } = req.params;
      
      if (!analysisId) {
        throw new CustomError('分析IDが必要です', 400);
      }

      // 生成状況を確認
      const status = await this.checkGenerationStatus(analysisId);
      
      res.json({
        success: true,
        status: status
      });
      
    } catch (error) {
      console.error('Status check error:', error);
      next(error);
    }
  }

  private async checkGenerationStatus(analysisId: string): Promise<any> {
    // TODO: 実際の実装では、生成ジョブの状況をデータベースから取得
    return {
      analysisId,
      status: 'ready', // ready, generating, completed, error
      progress: 100,
      message: 'マニュアル生成準備完了'
    };
  }
}

export const manualController = new ManualController();