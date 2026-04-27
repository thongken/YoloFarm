import { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2, TrendingDown, TrendingUp } from 'lucide-react';
import { apiClient } from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

interface ReadingSeriesPoint {
  timestamp: string;
  value: number;
}

interface ReadingsResponse {
  sensor_type: string;
  series: ReadingSeriesPoint[];
  summary: {
    avg: number;
    min: number;
    max: number;
    trend_delta_pct: number;
  };
}

const SENSOR_OPTIONS = [
  { value: 'temperature', label: 'Nhiệt độ', unit: '°C', color: '#ef4444' },
  { value: 'humidity', label: 'Độ ẩm không khí', unit: '%', color: '#3b82f6' },
  { value: 'soil_moisture', label: 'Độ ẩm đất', unit: '%', color: '#22c55e' },
  { value: 'light', label: 'Ánh sáng', unit: 'lux', color: '#eab308' },
] as const;

const BUCKET_OPTIONS = [
  { value: '5m', label: '5 phút' },
  { value: '15m', label: '15 phút' },
  { value: '1h', label: '1 giờ' },
  { value: '1d', label: '1 ngày' },
] as const;

function toDatetimeLocalString(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoString(localValue: string) {
  return new Date(localValue).toISOString();
}

export function Statistics() {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [sensorType, setSensorType] = useState('temperature');
  const [bucket, setBucket] = useState('1h');
  const [fromValue, setFromValue] = useState(toDatetimeLocalString(oneDayAgo));
  const [toValue, setToValue] = useState(toDatetimeLocalString(now));
  const [data, setData] = useState<ReadingsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedSensor = SENSOR_OPTIONS.find((option) => option.value === sensorType) ?? SENSOR_OPTIONS[0];

  const loadReadings = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<ReadingsResponse>(
        `/v1/metrics/readings?sensor_type=${sensorType}&bucket=${bucket}&from=${encodeURIComponent(
          toIsoString(fromValue),
        )}&to=${encodeURIComponent(toIsoString(toValue))}`,
      );
      setData(response);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu thống kê');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadReadings();
  }, []);

  const chartData = useMemo(
    () =>
      (data?.series ?? []).map((point) => ({
        ...point,
        label: new Date(point.timestamp).toLocaleString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
    [data],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Biểu đồ thống kê</h2>
          <p className="text-gray-500 mt-1">Theo dõi lịch sử dữ liệu cảm biến từ backend</p>
        </div>

        <Button onClick={() => void loadReadings()} disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Làm mới
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bộ lọc dữ liệu</CardTitle>
          <CardDescription>Chọn loại cảm biến, khoảng thời gian và độ gom nhóm</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-2 text-sm">
              <span className="font-medium text-gray-700">Cảm biến</span>
              <select
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                value={sensorType}
                onChange={(e) => setSensorType(e.target.value)}
              >
                {SENSOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-sm">
              <span className="font-medium text-gray-700">Bucket</span>
              <select
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                value={bucket}
                onChange={(e) => setBucket(e.target.value)}
              >
                {BUCKET_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-sm">
              <span className="font-medium text-gray-700">Từ thời điểm</span>
              <input
                type="datetime-local"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                value={fromValue}
                onChange={(e) => setFromValue(e.target.value)}
              />
            </label>

            <label className="space-y-2 text-sm">
              <span className="font-medium text-gray-700">Đến thời điểm</span>
              <input
                type="datetime-local"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                value={toValue}
                onChange={(e) => setToValue(e.target.value)}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{selectedSensor.label}</CardTitle>
          <CardDescription>Dữ liệu lịch sử theo khoảng thời gian đã chọn</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" minTickGap={32} />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke={selectedSensor.color}
                strokeWidth={2}
                dot={{ fill: selectedSensor.color }}
                name={selectedSensor.label}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Trung bình</p>
              <p className="text-2xl font-bold" style={{ color: selectedSensor.color }}>
                {data?.summary.avg ?? '--'} {selectedSensor.unit}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Thấp nhất</p>
              <p className="text-2xl font-bold text-gray-800">
                {data?.summary.min ?? '--'} {selectedSensor.unit}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Cao nhất</p>
              <p className="text-2xl font-bold text-gray-800">
                {data?.summary.max ?? '--'} {selectedSensor.unit}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">Xu hướng</p>
              <div className="flex items-center justify-center gap-2">
                {(data?.summary.trend_delta_pct ?? 0) >= 0 ? (
                  <TrendingUp className="h-5 w-5 text-green-600" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-red-600" />
                )}
                <p className={`text-2xl font-bold ${(data?.summary.trend_delta_pct ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {data?.summary.trend_delta_pct ?? '--'}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
