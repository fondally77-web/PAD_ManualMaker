const XLSX = require('xlsx');

// PAD AI説明補完機能品質検証テストケース
const padTestCases = [
  // WebAutomation系テストケース
  ['レベル', '処理名', 'ステップ', '説明', 'コード', '備考', '分析方法'],
  
  // ブラウザ起動系
  [1, 'ブラウザ自動化', 1, 'Edge起動', 'WebAutomation.LaunchEdge BrowserInstance: browser WaitForPageLoadTimeout: 30000', '標準ブラウザ', 'manual'],
  [1, 'ブラウザ自動化', 2, 'Chrome起動', 'WebAutomation.LaunchChrome BrowserInstance: browser WaitForPageLoadTimeout: 30000', '高速起動', 'manual'],
  [1, 'ブラウザ自動化', 3, '', 'WebAutomation.LaunchFirefox BrowserInstance: firefox', '', 'manual'],
  
  // ページ操作系
  [2, 'ページ操作', 1, 'ページ移動', 'WebAutomation.GoToWebPage BrowserInstance: browser Url: "https://example.com"', 'サイト遷移', 'automated'],
  [2, 'ページ操作', 2, '要素検索', 'WebAutomation.GetDetailsOfElement BrowserInstance: browser Control: loginButton', 'UI要素取得', 'automated'],
  [2, 'ページ操作', 3, 'クリック実行', 'WebAutomation.Click BrowserInstance: browser Control: submitButton', '送信ボタン押下', 'automated'],
  
  // フォーム入力系
  [3, 'フォーム入力', 1, 'テキスト入力', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: usernameField Text: %username%', 'ユーザー名設定', 'automated'],
  [3, 'フォーム入力', 2, 'パスワード入力', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: passwordField Text: %password%', 'パスワード設定', 'automated'],
  [3, 'フォーム入力', 3, 'ドロップダウン選択', 'WebAutomation.SelectFromDropdown BrowserInstance: browser Control: categorySelect Option: "Option1"', '項目選択', 'automated'],
  
  // データ取得系
  [4, 'データ取得', 1, 'テキスト取得', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: resultText ExtractedData: %result%', '結果データ抽出', 'automated'],
  [4, 'データ取得', 2, 'テーブル取得', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: dataTable ExtractedData: %tableData%', 'テーブルデータ抽出', 'automated'],
  
  // MouseAndKeyboard系テストケース
  [5, 'キーボード操作', 1, 'テキスト送信', 'MouseAndKeyboard.SendKeys TextToSend: "Hello World" DelayBetweenKeystrokes: 100', 'キーボード入力', 'manual'],
  [5, 'キーボード操作', 2, 'キー押下', 'MouseAndKeyboard.PressKey KeyToPress: MouseAndKeyboard.Key.Enter', 'エンターキー押下', 'manual'],
  [5, 'キーボード操作', 3, 'ショートカット', 'MouseAndKeyboard.SendKeys TextToSend: "^c" DelayBetweenKeystrokes: 50', 'コピー操作', 'manual'],
  
  [6, 'マウス操作', 1, 'クリック', 'MouseAndKeyboard.Click Button: MouseAndKeyboard.MouseButton.Left X: 100 Y: 200', '左クリック実行', 'manual'],
  [6, 'マウス操作', 2, 'ダブルクリック', 'MouseAndKeyboard.DoubleClick Button: MouseAndKeyboard.MouseButton.Left X: 150 Y: 250', 'ダブルクリック実行', 'manual'],
  [6, 'マウス操作', 3, 'マウス移動', 'MouseAndKeyboard.MoveMouse X: 300 Y: 400', 'カーソル移動', 'manual'],
  
  // 制御構文系テストケース
  [7, 'エラー処理', 1, 'エラー開始', 'ON ERROR', 'エラーハンドリング開始', 'static'],
  [7, 'エラー処理', 2, 'エラー時処理', 'Display.ShowMessageDialog.ShowMessage Title: "Error" Message: "処理中にエラーが発生しました"', 'エラーメッセージ表示', 'static'],
  [7, 'エラー処理', 3, 'エラー終了', 'END', 'エラーハンドリング終了', 'static'],
  
  [8, '条件分岐', 1, 'IF文開始', 'IF %status% = "success"', '成功判定', 'static'],
  [8, '条件分岐', 2, '成功時処理', 'Variables.SetVariable Variable: %message% To: "処理が完了しました"', 'メッセージ設定', 'static'],
  [8, '条件分岐', 3, 'ELSE文', 'ELSE', '失敗時分岐', 'static'],
  [8, '条件分岐', 4, '失敗時処理', 'Variables.SetVariable Variable: %message% To: "処理に失敗しました"', 'エラーメッセージ設定', 'static'],
  [8, '条件分岐', 5, 'IF文終了', 'END IF', '条件分岐終了', 'static'],
  
  [9, 'ループ処理', 1, 'ループ開始', 'LOOP %items%', 'リスト処理開始', 'static'],
  [9, 'ループ処理', 2, 'ループ内処理', 'Variables.SetVariable Variable: %currentItem% To: %CurrentItem%', '現在項目設定', 'static'],
  [9, 'ループ処理', 3, 'ループ終了', 'END LOOP', 'リスト処理終了', 'static'],
  
  // JSONコントロールリポジトリ系テストケース
  [10, 'JSONリポジトリ', 1, 'コントロール定義', '{"name": "loginButton", "selector": "#login-btn", "type": "button"}', 'ログインボタン定義', 'static'],
  [10, 'JSONリポジトリ', 2, 'フォーム定義', '{"name": "userForm", "fields": [{"name": "username", "selector": "#user"}, {"name": "password", "selector": "#pass"}]}', 'ユーザーフォーム定義', 'static'],
  [10, 'JSONリポジトリ', 3, 'テーブル定義', '{"name": "resultTable", "selector": ".data-table", "columns": ["id", "name", "status"]}', '結果テーブル定義', 'static'],
  
  // 品質検証用の問題ケース（短い説明・空白・不適切な説明）
  [11, '品質検証', 1, '短', 'WebAutomation.Click BrowserInstance: browser Control: button', '', 'manual'],
  [11, '品質検証', 2, '', 'MouseAndKeyboard.SendKeys TextToSend: "test"', '', 'manual'],
  [11, '品質検証', 3, 'a', 'Variables.SetVariable Variable: %test% To: "value"', '', 'manual'],
  [11, '品質検証', 4, '処理', 'ON ERROR', '', 'static'],
  [11, '品質検証', 5, 'アアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアアア', 'END', '非常に長い説明文のテストケース', 'static'],
  
  // 業務特化ケース
  [12, '売上管理', 1, '売上データ検索', 'Database.ExecuteSQL ConnectionString: %dbConn% SQLStatement: "SELECT * FROM sales WHERE date = ?"', '日次売上取得', 'dynamic'],
  [12, '売上管理', 2, '売上計算', 'Variables.CalculateVariable Variable: %totalSales% Expression: %price% * %quantity%', '売上金額算出', 'dynamic'],
  [12, '売上管理', 3, 'レポート生成', 'Excel.WriteToExcel.WriteCell Instance: %xlApp% Value: %totalSales% Column: "A" Row: 1', '売上レポート出力', 'dynamic'],
  
  [13, '顧客管理', 1, '顧客情報取得', 'WebAutomation.ExtractDataFromWebPage BrowserInstance: browser Control: customerInfo ExtractedData: %customerData%', '顧客データ抽出', 'automated'],
  [13, '顧客管理', 2, '顧客情報更新', 'WebAutomation.PopulateTextField BrowserInstance: browser Control: customerName Text: %newCustomerName%', '顧客名更新', 'automated'],
  [13, '顧客管理', 3, '更新保存', 'WebAutomation.Click BrowserInstance: browser Control: saveButton', '変更内容保存', 'automated']
];

// テストケース用ExcelファイルにCode Analysisシートを作成
const ws = XLSX.utils.aoa_to_sheet(padTestCases);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Code Analysis');

// ファイル保存
XLSX.writeFile(wb, '../test-data/pad-quality-test-cases.xlsx');
console.log('PAD品質検証テストケースが作成されました: ../test-data/pad-quality-test-cases.xlsx');
console.log(`総テストケース数: ${padTestCases.length - 1}件`);
console.log('カテゴリ:');
console.log('- WebAutomation系: ブラウザ起動、ページ操作、フォーム入力、データ取得');
console.log('- MouseAndKeyboard系: キーボード・マウス操作');
console.log('- 制御構文: エラー処理、条件分岐、ループ処理');
console.log('- JSONコントロールリポジトリ: UI要素定義');
console.log('- 品質検証ケース: 短い説明、空白、不適切な説明');
console.log('- 業務特化ケース: 売上管理、顧客管理');