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
  Button,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  AutoAwesome as AutoAwesomeIcon,
  ThumbUp as ThumbUpIcon,
  ThumbDown as ThumbDownIcon,
  Info as InfoIcon,
  Psychology as PsychologyIcon,
  CompareArrows as CompareArrowsIcon,
} from '@mui/icons-material';
import { AIEnhancementResult } from '../../types/codeAnalysis';

interface AIEnhancementProps {
  enhancements: AIEnhancementResult[];
  onApplyEnhancement?: (row: number, description: string) => void;
}

const AIEnhancement: React.FC<AIEnhancementProps> = ({
  enhancements,
  onApplyEnhancement,
}) => {
  const [selectedEnhancement, setSelectedEnhancement] = useState<AIEnhancementResult | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleViewDetails = (enhancement: AIEnhancementResult) => {
    setSelectedEnhancement(enhancement);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedEnhancement(null);
  };

  const handleApply = (enhancement: AIEnhancementResult) => {
    if (onApplyEnhancement) {
      onApplyEnhancement(enhancement.row, enhancement.suggestedDescription);
    }
  };

  const getConfidenceColor = (confidence: number): 'error' | 'warning' | 'info' | 'success' => {
    if (confidence >= 0.8) return 'success';
    if (confidence >= 0.6) return 'info';
    if (confidence >= 0.4) return 'warning';
    return 'error';
  };

  const getConfidenceLabel = (confidence: number): string => {
    if (confidence >= 0.8) return '高信頼度';
    if (confidence >= 0.6) return '中信頼度';
    if (confidence >= 0.4) return '低信頼度';
    return '要確認';
  };

  const appliedCount = enhancements.filter(e => e.applied).length;
  const avgConfidence = enhancements.length > 0 
    ? enhancements.reduce((sum, e) => sum + e.confidence, 0) / enhancements.length 
    : 0;

  if (enhancements.length === 0) {
    return (
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <AutoAwesomeIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            AI説明補完
          </Typography>
          <Typography color="text.secondary">
            説明の改善が必要な項目はありませんでした。
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box sx={{ mt: 3 }}>
      {/* サマリーカード */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <AutoAwesomeIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            AI説明補完結果
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={3}>
              <Typography variant="body2" color="text.secondary">
                改善対象
              </Typography>
              <Typography variant="h4" color="primary">
                {enhancements.length}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="body2" color="text.secondary">
                自動適用
              </Typography>
              <Typography variant="h4" color="success.main">
                {appliedCount}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="body2" color="text.secondary">
                平均信頼度
              </Typography>
              <Typography variant="h4" color={`${getConfidenceColor(avgConfidence)}.main`}>
                {(avgConfidence * 100).toFixed(0)}%
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Box>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  処理状況
                </Typography>
                <LinearProgress 
                  variant="determinate" 
                  value={(appliedCount / enhancements.length) * 100}
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {appliedCount} / {enhancements.length} 完了
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* 改善一覧 */}
      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="h6">
            説明改善提案 ({enhancements.length}件)
          </Typography>
        </AccordionSummary>
        <AccordionDetails>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>行</TableCell>
                  <TableCell>状態</TableCell>
                  <TableCell>元の説明</TableCell>
                  <TableCell>改善提案</TableCell>
                  <TableCell>信頼度</TableCell>
                  <TableCell>操作</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {enhancements.map((enhancement, index) => (
                  <TableRow key={index}>
                    <TableCell>{enhancement.row}</TableCell>
                    <TableCell>
                      <Chip
                        label={enhancement.applied ? '適用済み' : '未適用'}
                        color={enhancement.applied ? 'success' : 'default'}
                        size="small"
                        icon={enhancement.applied ? <ThumbUpIcon /> : undefined}
                      />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>
                      <Typography variant="body2" sx={{ 
                        wordBreak: 'break-all',
                        color: enhancement.applied ? 'text.secondary' : 'text.primary'
                      }}>
                        {enhancement.originalDescription}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>
                      <Typography variant="body2" sx={{ 
                        wordBreak: 'break-all',
                        fontWeight: enhancement.applied ? 'bold' : 'normal',
                        color: enhancement.applied ? 'success.main' : 'text.primary'
                      }}>
                        {enhancement.suggestedDescription}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip
                          label={getConfidenceLabel(enhancement.confidence)}
                          color={getConfidenceColor(enhancement.confidence)}
                          size="small"
                        />
                        <Typography variant="caption" color="text.secondary">
                          {(enhancement.confidence * 100).toFixed(0)}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="詳細を表示">
                          <IconButton
                            size="small"
                            onClick={() => handleViewDetails(enhancement)}
                          >
                            <InfoIcon />
                          </IconButton>
                        </Tooltip>
                        {!enhancement.applied && onApplyEnhancement && (
                          <Tooltip title="この改善を適用">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleApply(enhancement)}
                            >
                              <ThumbUpIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </AccordionDetails>
      </Accordion>

      {/* 詳細ダイアログ */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PsychologyIcon />
            AI改善提案詳細 (行 {selectedEnhancement?.row})
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedEnhancement && (
            <Box sx={{ mt: 1 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    <CompareArrowsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    比較
                  </Typography>
                  <Paper sx={{ p: 2, mb: 2 }} variant="outlined">
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      元の説明 ({selectedEnhancement.originalDescription.length}文字)
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      {selectedEnhancement.originalDescription}
                    </Typography>
                    <Typography variant="subtitle2" color="success.main" gutterBottom>
                      改善提案 ({selectedEnhancement.suggestedDescription.length}文字)
                    </Typography>
                    <Typography variant="body1" color="success.main" sx={{ fontWeight: 'bold' }}>
                      {selectedEnhancement.suggestedDescription}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="h6" gutterBottom>
                    信頼度
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <Chip
                      label={getConfidenceLabel(selectedEnhancement.confidence)}
                      color={getConfidenceColor(selectedEnhancement.confidence)}
                    />
                    <Typography variant="h6">
                      {(selectedEnhancement.confidence * 100).toFixed(0)}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={selectedEnhancement.confidence * 100}
                    color={getConfidenceColor(selectedEnhancement.confidence)}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="h6" gutterBottom>
                    適用状況
                  </Typography>
                  <Chip
                    label={selectedEnhancement.applied ? '自動適用済み' : '手動確認が必要'}
                    color={selectedEnhancement.applied ? 'success' : 'warning'}
                    icon={selectedEnhancement.applied ? <ThumbUpIcon /> : <ThumbDownIcon />}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    改善理由
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    {selectedEnhancement.reasoning}
                  </Typography>
                </Grid>

                {selectedEnhancement.alternatives.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom>
                      代替案
                    </Typography>
                    <List dense>
                      {selectedEnhancement.alternatives.map((alt, index) => (
                        <ListItem key={index}>
                          <ListItemText
                            primary={alt}
                            secondary={`${alt.length}文字`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedEnhancement && !selectedEnhancement.applied && onApplyEnhancement && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<ThumbUpIcon />}
              onClick={() => {
                handleApply(selectedEnhancement);
                handleCloseDialog();
              }}
            >
              この改善を適用
            </Button>
          )}
          <Button onClick={handleCloseDialog}>
            閉じる
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AIEnhancement;