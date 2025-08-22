import OpenAI from 'openai';
// import Anthropic from '@anthropic-ai/sdk';

export interface AICompletionRequest {
  code: string;
  context?: {
    level: number;
    processName: string;
    step: number;
    analysisMethod?: string;
  };
  maxLength?: number;
  style?: 'concise' | 'technical' | 'business';
}

export interface AICompletionResponse {
  success: boolean;
  description: string;
  confidence: number;
  alternatives?: string[];
  reasoning?: string;
  errorMessage?: string;
}

export interface PADAnalysisResult {
  codeType: string;
  complexity: 'low' | 'medium' | 'high';
  mainOperation: string;
  suggestedDescription: string;
  patterns: string[];
  confidence: number;
}

export class AIService {
  private openai: OpenAI | null = null;
  // private anthropic: Anthropic | null = null;
  private isEnabled: boolean = false;

  constructor() {
    this.initializeClients();
  }

  private initializeClients(): void {
    try {
      if (process.env.OPENAI_API_KEY) {
        this.openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY,
        });
        this.isEnabled = true;
        console.log('🤖 OpenAI client initialized');
      }
      
      // Anthropic would be initialized similarly
      // if (process.env.ANTHROPIC_API_KEY) {
      //   this.anthropic = new Anthropic({
      //     apiKey: process.env.ANTHROPIC_API_KEY,
      //   });
      //   this.isEnabled = true;
      //   console.log('🤖 Anthropic client initialized');
      // }

      if (!this.isEnabled) {
        console.warn('⚠️ No AI API keys found. AI features will use pattern-based fallback.');
      }
    } catch (error) {
      console.error('❌ Failed to initialize AI clients:', error);
      this.isEnabled = false;
    }
  }

  async generateDescription(request: AICompletionRequest): Promise<AICompletionResponse> {
    try {
      const padAnalysis = this.analyzePADCode(request.code);
      
      if (this.isEnabled && this.openai) {
        return await this.generateWithOpenAI(request, padAnalysis);
      } else {
        return this.generateWithPatterns(request, padAnalysis);
      }
    } catch (error) {
      console.error('AI description generation failed:', error);
      
      const padAnalysis = this.analyzePADCode(request.code);
      return this.generateWithPatterns(request, padAnalysis);
    }
  }

  private async generateWithOpenAI(
    request: AICompletionRequest, 
    analysis: PADAnalysisResult
  ): Promise<AICompletionResponse> {
    const maxLength = request.maxLength || 20;
    const style = request.style || 'concise';
    
    const systemPrompt = `あなたはPADプログラムの専門家です。コードを分析して、${maxLength}文字以内で適切な説明を生成してください。

ルール:
- 正確に${maxLength}文字以内
- 技術的で簡潔
- 主要な処理を表現
- 日本語で回答`;

    const userPrompt = `
コード: ${request.code}
レベル: ${request.context?.level || 'N/A'}
処理名: ${request.context?.processName || 'N/A'}
ステップ: ${request.context?.step || 'N/A'}
分析結果: ${analysis.mainOperation}

${maxLength}文字以内で説明を生成してください。`;

    try {
      const response = await this.openai!.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 100,
        temperature: 0.3,
      });

      const description = response.choices[0]?.message?.content?.trim() || '';
      
      if (description.length > maxLength) {
        const truncated = description.substring(0, maxLength - 3) + '...';
        return {
          success: true,
          description: truncated,
          confidence: 0.8,
          alternatives: [analysis.suggestedDescription],
          reasoning: 'AI generated (truncated to fit length limit)'
        };
      }

      return {
        success: true,
        description,
        confidence: 0.9,
        alternatives: [analysis.suggestedDescription],
        reasoning: 'AI generated with high confidence'
      };
    } catch (error) {
      console.error('OpenAI API call failed:', error);
      return this.generateWithPatterns(request, analysis);
    }
  }

  private generateWithPatterns(
    request: AICompletionRequest, 
    analysis: PADAnalysisResult
  ): Promise<AICompletionResponse> {
    const maxLength = request.maxLength || 20;
    let description = analysis.suggestedDescription;
    
    if (description.length > maxLength) {
      description = this.truncateIntelligently(description, maxLength);
    }

    return Promise.resolve({
      success: true,
      description,
      confidence: analysis.confidence,
      alternatives: this.generateAlternatives(analysis, maxLength),
      reasoning: 'Pattern-based generation (AI service unavailable)'
    });
  }

  analyzePADCode(code: string): PADAnalysisResult {
    const patterns = this.detectPatterns(code);
    const complexity = this.assessComplexity(code);
    const mainOperation = this.extractMainOperation(code);
    const suggestedDescription = this.generateBasicDescription(code, mainOperation);

    return {
      codeType: this.determineCodeType(code),
      complexity,
      mainOperation,
      suggestedDescription,
      patterns,
      confidence: this.calculateConfidence(patterns, complexity)
    };
  }

  private detectPatterns(code: string): string[] {
    const patterns: string[] = [];
    const lowerCode = code.toLowerCase();

    // PAD特化辞書の実装
    const padDictionary = this.getPADSpecificPatterns(code);
    patterns.push(...padDictionary);

    // UI/表示関連
    if (/show|display|render|view|screen|form|dialog|modal/i.test(code)) {
      patterns.push('ui_display');
    }
    if (/hide|close|dismiss|remove/i.test(code)) {
      patterns.push('ui_hide');
    }

    // データベース操作
    if (/select|query|find|search|get.*from/i.test(code)) {
      patterns.push('db_read');
    }
    if (/insert|add|create|save/i.test(code)) {
      patterns.push('db_create');
    }
    if (/update|modify|edit|change/i.test(code)) {
      patterns.push('db_update');
    }
    if (/delete|remove|drop/i.test(code)) {
      patterns.push('db_delete');
    }

    // 認証・セキュリティ
    if (/auth|login|signin|verify|validate.*user|password/i.test(code)) {
      patterns.push('auth');
    }
    if (/logout|signout|session.*clear/i.test(code)) {
      patterns.push('logout');
    }

    // ファイル操作
    if (/read.*file|load.*file|import/i.test(code)) {
      patterns.push('file_read');
    }
    if (/write.*file|save.*file|export/i.test(code)) {
      patterns.push('file_write');
    }

    // 通信・API
    if (/fetch|http|api|request|call/i.test(code)) {
      patterns.push('api_call');
    }
    if (/response|return|send/i.test(code)) {
      patterns.push('api_response');
    }

    // 制御構造
    if (/if|switch|case/i.test(code)) {
      patterns.push('conditional');
    }
    if (/for|while|loop|each/i.test(code)) {
      patterns.push('iteration');
    }

    // エラーハンドリング
    if (/try|catch|error|exception|throw/i.test(code)) {
      patterns.push('error_handling');
    }

    // 初期化・設定
    if (/init|setup|config|initialize/i.test(code)) {
      patterns.push('initialization');
    }

    return patterns;
  }

  private getPADSpecificPatterns(code: string): string[] {
    const patterns: string[] = [];
    const padMappings = this.getPADDictionary();

    // コード中のPADコマンドを検索してパターンを特定
    for (const [command, mapping] of Object.entries(padMappings)) {
      if (code.includes(command)) {
        patterns.push(mapping.pattern);
      }
    }

    return patterns;
  }

  private getPADDictionary(): Record<string, { pattern: string; description: string; priority: number }> {
    return {
      // WebAutomation系 - 最高優先度
      'WebAutomation.LaunchEdge': { pattern: 'pad_launch_edge', description: 'Edgeブラウザ起動', priority: 1 },
      'WebAutomation.LaunchChrome': { pattern: 'pad_launch_chrome', description: 'Chromeブラウザ起動', priority: 1 },
      'WebAutomation.LaunchFirefox': { pattern: 'pad_launch_firefox', description: 'Firefoxブラウザ起動', priority: 1 },
      'WebAutomation.Click': { pattern: 'pad_click', description: '要素クリック', priority: 1 },
      'WebAutomation.PopulateTextField': { pattern: 'pad_populate_text', description: 'テキストフィールド入力', priority: 1 },
      'WebAutomation.GoToWebPage': { pattern: 'pad_navigate', description: 'Webページ遷移', priority: 1 },
      'WebAutomation.ExtractDataFromWebPage': { pattern: 'pad_extract_data', description: 'Webページデータ抽出', priority: 1 },
      'WebAutomation.SelectFromDropdown': { pattern: 'pad_select_dropdown', description: 'ドロップダウン選択', priority: 1 },
      'WebAutomation.GetDetailsOfElement': { pattern: 'pad_get_element', description: 'Web要素情報取得', priority: 1 },

      // MouseAndKeyboard系 - 高優先度
      'MouseAndKeyboard.SendKeys': { pattern: 'pad_send_keys', description: 'キーボード入力', priority: 2 },
      'MouseAndKeyboard.Click': { pattern: 'pad_mouse_click', description: 'マウスクリック', priority: 2 },
      'MouseAndKeyboard.DoubleClick': { pattern: 'pad_double_click', description: 'ダブルクリック', priority: 2 },
      'MouseAndKeyboard.PressKey': { pattern: 'pad_press_key', description: 'キー押下', priority: 2 },
      'MouseAndKeyboard.MoveMouse': { pattern: 'pad_move_mouse', description: 'マウス移動', priority: 2 },

      // 制御構文系 - 高優先度
      'ON ERROR': { pattern: 'pad_error_start', description: 'エラーハンドリング開始', priority: 2 },
      'END': { pattern: 'pad_block_end', description: '処理ブロック終了', priority: 2 },
      'IF': { pattern: 'pad_if_condition', description: '条件分岐開始', priority: 2 },
      'ELSE': { pattern: 'pad_else_branch', description: '条件分岐ELSE', priority: 2 },
      'END IF': { pattern: 'pad_if_end', description: '条件分岐終了', priority: 2 },
      'LOOP': { pattern: 'pad_loop_start', description: 'ループ処理開始', priority: 2 },
      'END LOOP': { pattern: 'pad_loop_end', description: 'ループ処理終了', priority: 2 },

      // Excel系 - 中優先度
      'Excel.LaunchExcel': { pattern: 'pad_excel_launch', description: 'Excel起動', priority: 3 },
      'Excel.WriteToExcel': { pattern: 'pad_excel_write', description: 'Excel書き込み', priority: 3 },
      'Excel.ReadFromExcel': { pattern: 'pad_excel_read', description: 'Excel読み込み', priority: 3 },
      'Excel.Close': { pattern: 'pad_excel_close', description: 'Excel終了', priority: 3 },

      // Database系 - 中優先度
      'Database.ExecuteSQL': { pattern: 'pad_sql_execute', description: 'SQL実行', priority: 3 },

      // Variables系 - 中優先度
      'Variables.SetVariable': { pattern: 'pad_set_variable', description: '変数設定', priority: 3 },
      'Variables.CalculateVariable': { pattern: 'pad_calculate', description: '計算処理', priority: 3 },

      // Display系 - 低優先度
      'Display.ShowMessageDialog': { pattern: 'pad_show_message', description: 'メッセージ表示', priority: 4 }
    };
  }

  private assessComplexity(code: string): 'low' | 'medium' | 'high' {
    let complexityScore = 0;

    // Length-based complexity
    if (code.length > 200) complexityScore += 2;
    else if (code.length > 100) complexityScore += 1;

    // Nested structures
    const nestedMatches = code.match(/[{(]\s*[^{}()]*[{(]/g);
    if (nestedMatches && nestedMatches.length > 3) complexityScore += 2;
    else if (nestedMatches && nestedMatches.length > 1) complexityScore += 1;

    // Multiple operations
    const operationPatterns = [
      /\w+\s*\(/g,  // Function calls
      /[=].*[^=]/g, // Assignments
      /if|for|while|switch/g // Control structures
    ];
    
    operationPatterns.forEach(pattern => {
      const matches = code.match(pattern);
      if (matches && matches.length > 5) complexityScore += 1;
    });

    if (complexityScore >= 4) return 'high';
    if (complexityScore >= 2) return 'medium';
    return 'low';
  }

  private extractMainOperation(code: string): string {
    const patterns = [
      { pattern: /function\s+(\w+)/i, type: '関数定義' },
      { pattern: /class\s+(\w+)/i, type: 'クラス定義' },
      { pattern: /const\s+(\w+)\s*=/i, type: '定数定義' },
      { pattern: /let\s+(\w+)\s*=/i, type: '変数定義' },
      { pattern: /(\w+)\s*\(/i, type: '関数呼び出し' },
      { pattern: /return\s+(.+)/i, type: '戻り値' },
      { pattern: /if\s*\(/i, type: '条件分岐' },
      { pattern: /for\s*\(/i, type: 'ループ処理' },
      { pattern: /while\s*\(/i, type: '繰り返し処理' }
    ];

    for (const { pattern, type } of patterns) {
      const match = code.match(pattern);
      if (match) {
        return type;
      }
    }

    return 'コード実行';
  }

  private generateBasicDescription(code: string, operation: string): string {
    const patterns = this.detectPatterns(code);
    
    // PAD特化辞書優先でチェック
    const padDescription = this.getPADSpecificDescription(code);
    if (padDescription) return padDescription;
    
    if (patterns.includes('ui_display')) return 'UI要素を表示';
    if (patterns.includes('ui_hide')) return 'UI要素を非表示';
    if (patterns.includes('db_read')) return 'データを取得';
    if (patterns.includes('db_create')) return 'データを作成';
    if (patterns.includes('db_update')) return 'データを更新';
    if (patterns.includes('db_delete')) return 'データを削除';
    if (patterns.includes('auth')) return 'ユーザー認証';
    if (patterns.includes('logout')) return 'ログアウト処理';
    if (patterns.includes('file_read')) return 'ファイル読み込み';
    if (patterns.includes('file_write')) return 'ファイル書き込み';
    if (patterns.includes('api_call')) return 'API呼び出し';
    if (patterns.includes('api_response')) return 'レスポンス返却';
    if (patterns.includes('conditional')) return '条件判定処理';
    if (patterns.includes('iteration')) return 'ループ処理実行';
    if (patterns.includes('error_handling')) return 'エラー処理';
    if (patterns.includes('initialization')) return '初期化処理';

    return operation;
  }

  private getPADSpecificDescription(code: string): string | null {
    const padMappings = this.getPADDictionary();
    
    // 優先度順でマッチングを実行
    const sortedMappings = Object.entries(padMappings)
      .sort(([, a], [, b]) => a.priority - b.priority);
    
    for (const [command, mapping] of sortedMappings) {
      if (code.includes(command)) {
        return mapping.description;
      }
    }
    
    return null;
  }

  private determineCodeType(code: string): string {
    if (/react|component|jsx|tsx/i.test(code)) return 'React';
    if (/vue|template/i.test(code)) return 'Vue';
    if (/angular|ng-/i.test(code)) return 'Angular';
    if (/function|const|let|var/i.test(code)) return 'JavaScript';
    if (/def |class |import |from /i.test(code)) return 'Python';
    if (/public|private|class|interface/i.test(code)) return 'Java/C#';
    if (/SELECT|INSERT|UPDATE|DELETE/i.test(code)) return 'SQL';
    return 'Other';
  }

  private calculateConfidence(patterns: string[], complexity: string): number {
    let confidence = 0.5;
    
    // PAD特化パターンのボーナス
    const padPatterns = patterns.filter(p => p.startsWith('pad_'));
    if (padPatterns.length > 0) {
      confidence += 0.3; // PAD特化パターンマッチで高い信頼度
    }
    
    if (patterns.length > 0) confidence += 0.2;
    if (patterns.length > 2) confidence += 0.1;
    
    switch (complexity) {
      case 'low': confidence += 0.2; break;
      case 'medium': confidence += 0.1; break;
      case 'high': confidence -= 0.1; break;
    }

    return Math.min(1.0, Math.max(0.1, confidence));
  }

  private checkSemanticSimilarity(original: string, suggested: string): number {
    // 意味的類似性チェック機能
    if (original === suggested) return 1.0;
    
    const similarityMappings = this.getSemanticMappings();
    
    for (const [originalTerm, synonyms] of Object.entries(similarityMappings)) {
      if (original.includes(originalTerm)) {
        for (const synonym of synonyms) {
          if (suggested.includes(synonym)) {
            return 0.8; // 類似語での高い類似性
          }
        }
      }
    }
    
    // 文字列の共通部分をチェック
    const commonChars = this.getCommonCharacters(original, suggested);
    const maxLength = Math.max(original.length, suggested.length);
    const similarity = commonChars / maxLength;
    
    return Math.max(0.1, similarity);
  }

  private getSemanticMappings(): Record<string, string[]> {
    return {
      // ブラウザ関連
      'Edge': ['ブラウザ', 'エッジ', 'Microsoft Edge'],
      'Chrome': ['ブラウザ', 'クローム', 'Google Chrome'],
      'Firefox': ['ブラウザ', 'ファイアフォックス', 'Mozilla Firefox'],
      '起動': ['開始', '立ち上げ', 'スタート', '実行'],
      
      // 操作関連
      'クリック': ['押下', '選択', 'タップ', 'クリック操作'],
      '入力': ['設定', '記入', '挿入', 'テキスト入力'],
      '取得': ['抽出', '読み込み', '獲得', 'データ取得'],
      
      // 認証関連
      'パスワード': ['認証', 'ユーザー認証', 'ログイン', 'セキュリティ'],
      'ユーザー名': ['ユーザーID', 'アカウント', 'ログイン情報'],
      
      // データ処理関連
      '計算': ['算出', '演算', '処理', '計算処理'],
      '保存': ['格納', '記録', '書き込み', 'セーブ'],
      '更新': ['変更', '修正', '編集', 'アップデート'],
      
      // 制御関連
      '条件判定': ['条件分岐', 'IF文', '判定処理', '条件チェック'],
      'ループ': ['繰り返し', '反復', 'ループ処理', '循環'],
      'エラー': ['例外', '異常', 'エラー処理', 'エラーハンドリング']
    };
  }

  private getCommonCharacters(str1: string, str2: string): number {
    let common = 0;
    const chars1 = str1.split('');
    const chars2 = str2.split('');
    
    for (const char of chars1) {
      const index = chars2.indexOf(char);
      if (index !== -1) {
        common++;
        chars2.splice(index, 1);
      }
    }
    
    return common;
  }

  private truncateIntelligently(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    
    const words = text.split('');
    let result = '';
    
    for (const char of words) {
      if (result.length + char.length + 1 <= maxLength) {
        result += char;
      } else {
        break;
      }
    }
    
    return result || text.substring(0, maxLength - 1);
  }

  private generateAlternatives(analysis: PADAnalysisResult, maxLength: number): string[] {
    const alternatives: string[] = [];
    const base = analysis.suggestedDescription;
    
    // Shorter version
    if (base.length > 10) {
      const short = this.truncateIntelligently(base, Math.max(8, maxLength - 5));
      alternatives.push(short);
    }
    
    // Pattern-based alternatives
    if (analysis.patterns.includes('db_read')) {
      alternatives.push('データ参照');
    }
    if (analysis.patterns.includes('ui_display')) {
      alternatives.push('画面表示');
    }
    if (analysis.patterns.includes('auth')) {
      alternatives.push('認証確認');
    }
    
    return alternatives.filter(alt => alt.length <= maxLength).slice(0, 3);
  }

  isAIEnabled(): boolean {
    return this.isEnabled;
  }

  // 意味的類似性チェック機能を外部から利用可能にする
  checkSemanticSimilarity(original: string, suggested: string): number {
    return this.checkSemanticSimilarity(original, suggested);
  }

  getServiceStatus(): { ai: boolean; patterns: boolean; } {
    return {
      ai: this.isEnabled,
      patterns: true
    };
  }
}