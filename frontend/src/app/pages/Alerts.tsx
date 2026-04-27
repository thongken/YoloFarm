import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bell, CheckCircle, Loader2, RefreshCw, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '../lib/api';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ScrollArea } from '../components/ui/scroll-area';

interface AlertRuleOut {
  id: number;
  sensor_type: 'temperature' | 'humidity' | 'soil_moisture' | 'light';
  condition: 'above' | 'below';
  threshold: number;
  is_active: boolean;
}

interface AlertOut {
  id: number;
  alert_rule_id: number;
  sensor_reading_id: number;
  sensor_type: 'temperature' | 'humidity' | 'soil_moisture' | 'light';
  condition: 'above' | 'below';
  threshold: number;
  message: string;
  value: number;
  is_read: boolean;
  created_at: string;
}

interface AlertUnreadCountOut {
  unread_count: number;
}

const sensorInfo = {
  temperature: { label: 'Nhiệt độ', unit: 'C' },
  humidity: { label: 'Độ ẩm không khí', unit: '%' },
  soil_moisture: { label: 'Độ ẩm đất', unit: '%' },
  light: { label: 'Ánh sáng', unit: 'lux' },
};

const initialRuleForm = {
  sensor_type: 'temperature',
  condition: 'above',
  threshold: '35',
};

function formatTimestamp(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN');
}

export function Alerts() {
  const [rules, setRules] = useState<AlertRuleOut[]>([]);
  const [alerts, setAlerts] = useState<AlertOut[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [unreadCount, setUnreadCount] = useState(0);
  const [ruleForm, setRuleForm] = useState(initialRuleForm);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAlertsPage = async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const query =
        filter === 'all' ? '/v1/alerts' : `/v1/alerts?is_read=${filter === 'read' ? 'true' : 'false'}`;
      const [ruleResponse, alertResponse, unreadResponse] = await Promise.all([
        apiClient.get<AlertRuleOut[]>('/v1/alerts/rules'),
        apiClient.get<AlertOut[]>(query),
        apiClient.get<AlertUnreadCountOut>('/v1/alerts/unread-count'),
      ]);
      setRules(ruleResponse);
      setAlerts(alertResponse);
      setUnreadCount(unreadResponse.unread_count);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu cảnh báo');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadAlertsPage();
  }, [filter]);

  const severityStats = useMemo(() => {
    const danger = alerts.filter(
      (alert) =>
        (alert.condition === 'above' && alert.value - alert.threshold >= 5) ||
        (alert.condition === 'below' && alert.threshold - alert.value >= 5),
    ).length;
    return {
      danger,
      warning: Math.max(alerts.length - danger, 0),
    };
  }, [alerts]);

  const saveRule = async () => {
    setIsSavingRule(true);
    try {
      const payload = {
        sensor_type: ruleForm.sensor_type,
        condition: ruleForm.condition,
        threshold: Number(ruleForm.threshold),
      };
      const response = editingRuleId
        ? await apiClient.patch<AlertRuleOut>(`/v1/alerts/rules/${editingRuleId}`, payload)
        : await apiClient.post<AlertRuleOut>('/v1/alerts/rules', payload);

      setRules((current) => {
        if (editingRuleId) {
          return current.map((rule) => (rule.id === response.id ? response : rule));
        }
        return [...current, response];
      });
      setRuleForm(initialRuleForm);
      setEditingRuleId(null);
      toast.success(editingRuleId ? 'Rule cảnh báo đã được cập nhật' : 'Đã tạo rule cảnh báo');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể lưu rule cảnh báo');
    } finally {
      setIsSavingRule(false);
    }
  };

  const toggleRule = async (rule: AlertRuleOut) => {
    setPendingId(-rule.id);
    try {
      const response = await apiClient.patch<AlertRuleOut>(`/v1/alerts/rules/${rule.id}`, {
        is_active: !rule.is_active,
      });
      setRules((current) => current.map((item) => (item.id === response.id ? response : item)));
      toast.success(response.is_active ? 'Đã bật rule cảnh báo' : 'Đã tắt rule cảnh báo');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật rule cảnh báo');
    } finally {
      setPendingId(null);
    }
  };

  const deleteRule = async (ruleId: number) => {
    setPendingId(-ruleId);
    try {
      await apiClient.delete(`/v1/alerts/rules/${ruleId}`);
      setRules((current) => current.filter((rule) => rule.id !== ruleId));
      if (editingRuleId === ruleId) {
        setEditingRuleId(null);
        setRuleForm(initialRuleForm);
      }
      toast.success('Đã xóa rule cảnh báo');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể xóa rule cảnh báo');
    } finally {
      setPendingId(null);
    }
  };

  const editRule = (rule: AlertRuleOut) => {
    setEditingRuleId(rule.id);
    setRuleForm({
      sensor_type: rule.sensor_type,
      condition: rule.condition,
      threshold: String(rule.threshold),
    });
  };

  const markAsRead = async (alertId: number) => {
    setPendingId(alertId);
    try {
      const response = await apiClient.patch<AlertOut>(`/v1/alerts/${alertId}/read`);
      setAlerts((current) => current.map((item) => (item.id === response.id ? response : item)));
      setUnreadCount((current) => Math.max(current - 1, 0));
      toast.success('Đã đánh dấu cảnh báo đã đọc');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật cảnh báo');
    } finally {
      setPendingId(null);
    }
  };

  const markAllRead = async () => {
    setPendingId(0);
    try {
      await apiClient.post<{ updated: number }>('/v1/alerts/mark-all-read');
      setAlerts((current) => current.map((alert) => ({ ...alert, is_read: true })));
      setUnreadCount(0);
      toast.success('Đã đánh dấu tất cả cảnh báo đã đọc');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đánh dấu tất cả cảnh báo');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Cảnh báo </h2>
          <p className="mt-1 text-gray-500">Quản lý rule ngưỡng và xử lý các cảnh báo sensor mới nhất</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadAlertsPage('refresh')} disabled={isRefreshing}>
            {isRefreshing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Tải lại
          </Button>
          <Button variant="outline" onClick={() => void markAllRead()} disabled={pendingId === 0 || unreadCount === 0}>
            Đánh dấu tất cả đã đọc
          </Button>
        </div>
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
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-100">
                <Bell className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Chưa đọc</p>
                <p className="text-2xl font-bold text-red-600">{unreadCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100">
                <AlertTriangle className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Cảnh báo</p>
                <p className="text-2xl font-bold text-orange-600">{severityStats.warning}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-100">
                <AlertTriangle className="h-6 w-6 text-red-700" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Nghiêm trọng</p>
                <p className="text-2xl font-bold text-red-700">{severityStats.danger}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Rule cảnh báo
            </CardTitle>
            <CardDescription>Tạo ngưỡng trên / dưới cho từng loại sensor</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="sensor-type">Sensor</Label>
                <select
                  id="sensor-type"
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                  value={ruleForm.sensor_type}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, sensor_type: event.target.value as typeof current.sensor_type }))
                  }
                >
                  {Object.entries(sensorInfo).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="condition">Điều kiện</Label>
                <select
                  id="condition"
                  className="w-full rounded-md border border-input bg-background px-3 py-2"
                  value={ruleForm.condition}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, condition: event.target.value as typeof current.condition }))
                  }
                >
                  <option value="above">Vượt ngưỡng</option>
                  <option value="below">Dưới ngưỡng</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="threshold">Ngưỡng</Label>
                <Input
                  id="threshold"
                  type="number"
                  value={ruleForm.threshold}
                  onChange={(event) => setRuleForm((current) => ({ ...current, threshold: event.target.value }))}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={() => void saveRule()} className="bg-green-600 hover:bg-green-700" disabled={isSavingRule}>
                {isSavingRule ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {editingRuleId ? 'Cập nhật rule' : 'Tạo rule'}
              </Button>
              {editingRuleId ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingRuleId(null);
                    setRuleForm(initialRuleForm);
                  }}
                >
                  Hủy sửa
                </Button>
              ) : null}
            </div>

            <div className="space-y-3">
              {rules.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-gray-500">
                  Chưa có rule cảnh báo nào.
                </div>
              ) : (
                rules.map((rule) => (
                  <div key={rule.id} className="rounded-lg border p-4">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-gray-900">{sensorInfo[rule.sensor_type].label}</p>
                          <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                            {rule.is_active ? 'Đang hoạt động' : 'Tạm dừng'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">
                          {rule.condition === 'above' ? 'Vượt ngưỡng' : 'Dưới ngưỡng'} {rule.threshold}{' '}
                          {sensorInfo[rule.sensor_type].unit}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => editRule(rule)}>
                          Chinh sua
                        </Button>
                        <Button variant="outline" onClick={() => void toggleRule(rule)} disabled={pendingId === -rule.id}>
                          {pendingId === -rule.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                          {rule.is_active ? 'Tạm dừng' : 'Kích hoạt'}
                        </Button>
                        <Button
                          variant="outline"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => void deleteRule(rule.id)}
                          disabled={pendingId === -rule.id}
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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Lịch sử cảnh báo
            </CardTitle>
            <CardDescription>Theo dõi cảnh báo đã tạo và đánh dấu đã đọc</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')}>
                Tất cả
              </Button>
              <Button variant={filter === 'unread' ? 'default' : 'outline'} onClick={() => setFilter('unread')}>
                Chưa đọc
              </Button>
              <Button variant={filter === 'read' ? 'default' : 'outline'} onClick={() => setFilter('read')}>
                Đã đọc
              </Button>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Đang tải cảnh báo...
              </div>
            ) : (
              <ScrollArea className="h-[560px] pr-4">
                <div className="space-y-3">
                  {alerts.length === 0 ? (
                    <div className="py-16 text-center text-gray-500">
                      <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-500" />
                      <p>Không có cảnh báo nào trong bộ lọc hiện tại.</p>
                    </div>
                  ) : (
                    alerts.map((alert) => {
                      const isDanger =
                        (alert.condition === 'above' && alert.value - alert.threshold >= 5) ||
                        (alert.condition === 'below' && alert.threshold - alert.value >= 5);

                      return (
                        <div
                          key={alert.id}
                          className={`rounded-lg border-l-4 p-4 ${
                            isDanger ? 'border-red-500 bg-red-50' : 'border-orange-500 bg-orange-50'
                          } ${alert.is_read ? 'opacity-70' : ''}`}
                        >
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-gray-900">{alert.message}</p>
                                <Badge variant={alert.is_read ? 'secondary' : 'default'}>
                                  {alert.is_read ? 'Đã đọc' : 'Chưa đọc'}
                                </Badge>
                              </div>
                              <div className="space-y-1 text-sm text-gray-600">
                                <p>
                                  {sensorInfo[alert.sensor_type].label}: {alert.value} {sensorInfo[alert.sensor_type].unit}
                                </p>
                                <p>{formatTimestamp(alert.created_at)}</p>
                              </div>
                            </div>
                            {!alert.is_read ? (
                              <Button variant="outline" onClick={() => void markAsRead(alert.id)} disabled={pendingId === alert.id}>
                                {pendingId === alert.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Đánh dấu đã đọc
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
