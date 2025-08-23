# PAD運用マニュアル自動生成システム - インストールガイド

## 🎯 インストール概要

**システム名**: PAD運用マニュアル自動生成システム v1.0.0  
**所要時間**: 約30分 (環境構築含む)  
**難易度**: 中級 (IT管理者向け)

---

## 📋 前提条件確認

### システム要件
```
OS: Windows 10/11, Windows Server 2019/2022
CPU: 4コア以上推奨
メモリ: 8GB以上必須 (16GB推奨)
ディスク: 5GB以上の空き容量
```

### 必須ソフトウェア
- **Node.js**: v18.0以降 [Download](https://nodejs.org/)
- **npm**: v9.0以降 (Node.js同梱)
- **PAD Desktop**: v2.23.0以降
- **Microsoft Edge**: 最新版
- **Git**: v2.30以降 (開発環境の場合)

### 事前確認コマンド
```bash
# Node.js バージョン確認
node --version
# v18.0以降であることを確認

# npm バージョン確認  
npm --version
# v9.0以降であることを確認

# PAD Desktop確認
# PAD Desktop を起動し、バージョン情報を確認
```

---

## 📦 パッケージダウンロード・展開

### Step 1: リリースパッケージ取得
```bash
# リリースパッケージをダウンロード
# PAD_ManualMaker_v1.0.0_Release.tar.gz (85MB)

# パッケージ展開
tar -xzf PAD_ManualMaker_v1.0.0_Release.tar.gz
cd PAD_ManualMaker
```

### Step 2: ディレクトリ構造確認
```
PAD_ManualMaker/
├── backend/           # バックエンドシステム
├── frontend/          # フロントエンドシステム
├── shared/           # 共有ライブラリ
├── deployment/       # デプロイメント設定
├── backups/         # バックアップ設定
└── *.md            # ドキュメント類
```

---

## 🔧 バックエンドセットアップ

### Step 3: バックエンド依存関係インストール
```bash
cd backend

# 依存関係インストール
npm install

# TypeScript設定確認
npx tsc --version
# Version 5.0以降であることを確認
```

### Step 4: 環境変数設定
```bash
# 環境変数テンプレートコピー
cp .env.example .env

# .env ファイルを編集
notepad .env
```

**環境変数設定例**:
```bash
# サーバー設定
PORT=3002
NODE_ENV=production

# AI API設定 (OpenAI)
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_MODEL=gpt-3.5-turbo
OPENAI_MAX_TOKENS=1000

# Azure設定 (オプション)
AZURE_CLIENT_ID=your-azure-client-id
AZURE_CLIENT_SECRET=your-azure-client-secret
AZURE_TENANT_ID=your-azure-tenant-id

# セキュリティ設定
JWT_SECRET=your-secure-jwt-secret-key-here
SESSION_SECRET=your-session-secret-here

# ファイル設定
UPLOAD_MAX_SIZE=10485760
TEMP_DIR=./temp
BACKUP_DIR=./backups
```

### Step 5: バックエンドビルド・起動テスト
```bash
# TypeScriptビルド
npm run build

# 起動テスト
npm run dev
```

**成功確認**:
```
✅ Server running on port 3002
✅ TypeScript compilation successful
✅ Database connection established
✅ All services initialized
```

---

## 🎨 フロントエンドセットアップ

### Step 6: フロントエンド依存関係インストール
```bash
cd ../frontend

# 依存関係インストール
npm install

# React バージョン確認
npm list react
# v18.0以降であることを確認
```

### Step 7: フロントエンド環境変数設定
```bash
# 環境変数ファイル作成
echo "REACT_APP_API_BASE_URL=http://localhost:3002" > .env
echo "REACT_APP_MAX_FILE_SIZE=10485760" >> .env
echo "REACT_APP_SUPPORTED_FORMATS=.xlsx,.xls" >> .env
```

### Step 8: フロントエンドビルド・起動テスト
```bash
# 開発サーバー起動
npm start

# または本番ビルド
npm run build
```

**成功確認**:
```
✅ React development server started
✅ Application available at http://localhost:3000
✅ Hot reload enabled
✅ TypeScript compilation successful
```

---

## 🔗 システム統合確認

### Step 9: 統合動作テスト
1. **フロントエンド確認**
   - ブラウザで `http://localhost:3000` にアクセス
   - ファイルアップロード画面が表示されることを確認

2. **バックエンド接続確認**
   ```bash
   curl http://localhost:3002/health
   ```
   
   **期待レスポンス**:
   ```json
   {
     "status": "ok",
     "timestamp": "2025-08-22T...",
     "services": {
       "excelService": "ok",
       "aiService": "ok",
       "manualGeneration": "ok"
     }
   }
   ```

3. **完全フロー動作確認**
   - サンプルExcelファイルをアップロード
   - FON-37（読み込み・検証）実行確認
   - FON-38（AI補完）実行確認  
   - FON-39（4シートマニュアル生成）実行確認

---

## 🔐 セキュリティ設定

### Step 10: Azure AD統合設定 (オプション)
```bash
# Azure CLIインストール (管理者権限)
npm install -g @azure/cli

# Azure ログイン
az login

# アプリケーション登録
az ad app create --display-name "PAD Manual Maker"
```

### Step 11: HTTPS設定 (本番環境)
```bash
# SSL証明書設置 (Let's Encrypt使用例)
sudo certbot --nginx -d your-domain.com

# nginx設定更新
sudo nano /etc/nginx/sites-available/pad-manual-maker
```

**nginx設定例**:
```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;
    
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api/ {
        proxy_pass http://localhost:3002;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 🗄️ データベース・ストレージ設定

### Step 12: ファイルストレージ準備
```bash
# 必要ディレクトリ作成
mkdir -p uploads temp backups logs

# 権限設定 (Linux/macOS)
chmod 755 uploads temp backups logs
chmod 644 logs/*.log

# Windows権限設定
icacls uploads /grant Users:(OI)(CI)M
icacls temp /grant Users:(OI)(CI)M
icacls backups /grant Users:(OI)(CI)M
```

### Step 13: バックアップ設定
```bash
# バックアップスクリプト配置
cp deployment/backup-script.sh /etc/cron.daily/
chmod +x /etc/cron.daily/backup-script.sh

# バックアップ設定確認
./deployment/backup-script.sh --test
```

---

## 🚀 本番環境デプロイ

### Step 14: 本番環境最適化設定
```bash
# 本番環境変数設定
export NODE_ENV=production

# PM2 (プロセス管理) インストール
npm install -g pm2

# アプリケーション起動設定
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

**ecosystem.config.js例**:
```javascript
module.exports = {
  apps: [
    {
      name: 'pad-manual-backend',
      script: './dist/server.js',
      cwd: './backend',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3002
      }
    },
    {
      name: 'pad-manual-frontend',
      script: 'serve',
      args: '-s build -l 3000',
      cwd: './frontend',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
```

### Step 15: 監視・ログ設定
```bash
# ログローテーション設定
sudo nano /etc/logrotate.d/pad-manual-maker
```

**ログローテーション設定**:
```
/path/to/PAD_ManualMaker/backend/logs/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    create 644 nodeuser nodeuser
    postrotate
        pm2 reload pad-manual-backend
    endscript
}
```

---

## ✅ インストール完了確認

### Step 16: 最終動作確認チェックリスト

#### システム基本動作
- [ ] バックエンドサーバー正常起動 (ポート3002)
- [ ] フロントエンドサーバー正常起動 (ポート3000)
- [ ] ヘルスチェックAPI正常応答 (`/health`)
- [ ] ファイルアップロード機能動作
- [ ] エラーハンドリング正常動作

#### FON-37 Excel読み込み・検証
- [ ] .xlsxファイル正常読み込み
- [ ] 日本語・英語列ヘッダー認識
- [ ] データ検証機能動作
- [ ] エラーレポート生成確認

#### FON-38 AI説明補完  
- [ ] OpenAI API接続確認
- [ ] PAD辞書マッチング動作
- [ ] フォールバック処理動作
- [ ] 品質評価スコア算出

#### FON-39 4シートマニュアル生成
- [ ] 4シート構造正常生成
- [ ] 動的列幅調整適用
- [ ] タイトル統一・セル結合
- [ ] 最終品質スコア80点以上

#### セキュリティ・運用
- [ ] HTTPS通信設定 (本番環境)
- [ ] 認証システム動作 (Azure AD)
- [ ] ログファイル正常生成
- [ ] バックアップ機能動作

---

## 🆘 トラブルシューティング

### よくある問題と解決法

#### インストール時エラー
**問題**: `npm install` でエラー発生  
**解決**: 
```bash
# npm キャッシュクリア
npm cache clean --force

# Node.js バージョン確認・更新
nvm install node
nvm use node
```

#### ポート競合エラー
**問題**: `Port 3002 is already in use`  
**解決**:
```bash
# ポート使用プロセス確認
netstat -ano | findstr :3002

# プロセス終了 (Windows)
taskkill /PID <PID番号> /F

# 代替ポート使用
export PORT=3003
```

#### ファイルアップロードエラー  
**問題**: ファイルアップロードが失敗  
**解決**:
```bash
# アップロードディレクトリ権限確認
ls -la uploads/
chmod 755 uploads/

# ディスク容量確認
df -h
```

#### AI API接続エラー
**問題**: OpenAI API接続失敗  
**解決**:
1. API キー確認: `.env`ファイルの`OPENAI_API_KEY`
2. ネットワーク確認: `curl https://api.openai.com/v1/models`
3. フォールバック確認: パターンベース処理動作確認

---

## 📞 サポート・ヘルプ

### ドキュメント参照
- **詳細設定**: `DEPLOYMENT_CHECKLIST.md`
- **システム仕様**: `SYSTEM_HANDOVER_DOCUMENT.md`  
- **API仕様**: `backend/docs/api-specification.md`
- **リリース情報**: `RELEASE_NOTES_v1.0.0.md`

### ログ確認コマンド
```bash
# リアルタイムログ確認
tail -f backend/logs/app.log
tail -f backend/logs/error.log

# システム状態確認
pm2 status
pm2 logs pad-manual-backend

# ディスク・メモリ使用量確認
df -h
free -h
```

### 緊急時対応
- **システム停止**: `pm2 stop all`
- **システム再起動**: `pm2 restart all`
- **バックアップ復元**: `./deployment/restore-backup.sh [backup-date]`

---

## 🎉 インストール完了

**🌟 PAD運用マニュアル自動生成システム v1.0.0 インストール完了！**

**アクセス先**:
- **フロントエンド**: http://localhost:3000
- **バックエンドAPI**: http://localhost:3002  
- **ヘルスチェック**: http://localhost:3002/health

**次のステップ**:
1. 管理者アカウント設定
2. 初回Excelファイルアップロードテスト
3. 運用手順確認・スタッフトレーニング
4. 定期バックアップ・監視設定確認

---

*インストールガイド v1.0.0*  
*最終更新: 2025-08-22*

**🚀 本格運用を開始してください！**