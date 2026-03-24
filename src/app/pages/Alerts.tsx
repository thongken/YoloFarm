import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { toast } from 'sonner';
import { Bell, AlertTriangle, CheckCircle, Settings, Thermometer, Droplets, Sun, Sprout } from 'lucide-react';

interface AlertConfig {
  sensor: string;
  minValue: number;
  maxValue: number;
  enabled: boolean;
}

interface AlertHistory {
  id: string;
  sensor: string;
  message: string;
  value: number;
  timestamp: string;
  severity: 'warning' | 'danger';
}

export function Alerts() {
  const [alertConfigs, setAlertConfigs] = useState<AlertConfig[]>([
    { sensor: 'temperature', minValue: 15, maxValue: 35, enabled: true },
    { sensor: 'humidity', minValue: 40, maxValue: 80, enabled: true },
    { sensor: 'soilMoisture', minValue: 30, maxValue: 70, enabled: true },
    { sensor: 'light', minValue: 300, maxValue: 1000, enabled: false },
  ]);

  const [alertHistory, setAlertHistory] = useState<AlertHistory[]>([
    {
      id: '1',
      sensor: 'temperature',
      message: 'Nhiệt độ vượt ngưỡng an toàn',
      value: 36,
      timestamp: '2026-03-14 14:30',
      severity: 'danger',
    },
    {
      id: '2',
      sensor: 'soilMoisture',
      message: 'Độ ẩm đất thấp hơn mức an toàn',
      value: 28,
      timestamp: '2026-03-14 10:15',
      severity: 'warning',
    },
    {
      id: '3',
      sensor: 'humidity',
      message: 'Độ ẩm không khí quá cao',
      value: 85,
      timestamp: '2026-03-13 18:45',
      severity: 'warning',
    },
  ]);

  const sensorInfo = {
    temperature: { name: 'Nhiệt độ', unit: '°C', icon: Thermometer, color: 'red' },
    humidity: { name: 'Độ ẩm KK', unit: '%', icon: Droplets, color: 'blue' },
    soilMoisture: { name: 'Độ ẩm đất', unit: '%', icon: Sprout, color: 'green' },
    light: { name: 'Ánh sáng', unit: 'lux', icon: Sun, color: 'yellow' },
  };

  const handleConfigChange = (sensor: string, field: 'minValue' | 'maxValue' | 'enabled', value: number | boolean) => {
    setAlertConfigs(alertConfigs.map(config =>
      config.sensor === sensor ? { ...config, [field]: value } : config
    ));
  };

  const handleSaveConfig = () => {
    toast.success('Đã lưu cấu hình cảnh báo');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alert Configuration */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Cấu hình ngưỡng cảnh báo
              </CardTitle>
              <CardDescription>
                Thiết lập giá trị tối thiểu và tối đa cho các cảm biến
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {alertConfigs.map(config => {
                const info = sensorInfo[config.sensor as keyof typeof sensorInfo];
                const Icon = info.icon;
                
                return (
                  <div key={config.sensor} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-5 h-5 text-${info.color}-600`} />
                        <span className="font-medium">{info.name}</span>
                      </div>
                      <Switch
                        checked={config.enabled}
                        onCheckedChange={(checked) => handleConfigChange(config.sensor, 'enabled', checked)}
                      />
                    </div>

                    {config.enabled && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-500">Tối thiểu</Label>
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              value={config.minValue}
                              onChange={(e) => handleConfigChange(config.sensor, 'minValue', parseFloat(e.target.value))}
                              className="h-9"
                            />
                            <span className="text-sm text-gray-500">{info.unit}</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-gray-500">Tối đa</Label>
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              value={config.maxValue}
                              onChange={(e) => handleConfigChange(config.sensor, 'maxValue', parseFloat(e.target.value))}
                              className="h-9"
                            />
                            <span className="text-sm text-gray-500">{info.unit}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <Button onClick={handleSaveConfig} className="w-full bg-green-600 hover:bg-green-700">
                Lưu cấu hình
              </Button>
            </CardContent>
          </Card>

          {/* Active Alerts Summary */}
          <Card className="bg-gradient-to-br from-orange-50 to-red-50 border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <AlertTriangle className="w-5 h-5" />
                Cảnh báo hiện tại
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <span className="text-sm">Cảnh báo nghiêm trọng</span>
                  <Badge className="bg-red-500 text-white">
                    {alertHistory.filter(a => a.severity === 'danger').length}
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <span className="text-sm">Cảnh báo thông thường</span>
                  <Badge className="bg-orange-500 text-white">
                    {alertHistory.filter(a => a.severity === 'warning').length}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alert History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Lịch sử cảnh báo
            </CardTitle>
            <CardDescription>
              Danh sách các cảnh báo gần đây
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[600px] pr-4">
              <div className="space-y-3">
                {alertHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="text-gray-500">Không có cảnh báo</p>
                    <p className="text-sm text-gray-400 mt-1">Tất cả thông số đều bình thường</p>
                  </div>
                ) : (
                  alertHistory.map(alert => {
                    const info = sensorInfo[alert.sensor as keyof typeof sensorInfo];
                    const Icon = info.icon;
                    
                    return (
                      <div
                        key={alert.id}
                        className={`p-4 rounded-lg border-l-4 ${
                          alert.severity === 'danger'
                            ? 'bg-red-50 border-red-500'
                            : 'bg-orange-50 border-orange-500'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-full ${
                            alert.severity === 'danger' ? 'bg-red-100' : 'bg-orange-100'
                          } flex items-center justify-center flex-shrink-0`}>
                            <Icon className={`w-5 h-5 ${
                              alert.severity === 'danger' ? 'text-red-600' : 'text-orange-600'
                            }`} />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="font-medium text-gray-900">{alert.message}</p>
                              <Badge
                                variant={alert.severity === 'danger' ? 'destructive' : 'secondary'}
                                className="flex-shrink-0"
                              >
                                {alert.severity === 'danger' ? 'Nghiêm trọng' : 'Cảnh báo'}
                              </Badge>
                            </div>
                            
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span>Giá trị: {alert.value} {info.unit}</span>
                              <span className="text-gray-400">•</span>
                              <span>{alert.timestamp}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <div className="flex gap-3">
            <Bell className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">Hệ thống cảnh báo tự động</p>
              <p>
                Khi các thông số môi trường vượt ngưỡng đã cài đặt, hệ thống sẽ tự động gửi thông báo.
                Bạn có thể tùy chỉnh ngưỡng cảnh báo cho từng loại cảm biến.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
