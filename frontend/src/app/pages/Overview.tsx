import { useEffect, useMemo, useState } from 'react';
import { Droplets, Fan, Lightbulb, Power, Sprout, Sun, Thermometer } from 'lucide-react';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

interface SensorLive {
  sensor_type: string;
  value: number | null;
  unit: string;
  recorded_at: string | null;
}

interface DeviceLive {
  id: number;
  device_type: string;
  name: string;
  feed_key: string;
  current_state: string;
}

interface DashboardLiveResponse {
  sensors: SensorLive[];
  devices: DeviceLive[];
}

function getSensorStatus(sensorType: string, value: number | null) {
  if (value === null) {
    return { label: 'Chưa có dữ liệu', color: 'bg-gray-400' };
  }

  switch (sensorType) {
    case 'temperature':
      return {
        label: value > 35 ? 'Cao' : value < 15 ? 'Thấp' : 'Bình thường',
        color: value > 35 || value < 15 ? 'bg-orange-500' : 'bg-green-500',
      };
    case 'humidity':
      return {
        label: value < 40 ? 'Khô' : value > 80 ? 'Ẩm' : 'Bình thường',
        color: value < 40 || value > 80 ? 'bg-orange-500' : 'bg-green-500',
      };
    case 'soil_moisture':
      return {
        label: value < 30 ? 'Khô' : value > 70 ? 'Ướt' : 'Tốt',
        color: value < 30 || value > 70 ? 'bg-orange-500' : 'bg-green-500',
      };
    case 'light':
      return {
        label: value < 300 ? 'Yếu' : value > 800 ? 'Mạnh' : 'Vừa phải',
        color: value < 300 ? 'bg-orange-500' : 'bg-green-500',
      };
    default:
      return { label: 'Đang theo dõi', color: 'bg-green-500' };
  }
}

function mapDeviceState(device: DeviceLive): { active: boolean; detail?: string } {
  if (device.device_type === 'servo') {
    const servoValue = Number(device.current_state);
    return { active: servoValue > 0, detail: `Góc: ${servoValue}°` };
  }
  return { active: device.current_state === '1' };
}

export function Overview() {
  const [dashboardData, setDashboardData] = useState<DashboardLiveResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        const response = await apiClient.get<DashboardLiveResponse>('/v1/dashboard/live');
        if (!mounted) {
          return;
        }
        setDashboardData(response);
        setError(null);
      } catch (err) {
        if (!mounted) {
          return;
        }
        setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu dashboard');
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadDashboard();
    const interval = window.setInterval(loadDashboard, 10000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const sensorCards = useMemo(() => {
    const sensors = dashboardData?.sensors ?? [];
    const sensorConfig = {
      temperature: {
        title: 'Nhiệt độ',
        icon: Thermometer,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
      },
      humidity: {
        title: 'Độ ẩm không khí',
        icon: Droplets,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      soil_moisture: {
        title: 'Độ ẩm đất',
        icon: Sprout,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      light: {
        title: 'Ánh sáng',
        icon: Sun,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-50',
      },
    } as const;

    return Object.entries(sensorConfig).map(([key, config]) => {
      const sensor = sensors.find((item) => item.sensor_type === key);
      const status = getSensorStatus(key, sensor?.value ?? null);
      return {
        ...config,
        value: sensor?.value,
        unit: sensor?.unit ?? '',
        statusLabel: status.label,
        statusColor: status.color,
      };
    });
  }, [dashboardData]);

  const deviceCards = useMemo(() => {
    const devices = dashboardData?.devices ?? [];
    const deviceConfig = {
      pump: {
        title: 'Máy bơm nước',
        icon: Power,
        color: 'text-cyan-600',
        bgColor: 'bg-cyan-50',
      },
      led: {
        title: 'Đèn LED',
        icon: Lightbulb,
        color: 'text-amber-600',
        bgColor: 'bg-amber-50',
      },
      servo: {
        title: 'Servo Motor',
        icon: Fan,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
      },
    } as const;

    return Object.entries(deviceConfig).map(([key, config]) => {
      const device = devices.find((item) => item.device_type === key);
      const state = device ? mapDeviceState(device) : { active: false };
      return {
        ...config,
        active: state.active,
        detail: state.detail,
      };
    });
  }, [dashboardData]);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div>
        <h3 className="mb-4 text-lg font-semibold text-gray-800">Thông số môi trường</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {sensorCards.map((sensor) => {
            const Icon = sensor.icon;

            return (
              <Card key={sensor.title} className="transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-gray-600">{sensor.title}</CardTitle>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${sensor.bgColor}`}>
                      <Icon className={`h-5 w-5 ${sensor.color}`} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-gray-900">
                        {isLoading ? '--' : sensor.value?.toFixed(sensor.unit === 'lux' || sensor.unit === '%' ? 0 : 1) ?? '--'}
                      </span>
                      <span className="text-sm text-gray-500">{sensor.unit}</span>
                    </div>
                    <Badge className={`${sensor.statusColor} border-0 text-white`}>{sensor.statusLabel}</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-lg font-semibold text-gray-800">Trạng thái thiết bị</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {deviceCards.map((device) => {
            const Icon = device.icon;

            return (
              <Card key={device.title} className="transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${device.bgColor}`}>
                      <Icon className={`h-6 w-6 ${device.color}`} />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-base">{device.title}</CardTitle>
                      {device.detail && <p className="mt-1 text-sm text-gray-500">{device.detail}</p>}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-3 w-3 rounded-full ${
                        device.active ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                      }`}
                    />
                    <span className="text-sm font-medium">
                      {device.active ? 'Đang hoạt động' : 'Tắt'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trạng thái hệ thống</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg bg-green-50 p-3">
              <div className={`h-2 w-2 rounded-full ${error ? 'bg-red-500' : 'bg-green-500'} ${error ? '' : 'animate-pulse'}`} />
              <div>
                <p className="text-sm text-gray-600">Kết nối backend</p>
                <p className={`font-semibold ${error ? 'text-red-700' : 'text-green-700'}`}>
                  {error ? 'Lỗi kết nối' : 'Online'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-blue-50 p-3">
              <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              <div>
                <p className="text-sm text-gray-600">Làm mới dữ liệu</p>
                <p className="font-semibold text-blue-700">Mỗi 10 giây</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-purple-50 p-3">
              <div className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
              <div>
                <p className="text-sm text-gray-600">Nguồn dữ liệu</p>
                <p className="font-semibold text-purple-700">Adafruit IO / DB</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
