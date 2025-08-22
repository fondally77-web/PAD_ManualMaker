const XLSX = require('xlsx');

const testData = [
  ['レベル', '処理名', 'ステップ', '説明', 'コード', '備考', '分析方法'],
  [1, 'ユーザー認証', 1, 'ログイン画面の表示', 'function showLogin() { return <LoginForm />; }', '基本認証', 'manual'],
  [1, 'ユーザー認証', 2, 'ユーザー名パスワード検証', 'function validateUser(username, password) { return auth.verify(username, password); }', '', 'automated'],
  [2, 'データ取得', 1, 'データベース接続', 'const db = new Database(connectionString);', '接続プール使用', 'static'],
  [2, 'データ取得', 2, 'クエリ実行', 'const result = db.query("SELECT * FROM users WHERE id = ?", [userId]);', 'パラメータ化クエリ', 'dynamic'],
  [3, 'レポート生成', 1, 'テンプレート読み込み', 'const template = fs.readFileSync("report-template.xlsx");', '', 'manual']
];

const ws = XLSX.utils.aoa_to_sheet(testData);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Code Analysis');

XLSX.writeFile(wb, '../test-data/sample-codeanalysis.xlsx');
console.log('テストExcelファイルが作成されました: ../test-data/sample-codeanalysis.xlsx');