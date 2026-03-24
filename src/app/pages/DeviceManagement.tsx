import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Cpu, Plus, Trash2, Wifi, WifiOff, MapPin, Activity } from 'lucide-react';

interface Device {
  id: string;
  name: string;
  deviceId: string;
  location: string;
  status: 'online' | 'offline';
  lastSeen: string;
  firmware: string;
  sensors: string[];
}

export function DeviceManagement() {
  const [devices, setDevices] = useState<Device[]>([
    {
      id: '1',
      name: 'Yolobit Vườn A',
      deviceId: 'YB-001-A2F3',
      location: 'Vườn rau sạch - Khu A',
      status: 'online',
      lastSeen: '2026-03-14 15:30',
      firmware: 'v2.1.3',
      sensors: ['Nhiệt độ', 'Độ ẩm KK', 'Độ ẩm đất', 'Ánh sáng'],
    },
    {
      id: '2',
      name: 'Yolobit Vườn B',
      deviceId: 'YB-002-B7E9',
      location: 'Nhà kính - Khu B',
      status: 'online',
      lastSeen: '2026-03-14 15:29',
      firmware: 'v2.1.3',
      sensors: ['Nhiệt độ', 'Độ ẩm KK', 'Độ ẩm đất'],
    },
    {
      id: '3',
      name: 'Yolobit Vườn C',
      deviceId: 'YB-003-C1D5',
      location: 'Khu trồng nấm - Khu C',
      status: 'offline',
      lastSeen: '2026-03-14 12:15',
      firmware: 'v2.0.8',
      sensors: ['Nhiệt độ', 'Độ ẩm KK'],
    },
  ]);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newDevice, setNewDevice] = useState({
    name: '',
    deviceId: '',
    location: '',
  });

  const handleAddDevice = () => {
    if (!newDevice.name || !newDevice.deviceId || !newDevice.location) {
      toast.error('Vui lòng điền đầy đủ thông tin');
      return;
    }

    const device: Device = {
      id: Date.now().toString(),
      ...newDevice,
      status: 'offline',
      lastSeen: 'Chưa kết nối',
      firmware: 'v2.1.3',
      sensors: [],
    };

    setDevices([...devices, device]);
    toast.success('Đã đăng ký thiết bị mới');
    setIsAddDialogOpen(false);
    setNewDevice({ name: '', deviceId: '', location: '' });
  };

  const handleDeleteDevice = (id: string) => {
    setDevices(devices.filter(d => d.id !== id));
    toast.success('Đã xóa thiết bị');
  };

  const onlineCount = devices.filter(d => d.status === 'online').length;
  const offlineCount = devices.filter(d => d.status === 'offline').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý thiết bị IoT</h2>
          <p className="text-gray-500 mt-1">Đăng ký và giám sát các mạch Yolobit</p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Thêm thiết bị
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Đăng ký thiết bị mới</DialogTitle>
              <DialogDescription>
                Thêm mạch Yolobit mới vào hệ thống giám sát
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="device-name">Tên thiết bị</Label>
                <Input
                  id="device-name"
                  placeholder="Yolobit Vườn D"
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="device-id">Mã thiết bị</Label>
                <Input
                  id="device-id"
                  placeholder="YB-004-D8F2"
                  value={newDevice.deviceId}
                  onChange={(e) => setNewDevice({ ...newDevice, deviceId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="device-location">Vị trí</Label>
                <Input
                  id="device-location"
                  placeholder="Khu vực cụ thể"
                  value={newDevice.location}
                  onChange={(e) => setNewDevice({ ...newDevice, location: e.target.value })}
                />
              </div>
              <Button onClick={handleAddDevice} className="w-full bg-green-600 hover:bg-green-700">
                Đăng ký thiết bị
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Cpu className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Tổng thiết bị</p>
                <p className="text-2xl font-bold text-gray-900">{devices.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Wifi className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Đang hoạt động</p>
                <p className="text-2xl font-bold text-blue-600">{onlineCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <WifiOff className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Mất kết nối</p>
                <p className="text-2xl font-bold text-red-600">{offlineCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Devices List */}
      <div className="space-y-4">
        {devices.map(device => (
          <Card key={device.id} className={device.status === 'offline' ? 'border-red-200 bg-red-50/30' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                    device.status === 'online' ? 'bg-green-100' : 'bg-gray-100'
                  }`}>
                    <Cpu className={`w-8 h-8 ${
                      device.status === 'online' ? 'text-green-600' : 'text-gray-400'
                    }`} />
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle className="text-lg">{device.name}</CardTitle>
                      <Badge variant={device.status === 'online' ? 'default' : 'secondary'}>
                        {device.status === 'online' ? (
                          <><Wifi className="w-3 h-3 mr-1" /> Online</>
                        ) : (
                          <><WifiOff className="w-3 h-3 mr-1" /> Offline</>
                        )}
                      </Badge>
                    </div>
                    
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Cpu className="w-4 h-4" />
                        {device.deviceId}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {device.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-4 h-4" />
                        {device.firmware}
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteDevice(device.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-2">Cảm biến đã kết nối</p>
                  {device.sensors.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {device.sensors.map(sensor => (
                        <Badge key={sensor} variant="outline" className="text-xs">
                          {sensor}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 italic">Chưa có cảm biến</p>
                  )}
                </div>
                
                <div>
                  <p className="text-sm text-gray-500 mb-2">Lần kết nối cuối</p>
                  <p className="text-sm font-medium">{device.lastSeen}</p>
                  {device.status === 'online' && (
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      <span className="text-xs text-green-600">Đang kết nối</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <div className="flex gap-3">
            <Cpu className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">Hướng dẫn kết nối thiết bị</p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Đăng ký mạch Yolobit mới bằng nút "Thêm thiết bị"</li>
                <li>Cấu hình WiFi và MQTT trên mạch Yolobit</li>
                <li>Thiết bị sẽ tự động kết nối và gửi dữ liệu lên hệ thống</li>
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
