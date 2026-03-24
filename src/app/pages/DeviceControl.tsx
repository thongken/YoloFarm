import { useOutletContext } from 'react-router';
import { Gauge, Lightbulb, Power, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import type { DashboardOutletContext } from '../types/device-state';

export function DeviceControl() {
  const { deviceStatus, setDeviceStatus } = useOutletContext<DashboardOutletContext>();

  const handlePumpToggle = (checked: boolean) => {
    setDeviceStatus((current) => ({ ...current, pump: checked }));
    toast.success(`Máy bơm đã ${checked ? 'bật' : 'tắt'}`);
    // In real app: send MQTT command to Yolobit
  };

  const handleLedToggle = (checked: boolean) => {
    setDeviceStatus((current) => ({ ...current, led: checked }));
    toast.success(`Đèn LED đã ${checked ? 'bật' : 'tắt'}`);
    // In real app: send MQTT command to Yolobit
  };

  const handleServoChange = () => {
    toast.success(`Servo đã xoay đến góc ${deviceStatus.servo}°`);
    // In real app: send MQTT command to Yolobit
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
        <p className="text-sm text-blue-800">
          <strong>Lưu ý:</strong> Tất cả lệnh điều khiển sẽ được gửi qua MQTT đến mạch Yolobit tại
          vườn. Đảm bảo thiết bị đang kết nối mạng.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-100">
              <Power className="h-6 w-6 text-cyan-600" />
            </div>
            <div>
              <CardTitle>Máy bơm nước Mini</CardTitle>
              <CardDescription>Điều khiển tưới nước tự động</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4">
            <div>
              <Label htmlFor="pump-switch" className="text-base font-medium">
                Trạng thái máy bơm
              </Label>
              <p className="mt-1 text-sm text-gray-500">
                {deviceStatus.pump ? 'Đang bơm nước' : 'Đã tắt'}
              </p>
            </div>
            <Switch
              id="pump-switch"
              checked={deviceStatus.pump}
              onCheckedChange={handlePumpToggle}
            />
          </div>

          {deviceStatus.pump && (
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
                <span className="text-sm font-medium text-cyan-700">Máy bơm đang hoạt động</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100">
              <Lightbulb className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <CardTitle>Đèn LED</CardTitle>
              <CardDescription>Điều khiển ánh sáng bổ sung</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4">
            <div>
              <Label htmlFor="led-switch" className="text-base font-medium">
                Trạng thái đèn LED
              </Label>
              <p className="mt-1 text-sm text-gray-500">
                {deviceStatus.led ? 'Đang bật' : 'Đã tắt'}
              </p>
            </div>
            <Switch id="led-switch" checked={deviceStatus.led} onCheckedChange={handleLedToggle} />
          </div>

          {deviceStatus.led && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-sm font-medium text-amber-700">Đèn LED đang sáng</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Gauge className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <CardTitle>Servo Motor</CardTitle>
              <CardDescription>Điều chỉnh góc xoay (0° - 180°)</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">Góc xoay hiện tại</Label>
              <span className="text-2xl font-bold text-purple-600">{deviceStatus.servo}°</span>
            </div>

            <Slider
              value={[deviceStatus.servo]}
              onValueChange={(value) =>
                setDeviceStatus((current) => ({ ...current, servo: value[0] ?? 0 }))
              }
              max={180}
              step={1}
              className="w-full"
            />

            <div className="flex justify-between text-xs text-gray-500">
              <span>0°</span>
              <span>90°</span>
              <span>180°</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleServoChange} className="flex-1 bg-purple-600 hover:bg-purple-700">
              <Send className="mr-2 h-4 w-4" />
              Áp dụng
            </Button>
            <Button
              variant="outline"
              onClick={() => setDeviceStatus((current) => ({ ...current, servo: 90 }))}
            >
              Reset (90°)
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thao tác nhanh</CardTitle>
          <CardDescription>Các kịch bản điều khiển thường dùng</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              onClick={() => {
                setDeviceStatus((current) => ({ ...current, pump: true, led: false }));
                toast.success('Chế độ tưới nước đã bật');
              }}
            >
              <div className="text-left">
                <p className="font-medium">Tưới nước</p>
                <p className="text-xs text-gray-500">Bật máy bơm, tắt đèn</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              onClick={() => {
                setDeviceStatus((current) => ({ ...current, pump: false, led: true }));
                toast.success('Chế độ chiếu sáng đã bật');
              }}
            >
              <div className="text-left">
                <p className="font-medium">Chiếu sáng</p>
                <p className="text-xs text-gray-500">Bật đèn, tắt máy bơm</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              onClick={() => {
                setDeviceStatus({ pump: false, led: false, servo: 0 });
                toast.success('Tất cả thiết bị đã tắt');
              }}
            >
              <div className="text-left">
                <p className="font-medium">Tắt tất cả</p>
                <p className="text-xs text-gray-500">Tắt mọi thiết bị</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              onClick={() => {
                setDeviceStatus((current) => ({ ...current, pump: true, led: true }));
                toast.success('Chế độ chăm sóc toàn diện đã bật');
              }}
            >
              <div className="text-left">
                <p className="font-medium">Chế độ tự động</p>
                <p className="text-xs text-gray-500">Bật máy bơm và đèn</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
