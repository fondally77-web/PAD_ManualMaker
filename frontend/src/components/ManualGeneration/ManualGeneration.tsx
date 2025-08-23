import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  Divider
} from '@mui/material';
import {
  Description as DescriptionIcon,
  Download as DownloadIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';

interface ManualGenerationProps {
  analysisData: any;
  onManualGenerated?: (success: boolean) => void;
}

interface GenerationStatus {
  status: 'idle' | 'generating' | 'completed' | 'error';
  progress: number;
  message: string;
  downloadUrl?: string;
}

const ManualGeneration: React.FC<ManualGenerationProps> = ({
  analysisData,
  onManualGenerated
}) => {
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({
    status: 'idle',
    progress: 0,
    message: 'マニュアル生成準備完了'
  });

  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);

  const handleGenerateManual = async () => {
    setGenerationStatus({
      status: 'generating',
      progress: 0,
      message: 'マニュアル生成を開始しています...'
    });

    try {
      // 進行状況の模擬表示
      const progressSteps = [
        { progress: 10, message: 'PADデータを分析中...' },
        { progress: 30, message: 'フロー概要を生成中...' },
        { progress: 50, message: 'PAD設定を構成中...' },
        { progress: 70, message: '処理フロー詳細を作成中...' },
        { progress: 90, message: '運用手順を生成中...' },
        { progress: 100, message: 'マニュアル生成完了' }
      ];

      for (const step of progressSteps) {
        setGenerationStatus(prev => ({
          ...prev,
          progress: step.progress,
          message: step.message
        }));
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // 実際のAPI呼び出し
      const response = await fetch('/api/analysis/generate-manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          padData: analysisData
        }),
      });

      if (response.ok) {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        
        setGenerationStatus({
          status: 'completed',
          progress: 100,
          message: 'マニュアル生成が完了しました',
          downloadUrl
        });

        onManualGenerated?.(true);
      } else {
        throw new Error(`マニュアル生成に失敗しました: ${response.statusText}`);
      }

    } catch (error) {
      console.error('Manual generation failed:', error);
      setGenerationStatus({
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'マニュアル生成中にエラーが発生しました'
      });
      onManualGenerated?.(false);
    }
  };

  const handleDownload = () => {
    if (generationStatus.downloadUrl) {
      const link = document.createElement('a');
      link.href = generationStatus.downloadUrl;
      link.download = generateFileName();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const generateFileName = (): string => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
    const projectName = analysisData?.fileName 
      ? analysisData.fileName.replace(/\.xlsx?$/i, '') 
      : 'PAD_Manual';
    return `${projectName}_運用マニュアル_${dateStr}_${timeStr}.xlsx`;
  };

  const handlePreviewStructure = () => {
    setPreviewDialogOpen(true);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch('/api/analysis/manual-template');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'PAD運用マニュアルテンプレート.xlsx';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Template download failed:', error);
    }
  };

  const getStatusColor = () => {
    switch (generationStatus.status) {
      case 'generating': return 'info';
      case 'completed': return 'success';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const manualStructure = [
    {
      name: 'フロー概要',
      items: [
        'プロジェクト情報 (名称、概要、対象システム)',
        '実行頻度と総ステップ数',
        '主要フロー一覧',
        'リスク評価と期待効果'
      ]
    },
    {
      name: 'PAD設定',
      items: [
        'グローバル設定 (タイムアウト、リトライ、ログ)',
        '環境設定 (URL、認証情報)',
        '変数定義 (パラメータと初期値)'
      ]
    },
    {
      name: '処理フロー詳細',
      items: [
        '全ステップの詳細情報',
        'アクション、ターゲット、値の説明',
        'エラーハンドリング方法',
        'AI補完された説明文'
      ]
    },
    {
      name: '運用手順',
      items: [
        '実行前準備チェックリスト',
        '監視ポイントと判定基準',
        'トラブルシューティングガイド',
        '実行後処理手順'
      ]
    }
  ];

  return (
    <Box sx={{ mt: 3 }}>
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <DescriptionIcon sx={{ mr: 1, color: 'primary.main' }} />
            <Typography variant="h6" component="h2">
              4シート運用マニュアル生成
            </Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              FON-37で読み込んだPADデータとFON-38でAI補完された説明を活用して、
              4シート構成の運用マニュアルを自動生成します。
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              <Chip 
                icon={<CheckCircleIcon />} 
                label="フロー概要" 
                size="small" 
                color="primary" 
              />
              <Chip 
                icon={<CheckCircleIcon />} 
                label="PAD設定" 
                size="small" 
                color="primary" 
              />
              <Chip 
                icon={<CheckCircleIcon />} 
                label="処理フロー詳細" 
                size="small" 
                color="primary" 
              />
              <Chip 
                icon={<CheckCircleIcon />} 
                label="運用手順" 
                size="small" 
                color="primary" 
              />
            </Box>
          </Box>

          {generationStatus.status !== 'idle' && (
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ flexGrow: 1 }}>
                  {generationStatus.message}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {generationStatus.progress}%
                </Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={generationStatus.progress}
                color={getStatusColor()}
                sx={{ mb: 1 }}
              />
              {generationStatus.status === 'error' && (
                <Alert severity="error" sx={{ mt: 1 }}>
                  {generationStatus.message}
                </Alert>
              )}
              {generationStatus.status === 'completed' && (
                <Alert severity="success" sx={{ mt: 1 }}>
                  マニュアル生成が完了しました。ダウンロードしてご確認ください。
                </Alert>
              )}
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<DescriptionIcon />}
              onClick={handleGenerateManual}
              disabled={generationStatus.status === 'generating' || !analysisData}
            >
              {generationStatus.status === 'generating' ? 'ガイドライン生成中...' : 'マニュアル生成'}
            </Button>

            {generationStatus.status === 'completed' && generationStatus.downloadUrl && (
              <Button
                variant="contained"
                color="success"
                startIcon={<DownloadIcon />}
                onClick={handleDownload}
              >
                ダウンロード
              </Button>
            )}

            <Button
              variant="outlined"
              startIcon={<VisibilityIcon />}
              onClick={handlePreviewStructure}
            >
              構成プレビュー
            </Button>

            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={handleDownloadTemplate}
            >
              テンプレートダウンロード
            </Button>
          </Box>

          {!analysisData && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              マニュアル生成にはPADデータの分析が必要です。まずExcelファイルをアップロードして分析を実行してください。
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 構成プレビューダイアログ */}
      <Dialog
        open={previewDialogOpen}
        onClose={() => setPreviewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>4シート運用マニュアル構成</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            生成されるマニュアルは以下の4シート構成になります：
          </Typography>
          <List>
            {manualStructure.map((sheet, index) => (
              <React.Fragment key={index}>
                <ListItem>
                  <ListItemText
                    primary={
                      <Typography variant="h6" color="primary">
                        {index + 1}. {sheet.name}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ mt: 1 }}>
                        {sheet.items.map((item, itemIndex) => (
                          <Typography key={itemIndex} variant="body2" sx={{ ml: 2, mb: 0.5 }}>
                            • {item}
                          </Typography>
                        ))}
                      </Box>
                    }
                  />
                </ListItem>
                {index < manualStructure.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewDialogOpen(false)}>閉じる</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManualGeneration;