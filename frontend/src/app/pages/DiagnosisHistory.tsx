import { useEffect, useState } from 'react';
import { Calendar, Eye, Image as ImageIcon, Loader2, RefreshCw, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';

interface DiagnosisOut {
  id: number;
  image_url: string;
  disease_name: string;
  confidence: number;
  severity: string;
  description: string;
  treatment: string;
  inference_time_ms: number;
  created_at: string;
}

interface DiagnosisListOut {
  items: DiagnosisOut[];
  total: number;
}

function getSeverityColor(severity: string) {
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
}

function getSeverityText(severity: string) {
  switch (severity) {
    case 'healthy':
      return 'Khoe manh';
    case 'mild':
      return 'Nhe';
    case 'moderate':
      return 'Trung binh';
    case 'severe':
      return 'Nghiem trong';
    default:
      return severity || 'Khong xac dinh';
  }
}

export function DiagnosisHistory() {
  const [records, setRecords] = useState<DiagnosisOut[]>([]);
  const [selectedDiagnosis, setSelectedDiagnosis] = useState<DiagnosisOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDiagnoses = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await apiClient.get<DiagnosisListOut>('/v1/diagnoses');
      setRecords(response.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lịch sử chuẩn đoán');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadDiagnoses();
  }, []);

  const openDiagnosisDetail = async (diagnosisId: number) => {
    setIsDetailLoading(true);
    try {
      const detail = await apiClient.get<DiagnosisOut>(`/v1/diagnoses/${diagnosisId}`);
      setSelectedDiagnosis(detail);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết chuẩn đoán');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const averageConfidence =
    records.length > 0
      ? records.reduce((accumulator, record) => accumulator + record.confidence, 0) / records.length
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Lịch sử chuẩn đoán</h2>
          <p className="mt-1 text-gray-500">Theo dõi các kết quả AI đã được lưu trên backend</p>
        </div>
        <Button variant="outline" onClick={() => void loadDiagnoses('refresh')} disabled={isRefreshing}>
          {isRefreshing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Tải lại
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
                <ImageIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng số lần phân tích</p>
                <p className="text-2xl font-bold text-gray-900">{records.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Độ tin cậy trung bình</p>
                <p className="text-2xl font-bold text-blue-600">
                  {(averageConfidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Lần gần nhất</p>
                <p className="text-sm font-semibold text-gray-900">
                  {records[0] ? new Date(records[0].created_at).toLocaleString('vi-VN') : 'Chưa có'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách chuẩn đoán</CardTitle>
          <CardDescription>
            Dữ liệu bên dưới được tải trực tiếp từ API danh sách chuẩn đoán
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Đang tải lịch sử chuẩn đoán...
            </div>
          ) : records.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              <ImageIcon className="mx-auto mb-4 h-12 w-12 text-gray-300" />
              <p>Chưa có kết quả chuẩn đoán nào được lưu.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {records.map((record) => (
                <div
                  key={record.id}
                  className="rounded-lg border p-4 transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 md:flex-row">
                    <div className="h-28 w-full overflow-hidden rounded-lg bg-gray-100 md:w-36">
                      <img
                        src={record.image_url}
                        alt={record.disease_name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 space-y-3">
                      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {record.disease_name}
                            </h3>
                            <Badge className={`${getSeverityColor(record.severity)} text-white`}>
                              {getSeverityText(record.severity)}
                            </Badge>
                          </div>
                          <p className="mt-1 text-sm text-gray-500">
                            {new Date(record.created_at).toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <div className="text-sm font-medium text-green-600">
                          {(record.confidence * 100).toFixed(1)}%
                        </div>
                      </div>

                      <p className="line-clamp-2 text-sm text-gray-600">
                        {record.description || 'Chưa có mô tả chi tiết cho kết quả này.'}
                      </p>

                      <div className="flex items-center justify-between gap-4 border-t pt-3">
                        <p className="text-xs text-gray-500">
                          Thời gian suy luận: {record.inference_time_ms} ms
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void openDiagnosisDetail(record.id)}
                          disabled={isDetailLoading}
                        >
                          {isDetailLoading && selectedDiagnosis?.id !== record.id ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <Eye className="mr-2 h-4 w-4" />
                          )}
                          Xem chi tiết
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={selectedDiagnosis !== null} onOpenChange={(open) => !open && setSelectedDiagnosis(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Chi tiết chuẩn đoán</DialogTitle>
            <DialogDescription>
              Xem lại kết quả AI và thông tin xử lý đã được lưu
            </DialogDescription>
          </DialogHeader>

          {selectedDiagnosis ? (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-lg border bg-gray-50">
                <img
                  src={selectedDiagnosis.image_url}
                  alt={selectedDiagnosis.disease_name}
                  className="max-h-[420px] w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-xl font-semibold text-gray-900">
                  {selectedDiagnosis.disease_name}
                </h3>
                <Badge className={`${getSeverityColor(selectedDiagnosis.severity)} text-white`}>
                  {getSeverityText(selectedDiagnosis.severity)}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-500">Độ tin cậy</p>
                    <p className="text-2xl font-bold text-green-600">
                      {(selectedDiagnosis.confidence * 100).toFixed(1)}%
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-500">Thời gian suy luận</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {selectedDiagnosis.inference_time_ms} ms
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-500">Thời điểm lưu</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {new Date(selectedDiagnosis.created_at).toLocaleString('vi-VN')}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="mb-1 text-sm font-medium text-gray-700">Mô tả</p>
                <p className="text-sm text-gray-600">
                  {selectedDiagnosis.description || 'Chưa có mô tả chi tiết.'}
                </p>
              </div>

              <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                <p className="mb-1 text-sm font-medium text-green-900">Hướng xử lý</p>
                <p className="text-sm text-green-800">
                  {selectedDiagnosis.treatment || 'Chưa có khuyến nghị xử lý.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-12 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Đang tải chi tiết...
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
