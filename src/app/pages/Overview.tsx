import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { Droplets, Fan, Lightbulb, Power, Sprout, Sun, Thermometer } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import type { DashboardOutletContext } from '../types/device-state';

export function Overview() {
  const { deviceStatus } = useOutletContext<DashboardOutletContext>();
  const [sensorData, setSensorData] = useState({
    temperature: 28.5,
    humidity: 65,
    soilMoisture: 45,
    light: 780,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setSensorData({
        temperature: 25 + Math.random() * 10,
        humidity: 50 + Math.random() * 30,
        soilMoisture: 30 + Math.random() * 40,
        light: 500 + Math.random() * 500,
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const sensorCards = [
    {
      title: 'Nhiệt độ',
      value: sensorData.temperature.toFixed(1),
      unit: '°C',
      icon: Thermometer,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      status: sensorData.temperature > 35 ? 'Cao' : sensorData.temperature < 15 ? 'Thấp' : 'Bình thường',
      statusColor:
        sensorData.temperature > 35 || sensorData.temperature < 15 ? 'bg-orange-500' : 'bg-green-500',
    },
    {
      title: 'Độ ẩm không khí',
      value: sensorData.humidity.toFixed(0),
      unit: '%',
      icon: Droplets,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      status: sensorData.humidity < 40 ? 'Khô' : sensorData.humidity > 80 ? 'Ẩm' : 'Bình thường',
      statusColor: sensorData.humidity < 40 || sensorData.humidity > 80 ? 'bg-orange-500' : 'bg-green-500',
    },
    {
      title: 'Độ ẩm đất',
      value: sensorData.soilMoisture.toFixed(0),
      unit: '%',
      icon: Sprout,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      status: sensorData.soilMoisture < 30 ? 'Khô' : sensorData.soilMoisture > 70 ? 'Ướt' : 'Tốt',
      statusColor:
        sensorData.soilMoisture < 30 || sensorData.soilMoisture > 70 ? 'bg-orange-500' : 'bg-green-500',
    },
    {
      title: 'Ánh sáng',
      value: sensorData.light.toFixed(0),
      unit: 'lux',
      icon: Sun,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      status: sensorData.light < 300 ? 'Yếu' : sensorData.light > 800 ? 'Mạnh' : 'Vừa phải',
      statusColor: sensorData.light < 300 ? 'bg-orange-500' : 'bg-green-500',
    },
  ];

  const deviceCards = [
    {
      title: 'Máy bơm nước',
      status: deviceStatus.pump,
      icon: Power,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
    },
    {
      title: 'Đèn LED',
      status: deviceStatus.led,
      icon: Lightbulb,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      title: 'Servo Motor',
      status: deviceStatus.servo > 0,
      icon: Fan,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      detail: `Góc: ${deviceStatus.servo}°`,
    },
  ];

  return (
    <div className="space-y-6">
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
                      <span className="text-3xl font-bold text-gray-900">{sensor.value}</span>
                      <span className="text-sm text-gray-500">{sensor.unit}</span>
                    </div>
                    <Badge className={`${sensor.statusColor} border-0 text-white`}>{sensor.status}</Badge>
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
                        device.status ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                      }`}
                    />
                    <span className="text-sm font-medium">
                      {device.status ? 'Đang hoạt động' : 'Tắt'}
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
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <div>
                <p className="text-sm text-gray-600">Kết nối Yolobit</p>
                <p className="font-semibold text-green-700">Online</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-blue-50 p-3">
              <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              <div>
                <p className="text-sm text-gray-600">MQTT Broker</p>
                <p className="font-semibold text-blue-700">Kết nối</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-purple-50 p-3">
              <div className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
              <div>
                <p className="text-sm text-gray-600">Adafruit IO</p>
                <p className="font-semibold text-purple-700">Hoạt động</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
