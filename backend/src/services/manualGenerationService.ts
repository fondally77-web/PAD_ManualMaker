import * as XLSX from 'xlsx';
import { ParsedPADData } from '../types/excel';
// import { validationService } from './validationService';
// import { aiEnhancementService } from './aiEnhancementService';

export interface ManualSheetData {
  overview: OverviewSheetData;
  settings: SettingsSheetData;
  flowDetails: FlowDetailsSheetData;
  operations: OperationsSheetData;
}

export interface OverviewSheetData {
  projectName: string;
  projectDescription: string;
  targetSystem: string;
  executionFrequency: string;
  totalSteps: number;
  majorFlows: Array<{
    flowName: string;
    description: string;
    stepCount: number;
  }>;
  riskAssessment: string;
  expectedBenefits: string;
}

export interface SettingsSheetData {
  globalSettings: Array<{
    category: string;
    setting: string;
    value: string;
    description: string;
  }>;
  environmentSettings: Array<{
    environment: string;
    url: string;
    credentials: string;
    notes: string;
  }>;
  variableDefinitions: Array<{
    variableName: string;
    type: string;
    defaultValue: string;
    description: string;
  }>;
}

export interface FlowDetailsSheetData {
  flowSteps: Array<{
    stepNumber: number;
    stepName: string;
    action: string;
    target: string;
    value: string;
    description: string;
    errorHandling: string;
    notes: string;
  }>;
}

export interface OperationsSheetData {
  preExecution: Array<{
    step: string;
    description: string;
    responsible: string;
  }>;
  monitoring: Array<{
    checkPoint: string;
    criteria: string;
    action: string;
  }>;
  troubleshooting: Array<{
    issue: string;
    cause: string;
    solution: string;
    prevention: string;
  }>;
  postExecution: Array<{
    step: string;
    description: string;
    deliverable: string;
  }>;
}

class ManualGenerationService {
  async generateManual(analysisResults: ParsedPADData): Promise<Buffer> {
    try {
      // FON-38のAI成果を活用してデータを準備
      const enhancedData = await this.prepareEnhancedData(analysisResults);
      
      // 4シート用データを変換
      const manualData = await this.transformToManualData(enhancedData);
      
      // Excelワークブックを生成
      const workbook = await this.createManualWorkbook(manualData);
      
      // バッファとして返却
      return XLSX.write(workbook, { 
        type: 'buffer', 
        bookType: 'xlsx',
        cellStyles: true 
      });
    } catch (error) {
      console.error('Manual generation failed:', error);
      throw new Error(`マニュアル生成に失敗しました: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async prepareEnhancedData(data: ParsedPADData): Promise<ParsedPADData> {
    // FON-38のAI説明補完機能を活用（統合時に実装）
    // 現在はオリジナルデータをそのまま返す
    return data;
  }

  private async transformToManualData(data: ParsedPADData): Promise<ManualSheetData> {
    // 1. 概要シートデータ生成
    const overview = this.generateOverviewData(data);
    
    // 2. 設定シートデータ生成
    const settings = this.generateSettingsData(data);
    
    // 3. フロー詳細シートデータ生成
    const flowDetails = this.generateFlowDetailsData(data);
    
    // 4. 運用手順シートデータ生成
    const operations = this.generateOperationsData(data);

    return {
      overview,
      settings,
      flowDetails,
      operations
    };
  }

  private generateOverviewData(data: ParsedPADData): OverviewSheetData {
    // PADデータから概要情報を抽出・生成
    const majorFlows = this.identifyMajorFlows(data.steps);
    
    return {
      projectName: data.fileName || 'PAD自動化プロジェクト',
      projectDescription: this.generateProjectDescription(data),
      targetSystem: this.extractTargetSystem(data),
      executionFrequency: '必要に応じて実行',
      totalSteps: data.steps.length,
      majorFlows,
      riskAssessment: this.generateRiskAssessment(data),
      expectedBenefits: this.generateExpectedBenefits(data)
    };
  }

  private generateSettingsData(data: ParsedPADData): SettingsSheetData {
    return {
      globalSettings: this.extractGlobalSettings(data),
      environmentSettings: this.extractEnvironmentSettings(data),
      variableDefinitions: this.extractVariableDefinitions(data)
    };
  }

  private generateFlowDetailsData(data: ParsedPADData): FlowDetailsSheetData {
    const flowSteps = data.steps.map((step, index) => ({
      stepNumber: index + 1,
      stepName: this.generateStepName(step),
      action: step.action,
      target: step.target || '',
      value: step.value || '',
      description: step.description,
      errorHandling: this.generateErrorHandling(step),
      notes: this.generateStepNotes(step)
    }));

    return { flowSteps };
  }

  private generateOperationsData(data: ParsedPADData): OperationsSheetData {
    return {
      preExecution: this.generatePreExecutionSteps(data),
      monitoring: this.generateMonitoringPoints(data),
      troubleshooting: this.generateTroubleshootingGuide(data),
      postExecution: this.generatePostExecutionSteps(data)
    };
  }

  private identifyMajorFlows(steps: ParsedPADData['steps']): Array<{ flowName: string; description: string; stepCount: number }> {
    const flows: Array<{ flowName: string; description: string; stepCount: number }> = [];
    let currentFlow = { name: '', steps: 0, startIndex: 0 };
    
    steps.forEach((step, index) => {
      const action = step.action.toLowerCase();
      
      // フロー区切りを判定
      if (action.includes('ログイン') || action.includes('login')) {
        if (currentFlow.steps > 0) {
          flows.push({
            flowName: currentFlow.name || `フロー${flows.length + 1}`,
            description: this.generateFlowDescription(steps.slice(currentFlow.startIndex, index)),
            stepCount: currentFlow.steps
          });
        }
        currentFlow = { name: '認証フロー', steps: 1, startIndex: index };
      } else if (action.includes('データ') || action.includes('入力')) {
        if (currentFlow.name === '') {
          currentFlow.name = 'データ処理フロー';
        }
        currentFlow.steps++;
      } else {
        currentFlow.steps++;
      }
    });
    
    // 最後のフローを追加
    if (currentFlow.steps > 0) {
      flows.push({
        flowName: currentFlow.name || `フロー${flows.length + 1}`,
        description: this.generateFlowDescription(steps.slice(currentFlow.startIndex)),
        stepCount: currentFlow.steps
      });
    }
    
    return flows;
  }

  private generateProjectDescription(data: ParsedPADData): string {
    const actions = data.steps.map(step => step.action.toLowerCase());
    let description = 'PAD自動化による';
    
    if (actions.some(action => action.includes('ログイン') || action.includes('login'))) {
      description += 'システムアクセスと';
    }
    if (actions.some(action => action.includes('データ') || action.includes('入力'))) {
      description += 'データ処理の';
    }
    if (actions.some(action => action.includes('出力') || action.includes('保存'))) {
      description += '結果出力の';
    }
    
    description += '自動化プロセス';
    return description;
  }

  private extractTargetSystem(data: ParsedPADData): string {
    // URLやシステム名を検出
    for (const step of data.steps) {
      if (step.target && (step.target.includes('http') || step.target.includes('www'))) {
        return step.target;
      }
      if (step.value && (step.value.includes('http') || step.value.includes('www'))) {
        return step.value;
      }
    }
    return 'Webシステム';
  }

  private generateRiskAssessment(data: ParsedPADData): string {
    const risks: string[] = [];
    
    // データ処理系のリスク
    if (data.steps.some(step => step.action.toLowerCase().includes('データ'))) {
      risks.push('データ処理エラーのリスク');
    }
    
    // ネットワーク系のリスク
    if (data.steps.some(step => step.target?.includes('http'))) {
      risks.push('ネットワーク接続障害のリスク');
    }
    
    // 認証系のリスク
    if (data.steps.some(step => step.action.toLowerCase().includes('ログイン'))) {
      risks.push('認証失敗のリスク');
    }
    
    return risks.length > 0 ? risks.join('、') : '一般的な実行リスク';
  }

  private generateExpectedBenefits(data: ParsedPADData): string {
    const benefits: string[] = [];
    const stepCount = data.steps.length;
    
    benefits.push(`${stepCount}ステップの手動作業自動化`);
    benefits.push('人為的ミスの削減');
    benefits.push('処理時間の短縮');
    benefits.push('作業品質の標準化');
    
    return benefits.join('、');
  }

  private extractGlobalSettings(data: ParsedPADData): Array<{ category: string; setting: string; value: string; description: string }> {
    const settings: Array<{ category: string; setting: string; value: string; description: string }> = [
      {
        category: '実行設定',
        setting: 'タイムアウト',
        value: '30秒',
        description: '各ステップの最大実行時間'
      },
      {
        category: '実行設定',
        setting: 'リトライ回数',
        value: '3回',
        description: 'エラー時の再試行回数'
      },
      {
        category: 'ログ設定',
        setting: 'ログレベル',
        value: 'INFO',
        description: '出力するログの詳細度'
      }
    ];

    return settings;
  }

  private extractEnvironmentSettings(data: ParsedPADData): Array<{ environment: string; url: string; credentials: string; notes: string }> {
    const environments: Array<{ environment: string; url: string; credentials: string; notes: string }> = [];
    
    // URLを検出して環境設定に追加
    for (const step of data.steps) {
      if (step.target && step.target.includes('http')) {
        environments.push({
          environment: '本番環境',
          url: step.target,
          credentials: '設定ファイル参照',
          notes: 'メインの実行環境'
        });
        break;
      }
    }
    
    if (environments.length === 0) {
      environments.push({
        environment: 'デフォルト環境',
        url: '設定ファイル参照',
        credentials: '設定ファイル参照',
        notes: '標準実行環境'
      });
    }
    
    return environments;
  }

  private extractVariableDefinitions(data: ParsedPADData): Array<{ variableName: string; type: string; defaultValue: string; description: string }> {
    const variables: Array<{ variableName: string; type: string; defaultValue: string; description: string }> = [];
    
    // ステップから変数らしきものを抽出
    data.steps.forEach((step, index) => {
      if (step.value && step.value.startsWith('%') && step.value.endsWith('%')) {
        variables.push({
          variableName: step.value,
          type: 'String',
          defaultValue: '',
          description: `ステップ${index + 1}で使用される変数`
        });
      }
    });
    
    // 基本変数を追加
    if (variables.length === 0) {
      variables.push({
        variableName: '%実行日時%',
        type: 'DateTime',
        defaultValue: 'Now()',
        description: 'PAD実行時の日時'
      });
    }
    
    return variables;
  }

  private generateStepName(step: ParsedPADData['steps'][0]): string {
    const action = step.action;
    const target = step.target;
    
    if (action.toLowerCase().includes('ログイン')) {
      return 'システムログイン';
    } else if (action.toLowerCase().includes('入力')) {
      return `${target ? target : 'フィールド'}入力`;
    } else if (action.toLowerCase().includes('クリック')) {
      return `${target ? target : 'ボタン'}クリック`;
    } else {
      return action;
    }
  }

  private generateErrorHandling(step: ParsedPADData['steps'][0]): string {
    const action = step.action.toLowerCase();
    
    if (action.includes('ログイン')) {
      return '認証失敗時は3回まで再試行';
    } else if (action.includes('入力')) {
      return '入力エラー時は値を確認して再実行';
    } else if (action.includes('クリック')) {
      return '要素が見つからない場合は5秒待機後再試行';
    } else {
      return '一般的なエラーハンドリングを適用';
    }
  }

  private generateStepNotes(step: ParsedPADData['steps'][0]): string {
    if (step.aiConfidence && step.aiConfidence > 0.8) {
      return 'AI補完により最適化済み';
    } else if (step.aiReasoning) {
      return `AI分析: ${step.aiReasoning.substring(0, 50)}...`;
    }
    return '';
  }

  private generateFlowDescription(steps: ParsedPADData['steps']): string {
    const actions = steps.map(step => step.action.toLowerCase());
    if (actions.some(action => action.includes('ログイン'))) {
      return 'システムへの認証とアクセス';
    } else if (actions.some(action => action.includes('データ'))) {
      return 'データの入力と処理';
    } else {
      return 'システム操作の実行';
    }
  }

  private generatePreExecutionSteps(data: ParsedPADData): Array<{ step: string; description: string; responsible: string }> {
    return [
      {
        step: '1. 実行環境確認',
        description: 'PAD実行環境の稼働状況とネットワーク接続を確認',
        responsible: '運用担当者'
      },
      {
        step: '2. 対象システム状況確認',
        description: 'ターゲットシステムのアクセス可能性を確認',
        responsible: '運用担当者'
      },
      {
        step: '3. 必要データ準備',
        description: '実行に必要な入力データとファイルを準備',
        responsible: '運用担当者'
      }
    ];
  }

  private generateMonitoringPoints(data: ParsedPADData): Array<{ checkPoint: string; criteria: string; action: string }> {
    return [
      {
        checkPoint: '実行開始確認',
        criteria: 'PADが正常に開始されること',
        action: '開始されない場合は実行環境を確認'
      },
      {
        checkPoint: '中間処理確認',
        criteria: '各フローが期待通りに進行すること',
        action: 'エラー発生時は該当ステップから再実行'
      },
      {
        checkPoint: '実行完了確認',
        criteria: '全ステップが正常完了すること',
        action: '未完了の場合は原因調査と再実行'
      }
    ];
  }

  private generateTroubleshootingGuide(data: ParsedPADData): Array<{ issue: string; cause: string; solution: string; prevention: string }> {
    return [
      {
        issue: 'ログイン失敗',
        cause: '認証情報の誤りまたは期限切れ',
        solution: '認証情報を確認し、必要に応じて更新',
        prevention: '認証情報の定期的な確認とローテーション'
      },
      {
        issue: '要素検出失敗',
        cause: 'UI変更またはページ読み込み遅延',
        solution: '待機時間を増やすか、セレクタを更新',
        prevention: 'UI変更の事前確認と待機時間の調整'
      },
      {
        issue: 'ネットワークエラー',
        cause: 'ネットワーク接続の不安定さ',
        solution: 'ネットワーク状況確認後、再実行',
        prevention: 'ネットワーク監視とリトライ機能の活用'
      }
    ];
  }

  private generatePostExecutionSteps(data: ParsedPADData): Array<{ step: string; description: string; deliverable: string }> {
    return [
      {
        step: '1. 実行結果確認',
        description: 'PAD実行ログと出力結果の確認',
        deliverable: '実行サマリーレポート'
      },
      {
        step: '2. エラー分析',
        description: '発生したエラーの分析と対策検討',
        deliverable: 'エラー分析レポート'
      },
      {
        step: '3. 次回実行準備',
        description: '改善点の反映と次回実行の準備',
        deliverable: '改善提案書'
      }
    ];
  }

  private async createManualWorkbook(data: ManualSheetData): Promise<XLSX.WorkBook> {
    const workbook = XLSX.utils.book_new();
    
    // 1. フロー概要シート
    const overviewSheet = this.createOverviewSheet(data.overview);
    XLSX.utils.book_append_sheet(workbook, overviewSheet, 'フロー概要');
    
    // 2. PAD設定シート
    const settingsSheet = this.createSettingsSheet(data.settings);
    XLSX.utils.book_append_sheet(workbook, settingsSheet, 'PAD設定');
    
    // 3. 処理フロー詳細シート
    const flowDetailsSheet = this.createFlowDetailsSheet(data.flowDetails);
    XLSX.utils.book_append_sheet(workbook, flowDetailsSheet, '処理フロー詳細');
    
    // 4. 運用手順シート
    const operationsSheet = this.createOperationsSheet(data.operations);
    XLSX.utils.book_append_sheet(workbook, operationsSheet, '運用手順');
    
    return workbook;
  }

  private createOverviewSheet(data: OverviewSheetData): XLSX.WorkSheet {
    const worksheetData = [
      ['PAD運用マニュアル - フロー概要'],
      [''],
      ['プロジェクト名', data.projectName],
      ['プロジェクト概要', data.projectDescription],
      ['対象システム', data.targetSystem],
      ['実行頻度', data.executionFrequency],
      ['総ステップ数', data.totalSteps],
      [''],
      ['主要フロー一覧'],
      ['フロー名', '説明', 'ステップ数'],
      ...data.majorFlows.map(flow => [flow.flowName, flow.description, flow.stepCount]),
      [''],
      ['リスク評価', data.riskAssessment],
      ['期待効果', data.expectedBenefits]
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // 動的列幅調整
    const colWidths = this.calculateOptimalColumnWidths(worksheetData, [
      { min: 15, max: 25 }, // A列 - ラベル列
      { min: 30, max: 60 }, // B列 - 内容列
      { min: 10, max: 20 }  // C列 - 数値列
    ]);
    
    worksheet['!cols'] = colWidths;
    
    // タイトル行とヘッダー行のスタイル設定
    this.applySheetStyles(worksheet, worksheetData);
    
    return worksheet;
  }

  private createSettingsSheet(data: SettingsSheetData): XLSX.WorkSheet {
    const worksheetData = [
      ['PAD運用マニュアル - PAD設定'],
      [''],
      ['グローバル設定'],
      ['カテゴリ', '設定項目', '値', '説明'],
      ...data.globalSettings.map(setting => [setting.category, setting.setting, setting.value, setting.description]),
      [''],
      ['環境設定'],
      ['環境', 'URL', '認証情報', '備考'],
      ...data.environmentSettings.map(env => [env.environment, env.url, env.credentials, env.notes]),
      [''],
      ['変数定義'],
      ['変数名', 'タイプ', 'デフォルト値', '説明'],
      ...data.variableDefinitions.map(variable => [variable.variableName, variable.type, variable.defaultValue, variable.description])
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // 動的列幅調整
    const colWidths = this.calculateOptimalColumnWidths(worksheetData, [
      { min: 12, max: 20 }, // A列 - カテゴリ/変数名
      { min: 15, max: 25 }, // B列 - 設定項目/タイプ
      { min: 15, max: 30 }, // C列 - 値/デフォルト値
      { min: 25, max: 50 }  // D列 - 説明
    ]);
    
    worksheet['!cols'] = colWidths;
    
    // スタイル適用
    this.applySheetStyles(worksheet, worksheetData);
    
    return worksheet;
  }

  private createFlowDetailsSheet(data: FlowDetailsSheetData): XLSX.WorkSheet {
    const worksheetData = [
      ['PAD運用マニュアル - 処理フロー詳細'],
      [''],
      ['ステップ', 'ステップ名', 'アクション', 'ターゲット', '値', '説明', 'エラーハンドリング', '備考'],
      ...data.flowSteps.map(step => [
        step.stepNumber,
        step.stepName,
        step.action,
        step.target,
        step.value,
        step.description,
        step.errorHandling,
        step.notes
      ])
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // 動的列幅調整
    const colWidths = this.calculateOptimalColumnWidths(worksheetData, [
      { min: 6, max: 10 },   // A列 - ステップ番号
      { min: 15, max: 25 },  // B列 - ステップ名
      { min: 12, max: 20 },  // C列 - アクション
      { min: 15, max: 30 },  // D列 - ターゲット
      { min: 10, max: 25 },  // E列 - 値
      { min: 20, max: 40 },  // F列 - 説明
      { min: 20, max: 35 },  // G列 - エラーハンドリング
      { min: 15, max: 30 }   // H列 - 備考
    ]);
    
    worksheet['!cols'] = colWidths;
    
    // スタイル適用
    this.applySheetStyles(worksheet, worksheetData);
    
    return worksheet;
  }

  private createOperationsSheet(data: OperationsSheetData): XLSX.WorkSheet {
    const worksheetData = [
      ['PAD運用マニュアル - 運用手順'],
      [''],
      ['実行前準備'],
      ['手順', '内容', '担当者'],
      ...data.preExecution.map(item => [item.step, item.description, item.responsible]),
      [''],
      ['監視ポイント'],
      ['チェックポイント', '判定基準', '対応アクション'],
      ...data.monitoring.map(item => [item.checkPoint, item.criteria, item.action]),
      [''],
      ['トラブルシューティング'],
      ['問題', '原因', '対処方法', '予防策'],
      ...data.troubleshooting.map(item => [item.issue, item.cause, item.solution, item.prevention]),
      [''],
      ['実行後処理'],
      ['手順', '内容', '成果物'],
      ...data.postExecution.map(item => [item.step, item.description, item.deliverable])
    ];
    
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    
    // 動的列幅調整
    const colWidths = this.calculateOptimalColumnWidths(worksheetData, [
      { min: 15, max: 30 }, // A列 - 手順/問題
      { min: 25, max: 50 }, // B列 - 内容/原因
      { min: 15, max: 30 }, // C列 - 担当者/対処方法
      { min: 15, max: 30 }  // D列 - 予防策/成果物
    ]);
    
    worksheet['!cols'] = colWidths;
    
    // スタイル適用
    this.applySheetStyles(worksheet, worksheetData);
    
    return worksheet;
  }

  /**
   * データに基づいて最適な列幅を動的に計算
   */
  private calculateOptimalColumnWidths(
    worksheetData: any[][], 
    columnConstraints: Array<{ min: number; max: number }>
  ): Array<{ wch: number }> {
    const columnWidths: number[] = [];

    // 各列の最大文字数を計算
    for (let colIndex = 0; colIndex < columnConstraints.length; colIndex++) {
      let maxLength = 0;
      
      worksheetData.forEach(row => {
        if (row[colIndex] !== undefined && row[colIndex] !== null) {
          const cellValue = String(row[colIndex]);
          // 日本語文字を考慮した幅計算（日本語文字は英数字の1.5倍幅）
          const adjustedLength = this.calculateTextWidth(cellValue);
          maxLength = Math.max(maxLength, adjustedLength);
        }
      });

      // 制約範囲内で最適幅を決定
      const constraints = columnConstraints[colIndex];
      const optimalWidth = Math.max(
        constraints.min, 
        Math.min(maxLength + 2, constraints.max) // パディング+2
      );
      
      columnWidths.push(optimalWidth);
    }

    return columnWidths.map(width => ({ wch: width }));
  }

  /**
   * 日本語文字を考慮した文字幅計算
   */
  private calculateTextWidth(text: string): number {
    let width = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charAt(i);
      // 日本語文字（ひらがな、カタカナ、漢字）の判定
      if (char.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/)) {
        width += 1.8; // 日本語文字は幅広
      } else {
        width += 1.0; // 英数字・記号
      }
    }
    return Math.ceil(width);
  }

  /**
   * シート全体のスタイルを適用（タイトル行、ヘッダー行の書式統一）
   */
  private applySheetStyles(worksheet: XLSX.WorkSheet, worksheetData: any[][]): void {
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:A1');
    
    // スタイル設定用のオブジェクト初期化
    if (!worksheet['!merges']) worksheet['!merges'] = [];
    if (!worksheet['!rows']) worksheet['!rows'] = [];

    // 各行にスタイルを適用
    for (let rowIndex = 0; rowIndex <= range.e.r; rowIndex++) {
      const rowData = worksheetData[rowIndex];
      if (!rowData || rowData.length === 0) continue;

      const firstCell = rowData[0];
      if (!firstCell) continue;

      // タイトル行の判定と処理
      if (typeof firstCell === 'string' && firstCell.includes('PAD運用マニュアル')) {
        this.applyTitleRowStyle(worksheet, rowIndex, range.e.c);
        continue;
      }

      // セクション見出し行の判定と処理
      if (typeof firstCell === 'string' && 
          (firstCell.includes('設定') || firstCell.includes('準備') || 
           firstCell.includes('監視') || firstCell.includes('トラブル') || 
           firstCell.includes('処理') || firstCell.includes('フロー'))) {
        this.applySectionHeaderStyle(worksheet, rowIndex, range.e.c);
        continue;
      }

      // テーブルヘッダー行の判定と処理
      if (this.isTableHeaderRow(rowData)) {
        this.applyTableHeaderStyle(worksheet, rowIndex, range.e.c);
        continue;
      }
    }

    // 行の高さ調整
    this.adjustRowHeights(worksheet, worksheetData);
  }

  /**
   * タイトル行のスタイル適用
   */
  private applyTitleRowStyle(worksheet: XLSX.WorkSheet, rowIndex: number, maxCol: number): void {
    const cellAddress = XLSX.utils.encode_cell({ r: rowIndex, c: 0 });
    
    if (!worksheet[cellAddress]) return;

    // タイトル行のセル結合（A列からC列まで）
    const mergeRange = {
      s: { r: rowIndex, c: 0 },
      e: { r: rowIndex, c: Math.min(maxCol, 2) }
    };
    worksheet['!merges']!.push(mergeRange);

    // 行の高さ設定
    if (!worksheet['!rows']![rowIndex]) {
      worksheet['!rows']![rowIndex] = { hpt: 20 }; // ポイント単位
    }
  }

  /**
   * セクション見出し行のスタイル適用
   */
  private applySectionHeaderStyle(worksheet: XLSX.WorkSheet, rowIndex: number, maxCol: number): void {
    // セクション見出しの背景色設定用（SheetJSの制限により、実際のスタイルは限定的）
    if (!worksheet['!rows']![rowIndex]) {
      worksheet['!rows']![rowIndex] = { hpt: 16 };
    }
  }

  /**
   * テーブルヘッダー行のスタイル適用
   */
  private applyTableHeaderStyle(worksheet: XLSX.WorkSheet, rowIndex: number, maxCol: number): void {
    // テーブルヘッダーの行高設定
    if (!worksheet['!rows']![rowIndex]) {
      worksheet['!rows']![rowIndex] = { hpt: 15 };
    }
  }

  /**
   * テーブルヘッダー行の判定
   */
  private isTableHeaderRow(rowData: any[]): boolean {
    if (!rowData || rowData.length < 2) return false;
    
    // 典型的なヘッダー文言をチェック
    const headerKeywords = [
      'ステップ', 'アクション', '説明', '設定項目', '内容', 
      '手順', '問題', '原因', '対処', '予防', '判定基準'
    ];
    
    const firstCellText = String(rowData[0] || '');
    const secondCellText = String(rowData[1] || '');
    
    return headerKeywords.some(keyword => 
      firstCellText.includes(keyword) || secondCellText.includes(keyword)
    );
  }

  /**
   * 行の高さを内容に応じて調整
   */
  private adjustRowHeights(worksheet: XLSX.WorkSheet, worksheetData: any[][]): void {
    if (!worksheet['!rows']) worksheet['!rows'] = [];

    worksheetData.forEach((rowData, rowIndex) => {
      if (!rowData || rowData.length === 0) return;

      // 各セルの内容から必要な行の高さを計算
      let maxLinesInRow = 1;
      
      rowData.forEach(cellValue => {
        if (cellValue && typeof cellValue === 'string') {
          // 改行文字で分割して行数を取得
          const lines = cellValue.split('\n').length;
          // 文字数が多い場合の折り返し考慮
          const estimatedLines = Math.max(lines, Math.ceil(cellValue.length / 50));
          maxLinesInRow = Math.max(maxLinesInRow, estimatedLines);
        }
      });

      // 行の高さを設定（最小12pt、最大60pt）
      const rowHeight = Math.max(12, Math.min(maxLinesInRow * 13, 60));
      
      if (!worksheet['!rows']![rowIndex]) {
        worksheet['!rows']![rowIndex] = {};
      }
      
      // 既存の高さ設定がない場合のみ適用
      if (!worksheet['!rows']![rowIndex].hpt) {
        worksheet['!rows']![rowIndex].hpt = rowHeight;
      }
    });
  }
}

export const manualGenerationService = new ManualGenerationService();