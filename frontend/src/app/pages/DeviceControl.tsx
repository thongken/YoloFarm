import { useEffect, useMemo, useState, useRef } from 'react';
import { useOutletContext } from 'react-router';
import { Gauge, Lightbulb, Loader2, Power, Send, Mic, MicOff } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import type { DashboardOutletContext } from '../types/device-state';

interface DeviceLive {
  id: number;
  device_type: string;
  name: string;
  feed_key: string;
  current_state: string;
}

interface DeviceCommandOut {
  id: number;
  device_id: number;
  command_value: string;
  status: string;
  created_at: string;
}

interface VoiceCommandResult {
  transcript: string;
  commands_executed: Array<{ device: string; action: string; value?: string; status: string }>;
  inference_time_ms: number;
}

type PendingMap = Record<string, boolean>;

function deviceStateToOutlet(devices: DeviceLive[]) {
  const pump = devices.find((device) => device.device_type === 'pump');
  const led = devices.find((device) => device.device_type === 'led');
  const servo = devices.find((device) => device.device_type === 'servo');

  return {
    pump: pump?.current_state === '1',
    led: led?.current_state === '1',
    servo: Number(servo?.current_state ?? '90'),
  };
}

export function DeviceControl() {
  const { deviceStatus, setDeviceStatus } = useOutletContext<DashboardOutletContext>();
  const [devices, setDevices] = useState<DeviceLive[]>([]);
  const [pending, setPending] = useState<PendingMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const deviceMap = useMemo(
    () => Object.fromEntries(devices.map((device) => [device.device_type, device])),
    [devices],
  );

  const loadDevices = async () => {
    try {
      const response = await apiClient.get<DeviceLive[]>('/v1/devices');
      setDevices(response);
      setDeviceStatus(deviceStateToOutlet(response));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải trạng thái thiết bị');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDevices();
  }, []);

  const sendCommand = async (deviceType: string, commandValue: string) => {
    const device = deviceMap[deviceType];
    if (!device) {
      toast.error(`Không tìm thấy thiết bị ${deviceType}`);
      return null;
    }

    setPending((current) => ({ ...current, [deviceType]: true }));
    try {
      const response = await apiClient.post<DeviceCommandOut>(
        `/v1/devices/${device.id}/command`,
        { command_value: commandValue },
      );
      setDevices((current) =>
        current.map((item) =>
          item.id === device.id ? { ...item, current_state: commandValue } : item,
        ),
      );
      setDeviceStatus((current) => ({
        ...current,
        ...(deviceType === 'pump' ? { pump: commandValue === '1' } : {}),
        ...(deviceType === 'led' ? { led: commandValue === '1' } : {}),
        ...(deviceType === 'servo' ? { servo: Number(commandValue) } : {}),
      }));
      toast.success(`Lệnh ${device.name} đã gửi (${response.status})`);
      return response;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Gửi lệnh ${device.name} thất bại`);
      return null;
    } finally {
      setPending((current) => ({ ...current, [deviceType]: false }));
    }
  };

  const handlePumpToggle = async (checked: boolean) => {
    await sendCommand('pump', checked ? '1' : '0');
  };

  const handleLedToggle = async (checked: boolean) => {
    await sendCommand('led', checked ? '1' : '0');
  };

  const handleServoApply = async () => {
    await sendCommand('servo', String(deviceStatus.servo));
  };

  const handleQuickAction = async (commands: Array<{ deviceType: string; value: string }>, message: string) => {
    await Promise.all(commands.map((command) => sendCommand(command.deviceType, command.value)));
    toast.success(message);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        const formData = new FormData();
        formData.append('file', blob, 'voice.wav');
        await sendVoiceCommand(formData);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setIsRecording(true);
    } catch (err) {
      toast.error('Không thể truy cập microphone. Vui lòng cấp quyền.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendVoiceCommand = async (formData: FormData) => {
    setPending((current) => ({ ...current, voice: true }));
    try {
      const response = await apiClient.post<VoiceCommandResult>('/v1/voice/command', formData);
      toast.success(`Nhận diện: "${response.transcript}"`);
      
      if (response.commands_executed.length === 0) {
        toast.info('Không tìm thấy lệnh hợp lệ trong câu nói');
      } else {
        await loadDevices(); // Reload to sync new device states
        
        // Tạo thông báo hiển thị các lệnh đã gửi
        const executedMsgs = response.commands_executed.map(c => {
          const deviceName = c.device === 'pump' ? 'Máy bơm' : c.device === 'led' ? 'Đèn LED' : 'Servo';
          if (c.status.startsWith('error')) return `${deviceName}: Lỗi`;
          if (c.action === 'on') return `Bật ${deviceName.toLowerCase()}`;
          if (c.action === 'off') return `Tắt ${deviceName.toLowerCase()}`;
          if (c.action === 'set') return `Xoay ${deviceName.toLowerCase()} ${c.value || ''}°`;
          return `${deviceName} ${c.action}`;
        }).join(', ');
        
        toast.success(`Thực thi: ${executedMsgs}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi xử lý giọng nói');
    } finally {
      setPending((current) => ({ ...current, voice: false }));
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
        <p className="text-sm text-blue-800">
          <strong>Lưu ý:</strong> Tất cả lệnh điều khiển sẽ được gửi qua backend đến Adafruit IO để
          YoloBit xử lý. Kiểm tra trạng thái thiết bị bên dưới trước khi demo.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-100">
              <Power className="h-6 w-6 text-cyan-600" />
            </div>
            <div>
              <CardTitle>{deviceMap.pump?.name ?? 'Máy bơm nước'}</CardTitle>
              <CardDescription>Điều khiển tưới nước từ xa</CardDescription>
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
            <div className="flex items-center gap-2">
              {pending.pump && <Loader2 className="h-4 w-4 animate-spin text-cyan-600" />}
              <Switch
                id="pump-switch"
                checked={deviceStatus.pump}
                onCheckedChange={(checked) => void handlePumpToggle(checked)}
                disabled={isLoading || pending.pump}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100">
              <Lightbulb className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <CardTitle>{deviceMap.led?.name ?? 'Đèn LED'}</CardTitle>
              <CardDescription>Điều khiển chiếu sáng bổ sung</CardDescription>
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
            <div className="flex items-center gap-2">
              {pending.led && <Loader2 className="h-4 w-4 animate-spin text-amber-600" />}
              <Switch
                id="led-switch"
                checked={deviceStatus.led}
                onCheckedChange={(checked) => void handleLedToggle(checked)}
                disabled={isLoading || pending.led}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Gauge className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <CardTitle>{deviceMap.servo?.name ?? 'Servo Motor'}</CardTitle>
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
              disabled={isLoading || pending.servo}
            />

            <div className="flex justify-between text-xs text-gray-500">
              <span>0°</span>
              <span>90°</span>
              <span>180°</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => void handleServoApply()}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
              disabled={isLoading || pending.servo}
            >
              {pending.servo ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Áp dụng
            </Button>
            <Button
              variant="outline"
              onClick={() => setDeviceStatus((current) => ({ ...current, servo: 90 }))}
              disabled={isLoading || pending.servo}
            >
              Reset (90°)
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-pink-100">
              <Mic className="h-6 w-6 text-pink-600" />
            </div>
            <div>
              <CardTitle>Điều khiển bằng giọng nói</CardTitle>
              <CardDescription>Nhấn giữ nút để nói lệnh (VD: "Bật máy bơm", "Tắt đèn")</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center gap-4 rounded-lg bg-gray-50 p-6">
            <Button
              size="lg"
              className={`h-24 w-24 rounded-full transition-all duration-300 ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse ring-4 ring-red-200' 
                  : 'bg-pink-600 hover:bg-pink-700'
              }`}
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onMouseLeave={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              disabled={isLoading || pending.voice}
            >
              {pending.voice ? (
                <Loader2 className="h-10 w-10 animate-spin text-white" />
              ) : isRecording ? (
                <MicOff className="h-10 w-10 text-white" />
              ) : (
                <Mic className="h-10 w-10 text-white" />
              )}
            </Button>
            <p className="text-center text-sm text-gray-500">
              {pending.voice 
                ? 'Đang xử lý giọng nói...' 
                : isRecording 
                  ? 'Đang lắng nghe... (Thả ra để gửi)' 
                  : 'Nhấn và giữ để nói'}
            </p>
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
              disabled={Object.values(pending).some(Boolean)}
              onClick={() =>
                void handleQuickAction(
                  [
                    { deviceType: 'pump', value: '1' },
                    { deviceType: 'led', value: '0' },
                  ],
                  'Chế độ tưới nước đã gửi',
                )
              }
            >
              <div className="text-left">
                <p className="font-medium">Tưới nước</p>
                <p className="text-xs text-gray-500">Bật máy bơm, tắt đèn</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              disabled={Object.values(pending).some(Boolean)}
              onClick={() =>
                void handleQuickAction(
                  [
                    { deviceType: 'pump', value: '0' },
                    { deviceType: 'led', value: '1' },
                  ],
                  'Chế độ chiếu sáng đã gửi',
                )
              }
            >
              <div className="text-left">
                <p className="font-medium">Chiếu sáng</p>
                <p className="text-xs text-gray-500">Bật đèn, tắt máy bơm</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              disabled={Object.values(pending).some(Boolean)}
              onClick={() =>
                void handleQuickAction(
                  [
                    { deviceType: 'pump', value: '0' },
                    { deviceType: 'led', value: '0' },
                    { deviceType: 'servo', value: '0' },
                  ],
                  'Tất cả thiết bị đã nhận lệnh tắt',
                )
              }
            >
              <div className="text-left">
                <p className="font-medium">Tắt tất cả</p>
                <p className="text-xs text-gray-500">Tắt mọi thiết bị</p>
              </div>
            </Button>

            <Button
              variant="outline"
              className="h-auto justify-start p-4"
              disabled={Object.values(pending).some(Boolean)}
              onClick={() =>
                void handleQuickAction(
                  [
                    { deviceType: 'pump', value: '1' },
                    { deviceType: 'led', value: '1' },
                    { deviceType: 'servo', value: '90' },
                  ],
                  'Chế độ chăm sóc toàn diện đã gửi',
                )
              }
            >
              <div className="text-left">
                <p className="font-medium">Chăm sóc toàn diện</p>
                <p className="text-xs text-gray-500">Bật máy bơm, bật đèn, servo 90°</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
