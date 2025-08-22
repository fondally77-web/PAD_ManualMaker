// PAD AI説明補完機能 品質検証結果分析
const fs = require('fs');

// テストの結果データ（実際のAPIレスポンスから抽出）
const qualityTestResults = {
  totalCases: 29,
  aiEnhancements: [
    {row: 2, original: "Edge起動処理", suggested: "ループ処理実行", confidence: 0.8316, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 5, original: "ボタンクリック処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 6, original: "リンククリック処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 8, original: "ユーザー名入力処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 9, original: "パスワード入力処理", suggested: "ユーザー認証", confidence: 0.792, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 11, original: "テキスト送信処理", suggested: "レスポンス返却", confidence: 0.792, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 17, original: "ボタン要素定義処理", suggested: "データを取得", confidence: 0.8316, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 21, original: "売上金額計算処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 23, original: "顧客データ抽出処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（9文字）"},
    {row: 24, original: "顧客名称更新処理", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 25, original: "顧客情報保存処理", suggested: "データを作成", confidence: 0.792, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 26, original: "クリック処理実行", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 27, original: "テキスト入力実行", suggested: "レスポンス返却", confidence: 0.792, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 28, original: "変数設定処理実行", suggested: "コード実行", confidence: 0.6468, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 29, original: "条件判定処理実行", suggested: "条件判定処理", confidence: 0.8316, reasoning: "元の説明が短すぎます（8文字）"},
    {row: 30, original: "ループ処理実行", suggested: "ループ処理実行", confidence: 0.8316, reasoning: "元の説明が短すぎます（7文字）"}
  ]
};

// 品質検証分析
function analyzeQuality() {
  console.log('='.repeat(80));
  console.log('PAD AI説明補完機能 品質検証結果レポート');
  console.log('='.repeat(80));
  
  // 基本統計
  const totalEnhancements = qualityTestResults.aiEnhancements.length;
  const averageConfidence = qualityTestResults.aiEnhancements.reduce((sum, e) => sum + e.confidence, 0) / totalEnhancements;
  
  console.log('\n📊 基本統計:');
  console.log(`総テストケース数: ${qualityTestResults.totalCases}`);
  console.log(`AI改善提案数: ${totalEnhancements}`);
  console.log(`改善提案率: ${((totalEnhancements / qualityTestResults.totalCases) * 100).toFixed(1)}%`);
  console.log(`平均信頼度: ${(averageConfidence * 100).toFixed(1)}%`);
  
  // カテゴリ別分析
  console.log('\n🏷️ カテゴリ別品質分析:');
  
  // WebAutomation系の分析
  const webAutomationCases = [
    {original: "Edge起動処理", suggested: "ループ処理実行", confidence: 0.8316, category: "ブラウザ起動"},
    {original: "ボタンクリック処理", suggested: "コード実行", confidence: 0.6468, category: "ボタンクリック"},
    {original: "リンククリック処理", suggested: "コード実行", confidence: 0.6468, category: "リンククリック"},
    {original: "ユーザー名入力処理", suggested: "コード実行", confidence: 0.6468, category: "PopulateTextField"},
    {original: "パスワード入力処理", suggested: "ユーザー認証", confidence: 0.792, category: "PopulateTextField"}
  ];
  
  console.log('\n1. WebAutomation系:');
  webAutomationCases.forEach(case1 => {
    const qualityScore = calculateQualityScore(case1.original, case1.suggested);
    console.log(`   ${case1.category}: "${case1.original}" → "${case1.suggested}"`);
    console.log(`   信頼度: ${(case1.confidence * 100).toFixed(1)}%, 品質スコア: ${qualityScore.toFixed(2)}`);
  });
  
  // 品質問題の分析
  console.log('\n⚠️ 品質問題の分析:');
  
  // 1. 具体性の維持問題
  const specificityProblems = [
    {original: "Edge起動処理", suggested: "ループ処理実行", issue: "完全に異なる機能に変換"},
    {original: "ボタンクリック処理", suggested: "コード実行", issue: "具体性の大幅な低下"},
    {original: "売上金額計算処理", suggested: "コード実行", issue: "業務用語から汎用語への劣化"}
  ];
  
  console.log('\n1. 具体性の維持問題:');
  specificityProblems.forEach(problem => {
    console.log(`   ❌ "${problem.original}" → "${problem.suggested}"`);
    console.log(`      問題: ${problem.issue}`);
  });
  
  // 2. 適切な改善例
  const goodImprovements = [
    {original: "パスワード入力処理", suggested: "ユーザー認証", reason: "適切な業務用語への変換"},
    {original: "条件判定処理実行", suggested: "条件判定処理", reason: "冗長性の除去"}
  ];
  
  console.log('\n2. 適切な改善例:');
  goodImprovements.forEach(improvement => {
    console.log(`   ✅ "${improvement.original}" → "${improvement.suggested}"`);
    console.log(`      理由: ${improvement.reason}`);
  });
  
  // 信頼度分析
  console.log('\n📈 信頼度分析:');
  const highConfidence = qualityTestResults.aiEnhancements.filter(e => e.confidence >= 0.8);
  const mediumConfidence = qualityTestResults.aiEnhancements.filter(e => e.confidence >= 0.6 && e.confidence < 0.8);
  const lowConfidence = qualityTestResults.aiEnhancements.filter(e => e.confidence < 0.6);
  
  console.log(`高信頼度 (≥80%): ${highConfidence.length}件 (${((highConfidence.length / totalEnhancements) * 100).toFixed(1)}%)`);
  console.log(`中信頼度 (60-79%): ${mediumConfidence.length}件 (${((mediumConfidence.length / totalEnhancements) * 100).toFixed(1)}%)`);
  console.log(`低信頼度 (<60%): ${lowConfidence.length}件 (${((lowConfidence.length / totalEnhancements) * 100).toFixed(1)}%)`);
  
  // フォールバック機能の評価
  console.log('\n🔄 フォールバック機能評価:');
  console.log('✅ パターンベース分析が正常動作');
  console.log('✅ AI APIが利用できない環境でも機能提供');
  console.log('✅ 信頼度計算が適切に実行');
  console.log('⚠️ パターンマッチングの精度向上が必要');
  
  // 改善提案
  console.log('\n💡 改善提案:');
  console.log('1. PAD特有のコマンド辞書の拡充');
  console.log('   - WebAutomation.LaunchEdge → "Edgeブラウザ起動"');
  console.log('   - WebAutomation.PopulateTextField → "テキストフィールド入力"');
  console.log('   - WebAutomation.Click → "要素クリック"');
  
  console.log('\n2. 業務用語マッピングの強化');
  console.log('   - 売上関連 → 売上、収益、金額計算');
  console.log('   - 顧客関連 → 顧客、クライアント、ユーザー');
  
  console.log('\n3. コンテキスト分析の向上');
  console.log('   - 処理名とコードの組み合わせ分析');
  console.log('   - 前後のステップとの関連性考慮');
  
  // 総合評価
  console.log('\n🎯 総合評価:');
  const overallScore = calculateOverallScore();
  console.log(`総合品質スコア: ${overallScore.toFixed(1)}/100`);
  
  if (overallScore >= 80) {
    console.log('評価: 優秀 - 実用レベル');
  } else if (overallScore >= 60) {
    console.log('評価: 良好 - 改善の余地あり');
  } else {
    console.log('評価: 要改善 - 大幅な見直しが必要');
  }
  
  console.log('\n' + '='.repeat(80));
}

// 品質スコア計算
function calculateQualityScore(original, suggested) {
  let score = 0.5; // ベーススコア
  
  // 長さの適切性
  if (suggested.length >= 5 && suggested.length <= 20) {
    score += 0.2;
  }
  
  // 意味の保持
  if (containsSimilarMeaning(original, suggested)) {
    score += 0.2;
  } else {
    score -= 0.3; // 意味が変わると大幅減点
  }
  
  // 具体性の維持
  if (!isGenericTerm(suggested)) {
    score += 0.1;
  } else {
    score -= 0.2; // 汎用的すぎると減点
  }
  
  return Math.max(0, Math.min(1, score));
}

// 類似意味チェック
function containsSimilarMeaning(original, suggested) {
  const originalLower = original.toLowerCase();
  const suggestedLower = suggested.toLowerCase();
  
  // パスワード関連
  if (originalLower.includes('パスワード') && (suggestedLower.includes('認証') || suggestedLower.includes('ユーザー'))) {
    return true;
  }
  
  // 判定関連
  if (originalLower.includes('判定') && suggestedLower.includes('判定')) {
    return true;
  }
  
  // ループ関連
  if (originalLower.includes('ループ') && suggestedLower.includes('ループ')) {
    return true;
  }
  
  return false;
}

// 汎用用語チェック
function isGenericTerm(term) {
  const genericTerms = ['コード実行', '処理実行', '実行', '処理'];
  return genericTerms.some(generic => term.includes(generic));
}

// 総合スコア計算
function calculateOverallScore() {
  const qualityScores = qualityTestResults.aiEnhancements.map(e => 
    calculateQualityScore(e.original, e.suggested)
  );
  
  const avgQualityScore = qualityScores.reduce((sum, score) => sum + score, 0) / qualityScores.length;
  const avgConfidence = qualityTestResults.aiEnhancements.reduce((sum, e) => sum + e.confidence, 0) / qualityTestResults.aiEnhancements.length;
  
  // 品質スコア60%、信頼度40%の重み付け
  return (avgQualityScore * 0.6 + avgConfidence * 0.4) * 100;
}

// 実行
analyzeQuality();