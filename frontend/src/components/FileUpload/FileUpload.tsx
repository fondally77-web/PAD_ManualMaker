import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Paper,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Alert,
  LinearProgress,
  FormControlLabel,
  Switch,
  Chip,
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Description as DescriptionIcon,
  Delete as DeleteIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onUpload: (file: File, enableAI?: boolean) => Promise<void>;
  isLoading: boolean;
  progress: number;
  error?: string;
  aiAvailable?: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  onUpload,
  isLoading,
  progress,
  error,
  aiAvailable = false,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [enableAI, setEnableAI] = useState<boolean>(aiAvailable);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0]!;
        setSelectedFile(file);
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const handleUpload = async () => {
    if (selectedFile) {
      await onUpload(selectedFile, enableAI);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 600, mx: 'auto' }}>
      <Paper
        {...getRootProps()}
        sx={{
          p: 4,
          border: '2px dashed',
          borderColor: isDragActive ? 'primary.main' : 'grey.300',
          backgroundColor: isDragActive ? 'action.hover' : 'background.default',
          cursor: 'pointer',
          textAlign: 'center',
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: 'action.hover',
          },
        }}
      >
        <input {...getInputProps()} />
        <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
        <Typography variant="h6" gutterBottom>
          {isDragActive
            ? 'ファイルをここにドロップしてください'
            : 'Excelファイルをドラッグ&ドロップ、またはクリックして選択'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          対応形式: .xlsx, .xls (最大10MB)
        </Typography>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {selectedFile && (
        <Paper sx={{ mt: 2, p: 2 }}>
          <Typography variant="h6" gutterBottom>
            選択されたファイル
          </Typography>
          <List>
            <ListItem
              secondaryAction={
                <IconButton edge="end" onClick={handleRemoveFile} disabled={isLoading}>
                  <DeleteIcon />
                </IconButton>
              }
            >
              <DescriptionIcon sx={{ mr: 2, color: 'primary.main' }} />
              <ListItemText
                primary={selectedFile.name}
                secondary={`サイズ: ${formatFileSize(selectedFile.size)}`}
              />
            </ListItem>
          </List>

          {isLoading && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                アップロード中... {progress}%
              </Typography>
              <LinearProgress variant="determinate" value={progress} />
            </Box>
          )}

          {aiAvailable && (
            <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={enableAI}
                    onChange={(e) => setEnableAI(e.target.checked)}
                    disabled={isLoading}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AutoAwesomeIcon />
                    <Typography variant="body2">
                      AI説明補完を使用
                    </Typography>
                    <Chip 
                      label="BETA" 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                    />
                  </Box>
                }
              />
            </Box>
          )}

          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Button
              variant="contained"
              onClick={handleUpload}
              disabled={isLoading}
              startIcon={enableAI ? <AutoAwesomeIcon /> : <CloudUploadIcon />}
              size="large"
              color={enableAI ? 'secondary' : 'primary'}
            >
              {isLoading 
                ? 'アップロード中...' 
                : enableAI 
                  ? 'AI解析を実行' 
                  : 'ファイルを解析'
              }
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default FileUpload;