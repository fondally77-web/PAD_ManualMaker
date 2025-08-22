import { 
  CodeAnalysisRow, 
  AIEnhancementRequest, 
  AIEnhancementResult 
} from '../types/codeAnalysis';
import { AIService } from './aiService';

export class AIEnhancementService {
  private aiService: AIService;
  private readonly TARGET_LENGTH_MIN = 10;
  private readonly TARGET_LENGTH_MAX = 20;
  private readonly ABSOLUTE_MAX_LENGTH = 25;
  
  // 品質閾値の設定
  private readonly QUALITY_THRESHOLDS = {
    MINIMUM_QUALITY: 0.4,        // 最低品質閾値
    GOOD_QUALITY: 0.6,           // 良好品質閾値
    EXCELLENT_QUALITY: 0.8,      // 優秀品質閾値
    MINIMUM_CONFIDENCE: 0.5,     // 最低信頼度閾値
    APPLICATION_THRESHOLD: 0.6   // 適用判定閾値
  };

  constructor() {
    this.aiService = new AIService();
  }

  async enhanceDescriptions(data: CodeAnalysisRow[]): Promise<AIEnhancementResult[]> {
    const enhancements: AIEnhancementResult[] = [];
    
    const enhancementPromises = data.map(async (row, index) => {
      const rowNumber = index + 2; // Excel row numbers start from 2 (after header)
      
      if (this.needsEnhancement(row.description)) {
        return this.enhanceDescription({
          row: rowNumber,
          originalDescription: row.description,
          code: row.code,
          context: {
            level: row.level,
            processName: row.processName,
            step: row.step,
            analysisMethod: row.analysisMethod
          }
        });
      }
      
      return null;
    });

    const results = await Promise.allSettled(enhancementPromises);
    
    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value) {
        enhancements.push(result.value);
      }
    });

    return enhancements;
  }

  private needsEnhancement(description: string): boolean {
    if (!description || description.trim().length === 0) return true;
    if (description.length < this.TARGET_LENGTH_MIN) return true;
    if (description.length > this.TARGET_LENGTH_MAX) return true;
    if (this.isLowQuality(description)) return true;
    
    return false;
  }

  private isLowQuality(description: string): boolean {
    const lowQualityPatterns = [
      /^.{1,3}$/, // Too short
      /^(処理|実行|実施|処理実行)$/, // Generic terms
      /^(test|テスト|dummy|ダミー)$/i, // Test data
      /^(.)\1{2,}/, // Repeated characters (aaa, 111)
      /^[a-zA-Z0-9]+$/, // Only alphanumeric
      /^\w+$/, // Single word without context
    ];

    return lowQualityPatterns.some(pattern => pattern.test(description.trim()));
  }

  private async enhanceDescription(request: AIEnhancementRequest): Promise<AIEnhancementResult> {
    try {
      const aiResponse = await this.aiService.generateDescription({
        code: request.code,
        context: request.context,
        maxLength: this.TARGET_LENGTH_MAX,
        style: 'concise'
      });

      const qualityScore = this.assessQuality(aiResponse.description);
      
      // 意味的類似性チェックを組み込み
      const semanticSimilarity = this.aiService.checkSemanticSimilarity 
        ? this.aiService.checkSemanticSimilarity(request.originalDescription, aiResponse.description)
        : 0.5;
      
      // 信頼度計算式の見直し - 複数要素を統合
      const enhancedConfidence = this.calculateEnhancedConfidence(
        aiResponse.confidence,
        qualityScore,
        semanticSimilarity,
        request.code
      );
      
      const shouldApply = this.shouldApplyEnhancement(
        request.originalDescription, 
        aiResponse.description, 
        qualityScore
      );

      return {
        row: request.row,
        originalDescription: request.originalDescription,
        suggestedDescription: aiResponse.description,
        confidence: enhancedConfidence,
        alternatives: aiResponse.alternatives || [],
        reasoning: this.generateReasoning(request, aiResponse, qualityScore),
        applied: shouldApply
      };
    } catch (error) {
      console.error(`Enhancement failed for row ${request.row}:`, error);
      
      // Fallback to pattern-based enhancement
      return this.createFallbackEnhancement(request);
    }
  }

  private assessQuality(description: string): number {
    let score = 1.0;

    // Length score
    if (description.length >= this.TARGET_LENGTH_MIN && 
        description.length <= this.TARGET_LENGTH_MAX) {
      score *= 1.0;
    } else if (description.length <= this.ABSOLUTE_MAX_LENGTH) {
      score *= 0.8;
    } else {
      score *= 0.5;
    }

    // 技術用語保持チェック
    const technicalTermScore = this.assessTechnicalTermPreservation(description);
    score *= technicalTermScore;

    // Content quality
    if (this.isLowQuality(description)) {
      score *= 0.3;
    }

    // 具体性評価
    const specificityScore = this.assessSpecificity(description);
    score *= specificityScore;

    // Japanese character ratio
    const japaneseChars = description.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g);
    const japaneseRatio = japaneseChars ? japaneseChars.length / description.length : 0;
    if (japaneseRatio > 0.7) {
      score *= 1.1; // Bonus for Japanese content
    }

    // Completeness (ends with appropriate characters)
    if (/[。、する実行処理取得表示]$/.test(description)) {
      score *= 1.05;
    }

    return Math.min(1.0, Math.max(0.1, score));
  }

  private assessTechnicalTermPreservation(description: string): number {
    // 技術用語の保持ルール実装
    const technicalTerms = [
      'Edge', 'Chrome', 'Firefox', // ブラウザ名
      'Excel', 'SQL', 'API', // アプリケーション名
      'クリック', '入力', '取得', '計算', // 操作用語
      'ユーザー', 'パスワード', '認証', // セキュリティ用語
      'データベース', 'テーブル', 'フィールド', // データ用語
      '条件', 'ループ', 'エラー', '変数' // プログラミング用語
    ];

    let preservedTerms = 0;
    let totalRelevantTerms = 0;

    for (const term of technicalTerms) {
      if (description.includes(term)) {
        preservedTerms++;
      }
    }

    // 基本スコア（技術用語が含まれている場合は高評価）
    if (preservedTerms > 0) {
      return Math.min(1.2, 1.0 + (preservedTerms * 0.1));
    }

    // 汎用的すぎる用語のペナルティ
    const genericTerms = ['コード実行', '処理実行', '処理', '実行'];
    for (const generic of genericTerms) {
      if (description === generic) {
        return 0.5; // 汎用用語のみの場合は大幅減点
      }
    }

    return 1.0;
  }

  private assessSpecificity(description: string): number {
    // 具体性評価ロジック
    const specificPatterns = [
      /ブラウザ/, /Edge|Chrome|Firefox/,
      /クリック|入力|選択|取得/,
      /データ|情報|ファイル/,
      /計算|処理|実行/,
      /表示|非表示|更新/
    ];

    const genericPatterns = [
      /^(コード|処理|実行|処理実行)$/,
      /^(a|test|テスト)$/i
    ];

    // 汎用的すぎる場合のペナルティ
    for (const pattern of genericPatterns) {
      if (pattern.test(description.trim())) {
        return 0.3;
      }
    }

    // 具体的な内容の評価
    let specificityScore = 0.5; // ベーススコア
    
    for (const pattern of specificPatterns) {
      if (pattern.test(description)) {
        specificityScore += 0.1;
      }
    }

    return Math.min(1.2, specificityScore);
  }

  private calculateEnhancedConfidence(
    aiConfidence: number,
    qualityScore: number,
    semanticSimilarity: number,
    code: string
  ): number {
    // 基本信頼度
    let confidence = aiConfidence;
    
    // 品質スコアの重み付け (30%)
    confidence = confidence * 0.7 + qualityScore * 0.3;
    
    // 意味的類似性のボーナス/ペナルティ (10%)
    if (semanticSimilarity > 0.7) {
      confidence += 0.1; // 意味が保持されている場合はボーナス
    } else if (semanticSimilarity < 0.3) {
      confidence -= 0.15; // 意味が大幅に変わる場合はペナルティ
    }
    
    // PAD特化コマンドのボーナス
    const padCommands = [
      'WebAutomation', 'MouseAndKeyboard', 'Excel', 'Database', 'Variables'
    ];
    
    const hasPADCommand = padCommands.some(cmd => code.includes(cmd));
    if (hasPADCommand) {
      confidence += 0.05; // PAD特化コマンドがある場合のボーナス
    }
    
    return Math.min(1.0, Math.max(0.1, confidence));
  }

  private shouldApplyEnhancement(
    original: string, 
    suggested: string, 
    qualityScore: number
  ): boolean {
    // 品質閾値を使用した適用判定
    
    // 提案された説明が最低品質閾値を下回る場合は適用しない
    if (qualityScore < this.QUALITY_THRESHOLDS.MINIMUM_QUALITY) {
      return false;
    }

    // 元の説明の品質を評価
    const originalQuality = this.assessQuality(original);
    
    // 具体性低下判定
    if (this.isSpecificityDegraded(original, suggested)) {
      return false; // 具体性が低下している場合は適用しない
    }

    // 元の説明が非常に低品質で、提案が適用閾値を超える場合
    if (this.isLowQuality(original) && qualityScore >= this.QUALITY_THRESHOLDS.APPLICATION_THRESHOLD) {
      return true;
    }

    // 提案が元より大幅に良い場合（20%以上改善 かつ 適用閾値以上）
    if (qualityScore > originalQuality * 1.2 && qualityScore >= this.QUALITY_THRESHOLDS.APPLICATION_THRESHOLD) {
      return true;
    }

    // 長さの最適化（品質が良好閾値以上の場合）
    if (original.length > this.TARGET_LENGTH_MAX && 
        suggested.length <= this.TARGET_LENGTH_MAX &&
        qualityScore >= this.QUALITY_THRESHOLDS.GOOD_QUALITY) {
      return true;
    }

    // 短すぎる説明の改善（品質が良好閾値以上の場合）
    if (original.length < this.TARGET_LENGTH_MIN && 
        suggested.length >= this.TARGET_LENGTH_MIN &&
        suggested.length <= this.TARGET_LENGTH_MAX &&
        qualityScore >= this.QUALITY_THRESHOLDS.GOOD_QUALITY) {
      return true;
    }

    return false;
  }

  private isSpecificityDegraded(original: string, suggested: string): boolean {
    // 具体性低下判定ロジック
    
    // 具体的な技術用語から汎用語への変換をチェック
    const specificTerms = [
      'Edge', 'Chrome', 'Firefox',
      'Excel', 'クリック', '入力', '取得',
      'ユーザー名', 'パスワード', '計算', '売上', '顧客'
    ];
    
    const genericTerms = ['コード実行', '処理実行', '処理', '実行'];
    
    // 元の説明に具体的な用語が含まれている
    const hasSpecificTerm = specificTerms.some(term => original.includes(term));
    
    // 提案が汎用的な用語のみ
    const isGenericSuggestion = genericTerms.some(term => suggested === term);
    
    // 具体的用語から汎用語への変換は具体性低下と判定
    if (hasSpecificTerm && isGenericSuggestion) {
      return true;
    }
    
    // 業務用語の保持チェック
    const businessTerms = ['売上', '顧客', '計算', '管理', '検索', '更新', '保存'];
    const hasBusinessTerm = businessTerms.some(term => original.includes(term));
    const preservesBusinessTerm = businessTerms.some(term => suggested.includes(term));
    
    // 業務用語が失われる場合も具体性低下
    if (hasBusinessTerm && !preservesBusinessTerm && isGenericSuggestion) {
      return true;
    }
    
    return false;
  }

  private generateReasoning(
    request: AIEnhancementRequest,
    aiResponse: any,
    qualityScore: number
  ): string {
    const reasons: string[] = [];

    if (request.originalDescription.length < this.TARGET_LENGTH_MIN) {
      reasons.push(`元の説明が短すぎます（${request.originalDescription.length}文字）`);
    }

    if (request.originalDescription.length > this.TARGET_LENGTH_MAX) {
      reasons.push(`元の説明が長すぎます（${request.originalDescription.length}文字）`);
    }

    if (this.isLowQuality(request.originalDescription)) {
      reasons.push('元の説明の品質が低いです');
    }

    if (aiResponse.description.length >= this.TARGET_LENGTH_MIN && 
        aiResponse.description.length <= this.TARGET_LENGTH_MAX) {
      reasons.push(`提案された説明が理想的な長さです（${aiResponse.description.length}文字）`);
    }

    if (qualityScore > 0.7) {
      reasons.push('AI生成の説明が高品質です');
    }

    if (reasons.length === 0) {
      reasons.push('パターンベース分析による改善提案');
    }

    return reasons.join('、');
  }

  private createFallbackEnhancement(request: AIEnhancementRequest): AIEnhancementResult {
    const analysis = this.aiService.analyzePADCode(request.code);
    let suggested = analysis.suggestedDescription;

    // Ensure it fits target length
    if (suggested.length > this.TARGET_LENGTH_MAX) {
      suggested = suggested.substring(0, this.TARGET_LENGTH_MAX - 1);
    }

    if (suggested.length < this.TARGET_LENGTH_MIN && request.context.processName) {
      suggested = `${request.context.processName}の${suggested}`;
      if (suggested.length > this.TARGET_LENGTH_MAX) {
        suggested = suggested.substring(0, this.TARGET_LENGTH_MAX - 1);
      }
    }

    const qualityScore = this.assessQuality(suggested);

    return {
      row: request.row,
      originalDescription: request.originalDescription,
      suggestedDescription: suggested,
      confidence: analysis.confidence * 0.7, // Lower confidence for fallback
      alternatives: [analysis.suggestedDescription],
      reasoning: `フォールバック処理: ${this.generateReasoning(request, { description: suggested }, qualityScore)}`,
      applied: this.shouldApplyEnhancement(request.originalDescription, suggested, qualityScore)
    };
  }

  async batchEnhanceWithQualityControl(data: CodeAnalysisRow[]): Promise<{
    enhancements: AIEnhancementResult[];
    statistics: {
      total: number;
      enhanced: number;
      applied: number;
      averageConfidence: number;
      qualityImprovement: number;
    };
  }> {
    const enhancements = await this.enhanceDescriptions(data);
    
    const statistics = {
      total: data.length,
      enhanced: enhancements.length,
      applied: enhancements.filter(e => e.applied).length,
      averageConfidence: enhancements.length > 0 
        ? enhancements.reduce((sum, e) => sum + e.confidence, 0) / enhancements.length 
        : 0,
      qualityImprovement: this.calculateQualityImprovement(enhancements)
    };

    return {
      enhancements,
      statistics
    };
  }

  private calculateQualityImprovement(enhancements: AIEnhancementResult[]): number {
    if (enhancements.length === 0) return 0;

    const improvements = enhancements.map(e => {
      const originalQuality = this.assessQuality(e.originalDescription);
      const suggestedQuality = this.assessQuality(e.suggestedDescription);
      return suggestedQuality - originalQuality;
    });

    return improvements.reduce((sum, imp) => sum + imp, 0) / improvements.length;
  }

  getServiceStatus() {
    return {
      aiService: this.aiService.getServiceStatus(),
      targetLength: { min: this.TARGET_LENGTH_MIN, max: this.TARGET_LENGTH_MAX },
      absoluteMaxLength: this.ABSOLUTE_MAX_LENGTH
    };
  }
}