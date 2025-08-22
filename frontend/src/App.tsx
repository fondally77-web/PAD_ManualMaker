import React, { useState, useCallback } from 'react';
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  AppBar,
  Toolbar,
  Typography,
  Box,
  Snackbar,
  Alert,
} from '@mui/material';
import { Analytics as AnalyticsIcon } from '@mui/icons-material';

import FileUpload from './components/FileUpload';
import AnalysisResult from './components/AnalysisResult';
import ErrorDisplay from './components/ErrorDisplay';
import { analysisService } from './services/api';
import { ProcessingResult, UploadState, ServiceStatusData } from './types/codeAnalysis';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
  typography: {
    fontFamily: [
      'Noto Sans JP',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
  },
});

const App: React.FC = () => {
  const [uploadState, setUploadState] = useState<UploadState>({
    isLoading: false,
    progress: 0,
  });
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const showSnackbar = useCallback((message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const handleCloseSnackbar = useCallback(() => {
    setSnackbar(prev => ({ ...prev, open: false }));
  }, []);

  const handleFileSelect = useCallback((file: File) => {
    setUploadState(prev => ({
      ...prev,
      result: undefined,
      error: undefined,
    }));
    showSnackbar(`ファイル「${file.name}」が選択されました`, 'info');
  }, [showSnackbar]);

  // AI機能の利用可能性をチェック
  React.useEffect(() => {
    const checkAIAvailability = async () => {
      try {
        const response = await analysisService.getStatus();
        if (response.success && response.data) {
          const statusData = response.data as ServiceStatusData;
          if (statusData.aiFeatures?.available) {
            setAiAvailable(true);
          }
        }
      } catch (error) {
        console.warn('AI availability check failed:', error);
      }
    };

    checkAIAvailability();
  }, []);

  const handleUpload = useCallback(async (file: File, enableAI = false) => {
    setUploadState(prev => ({
      ...prev,
      isLoading: true,
      progress: 0,
      error: undefined,
      result: undefined,
    }));

    try {
      const response = await analysisService.uploadAndAnalyze(
        file,
        {
          enableAI,
          onProgress: (progress) => {
            setUploadState(prev => ({
              ...prev,
              progress,
            }));
          }
        }
      );

      if (response.success && response.data) {
        const processingResult = response.data as ProcessingResult;
        setUploadState(prev => ({
          ...prev,
          isLoading: false,
          result: processingResult,
        }));

        if (processingResult.success) {
          showSnackbar('ファイルの解析が完了しました', 'success');
        } else {
          showSnackbar('ファイルの解析中にエラーが発生しました', 'warning');
        }
      } else {
        throw new Error(response.message || 'アップロードに失敗しました');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'アップロード中にエラーが発生しました';
      setUploadState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      showSnackbar(errorMessage, 'error');
    }
  }, [showSnackbar]);

  const handleRetry = useCallback(() => {
    setUploadState(prev => ({
      ...prev,
      error: undefined,
    }));
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ flexGrow: 1 }}>
        <AppBar position="static">
          <Toolbar>
            <AnalyticsIcon sx={{ mr: 2 }} />
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              PAD運用マニュアル自動生成システム
            </Typography>
            <Typography variant="body2">
              v1.0.0
            </Typography>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom align="center">
            コード解析ファイルアップロード
          </Typography>
          
          <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 4 }}>
            Excel形式のコード解析ファイルをアップロードして、自動解析を実行します
          </Typography>

          <FileUpload
            onFileSelect={handleFileSelect}
            onUpload={handleUpload}
            isLoading={uploadState.isLoading}
            progress={uploadState.progress}
            error={uploadState.error}
            aiAvailable={aiAvailable}
          />

          {uploadState.error && (
            <ErrorDisplay
              error={uploadState.error}
              onRetry={handleRetry}
              variant="error"
            />
          )}

          {uploadState.result && (
            <AnalysisResult result={uploadState.result} />
          )}
        </Container>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        >
          <Alert
            onClose={handleCloseSnackbar}
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
};

export default App;