import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

interface DeviceLive {
  id: number;
  device_type: string;
  name: string;
  feed_key: string;
  current_state: string;
}

interface ScheduleOut {
  id: number;
  device_id: number;
  device_name: string;
  action: string;
  days_of_week: string[];
  start_time: string;
  end_time: string;
  is_active: boolean;
  created_at: string;
}

interface MoistureRuleOut {
  id: number;
  device_id: number;
  device_name: string;
  threshold_low: number;
  threshold_high: number;
  is_active: boolean;
}

interface ScheduleFormState {
  device_id: string;
  action: string;
  days_of_week: string[];
  start_time: string;
  end_time: string;
}

const weekdayOptions = [
  { value: 'mon', label: 'T2' },
  { value: 'tue', label: 'T3' },
  { value: 'wed', label: 'T4' },
  { value: 'thu', label: 'T5' },
  { value: 'fri', label: 'T6' },
  { value: 'sat', label: 'T7' },
  { value: 'sun', label: 'CN' },
];

const initialFormState: ScheduleFormState = {
  device_id: '',
  action: '1',
  days_of_week: ['mon'],
  start_time: '06:00',
  end_time: '06:30',
};

function normalizeTime(value: string) {
  return value.length === 5 ? `${value}:00` : value;
}

export function Schedule() {
  const [devices, setDevices] = useState<DeviceLive[]>([]);
  const [schedules, setSchedules] = useState<ScheduleOut[]>([]);
  const [moistureRules, setMoistureRules] = useState<MoistureRuleOut[]>([]);
  const [formState, setFormState] = useState<ScheduleFormState>(initialFormState);
  const [moistureForm, setMoistureForm] = useState({
    device_id: '',
    threshold_low: '30',
    threshold_high: '60',
  });
  const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pendingScheduleId, setPendingScheduleId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deviceOptions = useMemo(
    () =>
      devices.map((device) => ({
        value: String(device.id),
        label: `${device.name} (${device.device_type})`,
      })),
    [devices],
  );

  const loadPageData = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const [deviceResponse, scheduleResponse, moistureRuleResponse] = await Promise.all([
        apiClient.get<DeviceLive[]>('/v1/devices'),
        apiClient.get<ScheduleOut[]>('/v1/schedules'),
        apiClient.get<MoistureRuleOut[]>('/v1/automation/moisture-rules'),
      ]);
      setDevices(deviceResponse);
      setSchedules(scheduleResponse);
      setMoistureRules(moistureRuleResponse);
      setError(null);

      if (!formState.device_id && deviceResponse[0]) {
        setFormState((current) => ({ ...current, device_id: String(deviceResponse[0].id) }));
      }
      const pumpDevice = deviceResponse.find((device) => device.device_type === 'pump');
      if (pumpDevice) {
        setMoistureForm((current) => ({
          ...current,
          device_id: current.device_id || String(pumpDevice.id),
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu lịch');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadPageData();
  }, []);

  const pumpDevices = useMemo(
    () => devices.filter((device) => device.device_type === 'pump'),
    [devices],
  );

  const resetDialog = () => {
    setEditingScheduleId(null);
    setFormState({
      ...initialFormState,
      device_id: deviceOptions[0]?.value ?? '',
    });
    setIsDialogOpen(false);
  };

  const openCreateDialog = () => {
    setEditingScheduleId(null);
    setFormState({
      ...initialFormState,
      device_id: deviceOptions[0]?.value ?? '',
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (schedule: ScheduleOut) => {
    setEditingScheduleId(schedule.id);
    setFormState({
      device_id: String(schedule.device_id),
      action: schedule.action,
      days_of_week: schedule.days_of_week,
      start_time: schedule.start_time.slice(0, 5),
      end_time: schedule.end_time.slice(0, 5),
    });
    setIsDialogOpen(true);
  };

  const toggleDay = (day: string) => {
    setFormState((current) => ({
      ...current,
      days_of_week: current.days_of_week.includes(day)
        ? current.days_of_week.filter((item) => item !== day)
        : [...current.days_of_week, day],
    }));
  };

  const saveSchedule = async () => {
    if (!formState.device_id) {
      toast.error('Vui lòng chọn thiết bị');
      return;
    }
    if (formState.days_of_week.length === 0) {
      toast.error('Vui lòng chọn ít nhất một ngày');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        device_id: Number(formState.device_id),
        action: formState.action,
        days_of_week: formState.days_of_week,
        start_time: normalizeTime(formState.start_time),
        end_time: normalizeTime(formState.end_time),
      };

      const response = editingScheduleId
        ? await apiClient.patch<ScheduleOut>(`/v1/schedules/${editingScheduleId}`, payload)
        : await apiClient.post<ScheduleOut>('/v1/schedules', payload);

      setSchedules((current) => {
        if (editingScheduleId) {
          return current.map((schedule) => (schedule.id === response.id ? response : schedule));
        }
        return [...current, response].sort((left, right) =>
          left.start_time.localeCompare(right.start_time),
        );
      });
      toast.success(editingScheduleId ? 'Lịch đã được cập nhật' : 'Đã tạo lịch mới');
      resetDialog();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu lịch');
    } finally {
      setIsSaving(false);
    }
  };

  const saveMoistureRule = async () => {
    if (!moistureForm.device_id) {
      toast.error('Vui lòng chọn máy bơm');
      return;
    }

    setIsSavingRule(true);
    try {
      const payload = {
        device_id: Number(moistureForm.device_id),
        threshold_low: Number(moistureForm.threshold_low),
        threshold_high: Number(moistureForm.threshold_high),
      };

      const response = editingRuleId
        ? await apiClient.patch<MoistureRuleOut>(
            `/v1/automation/moisture-rules/${editingRuleId}`,
            payload,
          )
        : await apiClient.post<MoistureRuleOut>('/v1/automation/moisture-rules', payload);

      setMoistureRules((current) => {
        if (editingRuleId) {
          return current.map((rule) => (rule.id === response.id ? response : rule));
        }
        return [...current, response];
      });
      setEditingRuleId(null);
      setMoistureForm({
        device_id: pumpDevices[0] ? String(pumpDevices[0].id) : '',
        threshold_low: '30',
        threshold_high: '60',
      });
      toast.success(editingRuleId ? 'Rule độ ẩm đã được cập nhật' : 'Đã tạo rule độ ẩm');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu rule độ ẩm');
    } finally {
      setIsSavingRule(false);
    }
  };

  const openEditRule = (rule: MoistureRuleOut) => {
    setEditingRuleId(rule.id);
    setMoistureForm({
      device_id: String(rule.device_id),
      threshold_low: String(rule.threshold_low),
      threshold_high: String(rule.threshold_high),
    });
  };

  const toggleRule = async (rule: MoistureRuleOut) => {
    setPendingScheduleId(-rule.id);
    try {
      const response = await apiClient.patch<MoistureRuleOut>(
        `/v1/automation/moisture-rules/${rule.id}`,
        { is_active: !rule.is_active },
      );
      setMoistureRules((current) => current.map((item) => (item.id === response.id ? response : item)));
      toast.success(response.is_active ? 'Đã bật rule độ ẩm' : 'Đã tắt rule độ ẩm');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật rule độ ẩm');
    } finally {
      setPendingScheduleId(null);
    }
  };

  const deleteRule = async (ruleId: number) => {
    setPendingScheduleId(-ruleId);
    try {
      await apiClient.delete(`/v1/automation/moisture-rules/${ruleId}`);
      setMoistureRules((current) => current.filter((rule) => rule.id !== ruleId));
      toast.success('Đã xóa rule độ ẩm');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa rule độ ẩm');
    } finally {
      setPendingScheduleId(null);
    }
  };

  const toggleSchedule = async (schedule: ScheduleOut) => {
    setPendingScheduleId(schedule.id);
    try {
      const response = await apiClient.patch<ScheduleOut>(`/v1/schedules/${schedule.id}`, {
        is_active: !schedule.is_active,
      });
      setSchedules((current) => current.map((item) => (item.id === response.id ? response : item)));
      toast.success(response.is_active ? 'Đã bật lịch' : 'Đã tắt lịch');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật lịch');
    } finally {
      setPendingScheduleId(null);
    }
  };

  const deleteSchedule = async (scheduleId: number) => {
    setPendingScheduleId(scheduleId);
    try {
      await apiClient.delete(`/v1/schedules/${scheduleId}`);
      setSchedules((current) => current.filter((schedule) => schedule.id !== scheduleId));
      toast.success('Đã xóa lịch');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa lịch');
    } finally {
      setPendingScheduleId(null);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Lịch hẹn giờ</h2>
          <p className="mt-1 text-gray-500">Quản lý lịch bật/tắt thiết bị theo ngày và khung giờ</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadPageData('refresh')} disabled={isRefreshing}>
            {isRefreshing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Tải lại
          </Button>
          <Button className="bg-green-600 hover:bg-green-700" onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Thêm lịch
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="py-4 text-sm text-blue-800">
          Lịch hẹn giờ và moisture automation đều đang sử dụng API thất bại. Scheduler hiện đã có cả job
          `run_schedules` và `evaluate_moisture_rules`.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách lịch</CardTitle>
          <CardDescription>ịch được sắp xếp theo giờ bắt đầu và có thể bật/tắt từng mục</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Dang tai lich...
            </div>
          ) : schedules.length === 0 ? (
            <div className="py-16 text-center text-gray-500">
              <Calendar className="mx-auto mb-4 h-12 w-12 text-gray-300" />
              <p>Chưa có lịch nào. Tạo lịch đầu tiên để bắt đầu tự động hóa.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {schedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className={`rounded-lg border p-4 ${schedule.is_active ? 'bg-white' : 'bg-gray-50 opacity-75'}`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{schedule.device_name}</h3>
                        <Badge className={schedule.action === '1' ? 'bg-green-600 text-white' : 'bg-gray-600 text-white'}>
                          {schedule.action === '1' ? 'Bật' : schedule.action}
                        </Badge>
                        <Badge variant={schedule.is_active ? 'default' : 'secondary'}>
                          {schedule.is_active ? 'Đang hoạt động' : 'Tạm dừng'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {schedule.start_time.slice(0, 5)} - {schedule.end_time.slice(0, 5)}
                        </span>
                        <span>
                          {schedule.days_of_week
                            .map((day) => weekdayOptions.find((option) => option.value === day)?.label ?? day)
                            .join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => openEditDialog(schedule)}>
                        Chỉnh sửa
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => void toggleSchedule(schedule)}
                        disabled={pendingScheduleId === schedule.id}
                      >
                        {pendingScheduleId === schedule.id ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : null}
                        {schedule.is_active ? 'Tạm dừng' : 'Kích hoạt'}
                      </Button>
                      <Button
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => void deleteSchedule(schedule.id)}
                        disabled={pendingScheduleId === schedule.id}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tự động tưới theo độ ẩm đất</CardTitle>
          <CardDescription>
            Đặt ngưỡng bật/tắt máy bơm dựa trên giá trị độ ẩm đất mới nhất
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="moisture-device">May bom</Label>
              <select
                id="moisture-device"
                className="w-full rounded-md border border-input bg-background px-3 py-2"
                value={moistureForm.device_id}
                onChange={(event) =>
                  setMoistureForm((current) => ({ ...current, device_id: event.target.value }))
                }
              >
                {pumpDevices.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="threshold-low">Ngưỡng bật (%)</Label>
              <Input
                id="threshold-low"
                type="number"
                value={moistureForm.threshold_low}
                onChange={(event) =>
                  setMoistureForm((current) => ({ ...current, threshold_low: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="threshold-high">Ngưỡng tắt (%)</Label>
              <Input
                id="threshold-high"
                type="number"
                value={moistureForm.threshold_high}
                onChange={(event) =>
                  setMoistureForm((current) => ({ ...current, threshold_high: event.target.value }))
                }
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => void saveMoistureRule()} className="bg-green-600 hover:bg-green-700" disabled={isSavingRule}>
              {isSavingRule ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingRuleId ? 'Cập nhật rule' : 'Tạo rule'}
            </Button>
            {editingRuleId ? (
              <Button
                variant="outline"
                onClick={() => {
                  setEditingRuleId(null);
                  setMoistureForm({
                    device_id: pumpDevices[0] ? String(pumpDevices[0].id) : '',
                    threshold_low: '30',
                    threshold_high: '60',
                  });
                }}
              >
                Hủy sửa
              </Button>
            ) : null}
          </div>

          <div className="space-y-3">
            {moistureRules.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-gray-500">
                Chưa có rule độ ẩm nào.
              </div>
            ) : (
              moistureRules.map((rule) => (
                <div key={rule.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-gray-900">{rule.device_name}</p>
                        <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                          {rule.is_active ? 'Đang hoạt động' : 'Tạm dừng'}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        Bat duoi {rule.threshold_low}% · Tat tren {rule.threshold_high}%
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => openEditRule(rule)}>
                        Chỉnh sửa
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => void toggleRule(rule)}
                        disabled={pendingScheduleId === -rule.id}
                      >
                        {pendingScheduleId === -rule.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {rule.is_active ? 'Tạm dừng' : 'Kích hoạt'}
                      </Button>
                      <Button
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => void deleteRule(rule.id)}
                        disabled={pendingScheduleId === -rule.id}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={(open) => !open && resetDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingScheduleId ? 'Chỉnh sửa lịch' : 'Tạo lịch mới'}</DialogTitle>
            <DialogDescription>
              Chọn thiết bị, ngày trong tuần và khung giờ thực thi
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="device">Thiết bị</Label>
              <select
                id="device"
                className="w-full rounded-md border border-input bg-background px-3 py-2"
                value={formState.device_id}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, device_id: event.target.value }))
                }
              >
                {deviceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="action">Lệnh bật đầu</Label>
              <select
                id="action"
                className="w-full rounded-md border border-input bg-background px-3 py-2"
                value={formState.action}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, action: event.target.value }))
                }
              >
                <option value="1">Bật</option>
                <option value="0">Tắt</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-time">Bắt đầu</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={formState.start_time}
                  onChange={(event) =>
                    setFormState((current) => ({ ...current, start_time: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end-time">Kết thúc</Label>
                <Input
                  id="end-time"
                  type="time"
                  value={formState.end_time}
                  onChange={(event) =>
                    setFormState((current) => ({ ...current, end_time: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Ngày trong tuần</Label>
              <div className="flex flex-wrap gap-2">
                {weekdayOptions.map((day) => (
                  <Button
                    key={day.value}
                    type="button"
                    variant={formState.days_of_week.includes(day.value) ? 'default' : 'outline'}
                    size="sm"
                    className={formState.days_of_week.includes(day.value) ? 'bg-green-600 hover:bg-green-700' : ''}
                    onClick={() => toggleDay(day.value)}
                  >
                    {day.label}
                  </Button>
                ))}
              </div>
            </div>

            <Button onClick={() => void saveSchedule()} className="w-full bg-green-600 hover:bg-green-700" disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingScheduleId ? 'Lưu thay đổi' : 'Tạo lịch'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
