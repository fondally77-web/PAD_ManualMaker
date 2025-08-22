const XLSX = require('xlsx');

// PAD AI説明補完機能品質検証テストケース（修正版）
const padTestCases = [
  // WebAutomation系テストケース
  ['レベル', '処理名', 'ステップ', '説明', 'コード', '備考', '分析方法'],
  
  // ブラウザ起動系（品質検証対象の短い説明）
  [1, 'ブラウザ自動化', 1, 'Edge起動', 'WebAutomation.LaunchEdge BrowserInstance: browser WaitForPageLoadTimeout: 30000', '標準ブラウザ', 'manual'],
  [1, 'ブラウザ自動化', 2, 'Chrome開始', 'WebAutomation.LaunchChrome BrowserInstance: browser WaitForPageLoadTimeout: 30000', '高速起動', 'manual'],
  [1, 'ブラウザ自動化', 3, 'Firefox', 'WebAutomation.LaunchFirefox BrowserInstance: firefox', '', 'manual'],
  
  // ページ操作系
  [2, 'ページ操作', 1, 'ページ移動処理実行', 'WebAutomation.GoToWebPage BrowserInstance: browser Url: "https://example.com"', 'サイト遷移', 'automated'],
  [2, 'ページ操作', 2, '要素検索', 'WebAutomation.GetDetailsOfElement BrowserInstance: browser Control: loginButton', 'UI要素取得', 'automated'],
  [2, 'ページ操作', 3, 'クリック', 'WebAutomation.Click BrowserInstance: browser Control: submitButton', '送信ボタン押下', 'automated'],
  
  // フォーム入力系（品質検証対象）
  [3, 'フォーム入力', 1, '入力', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: usernameField Text: %username%', 'ユーザー名設定', 'automated'],
  [3, 'フォーム入力', 2, 'パス入力', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: passwordField Text: %password%', 'パスワード設定', 'automated'],
  [3, 'フォーム入力', 3, '選択処理', 'WebAutomation.SelectFromDropdown BrowserInstance: browser Control: categorySelect Option: "Option1"', '項目選択', 'automated'],
  
  // データ取得系
  [4, 'データ取得', 1, 'テキスト取得処理実行', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: resultText ExtractedData: %result%', '結果データ抽出', 'automated'],
  [4, 'データ取得', 2, 'テーブル取得', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: dataTable ExtractedData: %tableData%', 'テーブルデータ抽出', 'automated'],
  
  // MouseAndKeyboard系テストケース
  [5, 'キーボード操作', 1, 'テキスト送信処理', 'MouseAndKeyboard.SendKeys TextToSend: "Hello World" DelayBetweenKeystrokes: 100', 'キーボード入力', 'manual'],
  [5, 'キーボード操作', 2, 'キー押下', 'MouseAndKeyboard.PressKey KeyToPress: MouseAndKeyboard.Key.Enter', 'エンターキー押下', 'manual'],
  [5, 'キーボード操作', 3, 'コピー', 'MouseAndKeyboard.SendKeys TextToSend: "^c" DelayBetweenKeystrokes: 50', 'コピー操作', 'manual'],
  
  [6, 'マウス操作', 1, 'クリック処理', 'MouseAndKeyboard.Click Button: MouseAndKeyboard.MouseButton.Left X: 100 Y: 200', '左クリック実行', 'manual'],
  [6, 'マウス操作', 2, 'ダブルクリック処理実行', 'MouseAndKeyboard.DoubleClick Button: MouseAndKeyboard.MouseButton.Left X: 150 Y: 250', 'ダブルクリック実行', 'manual'],
  [6, 'マウス操作', 3, '移動', 'MouseAndKeyboard.MoveMouse X: 300 Y: 400', 'カーソル移動', 'manual'],
  
  // 制御構文系テストケース（品質検証対象）
  [7, 'エラー処理', 1, 'エラー開始処理', 'ON ERROR', 'エラーハンドリング開始', 'static'],
  [7, 'エラー処理', 2, 'メッセージ表示処理実行', 'Display.ShowMessageDialog.ShowMessage Title: "Error" Message: "処理中にエラーが発生しました"', 'エラーメッセージ表示', 'static'],
  [7, 'エラー処理', 3, '終了', 'END', 'エラーハンドリング終了', 'static'],
  
  [8, '条件分岐', 1, '判定開始', 'IF %status% = "success"', '成功判定', 'static'],
  [8, '条件分岐', 2, '設定処理', 'Variables.SetVariable Variable: %message% To: "処理が完了しました"', 'メッセージ設定', 'static'],
  [8, '条件分岐', 3, 'ELSE分岐', 'ELSE', '失敗時分岐', 'static'],
  [8, '条件分岐', 4, 'エラー設定', 'Variables.SetVariable Variable: %message% To: "処理に失敗しました"', 'エラーメッセージ設定', 'static'],
  [8, '条件分岐', 5, '判定終了', 'END IF', '条件分岐終了', 'static'],
  
  [9, 'ループ処理', 1, 'ループ開始処理実行', 'LOOP %items%', 'リスト処理開始', 'static'],
  [9, 'ループ処理', 2, '項目設定', 'Variables.SetVariable Variable: %currentItem% To: %CurrentItem%', '現在項目設定', 'static'],
  [9, 'ループ処理', 3, 'ループ終了処理', 'END LOOP', 'リスト処理終了', 'static'],
  
  // JSONコントロールリポジトリ系テストケース
  [10, 'JSONリポジトリ', 1, 'ボタン定義処理', '{"name": "loginButton", "selector": "#login-btn", "type": "button"}', 'ログインボタン定義', 'static'],
  [10, 'JSONリポジトリ', 2, 'フォーム定義処理実行', '{"name": "userForm", "fields": [{"name": "username", "selector": "#user"}, {"name": "password", "selector": "#pass"}]}', 'ユーザーフォーム定義', 'static'],
  [10, 'JSONリポジトリ', 3, 'テーブル定義処理', '{"name": "resultTable", "selector": ".data-table", "columns": ["id", "name", "status"]}', '結果テーブル定義', 'static'],
  
  // 品質検証用の問題ケース（短い説明）
  [11, '品質検証', 1, '短い説明', 'WebAutomation.Click BrowserInstance: browser Control: button', '', 'manual'],
  [11, '品質検証', 2, 'キー送信', 'MouseAndKeyboard.SendKeys TextToSend: "test"', '', 'manual'],
  [11, '品質検証', 3, '変数設定', 'Variables.SetVariable Variable: %test% To: "value"', '', 'manual'],
  [11, '品質検証', 4, 'エラー処理', 'ON ERROR', '', 'static'],
  [11, '品質検証', 5, '処理終了', 'END', '処理ブロック終了', 'static'],
  
  // 業務特化ケース
  [12, '売上管理', 1, '売上データ検索処理実行', 'Database.ExecuteSQL ConnectionString: %dbConn% SQLStatement: "SELECT * FROM sales WHERE date = ?"', '日次売上取得', 'dynamic'],
  [12, '売上管理', 2, '売上計算処理', 'Variables.CalculateVariable Variable: %totalSales% Expression: %price% * %quantity%', '売上金額算出', 'dynamic'],
  [12, '売上管理', 3, 'レポート生成処理実行', 'Excel.WriteToExcel.WriteCell Instance: %xlApp% Value: %totalSales% Column: "A" Row: 1', '売上レポート出力', 'dynamic'],
  
  [13, '顧客管理', 1, '顧客情報取得処理実行', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: customerInfo ExtractedData: %customerData%', '顧客データ抽出', 'automated'],
  [13, '顧客管理', 2, '顧客情報更新処理', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: customerName Text: %newCustomerName%', '顧客名更新', 'automated'],
  [13, '顧客管理', 3, '更新保存処理実行', 'WebAutomation.Click BrowserInstance: browser Control: saveButton', '変更内容保存', 'automated'],
  
  // 特定のPAD要素テスト
  [14, 'PAD特化機能', 1, 'Excel開く', 'Excel.LaunchExcel.LaunchAndOpenUnderExistingProcess Path: "C:\\data\\report.xlsx"', 'Excelファイル開く', 'automated'],
  [14, 'PAD特化機能', 2, 'セル読み取り', 'Excel.ReadFromExcel.ReadCells Instance: %ExcelInstance% StartColumn: "A" StartRow: 1 EndColumn: "C" EndRow: 10', 'データ範囲読み取り', 'automated'],
  [14, 'PAD特化機能', 3, 'ファイル閉じる', 'Excel.Close Instance: %ExcelInstance%', 'Excelファイル閉じる', 'automated']
];

// テストケース用ExcelファイルにCode Analysisシートを作成
const ws = XLSX.utils.aoa_to_sheet(padTestCases);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Code Analysis');

// ファイル保存
XLSX.writeFile(wb, '../test-data/pad-quality-test-cases-v2.xlsx');
console.log('PAD品質検証テストケース（修正版）が作成されました: ../test-data/pad-quality-test-cases-v2.xlsx');
console.log(`総テストケース数: ${padTestCases.length - 1}件`);
console.log('品質検証ポイント:');
console.log('- 短い説明文（5-9文字）の改善');
console.log('- 長い説明文（20文字超）の最適化');
console.log('- PAD特有のコード構文の理解度');
console.log('- 業務用語の適切な変換');
console.log('- 20文字制限内での情報密度維持');