import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp } from 'lucide-react';

export function Statistics() {
  const [timeRange, setTimeRange] = useState<'day' | 'week' | 'month'>('day');

  // Mock data - In real app, fetch from database
  const dailyData = [
    { time: '00:00', temp: 24, humidity: 65, soil: 45, light: 0 },
    { time: '03:00', temp: 22, humidity: 70, soil: 48, light: 0 },
    { time: '06:00', temp: 25, humidity: 68, soil: 42, light: 200 },
    { time: '09:00', temp: 28, humidity: 62, soil: 40, light: 650 },
    { time: '12:00', temp: 32, humidity: 55, soil: 38, light: 900 },
    { time: '15:00', temp: 31, humidity: 58, soil: 36, light: 750 },
    { time: '18:00', temp: 27, humidity: 63, soil: 40, light: 300 },
    { time: '21:00', temp: 25, humidity: 67, soil: 43, light: 50 },
  ];

  const weeklyData = [
    { day: 'T2', temp: 28, humidity: 62, soil: 42, light: 550 },
    { day: 'T3', temp: 29, humidity: 60, soil: 40, light: 580 },
    { day: 'T4', temp: 27, humidity: 65, soil: 45, light: 520 },
    { day: 'T5', temp: 30, humidity: 58, soil: 38, light: 600 },
    { day: 'T6', temp: 28, humidity: 63, soil: 43, light: 540 },
    { day: 'T7', temp: 26, humidity: 68, soil: 48, light: 490 },
    { day: 'CN', temp: 27, humidity: 64, soil: 44, light: 510 },
  ];

  const monthlyData = [
    { week: 'Tuần 1', temp: 27, humidity: 64, soil: 44 },
    { week: 'Tuần 2', temp: 28, humidity: 62, soil: 42 },
    { week: 'Tuần 3', temp: 29, humidity: 60, soil: 40 },
    { week: 'Tuần 4', temp: 28, humidity: 63, soil: 43 },
  ];

  const getCurrentData = () => {
    switch (timeRange) {
      case 'day':
        return dailyData;
      case 'week':
        return weeklyData;
      case 'month':
        return monthlyData;
      default:
        return dailyData;
    }
  };

  const getXAxisKey = () => {
    switch (timeRange) {
      case 'day':
        return 'time';
      case 'week':
        return 'day';
      case 'month':
        return 'week';
      default:
        return 'time';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Biểu đồ thống kê</h2>
          <p className="text-gray-500 mt-1">Theo dõi lịch sử dữ liệu cảm biến</p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setTimeRange('day')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'day'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Ngày
          </button>
          <button
            onClick={() => setTimeRange('week')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'week'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Tuần
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              timeRange === 'month'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Tháng
          </button>
        </div>
      </div>

      {/* Temperature Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            Nhiệt độ (°C)
          </CardTitle>
          <CardDescription>Biến động nhiệt độ theo thời gian</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={getCurrentData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={getXAxisKey()} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="temp" 
                stroke="#ef4444" 
                strokeWidth={2}
                name="Nhiệt độ"
                dot={{ fill: '#ef4444' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Humidity Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            Độ ẩm không khí (%)
          </CardTitle>
          <CardDescription>Mức độ ẩm trong không khí</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={getCurrentData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={getXAxisKey()} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="humidity" 
                stroke="#3b82f6" 
                fill="#93c5fd"
                name="Độ ẩm"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Soil Moisture Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            Độ ẩm đất (%)
          </CardTitle>
          <CardDescription>Mức độ ẩm trong đất</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={getCurrentData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={getXAxisKey()} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar 
                dataKey="soil" 
                fill="#22c55e"
                name="Độ ẩm đất"
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Light Chart (only for day/week) */}
      {timeRange !== 'month' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              Ánh sáng (lux)
            </CardTitle>
            <CardDescription>Cường độ ánh sáng</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={getCurrentData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={getXAxisKey()} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="light" 
                  stroke="#eab308" 
                  strokeWidth={2}
                  name="Ánh sáng"
                  dot={{ fill: '#eab308' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">TB Nhiệt độ</p>
              <p className="text-2xl font-bold text-red-600">28.2°C</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <span className="text-xs text-green-500">+2.1%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">TB Độ ẩm KK</p>
              <p className="text-2xl font-bold text-blue-600">62.5%</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 text-red-500 rotate-180" />
                <span className="text-xs text-red-500">-3.2%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">TB Độ ẩm đất</p>
              <p className="text-2xl font-bold text-green-600">42.1%</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <span className="text-xs text-green-500">+1.5%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">TB Ánh sáng</p>
              <p className="text-2xl font-bold text-yellow-600">545 lux</p>
              <div className="flex items-center justify-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <span className="text-xs text-green-500">+5.7%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
