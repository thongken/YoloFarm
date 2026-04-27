import { useEffect, useMemo, useState } from 'react';
import { Activity, Cpu, Loader2, RefreshCw, Radio, Settings2 } from 'lucide-react';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

interface DeviceLive {
  id: number;
  device_type: string;
  name: string;
  feed_key: string;
  current_state: string;
}

function stateLabel(device: DeviceLive) {
  if (device.device_type === 'servo') {
    return `${device.current_state}°`;
  }
  return device.current_state === '1' ? 'ON' : 'OFF';
}

function typeLabel(deviceType: string) {
  switch (deviceType) {
    case 'pump':
      return 'Máy bơm';
    case 'led':
      return 'Đèn LED';
    case 'servo':
      return 'Servo';
    default:
      return deviceType;
  }
}

export function DeviceManagement() {
  const [devices, setDevices] = useState<DeviceLive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDevices = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await apiClient.get<DeviceLive[]>('/v1/devices');
      setDevices(response);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thiết bị');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadDevices();
  }, []);

  const summary = useMemo(
    () => ({
      total: devices.length,
      active: devices.filter((device) =>
        device.device_type === 'servo' ? Number(device.current_state) !== 0 : device.current_state === '1',
      ).length,
      inactive: devices.filter((device) =>
        device.device_type === 'servo' ? Number(device.current_state) === 0 : device.current_state !== '1',
      ).length,
    }),
    [devices],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý thiết bị</h2>
          <p className="mt-1 text-gray-500">
            Theo dõi danh sách thiết bị đã thêm và trạng thái hiện tại từ backend
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadDevices('refresh')} disabled={isRefreshing}>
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
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
                <Cpu className="h-6 w-6 text-slate-700" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng thiết bị</p>
                <p className="text-2xl font-bold text-gray-900">{summary.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đang hoạt động</p>
                <p className="text-2xl font-bold text-green-600">{summary.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100">
                <Radio className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đang nghỉ / 0</p>
                <p className="text-2xl font-bold text-amber-600">{summary.inactive}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách thiết bị</CardTitle>
          <CardDescription>
            API hiện tại cung cấp loại thiết bị, feed key và current state. Command history và connection status
            sẽ được thêm ở phase sau.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Đang tải danh sách thiết bị...
            </div>
          ) : devices.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              <Cpu className="mx-auto mb-4 h-12 w-12 text-gray-300" />
              <p>Chưa có thiết bị nào trong hệ thống.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {devices.map((device) => (
                <div key={device.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{device.name}</h3>
                        <Badge variant="outline">{typeLabel(device.device_type)}</Badge>
                        <Badge className={stateLabel(device) === 'OFF' || stateLabel(device) === '0°' ? 'bg-gray-500 text-white' : 'bg-green-600 text-white'}>
                          {stateLabel(device)}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p>ID: #{device.id}</p>
                        <p>Feed key: {device.feed_key}</p>
                        <p>Current state raw: {device.current_state}</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2 font-medium text-gray-700">
                        <Settings2 className="h-4 w-4" />
                        Ghi chú demo
                      </div>
                      <p className="mt-2">
                        Trang này đang đọc dữ liệu thật từ <code>/api/v1/devices</code>. Feed command history
                        và health monitoring chưa có API riêng nên chưa hiển thị.
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
