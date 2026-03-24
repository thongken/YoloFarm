import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { toast } from 'sonner';
import { ThumbsUp, ThumbsDown, Calendar, TrendingUp, Image as ImageIcon } from 'lucide-react';

interface DiagnosisRecord {
  id: string;
  imageUrl: string;
  disease: string;
  confidence: number;
  severity: 'healthy' | 'mild' | 'moderate' | 'severe';
  timestamp: string;
  feedback: 'correct' | 'incorrect' | null;
}

export function DiagnosisHistory() {
  const [records, setRecords] = useState<DiagnosisRecord[]>([
    {
      id: '1',
      imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400',
      disease: 'Bệnh đốm lá',
      confidence: 92.5,
      severity: 'moderate',
      timestamp: '2026-03-14 14:30',
      feedback: 'correct',
    },
    {
      id: '2',
      imageUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400',
      disease: 'Cây khỏe mạnh',
      confidence: 95.8,
      severity: 'healthy',
      timestamp: '2026-03-14 10:15',
      feedback: null,
    },
    {
      id: '3',
      imageUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400',
      disease: 'Sâu đục thân',
      confidence: 88.3,
      severity: 'severe',
      timestamp: '2026-03-13 16:45',
      feedback: 'incorrect',
    },
    {
      id: '4',
      imageUrl: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400',
      disease: 'Thiếu dinh dưỡng',
      confidence: 85.2,
      severity: 'mild',
      timestamp: '2026-03-13 09:20',
      feedback: 'correct',
    },
    {
      id: '5',
      imageUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
      disease: 'Bệnh thối rễ',
      confidence: 78.9,
      severity: 'severe',
      timestamp: '2026-03-12 15:10',
      feedback: null,
    },
  ]);

  const handleFeedback = (id: string, feedback: 'correct' | 'incorrect') => {
    setRecords(records.map(record =>
      record.id === id ? { ...record, feedback } : record
    ));
    toast.success(
      feedback === 'correct'
        ? 'Cảm ơn phản hồi! Kết quả này sẽ giúp cải thiện mô hình AI'
        : 'Phản hồi đã được ghi nhận để huấn luyện lại mô hình'
    );
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'healthy':
        return 'bg-green-500';
      case 'mild':
        return 'bg-yellow-500';
      case 'moderate':
        return 'bg-orange-500';
      case 'severe':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getSeverityText = (severity: string) => {
    switch (severity) {
      case 'healthy':
        return 'Khỏe mạnh';
      case 'mild':
        return 'Nhẹ';
      case 'moderate':
        return 'Trung bình';
      case 'severe':
        return 'Nghiêm trọng';
      default:
        return 'Không xác định';
    }
  };

  const totalRecords = records.length;
  const correctFeedback = records.filter(r => r.feedback === 'correct').length;
  const incorrectFeedback = records.filter(r => r.feedback === 'incorrect').length;
  const averageConfidence = records.reduce((acc, r) => acc + r.confidence, 0) / totalRecords;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Lịch sử chẩn đoán</h2>
        <p className="text-gray-500 mt-1">Xem lại các kết quả phân tích trước đó</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <ImageIcon className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Tổng số ảnh</p>
              <p className="text-2xl font-bold text-gray-900">{totalRecords}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Độ tin cậy TB</p>
              <p className="text-2xl font-bold text-blue-600">{averageConfidence.toFixed(1)}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <ThumbsUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Đánh giá đúng</p>
              <p className="text-2xl font-bold text-green-600">{correctFeedback}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <ThumbsDown className="w-8 h-8 text-red-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Đánh giá sai</p>
              <p className="text-2xl font-bold text-red-600">{incorrectFeedback}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* History List */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách chẩn đoán</CardTitle>
          <CardDescription>
            Nhấn vào biểu tượng để đánh giá độ chính xác của AI
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-4">
              {records.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Chưa có lịch sử chẩn đoán</p>
                  <p className="text-sm text-gray-400 mt-1">Hãy tải ảnh lên để bắt đầu</p>
                </div>
              ) : (
                records.map(record => (
                  <div key={record.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex gap-4">
                      {/* Image */}
                      <div className="w-32 h-32 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                        <img
                          src={record.imageUrl}
                          alt={record.disease}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-lg text-gray-900">{record.disease}</h3>
                              <Badge className={`${getSeverityColor(record.severity)} text-white`}>
                                {getSeverityText(record.severity)}
                              </Badge>
                            </div>
                            
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {record.timestamp}
                              </span>
                              <span className="text-green-600 font-medium">
                                Độ tin cậy: {record.confidence}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Feedback Section */}
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700 mb-2">Kết quả AI có chính xác không?</p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant={record.feedback === 'correct' ? 'default' : 'outline'}
                              onClick={() => handleFeedback(record.id, 'correct')}
                              className={record.feedback === 'correct' ? 'bg-green-600 hover:bg-green-700' : ''}
                            >
                              <ThumbsUp className="w-4 h-4 mr-1" />
                              Đúng
                            </Button>
                            <Button
                              size="sm"
                              variant={record.feedback === 'incorrect' ? 'default' : 'outline'}
                              onClick={() => handleFeedback(record.id, 'incorrect')}
                              className={record.feedback === 'incorrect' ? 'bg-red-600 hover:bg-red-700' : ''}
                            >
                              <ThumbsDown className="w-4 h-4 mr-1" />
                              Sai
                            </Button>
                          </div>
                          
                          {record.feedback && (
                            <p className="text-xs text-gray-500 mt-2">
                              {record.feedback === 'correct'
                                ? '✓ Đã xác nhận chính xác'
                                : '✗ Đã báo cáo kết quả sai'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <div className="flex gap-3">
            <ThumbsUp className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">Tại sao phản hồi quan trọng?</p>
              <p>
                Phản hồi của bạn giúp hệ thống AI học hỏi và cải thiện độ chính xác.
                Những đánh giá này sẽ được sử dụng để huấn luyện lại mô hình, giúp AI
                nhận diện bệnh chính xác hơn trong tương lai.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
