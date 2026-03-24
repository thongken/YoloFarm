import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Clock, Calendar } from 'lucide-react';

interface Schedule {
  id: string;
  device: string;
  action: string;
  time: string;
  days: string[];
  enabled: boolean;
}

export function Schedule() {
  const [schedules, setSchedules] = useState<Schedule[]>([
    {
      id: '1',
      device: 'pump',
      action: 'on',
      time: '06:00',
      days: ['Mon', 'Wed', 'Fri'],
      enabled: true,
    },
    {
      id: '2',
      device: 'led',
      action: 'on',
      time: '18:00',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      enabled: true,
    },
    {
      id: '3',
      device: 'pump',
      action: 'off',
      time: '06:30',
      days: ['Mon', 'Wed', 'Fri'],
      enabled: true,
    },
  ]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    device: 'pump',
    action: 'on',
    time: '12:00',
    days: [] as string[],
  });

  const deviceOptions = [
    { value: 'pump', label: 'Máy bơm nước' },
    { value: 'led', label: 'Đèn LED' },
  ];

  const actionOptions = [
    { value: 'on', label: 'Bật' },
    { value: 'off', label: 'Tắt' },
  ];

  const weekDays = [
    { value: 'Mon', label: 'T2' },
    { value: 'Tue', label: 'T3' },
    { value: 'Wed', label: 'T4' },
    { value: 'Thu', label: 'T5' },
    { value: 'Fri', label: 'T6' },
    { value: 'Sat', label: 'T7' },
    { value: 'Sun', label: 'CN' },
  ];

  const toggleDay = (day: string) => {
    if (newSchedule.days.includes(day)) {
      setNewSchedule({
        ...newSchedule,
        days: newSchedule.days.filter(d => d !== day),
      });
    } else {
      setNewSchedule({
        ...newSchedule,
        days: [...newSchedule.days, day],
      });
    }
  };

  const handleAddSchedule = () => {
    if (newSchedule.days.length === 0) {
      toast.error('Vui lòng chọn ít nhất một ngày');
      return;
    }

    const schedule: Schedule = {
      id: Date.now().toString(),
      ...newSchedule,
      enabled: true,
    };

    setSchedules([...schedules, schedule]);
    toast.success('Đã thêm lịch hẹn giờ mới');
    setShowAddForm(false);
    setNewSchedule({
      device: 'pump',
      action: 'on',
      time: '12:00',
      days: [],
    });
  };

  const handleDeleteSchedule = (id: string) => {
    setSchedules(schedules.filter(s => s.id !== id));
    toast.success('Đã xóa lịch hẹn giờ');
  };

  const handleToggleSchedule = (id: string, enabled: boolean) => {
    setSchedules(schedules.map(s => 
      s.id === id ? { ...s, enabled } : s
    ));
    toast.success(enabled ? 'Đã bật lịch hẹn giờ' : 'Đã tắt lịch hẹn giờ');
  };

  const getDeviceName = (device: string) => {
    return deviceOptions.find(d => d.value === device)?.label || device;
  };

  const getActionName = (action: string) => {
    return actionOptions.find(a => a.value === action)?.label || action;
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Lịch hẹn giờ</h2>
          <p className="text-gray-500 mt-1">Tự động hóa điều khiển thiết bị theo thời gian</p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)} className="bg-green-600 hover:bg-green-700">
          <Plus className="w-4 h-4 mr-2" />
          Thêm lịch
        </Button>
      </div>

      {/* Add Schedule Form */}
      {showAddForm && (
        <Card className="border-2 border-green-200">
          <CardHeader>
            <CardTitle>Tạo lịch hẹn giờ mới</CardTitle>
            <CardDescription>Thiết lập thời gian tự động bật/tắt thiết bị</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Thiết bị</Label>
                <select
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={newSchedule.device}
                  onChange={(e) => setNewSchedule({ ...newSchedule, device: e.target.value })}
                >
                  {deviceOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label>Hành động</Label>
                <select
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                  value={newSchedule.action}
                  onChange={(e) => setNewSchedule({ ...newSchedule, action: e.target.value })}
                >
                  {actionOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Thời gian</Label>
              <Input
                type="time"
                value={newSchedule.time}
                onChange={(e) => setNewSchedule({ ...newSchedule, time: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Các ngày trong tuần</Label>
              <div className="flex flex-wrap gap-2">
                {weekDays.map(day => (
                  <Button
                    key={day.value}
                    type="button"
                    variant={newSchedule.days.includes(day.value) ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleDay(day.value)}
                    className={newSchedule.days.includes(day.value) ? 'bg-green-600 hover:bg-green-700' : ''}
                  >
                    {day.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleAddSchedule} className="bg-green-600 hover:bg-green-700">
                Lưu lịch
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Hủy
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Schedules List */}
      <div className="space-y-3">
        {schedules.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Chưa có lịch hẹn giờ nào</p>
              <p className="text-sm text-gray-400 mt-1">Nhấn "Thêm lịch" để tạo lịch mới</p>
            </CardContent>
          </Card>
        ) : (
          schedules.map(schedule => (
            <Card key={schedule.id} className={!schedule.enabled ? 'opacity-60' : ''}>
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <Switch
                    checked={schedule.enabled}
                    onCheckedChange={(checked) => handleToggleSchedule(schedule.id, checked)}
                  />
                  
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-lg">{schedule.time}</span>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500">Thiết bị</p>
                      <p className="font-medium">{getDeviceName(schedule.device)}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500">Hành động</p>
                      <Badge variant={schedule.action === 'on' ? 'default' : 'secondary'}>
                        {getActionName(schedule.action)}
                      </Badge>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Lặp lại</p>
                      <div className="flex flex-wrap gap-1">
                        {schedule.days.map(day => (
                          <span key={day} className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {weekDays.find(d => d.value === day)?.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteSchedule(schedule.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <p className="text-sm text-blue-800">
            <strong>Lưu ý:</strong> Hệ thống sẽ tự động thực hiện các lệnh điều khiển theo lịch đã đặt.
            Đảm bảo mạch Yolobit luôn kết nối mạng để nhận lệnh.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
