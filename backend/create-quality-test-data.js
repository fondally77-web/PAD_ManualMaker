const XLSX = require('xlsx');

// AI品質検証専用テストケース（文字数制限を満たすケース）
const qualityTestCases = [
  ['レベル', '処理名', 'ステップ', '説明', 'コード', '備考', '分析方法'],
  
  // WebAutomation系 - 短い説明文（改善対象）
  [1, 'ブラウザ自動化', 1, 'Edge起動処理', 'WebAutomation.LaunchEdge BrowserInstance: browser WaitForPageLoadTimeout: 30000', 'ブラウザ起動', 'manual'],
  [1, 'ブラウザ自動化', 2, 'Chrome起動処理', 'WebAutomation.LaunchChrome BrowserInstance: browser WaitForPageLoadTimeout: 30000', 'ブラウザ起動', 'manual'],
  [1, 'ブラウザ自動化', 3, 'Firefox起動処理', 'WebAutomation.LaunchFirefox BrowserInstance: firefox', 'ブラウザ起動', 'manual'],
  
  // ページ操作系 - ボタンクリック
  [2, 'ページ操作', 1, 'ボタンクリック処理', 'WebAutomation.Click BrowserInstance: browser Control: submitButton', '送信ボタン押下', 'automated'],
  [2, 'ページ操作', 2, 'リンククリック処理', 'WebAutomation.Click BrowserInstance: browser Control: homeLink', 'ホームリンク押下', 'automated'],
  [2, 'ページ操作', 3, 'メニュークリック処理', 'WebAutomation.Click BrowserInstance: browser Control: menuButton', 'メニューボタン押下', 'automated'],
  
  // フォーム入力系 - PopulateTextField
  [3, 'フォーム入力', 1, 'ユーザー名入力処理', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: usernameField Text: %username%', 'ユーザー名設定', 'automated'],
  [3, 'フォーム入力', 2, 'パスワード入力処理', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: passwordField Text: %password%', 'パスワード設定', 'automated'],
  [3, 'フォーム入力', 3, 'メールアドレス入力処理', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: emailField Text: %email%', 'メールアドレス設定', 'automated'],
  
  // MouseAndKeyboard系 - キーボード操作
  [4, 'キーボード操作', 1, 'テキスト送信処理', 'MouseAndKeyboard.SendKeys TextToSend: "Hello World" DelayBetweenKeystrokes: 100', 'キーボード入力', 'manual'],
  [4, 'キーボード操作', 2, 'エンターキー押下処理', 'MouseAndKeyboard.PressKey KeyToPress: MouseAndKeyboard.Key.Enter', 'エンターキー押下', 'manual'],
  [4, 'キーボード操作', 3, 'ショートカット実行処理', 'MouseAndKeyboard.SendKeys TextToSend: "^c" DelayBetweenKeystrokes: 50', 'コピー操作', 'manual'],
  
  // 制御構文系 - ON ERROR
  [5, 'エラー処理', 1, 'エラーハンドリング開始', 'ON ERROR', 'エラー処理開始', 'static'],
  [5, 'エラー処理', 2, 'エラーメッセージ表示', 'Display.ShowMessageDialog.ShowMessage Title: "Error" Message: "処理中にエラーが発生しました"', 'エラーダイアログ表示', 'static'],
  [5, 'エラー処理', 3, 'エラーハンドリング終了', 'END', 'エラー処理終了', 'static'],
  
  // JSON定義系
  [6, 'JSON定義', 1, 'ボタン要素定義処理', '{"name": "loginButton", "selector": "#login-btn", "type": "button"}', 'ログインボタン定義', 'static'],
  [6, 'JSON定義', 2, 'フォーム要素定義処理', '{"name": "userForm", "fields": [{"name": "username", "selector": "#user"}]}', 'ユーザーフォーム定義', 'static'],
  [6, 'JSON定義', 3, 'テーブル要素定義処理', '{"name": "resultTable", "selector": ".data-table", "columns": ["id", "name"]}', '結果テーブル定義', 'static'],
  
  // 業務処理系 - 具体的な業務内容
  [7, '売上管理', 1, '売上データベース検索', 'Database.ExecuteSQL ConnectionString: %dbConn% SQLStatement: "SELECT * FROM sales WHERE date = ?"', '日次売上取得', 'dynamic'],
  [7, '売上管理', 2, '売上金額計算処理', 'Variables.CalculateVariable Variable: %totalSales% Expression: %price% * %quantity%', '売上金額算出', 'dynamic'],
  [7, '売上管理', 3, '売上レポート出力処理', 'Excel.WriteToExcel.WriteCell Instance: %xlApp% Value: %totalSales% Column: "A" Row: 1', '売上レポート出力', 'dynamic'],
  
  // 顧客管理系
  [8, '顧客管理', 1, '顧客データ抽出処理', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: customerInfo ExtractedData: %customerData%', '顧客データ抽出', 'automated'],
  [8, '顧客管理', 2, '顧客名称更新処理', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: customerName Text: %newCustomerName%', '顧客名更新', 'automated'],
  [8, '顧客管理', 3, '顧客情報保存処理', 'WebAutomation.Click BrowserInstance: browser Control: saveButton', '変更内容保存', 'automated'],
  
  // 問題ケース（短い説明文 - AI改善対象）
  [9, '問題ケース', 1, 'クリック処理実行', 'WebAutomation.Click BrowserInstance: browser Control: button', '一般的なボタンクリック', 'manual'],
  [9, '問題ケース', 2, 'テキスト入力実行', 'MouseAndKeyboard.SendKeys TextToSend: "test"', 'テストテキスト入力', 'manual'],
  [9, '問題ケース', 3, '変数設定処理実行', 'Variables.SetVariable Variable: %test% To: "value"', 'テスト変数設定', 'manual'],
  [9, '問題ケース', 4, '条件判定処理実行', 'IF %status% = "active"', 'ステータス判定', 'static'],
  [9, '問題ケース', 5, 'ループ処理実行', 'LOOP %items%', 'アイテムループ', 'static']
];

// テストケース用ExcelファイルにCode Analysisシートを作成
const ws = XLSX.utils.aoa_to_sheet(qualityTestCases);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Code Analysis');

// ファイル保存
XLSX.writeFile(wb, '../test-data/quality-test-cases.xlsx');
console.log('AI品質検証テストケースが作成されました: ../test-data/quality-test-cases.xlsx');
console.log(`総テストケース数: ${qualityTestCases.length - 1}件`);
console.log('検証対象:');
console.log('- LaunchEdge（ブラウザ起動）');
console.log('- PopulateTextField（フィールド入力）');
console.log('- Click（ボタンクリック）');
console.log('- ON ERROR（エラー処理）');
console.log('- 業務特化処理（売上管理、顧客管理）');
console.log('- 短い説明文の改善対象ケース');