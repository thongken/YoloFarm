import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import {
  BarChart3,
  Bell,
  Calendar,
  Camera,
  Cpu,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Power,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import type { DashboardOutletContext, DeviceStatus } from '../types/device-state';

interface User {
  email: string;
  role: string;
  name: string;
}

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>({
    pump: false,
    led: false,
    servo: 90,
  });

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      navigate('/login');
      return;
    }

    setUser(JSON.parse(userData));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  const menuItems = [
    { icon: LayoutDashboard, label: 'Tổng quan', path: '/', roles: ['farmer', 'manager', 'admin'] },
    { icon: Power, label: 'Điều khiển thiết bị', path: '/device-control', roles: ['farmer', 'manager'] },
    { icon: Calendar, label: 'Lịch hẹn giờ', path: '/schedule', roles: ['manager', 'admin'] },
    { icon: BarChart3, label: 'Thống kê', path: '/statistics', roles: ['manager', 'admin'] },
    { icon: Bell, label: 'Cảnh báo', path: '/alerts', roles: ['farmer', 'manager', 'admin'] },
    { icon: Cpu, label: 'Quản lý thiết bị IoT', path: '/device-management', roles: ['manager', 'admin'] },
    { icon: Camera, label: 'Chẩn đoán AI', path: '/ai-disease', roles: ['farmer', 'manager', 'admin'] },
    { icon: History, label: 'Lịch sử chẩn đoán', path: '/diagnosis-history', roles: ['farmer', 'manager', 'admin'] },
    { icon: Users, label: 'Quản lý tài khoản', path: '/user-management', roles: ['admin'] },
  ];

  const filteredMenuItems = menuItems.filter((item) => user && item.roles.includes(user.role));

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 border-r border-gray-200 bg-white
          transform transition-transform duration-200 ease-in-out lg:static
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-600">
                  <Sprout className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-green-800">AgriSmart</h1>
                  <p className="text-xs text-gray-500">IoT Dashboard</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                <span className="font-semibold text-green-700">{user.name.charAt(0)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="text-xs capitalize text-gray-500">
                  {user.role === 'farmer' ? 'Nông dân' : user.role === 'manager' ? 'Quản lý' : 'Admin'}
                </p>
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1">
            <nav className="space-y-1 p-2">
              {filteredMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Button
                    key={item.path}
                    variant={isActive ? 'secondary' : 'ghost'}
                    className={`w-full justify-start ${
                      isActive ? 'bg-green-50 text-green-700 hover:bg-green-100' : ''
                    }`}
                    onClick={() => {
                      navigate(item.path);
                      setSidebarOpen(false);
                    }}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                  </Button>
                );
              })}
            </nav>
          </ScrollArea>

          <div className="border-t border-gray-200 p-4">
            <Button
              variant="outline"
              className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={handleLogout}
            >
              <LogOut className="mr-3 h-5 w-5" />
              Đăng xuất
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-gray-200 bg-white p-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800">
                {filteredMenuItems.find((item) => item.path === location.pathname)?.label || 'Dashboard'}
              </h2>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <Outlet context={{ deviceStatus, setDeviceStatus } satisfies DashboardOutletContext} />
        </main>
      </div>
    </div>
  );
}
