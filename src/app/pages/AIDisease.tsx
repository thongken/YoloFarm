import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Camera, Upload, Image as ImageIcon, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

interface DiagnosisResult {
  disease: string;
  confidence: number;
  severity: 'healthy' | 'mild' | 'moderate' | 'severe';
  description: string;
  treatment: string;
}

export function AIDisease() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Kích thước ảnh không được vượt quá 10MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedImage) {
      toast.error('Vui lòng chọn ảnh trước khi phân tích');
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    // Simulate AI analysis - In real app, send to backend AI model
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Mock result
    const mockResults: DiagnosisResult[] = [
      {
        disease: 'Bệnh đốm lá',
        confidence: 92.5,
        severity: 'moderate',
        description: 'Lá bị nhiễm nấm gây đốm. Thường xuất hiện khi độ ẩm cao và thông gió kém.',
        treatment: 'Cắt bỏ lá bị bệnh, phun thuốc fungicide, cải thiện thông gió và giảm độ ẩm.',
      },
      {
        disease: 'Sâu đục thân',
        confidence: 88.3,
        severity: 'severe',
        description: 'Sâu bọ xâm nhập vào thân cây gây hại nghiêm trọng. Cây có thể chết nếu không xử lý kịp thời.',
        treatment: 'Dùng thuốc trừ sâu chuyên dụng, loại bỏ phần thân bị nhiễm, tăng cường dinh dưỡng cho cây.',
      },
      {
        disease: 'Cây khỏe mạnh',
        confidence: 95.8,
        severity: 'healthy',
        description: 'Cây không có dấu hiệu bệnh hại, phát triển tốt với màu sắc lá xanh tươi.',
        treatment: 'Tiếp tục chăm sóc theo quy trình hiện tại. Bổ sung phân bón định kỳ.',
      },
      {
        disease: 'Thiếu dinh dưỡng',
        confidence: 85.2,
        severity: 'mild',
        description: 'Lá vàng hoặc nhạt màu do thiếu nitơ, phốt pho hoặc các chất dinh dưỡng khác.',
        treatment: 'Bổ sung phân NPK, kiểm tra và điều chỉnh pH đất, tưới nước đủ ẩm.',
      },
    ];

    const randomResult = mockResults[Math.floor(Math.random() * mockResults.length)];
    setResult(randomResult);
    setIsAnalyzing(false);
    
    toast.success('Phân tích hoàn tất!');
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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Chẩn đoán bệnh lý AI</h2>
        <p className="text-gray-500 mt-1">Sử dụng Deep Learning để nhận diện bệnh trên cây trồng</p>
      </div>

      {/* Image Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle>Tải ảnh cây trồng</CardTitle>
          <CardDescription>
            Chụp ảnh trực tiếp hoặc chọn từ thư viện
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!selectedImage ? (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-12">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                    <ImageIcon className="w-10 h-10 text-gray-400" />
                  </div>
                </div>
                
                <div>
                  <p className="text-gray-600 font-medium mb-1">Chọn ảnh để bắt đầu phân tích</p>
                  <p className="text-sm text-gray-400">Hỗ trợ JPG, PNG (tối đa 10MB)</p>
                </div>

                <div className="flex justify-center gap-3">
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    onClick={() => cameraInputRef.current?.click()}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Chụp ảnh
                  </Button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Chọn từ thư viện
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-lg overflow-hidden border border-gray-200">
                <img
                  src={selectedImage}
                  alt="Selected plant"
                  className="w-full h-auto max-h-96 object-contain bg-gray-50"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang phân tích...
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 mr-2" />
                      Chẩn đoán
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedImage(null);
                    setResult(null);
                  }}
                >
                  Chọn ảnh khác
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Progress */}
      {isAnalyzing && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="py-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                <span className="font-medium text-blue-900">Đang phân tích hình ảnh với mô hình AI...</span>
              </div>
              <Progress value={66} className="h-2" />
              <p className="text-sm text-blue-700">
                Hệ thống đang sử dụng Deep Learning để nhận diện bệnh lý trên cây trồng
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diagnosis Result */}
      {result && (
        <Card className="border-2 border-green-200">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-xl">Kết quả chẩn đoán</CardTitle>
                <CardDescription>Phân tích từ mô hình AI</CardDescription>
              </div>
              {result.severity === 'healthy' ? (
                <CheckCircle className="w-8 h-8 text-green-500" />
              ) : (
                <AlertCircle className="w-8 h-8 text-orange-500" />
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Disease Name */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-2xl font-bold text-gray-900">{result.disease}</h3>
                <Badge className={`${getSeverityColor(result.severity)} text-white`}>
                  {getSeverityText(result.severity)}
                </Badge>
              </div>
            </div>

            {/* Confidence */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Độ tin cậy</span>
                <span className="text-sm font-bold text-green-600">{result.confidence}%</span>
              </div>
              <Progress value={result.confidence} className="h-2" />
            </div>

            {/* Description */}
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-700 mb-1">Mô tả</p>
              <p className="text-gray-600">{result.description}</p>
            </div>

            {/* Treatment */}
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm font-medium text-green-900 mb-1">Phương pháp xử lý</p>
              <p className="text-green-800">{result.treatment}</p>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t">
              <Button variant="outline" className="flex-1">
                Lưu kết quả
              </Button>
              <Button variant="outline" className="flex-1">
                Chia sẻ
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <div className="flex gap-3">
            <Camera className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-2">Hướng dẫn chụp ảnh để có kết quả tốt nhất:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Chụp ảnh rõ nét, có đủ ánh sáng</li>
                <li>Tập trung vào phần lá hoặc thân cây có dấu hiệu bệnh</li>
                <li>Tránh chụp quá xa hoặc bị mờ</li>
                <li>Một ảnh chỉ nên chứa một loại cây</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
