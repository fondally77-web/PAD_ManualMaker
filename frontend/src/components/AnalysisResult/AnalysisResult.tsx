import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  Grid,
  Card,
  CardContent,
  Button,
  Collapse,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  Code as CodeIcon,
} from '@mui/icons-material';
import { ProcessingResult, ValidationError, CodeAnalysisRow } from '../../types/codeAnalysis';
import AIEnhancement from '../AIEnhancement';
import ManualGeneration from '../ManualGeneration';

interface AnalysisResultProps {
  result: ProcessingResult;
}

const AnalysisResult: React.FC<AnalysisResultProps> = ({ result }) => {
  const [expandedCode, setExpandedCode] = useState<Record<number, boolean>>({});

  const toggleCodeExpansion = (index: number) => {
    setExpandedCode(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getSeverityIcon = (severity: 'error' | 'warning') => {
    return severity === 'error' ? (
      <ErrorIcon color="error" />
    ) : (
      <WarningIcon color="warning" />
    );
  };

  const getSeverityColor = (severity: 'error' | 'warning') => {
    return severity === 'error' ? 'error' : 'warning';
  };

  const formatCode = (code: string, maxLength: number = 100): { display: string; isTruncated: boolean } => {
    if (code.length <= maxLength) {
      return { display: code, isTruncated: false };
    }
    return { display: code.substring(0, maxLength) + '...', isTruncated: true };
  };

  if (!result.success) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        <Typography variant="h6">処理エラー</Typography>
        <Typography>{result.errorMessage || '不明なエラーが発生しました'}</Typography>
      </Alert>
    );
  }

  const { fileInfo, validationResult } = result;

  return (
    <Box sx={{ mt: 3 }}>
      {/* ファイル情報 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <InfoIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            ファイル情報
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2">
                <strong>ファイル名:</strong> {fileInfo?.fileName}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2">
                <strong>対象シート:</strong> {fileInfo?.targetSheet}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2">
                <strong>データ行数:</strong> {fileInfo?.rowCount}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2">
                <strong>列数:</strong> {fileInfo?.columnCount}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* 検証結果サマリー */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <CheckCircleIcon 
              sx={{ 
                mr: 1, 
                verticalAlign: 'middle',
                color: validationResult?.isValid ? 'success.main' : 'error.main'
              }} 
            />
            検証結果
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Chip
              label={validationResult?.isValid ? '検証成功' : '検証失敗'}
              color={validationResult?.isValid ? 'success' : 'error'}
              variant="filled"
            />
            <Chip
              label={`エラー: ${validationResult?.errors.length || 0}件`}
              color={validationResult?.errors.length ? 'error' : 'default'}
              variant="outlined"
            />
            <Chip
              label={`警告: ${validationResult?.warnings.length || 0}件`}
              color={validationResult?.warnings.length ? 'warning' : 'default'}
              variant="outlined"
            />
            <Chip
              label={`データ行: ${validationResult?.data.length || 0}件`}
              color="info"
              variant="outlined"
            />
          </Box>
        </CardContent>
      </Card>

      {/* エラー・警告一覧 */}
      {(validationResult?.errors.length || validationResult?.warnings.length) ? (
        <Accordion sx={{ mb: 3 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="h6">
              検証結果詳細 ({(validationResult?.errors.length || 0) + (validationResult?.warnings.length || 0)}件)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>種別</TableCell>
                    <TableCell>行</TableCell>
                    <TableCell>列</TableCell>
                    <TableCell>値</TableCell>
                    <TableCell>メッセージ</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...(validationResult?.errors || []), ...(validationResult?.warnings || [])].map(
                    (issue: ValidationError, index: number) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            {getSeverityIcon(issue.severity)}
                            <Chip
                              label={issue.severity === 'error' ? 'エラー' : '警告'}
                              color={getSeverityColor(issue.severity)}
                              size="small"
                              sx={{ ml: 1 }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell>{issue.row}</TableCell>
                        <TableCell>{issue.column}</TableCell>
                        <TableCell>
                          <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                            {String(issue.value)}
                          </Typography>
                        </TableCell>
                        <TableCell>{issue.message}</TableCell>
                      </TableRow>
                    )
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </AccordionDetails>
        </Accordion>
      ) : null}

      {/* AI強化結果 */}
      {result.aiEnhancements && result.aiEnhancements.length > 0 && (
        <AIEnhancement enhancements={result.aiEnhancements} />
      )}

      {/* マニュアル生成 */}
      <ManualGeneration 
        analysisData={validationResult?.data ? result : null}
        onManualGenerated={(success) => {
          if (success) {
            console.log('Manual generation completed successfully');
          } else {
            console.error('Manual generation failed');
          }
        }}
      />

      {/* データ一覧 */}
      {validationResult?.data && validationResult.data.length > 0 && (
        <Accordion defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="h6">
              解析データ ({validationResult.data.length}件)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>レベル</TableCell>
                    <TableCell>処理名</TableCell>
                    <TableCell>ステップ</TableCell>
                    <TableCell>説明</TableCell>
                    <TableCell>コード</TableCell>
                    <TableCell>備考</TableCell>
                    <TableCell>分析方法</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {validationResult.data.map((row: CodeAnalysisRow, index: number) => {
                    const { display: codeDisplay, isTruncated } = formatCode(row.code);
                    const isCodeExpanded = expandedCode[index];
                    
                    return (
                      <TableRow key={index}>
                        <TableCell>
                          <Chip label={row.level} color="primary" size="small" />
                        </TableCell>
                        <TableCell>{row.processName}</TableCell>
                        <TableCell>{row.step}</TableCell>
                        <TableCell sx={{ maxWidth: 200 }}>
                          <Typography variant="body2">{row.description}</Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 300 }}>
                          <Box>
                            <Typography
                              variant="body2"
                              component="pre"
                              sx={{
                                fontFamily: 'monospace',
                                fontSize: '0.75rem',
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-all',
                              }}
                            >
                              {isCodeExpanded ? row.code : codeDisplay}
                            </Typography>
                            {isTruncated && (
                              <Button
                                size="small"
                                startIcon={<CodeIcon />}
                                onClick={() => toggleCodeExpansion(index)}
                                sx={{ mt: 1 }}
                              >
                                {isCodeExpanded ? '折りたたむ' : '全て表示'}
                              </Button>
                            )}
                          </Box>
                        </TableCell>
                        <TableCell>{row.note || '-'}</TableCell>
                        <TableCell>
                          {row.analysisMethod && (
                            <Chip label={row.analysisMethod} size="small" variant="outlined" />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </AccordionDetails>
        </Accordion>
      )}
    </Box>
  );
};

export default AnalysisResult;