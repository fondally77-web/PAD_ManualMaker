import React from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Error as ErrorIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
  BugReport as BugReportIcon,
} from '@mui/icons-material';

interface ErrorDisplayProps {
  error: string | Error;
  onRetry?: () => void;
  variant?: 'error' | 'warning';
  showDetails?: boolean;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  onRetry,
  variant = 'error',
  showDetails = false,
}) => {
  const isErrorObject = error instanceof Error;
  const errorMessage = isErrorObject ? error.message : error;
  const errorStack = isErrorObject ? error.stack : undefined;

  const getCommonSolutions = (errorMsg: string): string[] => {
    const solutions: string[] = [];

    if (errorMsg.includes('接続') || errorMsg.includes('connection') || errorMsg.includes('network')) {
      solutions.push('バックエンドサーバーが起動していることを確認してください');
      solutions.push('ネットワーク接続を確認してください');
      solutions.push('ファイアウォールの設定を確認してください');
    }

    if (errorMsg.includes('ファイル') || errorMsg.includes('file')) {
      solutions.push('ファイル形式が正しいか確認してください（.xlsx または .xls）');
      solutions.push('ファイルサイズが10MB以下であることを確認してください');
      solutions.push('ファイルが破損していないか確認してください');
    }

    if (errorMsg.includes('シート') || errorMsg.includes('sheet')) {
      solutions.push('Excelファイルに「Code Analysis」シートが存在することを確認してください');
      solutions.push('シート名の大文字小文字を確認してください');
    }

    if (errorMsg.includes('列') || errorMsg.includes('column')) {
      solutions.push('必須列（レベル、処理名、ステップ、説明、コード）が存在することを確認してください');
      solutions.push('列名が正しいことを確認してください');
    }

    if (solutions.length === 0) {
      solutions.push('ページを再読み込みして再試行してください');
      solutions.push('問題が続く場合は、システム管理者にお問い合わせください');
    }

    return solutions;
  };

  const solutions = getCommonSolutions(errorMessage);

  return (
    <Box sx={{ mt: 2 }}>
      <Alert
        severity={variant}
        icon={variant === 'error' ? <ErrorIcon /> : <WarningIcon />}
        action={
          onRetry && (
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={onRetry}
            >
              再試行
            </Button>
          )
        }
      >
        <AlertTitle>
          {variant === 'error' ? 'エラーが発生しました' : '警告'}
        </AlertTitle>
        <Typography variant="body2" sx={{ mb: 1 }}>
          {errorMessage}
        </Typography>
      </Alert>

      {solutions.length > 0 && (
        <Paper sx={{ mt: 2, p: 2 }} variant="outlined">
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
            <BugReportIcon sx={{ mr: 1 }} />
            解決方法
          </Typography>
          <List dense>
            {solutions.map((solution, index) => (
              <ListItem key={index} disableGutters>
                <ListItemIcon sx={{ minWidth: 32 }}>
                  <Typography variant="body2" color="primary">
                    {index + 1}.
                  </Typography>
                </ListItemIcon>
                <ListItemText
                  primary={solution}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}

      {showDetails && errorStack && (
        <Paper sx={{ mt: 2, p: 2 }} variant="outlined">
          <Typography variant="h6" gutterBottom>
            詳細情報
          </Typography>
          <Typography
            variant="body2"
            component="pre"
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              backgroundColor: 'grey.100',
              p: 1,
              borderRadius: 1,
              maxHeight: 200,
              overflow: 'auto',
            }}
          >
            {errorStack}
          </Typography>
        </Paper>
      )}
    </Box>
  );
};

export default ErrorDisplay;